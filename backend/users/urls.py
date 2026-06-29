from django.urls import path
from users.views import (
    RegisterAPIView,
    VerifyOTPAPIView,
    LoginAPIView,
    LogoutAPIView,
    PatientProfileAPIView,
    CompleteProfileAPIView,
    UserStatusAPIView,
)

urlpatterns = [
    path('register/', RegisterAPIView.as_view(), name='register'),
    path('verify-otp/', VerifyOTPAPIView.as_view(), name='verify_otp'),
    path('login/', LoginAPIView.as_view(), name='login'),
    path('logout/', LogoutAPIView.as_view(), name='logout'),
    path('profile/', PatientProfileAPIView.as_view(), name='profile'),
    path('complete-profile/', CompleteProfileAPIView.as_view(), name='complete_profile'),
    path('status/', UserStatusAPIView.as_view(), name='status'),
]
