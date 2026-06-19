from django.urls import path
from appointments.patient_views import (
    book_appointment,
    get_booked_slots,
    edit_appointment,
    cancel_appointment,
    my_appointments,
    download_appointment_slip,
    upload_document,
    delete_document,
)
from appointments.admin_views import (
    dashboard,
    view_appointment,
    view_patient,
)

urlpatterns = [
    # --- Patient: Booking ---
    path('book/<slug:slug>/', book_appointment, name='book_appointment'),
    path('booked-slots/', get_booked_slots, name='booked_slots'),
    path('appointments/<int:id>/edit/', edit_appointment, name='edit_appointment'),
    path('appointments/<int:id>/cancel/', cancel_appointment, name='cancel_appointment'),
    path('appointments/mine/', my_appointments, name='my_appointments'),
    path('appointments/<int:id>/download-slip/', download_appointment_slip, name='download_appointment_slip'),
    path('appointments/<int:id>/upload-document/', upload_document, name='upload_document'),
    path('appointments/document/<int:id>/delete/', delete_document, name='delete_document'),

    # --- Admin dashboard ---
    path('admin/', dashboard, name='admin-dashboard'),
    path('admin/appointments/', view_appointment, name='view_appointment'),
    path('admin/patients/', view_patient, name='view_patient'),
]
