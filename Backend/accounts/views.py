import re
from datetime import date

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from rest_framework import status
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import UserProfile
from .serializers import GoogleLoginSerializer, LoginSerializer, SignupSerializer, UserProfileSerializer, UserSerializer

try:
    from google.auth.transport import requests as google_requests
    from google.oauth2 import id_token as google_id_token
except ImportError:  # pragma: no cover
    google_requests = None
    google_id_token = None


User = get_user_model()


def get_google_libs():
    global google_requests, google_id_token

    if google_requests is not None and google_id_token is not None:
        return google_requests, google_id_token

    try:
        from google.auth.transport import requests as runtime_google_requests
        from google.oauth2 import id_token as runtime_google_id_token
    except ImportError:
        return None, None

    google_requests = runtime_google_requests
    google_id_token = runtime_google_id_token
    return google_requests, google_id_token


def generate_username_from_email(email):
    base = email.split('@')[0]
    base = re.sub(r'[^a-zA-Z0-9_]+', '', base).lower() or 'user'

    candidate = base
    index = 1
    while User.objects.filter(username=candidate).exists():
        index += 1
        candidate = f'{base}{index}'

    return candidate


def auth_payload(user):
    token, _ = Token.objects.get_or_create(user=user)
    return {'token': token.key, 'user': UserSerializer(user).data}


class LoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        identifier = serializer.validated_data['identifier'].strip()
        password = serializer.validated_data['password']

        user = authenticate(request, username=identifier, password=password)

        if not user:
            match = User.objects.filter(email__iexact=identifier).first()
            if match:
                user = authenticate(request, username=match.username, password=password)

        if not user or not user.is_active:
            return Response({'detail': 'Invalid credentials.'}, status=status.HTTP_400_BAD_REQUEST)

        return Response(auth_payload(user), status=status.HTTP_200_OK)


class SignupView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = SignupSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        email = serializer.validated_data['email'].strip().lower()
        password = serializer.validated_data['password']
        first_name = serializer.validated_data.get('first_name', '').strip()
        last_name = serializer.validated_data.get('last_name', '').strip()

        user = User.objects.create_user(
            username=generate_username_from_email(email),
            email=email,
            password=password,
            first_name=first_name,
            last_name=last_name,
        )

        return Response(auth_payload(user), status=status.HTTP_201_CREATED)


class GoogleLoginView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = GoogleLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        runtime_google_requests, runtime_google_id_token = get_google_libs()
        if runtime_google_id_token is None or runtime_google_requests is None:
            return Response(
                {'detail': 'Google auth libraries are not installed on the server.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        if not settings.GOOGLE_CLIENT_ID:
            return Response(
                {'detail': 'GOOGLE_CLIENT_ID is not configured on the server.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        token_value = serializer.validated_data['id_token']

        try:
            token_info = runtime_google_id_token.verify_oauth2_token(
                token_value,
                runtime_google_requests.Request(),
                settings.GOOGLE_CLIENT_ID,
            )
        except Exception as exc:
            error_message = str(exc) or 'Invalid Google token.'
            return Response({'detail': error_message}, status=status.HTTP_400_BAD_REQUEST)

        email = (token_info.get('email') or '').strip().lower()
        email_verified = bool(token_info.get('email_verified'))

        if not email or not email_verified:
            return Response({'detail': 'Google account email is not verified.'}, status=status.HTTP_400_BAD_REQUEST)

        user = User.objects.filter(email__iexact=email).first()
        if not user:
            user = User(
                username=generate_username_from_email(email),
                email=email,
                first_name=(token_info.get('given_name') or '').strip(),
                last_name=(token_info.get('family_name') or '').strip(),
            )
            user.set_unusable_password()
            user.save()

        return Response(auth_payload(user), status=status.HTTP_200_OK)


class MeView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data, status=status.HTTP_200_OK)


class LogoutView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        Token.objects.filter(user=request.user).delete()
        return Response({'detail': 'Logged out successfully.'}, status=status.HTTP_200_OK)


class UserProfileView(APIView):
    permission_classes = [IsAuthenticated]

    def get_profile(self, user):
        defaults = {
            'trainee_full_name': (f'{user.first_name} {user.last_name}'.strip() or user.username or user.email or 'Trainee'),
            'company_agency': '',
            'supervisor_full_name': '',
            'supervisor_position': '',
            'ojt_start_date': date.today(),
            'starting_week_no': 1,
        }
        profile, _ = UserProfile.objects.get_or_create(user=user, defaults=defaults)
        return profile

    def get(self, request):
        profile = self.get_profile(request.user)
        serializer = UserProfileSerializer(profile)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def put(self, request):
        profile = self.get_profile(request.user)
        serializer = UserProfileSerializer(profile, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_200_OK)

    def post(self, request):
        return self.put(request)

