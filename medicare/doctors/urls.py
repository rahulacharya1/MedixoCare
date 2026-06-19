from django.urls import path
from doctors.doctor_views import (
    specialist_doctors,
    doctor_dashboard,
    doctor_update_appointment_status,
    doctor_reschedule_appointment,
    doctor_profile,
    doctor_search_view,
    doctor_availability,
)
from doctors.admin_views import (
    view_doctor,
    add_doctor,
    edit_doctor,
    delete_doctor,
    view_specialist,
    add_specialist,
    delete_specialist,
)

urlpatterns = [
    # --- Public ---
    path('specialists/<int:id>/', specialist_doctors, name='specialist_doctors'),
    path('doctors/', doctor_search_view, name='doctor_search'),
    path('doctors/<slug:slug>/', doctor_profile, name='doctor_profile'),

    # --- Doctor dashboard ---
    path('doctor/dashboard/', doctor_dashboard, name='doctor_dashboard'),
    path('doctor/availability/', doctor_availability, name='doctor_availability'),
    path('doctor/appointments/<int:id>/status/<str:status>/', doctor_update_appointment_status, name='doctor_update_appointment_status'),
    path('doctor/appointments/<int:id>/reschedule/', doctor_reschedule_appointment, name='doctor_reschedule_appointment'),

    # --- Admin: Doctor management ---
    path('admin/doctors/', view_doctor, name='view_doctor'),
    path('admin/doctors/add/', add_doctor, name='add_doctor'),
    path('admin/doctors/<int:pk>/edit/', edit_doctor, name='edit_doctor'),
    path('admin/doctors/<int:pk>/delete/', delete_doctor, name='delete_doctor'),

    # --- Admin: Specialist management ---
    path('admin/specialists/', view_specialist, name='view_specialist'),
    path('admin/specialists/add/', add_specialist, name='add_specialist'),
    path('admin/specialists/<int:pk>/delete/', delete_specialist, name='delete_specialist'),
]
