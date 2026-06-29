from django.test import TestCase, Client
import json
from django.urls import reverse
from django.utils import timezone
from django.contrib.auth.models import User
from datetime import date, time, timedelta
from hospitals.models import Hospital
from doctors.models import Specialist, Doctor
from appointments.models import Appointment
from appointments.forms import BookAppointmentForm, EditAppointmentForm, RescheduleForm
from django.core.exceptions import ValidationError

class AppointmentValidationTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="patient", password="Password123!")
        self.hospital = Hospital.objects.create(name="Central City Hospital", slug="central-city")
        self.specialist = Specialist.objects.create(name="Cardiology", hospital=self.hospital)
        self.doctor = Doctor.objects.create(
            name="Dr. Smith",
            hospital=self.hospital,
            specialist=self.specialist,
            experience=10,
            qualification="MD Cardiology",
            fees=800
        )
        self.tomorrow = date.today() + timedelta(days=1)

    def test_clinic_hours_validation(self):
        # Clinic hours: 9:00 AM to 5:00 PM
        form = BookAppointmentForm(data={
            'name': 'John Doe',
            'email': 'john@example.com',
            'phone': '9876543210',
            'date': self.tomorrow,
            'time': time(8, 30),
            'message': 'Checkup'
        }, doctor=self.doctor)
        self.assertFalse(form.is_valid())
        self.assertIn("The clinic is open from 9:00 AM to 5:00 PM only.", form.non_field_errors())

        # Test valid time: 10:00 AM
        form_valid = BookAppointmentForm(data={
            'name': 'John Doe',
            'email': 'john@example.com',
            'phone': '9876543210',
            'date': self.tomorrow,
            'time': time(10, 0),
            'message': 'Checkup'
        }, doctor=self.doctor)
        self.assertTrue(form_valid.is_valid())

    def test_slot_increment_validation(self):
        # Only 30-minute intervals (minute must be 00 or 30)
        form = BookAppointmentForm(data={
            'name': 'John Doe',
            'email': 'john@example.com',
            'phone': '9876543210',
            'date': self.tomorrow,
            'time': time(10, 15),
            'message': 'Checkup'
        }, doctor=self.doctor)
        self.assertFalse(form.is_valid())
        self.assertIn("Only 30-minute slots are allowed.", form.non_field_errors())

    def test_no_past_dates_allowed(self):
        yesterday = date.today() - timedelta(days=1)
        form = BookAppointmentForm(data={
            'name': 'John Doe',
            'email': 'john@example.com',
            'phone': '9876543210',
            'date': yesterday,
            'time': time(11, 0),
            'message': 'Checkup'
        }, doctor=self.doctor)
        self.assertFalse(form.is_valid())
        self.assertIn("Past dates are not allowed.", form.non_field_errors())

    def test_slot_uniqueness_checks(self):
        # Create an active appointment
        Appointment.objects.create(
            user=self.user,
            hospital=self.hospital,
            doctor=self.doctor,
            name='First Patient',
            email='first@example.com',
            phone='9876543210',
            date=self.tomorrow,
            time=time(14, 0),
            status='Pending'
        )

        # Book the exact same slot
        form = BookAppointmentForm(data={
            'name': 'Second Patient',
            'email': 'second@example.com',
            'phone': '9876543210',
            'date': self.tomorrow,
            'time': time(14, 0),
            'message': 'Checkup'
        }, doctor=self.doctor)
        self.assertFalse(form.is_valid())
        self.assertIn("This slot is already booked.", form.non_field_errors())

    def test_edit_appointment_form_validation(self):
        appt = Appointment.objects.create(
            user=self.user,
            hospital=self.hospital,
            doctor=self.doctor,
            name='First Patient',
            email='first@example.com',
            phone='9876543210',
            date=self.tomorrow,
            time=time(14, 0),
            status='Pending'
        )
        form = EditAppointmentForm(instance=appt, data={
            'date': self.tomorrow,
            'time': time(8, 0)
        })
        self.assertFalse(form.is_valid())
        self.assertIn("The clinic is open from 9:00 AM to 5:00 PM only.", form.non_field_errors())

    def test_reschedule_form_validation(self):
        appt1 = Appointment.objects.create(
            user=self.user,
            hospital=self.hospital,
            doctor=self.doctor,
            name='First Patient',
            email='first@example.com',
            phone='9876543210',
            date=self.tomorrow,
            time=time(14, 0),
            status='Pending'
        )
        appt2 = Appointment.objects.create(
            user=self.user,
            hospital=self.hospital,
            doctor=self.doctor,
            name='Second Patient',
            email='second@example.com',
            phone='9876543211',
            date=self.tomorrow,
            time=time(15, 0),
            status='Pending'
        )
        form = RescheduleForm(instance=appt2, doctor=self.doctor, data={
            'date': self.tomorrow,
            'time': time(14, 0)
        })
        self.assertFalse(form.is_valid())
        self.assertIn("This slot is already booked.", form.non_field_errors())

