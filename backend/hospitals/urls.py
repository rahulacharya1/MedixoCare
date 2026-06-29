from django.urls import path
from hospitals.views import (
    SelectHospitalAPIView,
    AdminHospitalAPIView,
    AdminHospitalDetailAPIView,
    AdminHospitalAdminsAPIView,
    AdminHospitalAdminToggleAPIView,
    AdminHospitalAdminResetPasswordAPIView,
    AdminProfileAPIView,
)

urlpatterns = [
    # --- Public ---
    path('select/<slug:slug>/', SelectHospitalAPIView.as_view(), name='select_hospital'),

    # --- Admin: Hospital management (superadmin only) ---
    path('admin/hospitals/', AdminHospitalAPIView.as_view(), name='admin_hospitals'),
    path('admin/hospitals/<int:pk>/', AdminHospitalDetailAPIView.as_view(), name='admin_hospital_detail'),

    # --- Admin: Hospital admin management (superadmin only) ---
    path('admin/hospital-admins/', AdminHospitalAdminsAPIView.as_view(), name='admin_hospital_admins'),
    path('admin/hospital-admins/<int:pk>/toggle/', AdminHospitalAdminToggleAPIView.as_view(), name='toggle_hospital_admin_status'),
    path('admin/hospital-admins/<int:pk>/reset-password/', AdminHospitalAdminResetPasswordAPIView.as_view(), name='reset_hospital_admin_password'),

    # --- Admin: Profile ---
    path('admin/profile/', AdminProfileAPIView.as_view(), name='admin_profile'),
]
