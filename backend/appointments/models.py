from django.db import models
from django.contrib.auth.models import User

class Appointment(models.Model):
    STATUS_CHOICES = (
        ("Pending", "Pending"),
        ("Confirmed", "Confirmed"),
        ("Completed", "Completed"),
        ("Cancelled", "Cancelled"),
    )

    user = models.ForeignKey(User, on_delete=models.SET_NULL, null=True, blank=True)
    hospital = models.ForeignKey('hospitals.Hospital', on_delete=models.SET_NULL, null=True, blank=True, related_name='appointments')
    doctor = models.ForeignKey('doctors.Doctor', on_delete=models.PROTECT, related_name="appointments")
    name = models.CharField("Full Name", max_length=100)
    email = models.EmailField()
    phone = models.CharField(max_length=15)
    date = models.DateField()
    time = models.TimeField()
    message = models.TextField(blank=True, null=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="Pending")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        unique_together = ("doctor", "date", "time")
        ordering = ["-date", "-time"]
        indexes = [
            models.Index(fields=['date', 'status']),
            models.Index(fields=['user', 'status']),
            models.Index(fields=['doctor', 'date']),
        ]

    def __str__(self):
        return f"{self.name} - {self.doctor.name}"

# --------------------------------------

class MedicalDocument(models.Model):
    TYPE_CHOICES = (
        ("Prescription", "Prescription"),
        ("Lab Report", "Lab Report"),
        ("Other", "Other")
    )

    appointment = models.ForeignKey(Appointment, on_delete=models.CASCADE, related_name='documents')
    uploaded_by = models.ForeignKey(User, on_delete=models.CASCADE)
    file = models.FileField(upload_to='appointment_documents/')
    document_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default='Other')
    name = models.CharField(max_length=255)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.name} ({self.document_type})"
