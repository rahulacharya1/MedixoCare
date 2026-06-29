from django.urls import path
from appointments.patient_views import (
    BookAppointmentAPIView,
    GetBookedSlotsAPIView,
    EditAppointmentAPIView,
    CancelAppointmentAPIView,
    MyAppointmentsAPIView,
    DownloadAppointmentSlipAPIView,
    UploadDocumentAPIView,
    DeleteDocumentAPIView,
)
from appointments.admin_views import (
    AdminDashboardAPIView,
    AdminViewAppointmentsAPIView,
    AdminViewPatientsAPIView,
)

urlpatterns = [
    # --- Patient Booking ---
    path('book/<slug:slug>/', BookAppointmentAPIView.as_view(), name='book_appointment'),
    path('booked-slots/', GetBookedSlotsAPIView.as_view(), name='booked_slots'),
    path('appointments/<int:id>/edit/', EditAppointmentAPIView.as_view(), name='edit_appointment'),
    path('appointments/<int:id>/cancel/', CancelAppointmentAPIView.as_view(), name='cancel_appointment'),
    path('appointments/mine/', MyAppointmentsAPIView.as_view(), name='my_appointments'),
    path('appointments/<int:id>/download-slip/', DownloadAppointmentSlipAPIView.as_view(), name='download_appointment_slip'),
    path('appointments/<int:id>/upload-document/', UploadDocumentAPIView.as_view(), name='upload_document'),
    path('appointments/document/<int:id>/delete/', DeleteDocumentAPIView.as_view(), name='delete_document'),

    # --- Admin Dashboard ---
    path('admin/dashboard/', AdminDashboardAPIView.as_view(), name='admin-dashboard'),
    path('admin/appointments/', AdminViewAppointmentsAPIView.as_view(), name='view_appointment'),
    path('admin/patients/', AdminViewPatientsAPIView.as_view(), name='view_patient'),
]
