from django.db import models
from django.contrib.auth.models import User
import uuid
from datetime import timedelta
from django.utils import timezone

def default_email_token_expiry():
    return timezone.now() + timedelta(hours=24)

class Patient(models.Model):
    GENDER_CHOICES = (
        ("Male", "Male"),
        ("Female", "Female"),
        ("Other", "Other"),
    )

    user = models.OneToOneField(User, on_delete=models.CASCADE)
    hospital = models.ForeignKey('hospitals.Hospital', on_delete=models.SET_NULL, null=True, blank=True, related_name='patients')
    name = models.CharField(max_length=100)
    email = models.EmailField(db_index=True)
    address = models.TextField(blank=True, null=True)
    phone = models.CharField(max_length=15, blank=True, null=True, db_index=True)
    age = models.PositiveIntegerField(blank=True, null=True)
    date_of_birth = models.DateField(blank=True, null=True)
    gender = models.CharField(max_length=10, choices=GENDER_CHOICES, blank=True, null=True)
    profile_pic = models.ImageField(upload_to='patients/', blank=True, null=True)

    def __str__(self):
        return self.user.username

class HospitalAdminProfile(models.Model):
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='hospital_admin_profile')
    hospital = models.ForeignKey('hospitals.Hospital', on_delete=models.CASCADE, related_name='admin_profiles')
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.user.username} - {self.hospital.name}"

class StaffProfile(models.Model):
    STAFF_ROLE_CHOICES = (
        ('HOSPITAL_ADMIN', 'Hospital Admin'),
        ('NURSE', 'Nurse'),
        ('PHARMACIST', 'Pharmacist'),
        ('ACCOUNTANT', 'Accountant'),
    )
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='staff_profile')
    hospital = models.ForeignKey('hospitals.Hospital', on_delete=models.CASCADE, related_name='staff_profiles')
    role = models.CharField(max_length=20, choices=STAFF_ROLE_CHOICES, default='HOSPITAL_ADMIN')
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.user.username} ({self.role}) - {self.hospital.name}"


class EmailVerificationToken(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='email_tokens')
    token = models.CharField(max_length=64, unique=True, default=uuid.uuid4)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(default=default_email_token_expiry)
    used_at = models.DateTimeField(blank=True, null=True)

    def __str__(self):
        return f"{self.user.username} - {self.token}"

# --------------------------------------

class PatientMedicalHistory(models.Model):
    BLOOD_GROUP_CHOICES = (
        ("A+", "A+"),
        ("A-", "A-"),
        ("B+", "B+"),
        ("B-", "B-"),
        ("AB+", "AB+"),
        ("AB-", "AB-"),
        ("O+", "O+"),
        ("O-", "O-"),
    )

    patient = models.OneToOneField(Patient, on_delete=models.CASCADE, related_name='medical_history')
    blood_group = models.CharField(max_length=5, choices=BLOOD_GROUP_CHOICES, blank=True, null=True)
    allergies = models.TextField(blank=True, null=True, help_text="List any known allergies.")
    medical_conditions = models.TextField(blank=True, null=True, help_text="List chronic or active medical conditions.")
    past_surgeries = models.TextField(blank=True, null=True, help_text="List any past surgeries.")
    current_medications = models.TextField(blank=True, null=True, help_text="List currently prescribed medications.")
    family_history = models.TextField(blank=True, null=True, help_text="Detail any relevant family medical history.")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"Medical History - {self.patient.name}"
