from django.urls import path
from doctors.doctor_views import (
    SpecialistDoctorsAPIView,
    DoctorSearchAPIView,
    DoctorProfileAPIView,
    DoctorDashboardAPIView,
    DoctorAvailabilityAPIView,
    DoctorUpdateAppointmentStatusAPIView,
    DoctorRescheduleAppointmentAPIView,
)
from doctors.admin_views import (
    AdminDoctorsAPIView,
    AdminDoctorDetailAPIView,
    AdminSpecialistsAPIView,
    AdminSpecialistDetailAPIView,
)

urlpatterns = [
    # --- Public ---
    path('specialists/<int:id>/', SpecialistDoctorsAPIView.as_view(), name='specialist_doctors'),
    path('doctors/', DoctorSearchAPIView.as_view(), name='doctor_search'),
    path('doctors/<slug:slug>/', DoctorProfileAPIView.as_view(), name='doctor_profile'),

    # --- Doctor dashboard & calendar ---
    path('doctor/dashboard/', DoctorDashboardAPIView.as_view(), name='doctor_dashboard'),
    path('doctor/availability/', DoctorAvailabilityAPIView.as_view(), name='doctor_availability'),
    path('doctor/appointments/<int:id>/status/<str:status_param>/', DoctorUpdateAppointmentStatusAPIView.as_view(), name='doctor_update_appointment_status'),
    path('doctor/appointments/<int:id>/reschedule/', DoctorRescheduleAppointmentAPIView.as_view(), name='doctor_reschedule_appointment'),

    # --- Admin actions ---
    path('admin/doctors/', AdminDoctorsAPIView.as_view(), name='admin_doctors'),
    path('admin/doctors/<int:pk>/', AdminDoctorDetailAPIView.as_view(), name='admin_doctor_detail'),
    path('admin/specialists/', AdminSpecialistsAPIView.as_view(), name='admin_specialists'),
    path('admin/specialists/<int:pk>/', AdminSpecialistDetailAPIView.as_view(), name='admin_specialist_detail'),
]
