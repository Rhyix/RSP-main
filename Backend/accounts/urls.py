from django.urls import path

from .views import GoogleLoginView, LoginView, LogoutView, MeView, SignupView, UserProfileView

urlpatterns = [
    path('login/', LoginView.as_view(), name='auth-login'),
    path('signup/', SignupView.as_view(), name='auth-signup'),
    path('google/', GoogleLoginView.as_view(), name='auth-google'),
    path('me/', MeView.as_view(), name='auth-me'),
    path('profile/', UserProfileView.as_view(), name='auth-profile'),
    path('logout/', LogoutView.as_view(), name='auth-logout'),
]
