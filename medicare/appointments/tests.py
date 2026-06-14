from django.test import TestCase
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
