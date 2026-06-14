import logging
from django.conf import settings
from core.tasks import (
    send_email_notification_task,
    send_sms_notification_task,
    send_fast2sms_otp_task,
)

logger = logging.getLogger(__name__)

def send_email_notification(subject, message, recipient_list):
    send_email_notification_task.delay(subject, message, recipient_list)
    return True

def send_sms_notification(phone, message):
    send_sms_notification_task.delay(phone, message)
    return True

def send_fast2sms_otp(phone, otp):
    send_fast2sms_otp_task.delay(phone, otp)
    return True


def notify_appointment_booked(appointment):
    dt_text = f"{appointment.date} at {appointment.time}"
    subject = "Appointment Booked Successfully"
    body = (
        f"Hello {appointment.name},\n\n"
        f"Your appointment with Dr. {appointment.doctor.name} is booked for {dt_text}.\n"
        f"Current status: {appointment.status}.\n\n"
        "Thank you."
    )

    sms_text = (
        f"MedixoCare: Appointment booked with Dr. {appointment.doctor.name} on "
        f"{appointment.date} {appointment.time}. Status: {appointment.status}."
    )

    send_email_notification(subject, body, [appointment.email, appointment.user.email if appointment.user else None])
    send_sms_notification(appointment.phone, sms_text)

def notify_appointment_confirmed(appointment):
    dt_text = f"{appointment.date} at {appointment.time}"
    subject = "Appointment Confirmed"
    body = (
        f"Hello {appointment.name},\n\n"
        f"Your appointment with Dr. {appointment.doctor.name} for {dt_text} has been confirmed.\n\n"
        "Please arrive 10 minutes early."
    )

    sms_text = f"MedixoCare: Appointment confirmed with Dr. {appointment.doctor.name} on {appointment.date} {appointment.time}."
    send_email_notification(subject, body, [appointment.email, appointment.user.email if appointment.user else None])
    send_sms_notification(appointment.phone, sms_text)

def notify_appointment_cancelled(appointment, cancelled_by="system"):
    dt_text = f"{appointment.date} at {appointment.time}"
    subject = "Appointment Cancelled"
    body = (
        f"Hello {appointment.name},\n\n"
        f"Your appointment with Dr. {appointment.doctor.name} for {dt_text} has been cancelled by {cancelled_by}.\n\n"
        "Please rebook a new slot if required."
    )

    sms_text = f"MedixoCare: Your appointment on {appointment.date} {appointment.time} is cancelled."
    send_email_notification(subject, body, [appointment.email, appointment.user.email if appointment.user else None])
    send_sms_notification(appointment.phone, sms_text)

def send_test_email():
    send_mail(
        'Test Subject',
        'This is a test email.',
        settings.DEFAULT_FROM_EMAIL,
        ['receiver@gmail.com'],
        fail_silently=False,
    )