# --------------------------------------

from doctors.models import DoctorAvailability

class AppointmentAvailabilityValidationTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="patient_avail", password="Password123!")
        self.hospital = Hospital.objects.create(name="Central City Hospital", slug="central-city")
        self.specialist = Specialist.objects.create(name="Cardiology", hospital=self.hospital)
        self.doctor = Doctor.objects.create(
            name="Dr. Smith Avail",
            hospital=self.hospital,
            specialist=self.specialist,
            experience=10,
            qualification="MD Cardiology",
            fees=800
        )
        self.tomorrow = date.today() + timedelta(days=1)
        self.client_auth = Client()
        self.client_auth.force_login(self.user)

    def test_dynamic_slots_api_with_custom_availability(self):
        # Configure doctor availability for Monday (0): 10:00 to 11:30 (slots: 10:00, 10:30, 11:00)
        # Find tomorrow's day of week
        tomorrow_day = self.tomorrow.weekday()
        DoctorAvailability.objects.create(
            doctor=self.doctor,
            day_of_week=tomorrow_day,
            start_time=time(10, 0),
            end_time=time(11, 30),
            is_available=True
        )

        url = reverse('booked_slots') + f"?doctor_id={self.doctor.id}&date={self.tomorrow.strftime('%Y-%m-%d')}"
        response = self.client_auth.get(url)
        self.assertEqual(response.status_code, 200)
        data = json.loads(response.content.decode())
        self.assertTrue(data['success'])
        self.assertEqual(data['available_slots'], ["10:00", "10:30", "11:00"])

    def test_validation_against_custom_availability(self):
        tomorrow_day = self.tomorrow.weekday()
        # Set Doctor to be unavailable on tomorrow's day of week
        DoctorAvailability.objects.create(
            doctor=self.doctor,
            day_of_week=tomorrow_day,
            is_available=False
        )

        form = BookAppointmentForm(data={
            'name': 'John Doe',
            'email': 'john@example.com',
            'phone': '9876543210',
            'date': self.tomorrow,
            'time': time(10, 0),
            'message': 'Checkup'
        }, doctor=self.doctor)
        
        self.assertFalse(form.is_valid())
        self.assertIn("The doctor is not available on this day of the week.", form.non_field_errors())

# --------------------------------------

from django.core.files.uploadedfile import SimpleUploadedFile
from appointments.models import MedicalDocument

