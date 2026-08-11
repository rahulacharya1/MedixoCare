from django.db.utils import OperationalError, ProgrammingError
from hospitals.models import Hospital
import re

def get_current_hospital(request):
    subdomain_header = request.headers.get("X-Hospital-Subdomain") or request.META.get("HTTP_X_HOSPITAL_SUBDOMAIN")
    query_subdomain = request.GET.get("subdomain")
    query_hospital = request.GET.get("hospital")
    hospital_id = request.session.get("hospital_id")
    
    # Try parsing subdomain from Host header
    host_subdomain = None
    host = request.get_host().split(":")[0]  # strip port
    if host and not (host == "localhost" or host == "127.0.0.1" or host.replace(".", "").isdigit()):
        parts = host.split(".")
        if len(parts) >= 3:
            host_subdomain = parts[0].lower()

    hospital = None

    try:
        if subdomain_header:
            clean_sub = re.sub(r'[^a-z0-9]', '', subdomain_header.lower())
            hospital = Hospital.objects.filter(subdomain=clean_sub, is_active=True).first()

        if not hospital and query_subdomain:
            clean_sub = re.sub(r'[^a-z0-9]', '', query_subdomain.lower())
            hospital = Hospital.objects.filter(subdomain=clean_sub, is_active=True).first()

        if not hospital and host_subdomain:
            hospital = Hospital.objects.filter(subdomain=host_subdomain, is_active=True).first()

        if not hospital and query_hospital:
            hospital = Hospital.objects.filter(slug=query_hospital, is_active=True).first()
            if not hospital and query_hospital.isdigit():
                hospital = Hospital.objects.filter(id=int(query_hospital), is_active=True).first()

        if not hospital and hospital_id:
            hospital = Hospital.objects.filter(id=hospital_id, is_active=True).first()

        if not hospital:
            hospital = Hospital.objects.filter(is_active=True).order_by("name").first()

        if hospital:
            request.session["hospital_id"] = hospital.id
    except (OperationalError, ProgrammingError):
        return None

    return hospital

