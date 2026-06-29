import re
from django.contrib.auth.models import User
from django.core.validators import validate_email
from django.core.exceptions import ValidationError
from django.core.cache import cache
from django.conf import settings
from django.utils.crypto import get_random_string

def is_valid_indian_phone(phone):
    return bool(re.fullmatch(r"\d{10}", phone or ""))

def is_valid_email_address(email):
    try:
        validate_email(email)
        return True
    except ValidationError:
        return False

def build_unique_username_from_email(email):
    base = (email.split("@")[0] or "patient").strip().lower()
    base = re.sub(r"[^a-z0-9_]", "", base)[:20] or "patient"
    candidate = base
    while User.objects.filter(username=candidate).exists():
        candidate = f"{base}_{get_random_string(4).lower()}"
    return candidate

def is_patient_profile_complete(patient):
    if not patient:
        return False
    required_fields = [patient.name, patient.email, patient.phone, patient.age, patient.gender]
    return all(required_fields)

def _login_lock_key(request, username):
    ip = request.META.get("HTTP_X_FORWARDED_FOR", "").split(",")[0].strip() or request.META.get("REMOTE_ADDR", "unknown")
    return f"login-lock:{ip}:{(username or '').lower()}"

def is_login_locked(request, username):
    lock_key = _login_lock_key(request, username)
    attempts = cache.get(lock_key, 0)
    return attempts >= int(getattr(settings, "LOGIN_MAX_ATTEMPTS", 5))

def register_login_failure(request, username):
    lock_key = _login_lock_key(request, username)
    attempts = cache.get(lock_key, 0) + 1
    timeout = int(getattr(settings, "LOGIN_LOCKOUT_SECONDS", 900))
    cache.set(lock_key, attempts, timeout=timeout)

def clear_login_failures(request, username):
    cache.delete(_login_lock_key(request, username))
