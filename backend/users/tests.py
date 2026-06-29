from django.test import TestCase, override_settings
from django.urls import reverse
from django.contrib.auth.models import User
from django.core import mail
from users.models import Patient
from django.contrib.messages import get_messages
import time

@override_settings(
    CELERY_TASK_ALWAYS_EAGER=True,
    CELERY_TASK_EAGER_PROPAGATES=True,
    AXES_ENABLED=True,
    AXES_FAILURE_LIMIT=3,
)
class UsersAuthTests(TestCase):
    def setUp(self):
        self.username = "teststaff"
        self.password = "Secr3tP@ssw0rd!"
        self.staff_user = User.objects.create_user(
            username=self.username,
            password=self.password,
            email="staff@medixocare.com",
            is_staff=True
        )

    def test_patient_registration_sends_otp(self):
        response = self.client.post(reverse('register'), {'email': 'patient@example.com'})
        self.assertEqual(response.status_code, 302)
        self.assertRedirects(response, reverse('verify_otp'))
        
        # Verify OTP is stored in session
        session = self.client.session
        self.assertEqual(session.get('otp_email'), 'patient@example.com')
        self.assertTrue('otp_code' in session)
        
        # Verify email was dispatched synchronously via eager Celery execution
        self.assertEqual(len(mail.outbox), 1)
        self.assertIn("Your MedixoCare OTP Code", mail.outbox[0].subject)

    def test_verify_otp_incorrect(self):
        # Setup session variables
        session = self.client.session
        session['otp_email'] = 'patient@example.com'
        session['otp_code'] = '123456'
        session['otp_expiry'] = time.time() + 600
        session.save()
        
        response = self.client.post(reverse('verify_otp'), {'otp': '000000'})
        self.assertEqual(response.status_code, 302)
        self.assertRedirects(response, reverse('verify_otp'))
        
        # Verify message alerts
        messages = [m.message for m in get_messages(response.wsgi_request)]
        self.assertIn("Invalid OTP.", messages)

    def test_verify_otp_success_creates_patient(self):
        session = self.client.session
        session['otp_email'] = 'newpatient@example.com'
        session['otp_code'] = '999999'
        session['otp_expiry'] = time.time() + 600
        session.save()

        response = self.client.post(reverse('verify_otp'), {'otp': '999999'})
        self.assertEqual(response.status_code, 302)
        self.assertRedirects(response, reverse('patient_dashboard'))

        # Check User and Patient records are created
        user_exists = User.objects.filter(email='newpatient@example.com').exists()
        self.assertTrue(user_exists)
        patient_exists = Patient.objects.filter(email='newpatient@example.com').exists()
        self.assertTrue(patient_exists)

    def test_username_password_login_failed_attempts_lockout(self):
        # Perform incorrect login attempts to trigger django-axes lockout
        login_url = reverse('login')
        for _ in range(2):
            response = self.client.post(login_url, {
                'username': self.username,
                'password': 'wrongpassword'
            })
            self.assertEqual(response.status_code, 302)

        # The 3rd attempt should result in a lockout (HTTP 429 Too Many Requests)
        response = self.client.post(login_url, {
            'username': self.username,
            'password': 'wrongpassword'
        })
        self.assertEqual(response.status_code, 429)

    @override_settings(AUTHENTICATION_BACKENDS=['django.contrib.auth.backends.ModelBackend'])
    def test_logout_view(self):
        # Use backend override for test client authenticate
        self.client.login(username=self.username, password=self.password)
        response = self.client.get(reverse('logout'))
        self.assertEqual(response.status_code, 302)
        self.assertRedirects(response, '/')

    @override_settings(AUTHENTICATION_BACKENDS=['django.contrib.auth.backends.ModelBackend'])
    def test_patient_profile_update(self):
        patient_user = User.objects.create_user(username="patient2", password="Password123!", email="patient2@medixo.com")
        patient = Patient.objects.create(user=patient_user, name="Patient Two", email="patient2@medixo.com")
        self.client.login(username="patient2", password="Password123!")

        profile_url = reverse('patient_profile')
        response = self.client.post(profile_url, {
            'full_name': 'Updated Patient Two',
            'email': 'patient2@medixo.com',
            'phone': '9876543210',
            'age': 30,
            'gender': 'Male'
        })
        self.assertEqual(response.status_code, 302)
        
        patient.refresh_from_db()
        self.assertEqual(patient.name, 'Updated Patient Two')
        self.assertEqual(patient.phone, '9876543210')
        self.assertEqual(patient.age, 30)

# --------------------------------------

from users.models import PatientMedicalHistory
from django.db import IntegrityError

class PatientMedicalHistoryTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="patient_med", password="Password123!", email="patient_med@medixo.com")
        self.patient = Patient.objects.create(
            user=self.user,
            name="Med History Patient",
            email="patient_med@medixo.com"
        )

    def test_medical_history_creation(self):
        medical_history = PatientMedicalHistory.objects.create(
            patient=self.patient,
            blood_group="O+",
            allergies="Penicillin",
            medical_conditions="Asthma",
            past_surgeries="Appendectomy",
            current_medications="Albuterol inhaler",
            family_history="Father has high blood pressure"
        )

        self.assertEqual(medical_history.patient, self.patient)
        self.assertEqual(medical_history.blood_group, "O+")
        self.assertEqual(medical_history.allergies, "Penicillin")
        self.assertEqual(medical_history.medical_conditions, "Asthma")
        self.assertEqual(medical_history.past_surgeries, "Appendectomy")
        self.assertEqual(medical_history.current_medications, "Albuterol inhaler")
        self.assertEqual(medical_history.family_history, "Father has high blood pressure")
        self.assertEqual(str(medical_history), "Medical History - Med History Patient")

    def test_one_to_one_constraint(self):
        PatientMedicalHistory.objects.create(
            patient=self.patient,
            blood_group="A+"
        )
        # Attempt to create a second medical history for the same patient
        with self.assertRaises(IntegrityError):
            PatientMedicalHistory.objects.create(
                patient=self.patient,
                blood_group="B-"
            )
