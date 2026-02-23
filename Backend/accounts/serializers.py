import re

from django.contrib.auth import get_user_model
from rest_framework import serializers

from .models import UserProfile


User = get_user_model()


def get_role(user):
    return 'admin' if user.is_staff or user.is_superuser else 'user'


class UserSerializer(serializers.ModelSerializer):
    role = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ['id', 'username', 'email', 'first_name', 'last_name', 'role']

    def get_role(self, obj):
        return get_role(obj)


class LoginSerializer(serializers.Serializer):
    identifier = serializers.CharField()
    password = serializers.CharField(write_only=True)


class SignupSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True, min_length=8)
    confirm_password = serializers.CharField(write_only=True, min_length=8)
    first_name = serializers.CharField(required=False, allow_blank=True, max_length=150)
    last_name = serializers.CharField(required=False, allow_blank=True, max_length=150)

    def validate_email(self, value):
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError('Email is already registered.')
        return value

    def validate_password(self, value):
        errors = []

        if len(value) < 8:
            errors.append('Password must be at least 8 characters long.')
        if not re.search(r'[A-Z]', value):
            errors.append('Password must include at least one uppercase letter.')
        if not re.search(r'[0-9]', value):
            errors.append('Password must include at least one number.')
        if not re.search(r'[^A-Za-z0-9]', value):
            errors.append('Password must include at least one special character.')

        if errors:
            raise serializers.ValidationError(errors)

        return value

    def validate(self, attrs):
        if attrs.get('password') != attrs.get('confirm_password'):
            raise serializers.ValidationError({'confirm_password': ['Passwords do not match.']})
        return attrs


class GoogleLoginSerializer(serializers.Serializer):
    id_token = serializers.CharField()


class UserProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = UserProfile
        fields = [
            'trainee_full_name',
            'trainee_position',
            'company_agency',
            'supervisor_full_name',
            'supervisor_position',
            'ojt_start_date',
            'starting_week_no',
        ]

    def validate(self, attrs):
        required_fields = [
            ('trainee_full_name', 'Trainee full name is required.'),
            ('company_agency', 'Company/agency is required.'),
            ('supervisor_full_name', 'Supervisor full name is required.'),
            ('supervisor_position', 'Supervisor position is required.'),
            ('ojt_start_date', 'OJT start date is required.'),
        ]

        for field_name, message in required_fields:
            value = attrs.get(field_name)
            if value in (None, ''):
                raise serializers.ValidationError({field_name: [message]})

        starting_week_no = attrs.get('starting_week_no')
        if starting_week_no is not None and starting_week_no < 1:
            raise serializers.ValidationError({'starting_week_no': ['Starting week no must be at least 1.']})

        return attrs
