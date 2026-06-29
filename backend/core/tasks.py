import logging
from django.conf import settings
from django.core.mail import send_mail
import requests
from celery import shared_task

logger = logging.getLogger(__name__)

@shared_task(name="core.tasks.send_email_notification_task")
def send_email_notification_task(subject, message, recipient_list):
    logger.info("Executing send_email_notification_task asynchronously")
    recipients = [email for email in recipient_list if email]
    if not recipients:
        return False
    try:
        send_mail(
            subject=subject,
            message=message,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=recipients,
            fail_silently=False,
        )
        return True
    except Exception as exc:
        logger.warning("Email notification failed: %s", exc)
        return False

@shared_task(name="core.tasks.send_sms_notification_task")
def send_sms_notification_task(phone, message):
    logger.info("Executing send_sms_notification_task asynchronously")
    if not getattr(settings, "NOTIFICATIONS_ENABLE_SMS", False):
        return False

    gateway_url = getattr(settings, "SMS_GATEWAY_URL", "")
    api_key = getattr(settings, "SMS_GATEWAY_API_KEY", "")

    if not (gateway_url and api_key and phone):
        return False

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }
    payload = {
        "to": phone,
        "message": message,
        "sender": getattr(settings, "SMS_GATEWAY_SENDER_ID", "MEDCARE"),
    }

    try:
        response = requests.post(gateway_url, json=payload, headers=headers, timeout=8)
        return response.status_code in (200, 201, 202)
    except Exception as exc:
        logger.warning("SMS notification failed: %s", exc)
        return False

@shared_task(name="core.tasks.send_fast2sms_otp_task")
def send_fast2sms_otp_task(phone, otp):
    logger.info("Executing send_fast2sms_otp_task asynchronously")
    api_key = getattr(settings, 'FAST2SMS_API_KEY', '')
    if not api_key:
        print(f"FAST2SMS_API_KEY not found. Fake sending OTP {otp} to {phone}")
        return False
        
    url = "https://www.fast2sms.com/dev/bulkV2"
    payload = f"variables_values={otp}&route=otp&numbers={phone}"
    headers = {
        'authorization': api_key,
        'Content-Type': "application/x-www-form-urlencoded",
        'Cache-Control': "no-cache",
    }
    try:
        response = requests.post(url, data=payload, headers=headers)
        return response.ok
    except Exception as e:
        logger.warning("Fast2SMS notification failed: %s", e)
        return False