class AppointmentDocumentTests(TestCase):
    def setUp(self):
        self.patient_user = User.objects.create_user(username="patient_doc", password="Password123!", email="patient_doc@medixo.com")
        self.doctor_user = User.objects.create_user(username="doctor_doc", password="Password123!", email="doctor_doc@medixo.com")
        self.unrelated_user = User.objects.create_user(username="unrelated", password="Password123!")

        self.hospital = Hospital.objects.create(name="Central City Hospital", slug="central-city")
        self.specialist = Specialist.objects.create(name="Cardiology", hospital=self.hospital)
        self.doctor = Doctor.objects.create(
            name="Dr. Smith Doc",
            hospital=self.hospital,
            specialist=self.specialist,
            experience=10,
            qualification="MD Cardiology",
            fees=800,
            user=self.doctor_user
        )
        self.tomorrow = date.today() + timedelta(days=1)
        self.appointment = Appointment.objects.create(
            user=self.patient_user,
            hospital=self.hospital,
            doctor=self.doctor,
            name="Patient Doc",
            email="patient_doc@medixo.com",
            phone="9876543210",
            date=self.tomorrow,
            time=time(10, 0),
            status="Pending"
        )
        self.client_patient = Client()
        self.client_patient.force_login(self.patient_user)

        self.client_doctor = Client()
        self.client_doctor.force_login(self.doctor_user)

        self.client_unrelated = Client()
        self.client_unrelated.force_login(self.unrelated_user)

    def test_upload_document_patient(self):
        url = reverse('upload_document', kwargs={'id': self.appointment.id})
        pdf_file = SimpleUploadedFile("report.pdf", b"dummy PDF data", content_type="application/pdf")
        
        response = self.client_patient.post(url, {
            'file': pdf_file,
            'document_type': 'Lab Report',
            'name': 'My Lab Report'
        })
        self.assertEqual(response.status_code, 302)

        # Check in DB
        doc = MedicalDocument.objects.get(appointment=self.appointment)
        self.assertEqual(doc.uploaded_by, self.patient_user)
        self.assertEqual(doc.name, 'My Lab Report')
        self.assertEqual(doc.document_type, 'Lab Report')
        doc.file.delete()  # Cleanup file system

    def test_upload_document_doctor(self):
        url = reverse('upload_document', kwargs={'id': self.appointment.id})
        pdf_file = SimpleUploadedFile("prescription.pdf", b"dummy prescription data", content_type="application/pdf")
        
        response = self.client_doctor.post(url, {
            'file': pdf_file,
            'document_type': 'Prescription',
            'name': 'Rx Prescription'
        })
        self.assertEqual(response.status_code, 302)

        # Check in DB
        doc = MedicalDocument.objects.get(appointment=self.appointment)
        self.assertEqual(doc.uploaded_by, self.doctor_user)
        self.assertEqual(doc.name, 'Rx Prescription')
        self.assertEqual(doc.document_type, 'Prescription')
        doc.file.delete()  # Cleanup

    def test_upload_document_permission_denied(self):
        url = reverse('upload_document', kwargs={'id': self.appointment.id})
        pdf_file = SimpleUploadedFile("leak.pdf", b"leak data", content_type="application/pdf")
        
        response = self.client_unrelated.post(url, {
            'file': pdf_file,
            'document_type': 'Other',
            'name': 'Leaked File'
        })
        self.assertRedirects(response, reverse('home'))
        self.assertEqual(MedicalDocument.objects.count(), 0)

    def test_delete_document_by_owner(self):
        pdf_file = SimpleUploadedFile("del.pdf", b"data", content_type="application/pdf")
        doc = MedicalDocument.objects.create(
            appointment=self.appointment,
            uploaded_by=self.patient_user,
            file=pdf_file,
            document_type='Other',
            name='Delete Me'
        )

        url = reverse('delete_document', kwargs={'id': doc.id})
        response = self.client_patient.post(url)
        self.assertEqual(response.status_code, 302)
        self.assertEqual(MedicalDocument.objects.count(), 0)

    def test_delete_document_permission_denied(self):
        pdf_file = SimpleUploadedFile("nodelete.pdf", b"data", content_type="application/pdf")
        doc = MedicalDocument.objects.create(
            appointment=self.appointment,
            uploaded_by=self.patient_user,
            file=pdf_file,
            document_type='Other',
            name='Secure File'
        )

        url = reverse('delete_document', kwargs={'id': doc.id})
        response = self.client_unrelated.post(url)
        self.assertEqual(response.status_code, 302)
        self.assertEqual(MedicalDocument.objects.count(), 1)
        doc.file.delete()  # Cleanup
