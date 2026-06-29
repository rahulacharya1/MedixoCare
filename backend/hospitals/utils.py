from django.db.utils import OperationalError, ProgrammingError
from hospitals.models import Hospital

def get_current_hospital(request):
    selected_slug = request.GET.get("hospital")
    hospital_id = request.session.get("hospital_id")
    hospital = None

    try:
        if selected_slug:
            hospital = Hospital.objects.filter(slug=selected_slug, is_active=True).first()
        elif hospital_id:
            hospital = Hospital.objects.filter(id=hospital_id, is_active=True).first()

        if not hospital:
            hospital = Hospital.objects.filter(is_active=True).order_by("name").first()

        if hospital:
            request.session["hospital_id"] = hospital.id
    except (OperationalError, ProgrammingError):
        return None

    return hospital
