import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
django.setup()

from django.contrib.auth.models import User
from hospitals.models import Hospital
from users.models import HospitalAdminProfile, StaffProfile, Patient
from doctors.models import Doctor, Specialist
from django.utils import timezone
from datetime import timedelta

def seed():
    print("Seeding hospitals and subdomains...")
    
    # 1. Apollo Hospital
    apollo, created = Hospital.objects.get_or_create(
        name="Apollo Super Speciality Hospital",
        defaults={
            "subdomain": "apollo",
            "address": "123 Healthcare Ave, Metro City",
            "phone": "+1 800 555 0199",
            "email": "contact@apollo.medixocare.in",
            "accent_color": "#0ea5e9",
            "trial_start_date": timezone.now().date(),
            "trial_end_date": timezone.now().date() + timedelta(days=14),
            "subscription_status": "TRIAL",
            "is_active": True,
        }
    )
    if not created:
        apollo.subdomain = "apollo"
        apollo.save()

    # 2. City Clinic
    city_clinic, _ = Hospital.objects.get_or_create(
        name="City Care Clinic & Diagnostics",
        defaults={
            "subdomain": "cityclinic",
            "address": "45 Central Park West, Downtown",
            "phone": "+1 800 555 0200",
            "email": "info@cityclinic.medixocare.in",
            "accent_color": "#10b981",
            "trial_start_date": timezone.now().date() - timedelta(days=2),
            "trial_end_date": timezone.now().date() + timedelta(days=12),
            "subscription_status": "TRIAL",
            "is_active": True,
        }
    )

    # 3. Metro Healthcare
    metro, _ = Hospital.objects.get_or_create(
        name="Metro Care General Hospital",
        defaults={
            "subdomain": "metrocare",
            "address": "789 Boulevard East, Westside",
            "phone": "+1 800 555 0300",
            "email": "support@metrocare.medixocare.in",
            "accent_color": "#6366f1",
            "trial_start_date": timezone.now().date() - timedelta(days=5),
            "trial_end_date": timezone.now().date() + timedelta(days=9),
            "subscription_status": "TRIAL",
            "is_active": True,
        }
    )

    print("Seeding Superadmin...")
    su, su_created = User.objects.get_or_create(
        username="superuser",
        defaults={
            "email": "superadmin@medixocare.in",
            "is_staff": True,
            "is_superuser": True
        }
    )
    su.set_password("admin123")
    su.is_staff = True
    su.is_superuser = True
    su.save()

    print("Seeding Hospital Admin...")
    admin_u, _ = User.objects.get_or_create(
        username="admin",
        defaults={"email": "admin@apollo.medixocare.in", "first_name": "Apollo Admin"}
    )
    admin_u.set_password("admin123")
    admin_u.is_staff = True
    admin_u.save()
    HospitalAdminProfile.objects.get_or_create(user=admin_u, defaults={"hospital": apollo, "is_active": True})

    print("Seeding Doctor...")
    doc_u, _ = User.objects.get_or_create(
        username="dr_smith",
        defaults={"email": "drsmith@apollo.medixocare.in", "first_name": "Dr. Sarah Smith"}
    )
    doc_u.set_password("doctor123")
    doc_u.is_staff = True
    doc_u.save()

    specialist, _ = Specialist.objects.get_or_create(name="Cardiology", hospital=apollo)
    Doctor.objects.get_or_create(
        user=doc_u,
        defaults={
            "name": "Dr. Sarah Smith",
            "hospital": apollo,
            "specialist": specialist,
            "experience": 12,
            "qualification": "MD - Cardiology, FACC",
            "fees": 120,
            "availability": "Mon-Fri 09:00 - 17:00",
            "about": "Senior Cardiologist with 12+ years of experience in cardiovascular interventions."
        }
    )

    print("Seeding Patient...")
    patient_u, _ = User.objects.get_or_create(
        username="patient_john",
        defaults={"email": "john.doe@example.com", "first_name": "John Doe"}
    )
    patient_u.set_password("patient123")
    patient_u.save()
    Patient.objects.get_or_create(
        user=patient_u,
        defaults={
            "hospital": apollo,
            "name": "John Doe",
            "email": "john.doe@example.com",
            "phone": "+1 555 0144",
            "gender": "Male",
            "age": 34
        }
    )

    print("Seeding Nurse...")
    nurse_u, _ = User.objects.get_or_create(
        username="nurse_sarah",
        defaults={"email": "nurse.sarah@apollo.medixocare.in", "first_name": "Nurse Sarah Jenkins"}
    )
    nurse_u.set_password("nurse123")
    nurse_u.is_staff = True
    nurse_u.save()
    StaffProfile.objects.get_or_create(user=nurse_u, defaults={"hospital": apollo, "role": "NURSE", "is_active": True})

    print("Seeding Pharmacist...")
    pharma_u, _ = User.objects.get_or_create(
        username="pharma_mike",
        defaults={"email": "pharma.mike@apollo.medixocare.in", "first_name": "Pharmacist Mike Ross"}
    )
    pharma_u.set_password("pharma123")
    pharma_u.is_staff = True
    pharma_u.save()
    StaffProfile.objects.get_or_create(user=pharma_u, defaults={"hospital": apollo, "role": "PHARMACIST", "is_active": True})

    print("Seeding Accountant...")
    billing_u, _ = User.objects.get_or_create(
        username="billing_alex",
        defaults={"email": "billing.alex@apollo.medixocare.in", "first_name": "Accountant Alex Vance"}
    )
    billing_u.set_password("billing123")
    billing_u.is_staff = True
    billing_u.save()
    StaffProfile.objects.get_or_create(user=billing_u, defaults={"hospital": apollo, "role": "ACCOUNTANT", "is_active": True})

    print("Demo accounts and subdomains successfully seeded!")

if __name__ == "__main__":
    seed()
