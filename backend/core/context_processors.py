from django.core.cache import cache
from doctors.models import Specialist
from django.db.utils import OperationalError, ProgrammingError

def footer_data(request):
    specialists = cache.get('footer_specialists')
    if specialists is None:
        try:
            # Fetch up to 5 specialists for the footer and cache for 1 hour (3600 seconds)
            specialists = list(Specialist.objects.all()[:5])
            cache.set('footer_specialists', specialists, 3600)
        except (OperationalError, ProgrammingError):
            specialists = []
    return {
        'footer_specialists': specialists
    }
