from django.contrib import admin
from doctors.models import Specialist, Doctor, DoctorAvailability

admin.site.register(Specialist)
admin.site.register(Doctor)
admin.site.register(DoctorAvailability)
