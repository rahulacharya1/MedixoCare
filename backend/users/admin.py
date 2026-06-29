from django.contrib import admin
from users.models import Patient, HospitalAdminProfile, EmailVerificationToken, PatientMedicalHistory

admin.site.register(Patient)
admin.site.register(HospitalAdminProfile)
admin.site.register(EmailVerificationToken)
admin.site.register(PatientMedicalHistory)
