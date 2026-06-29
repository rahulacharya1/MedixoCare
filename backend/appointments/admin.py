from django.contrib import admin
from appointments.models import Appointment, MedicalDocument

admin.site.register(Appointment)
admin.site.register(MedicalDocument)
