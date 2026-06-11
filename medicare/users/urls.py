from django.urls import path
from users.views import (
    register_view,
    verify_otp_view,
    complete_registration_view,
    login_view,
    logout_view,
    patient_dashboard,
    patient_profile,
    complete_profile_view,
)

urlpatterns = [
    # --- Authentication ---
    path('register/', register_view, name='register'),
    path('verify-otp/', verify_otp_view, name='verify_otp'),
    path('complete-registration/', complete_registration_view, name='complete_registration'),
    path('login/', login_view, name='login'),
    path('logout/', logout_view, name='logout'),

    # --- Patient ---
    path('patient/dashboard/', patient_dashboard, name='patient_dashboard'),
    path('patient/profile/', patient_profile, name='patient_profile'),
    path('patient/complete-profile/', complete_profile_view, name='complete_profile'),
]
