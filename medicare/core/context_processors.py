from doctors.models import Specialist
from django.db.utils import OperationalError, ProgrammingError

def footer_data(request):
    try:
        # Fetch up to 5 specialists for the footer
        specialists = Specialist.objects.all()[:5]
    except (OperationalError, ProgrammingError):
        specialists = []
    return {
        'footer_specialists': specialists
    }
