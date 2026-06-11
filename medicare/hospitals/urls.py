from django.urls import path
from hospitals.views import (
    select_hospital,
    view_hospital,
    add_hospital,
    delete_hospital,
    add_hospital_admin,
    view_hospital_admins,
    toggle_hospital_admin_status,
    reset_hospital_admin_password,
    admin_profile,
)

urlpatterns = [
    # --- Public ---
    path('select/<slug:slug>/', select_hospital, name='select_hospital'),

    # --- Admin: Hospital management (superadmin only) ---
    path('admin/hospitals/', view_hospital, name='view_hospital'),
    path('admin/hospitals/add/', add_hospital, name='add_hospital'),
    path('admin/hospitals/<int:pk>/delete/', delete_hospital, name='delete_hospital'),

    # --- Admin: Hospital admin management (superadmin only) ---
    path('admin/hospital-admins/', view_hospital_admins, name='view_hospital_admins'),
    path('admin/hospital-admins/add/', add_hospital_admin, name='add_hospital_admin'),
    path('admin/hospital-admins/<int:pk>/toggle/', toggle_hospital_admin_status, name='toggle_hospital_admin_status'),
    path('admin/hospital-admins/<int:pk>/reset-password/', reset_hospital_admin_password, name='reset_hospital_admin_password'),

    # --- Admin: Profile ---
    path('admin/profile/', admin_profile, name='admin_profile'),
]
