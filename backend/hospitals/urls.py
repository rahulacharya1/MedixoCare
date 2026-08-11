from django.urls import path
from hospitals.views import (
    SelectHospitalAPIView,
    AdminHospitalAPIView,
    AdminHospitalDetailAPIView,
    AdminHospitalAdminsAPIView,
    AdminHospitalAdminToggleAPIView,
    AdminHospitalAdminResetPasswordAPIView,
    AdminProfileAPIView,
    CheckSubdomainAPIView,
    RegisterHospitalAPIView,
    ExtendTrialAPIView,
    CurrentHospitalAPIView,
)

urlpatterns = [
    # --- Public & Subdomain ---
    path('select/<slug:slug>/', SelectHospitalAPIView.as_view(), name='select_hospital'),
    path('check-subdomain/', CheckSubdomainAPIView.as_view(), name='check_subdomain'),
    path('register-hospital/', RegisterHospitalAPIView.as_view(), name='register_hospital'),
    path('current/', CurrentHospitalAPIView.as_view(), name='current_hospital'),

    # --- Admin: Hospital management (superadmin only) ---
    path('admin/hospitals/', AdminHospitalAPIView.as_view(), name='admin_hospitals'),
    path('admin/hospitals/<int:pk>/', AdminHospitalDetailAPIView.as_view(), name='admin_hospital_detail'),
    path('admin/hospitals/<int:pk>/extend-trial/', ExtendTrialAPIView.as_view(), name='extend_hospital_trial'),

    # --- Admin: Hospital admin management (superadmin only) ---
    path('admin/hospital-admins/', AdminHospitalAdminsAPIView.as_view(), name='admin_hospital_admins'),
    path('admin/hospital-admins/<int:pk>/toggle/', AdminHospitalAdminToggleAPIView.as_view(), name='toggle_hospital_admin_status'),
    path('admin/hospital-admins/<int:pk>/reset-password/', AdminHospitalAdminResetPasswordAPIView.as_view(), name='reset_hospital_admin_password'),

    # --- Admin: Profile ---
    path('admin/profile/', AdminProfileAPIView.as_view(), name='admin_profile'),
]

