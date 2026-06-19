from django.test import TestCase, override_settings
from django.urls import reverse
from django.contrib.auth.models import User
from hospitals.models import Hospital
from doctors.models import Specialist, Doctor, DoctorReview
from appointments.models import Appointment
from datetime import date, time

@override_settings(AUTHENTICATION_BACKENDS=['django.contrib.auth.backends.ModelBackend'])
class DoctorModelAndSearchTests(TestCase):
    def setUp(self):
        self.hospital_a = Hospital.objects.create(name="City Hospital A", slug="city-a")
        self.hospital_b = Hospital.objects.create(name="Metro Hospital B", slug="metro-b")
        
        self.spec_cardio = Specialist.objects.create(name="Cardiology", hospital=self.hospital_a)
        self.spec_neuro = Specialist.objects.create(name="Neurology", hospital=self.hospital_b)

        self.doc_1 = Doctor.objects.create(
            name="Dr. John Cardio",
            hospital=self.hospital_a,
            specialist=self.spec_cardio,
            experience=8,
            qualification="MD Cardiology",
            fees=500
        )
        self.doc_2 = Doctor.objects.create(
            name="Dr. Jane Neuro",
            hospital=self.hospital_b,
            specialist=self.spec_neuro,
            experience=15,
            qualification="MD Neurology",
            fees=700
        )
        self.patient_user = User.objects.create_user(username="patient1", password="Password123!", email="patient1@medixo.com")

    def test_doctor_slug_generation_unique(self):
        # Create a doctor with the same name as doc_1 and verify slug is unique
        doc_duplicate = Doctor.objects.create(
            name="Dr. John Cardio",
            hospital=self.hospital_a,
            specialist=self.spec_cardio,
            experience=5,
            qualification="MBBS",
            fees=300
        )
        self.assertNotEqual(self.doc_1.slug, doc_duplicate.slug)
        self.assertTrue(doc_duplicate.slug.startswith("dr-john-cardio"))

    def test_doctor_search_view_query(self):
        # Search by query "Cardio"
        response = self.client.get(reverse('doctor_search'), {'q': 'Cardio'})
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Dr. John Cardio")
        self.assertNotContains(response, "Dr. Jane Neuro")

    def test_doctor_search_view_specialty_filter(self):
        # Filter by Cardiology
        response = self.client.get(reverse('doctor_search'), {'specialist': self.spec_cardio.id})
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Dr. John Cardio")
        self.assertNotContains(response, "Dr. Jane Neuro")

    def test_doctor_reviews_submission_and_average_rating(self):
        # Patient is allowed to review only if they had a completed appointment with this doctor
        # Check that they cannot review initially
        self.client.login(username="patient1", password="Password123!")
        profile_url = reverse('doctor_profile', kwargs={'slug': self.doc_1.slug})
        
        response = self.client.get(profile_url)
        self.assertEqual(response.context['can_review'], False)

        # Create a completed appointment for this patient with doc_1
        Appointment.objects.create(
            user=self.patient_user,
            hospital=self.hospital_a,
            doctor=self.doc_1,
            name="Patient One",
            email="patient1@medixo.com",
            phone="9876543210",
            date=date.today(),
            time=time(10, 0),
            status="Completed"
        )

        # Verify patient is now eligible to review
        response = self.client.get(profile_url)
        self.assertEqual(response.context['can_review'], True)

        # Post a review
        post_response = self.client.post(profile_url, {
            'rating': 5,
            'review_text': 'Excellent consultation!'
        })
        self.assertEqual(post_response.status_code, 302) # redirect on success

        # Verify review is created and average rating updated
        review = DoctorReview.objects.get(doctor=self.doc_1, user=self.patient_user)
        self.assertEqual(review.rating, 5)
        self.assertEqual(review.review_text, 'Excellent consultation!')

        response_new = self.client.get(profile_url)
        self.assertEqual(response_new.context['avg_rating'], 5.0)
        self.assertContains(response_new, "Excellent consultation!")

# --------------------------------------

from doctors.models import DoctorAvailability
from django.db import IntegrityError

class DoctorAvailabilityTests(TestCase):
    def setUp(self):
        self.hospital = Hospital.objects.create(name="City Hospital A", slug="city-a")
        self.specialist = Specialist.objects.create(name="Cardiology", hospital=self.hospital)
        self.doctor_user = User.objects.create_user(username="doctor_user", password="Password123!", email="doctor@medixo.com")
        self.doctor = Doctor.objects.create(
            name="Dr. Smith",
            hospital=self.hospital,
            specialist=self.specialist,
            experience=10,
            qualification="MD Cardiology",
            fees=800,
            user=self.doctor_user
        )
        self.client.force_login(self.doctor_user)

    def test_availability_model_creation(self):
        avail = DoctorAvailability.objects.create(
            doctor=self.doctor,
            day_of_week=0,
            start_time=time(10, 0),
            end_time=time(14, 0),
            is_available=True
        )
        self.assertEqual(avail.doctor, self.doctor)
        self.assertEqual(avail.day_of_week, 0)
        self.assertEqual(avail.start_time, time(10, 0))
        self.assertEqual(avail.end_time, time(14, 0))
        self.assertTrue(avail.is_available)
        self.assertIn("Dr. Smith - Monday (10:00 - 14:00): Available", str(avail))

    def test_availability_uniqueness_constraint(self):
        DoctorAvailability.objects.create(
            doctor=self.doctor,
            day_of_week=1,
            start_time=time(9, 0),
            end_time=time(17, 0)
        )
        with self.assertRaises(IntegrityError):
            DoctorAvailability.objects.create(
                doctor=self.doctor,
                day_of_week=1,
                start_time=time(10, 0),
                end_time=time(16, 0)
            )

    def test_get_availability_page(self):
        url = reverse('doctor_availability')
        response = self.client.get(url)
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Availability Calendar")
        self.assertContains(response, "Monday")

    def test_post_availability_page_saves(self):
        url = reverse('doctor_availability')
        data = {
            'is_available_0': 'on',
            'start_time_0': '10:00',
            'end_time_0': '14:00',
            'is_available_1': 'off',  # Tuesday unavailable
            'start_time_1': '09:00',
            'end_time_1': '17:00',
        }
        # Add values for all 7 days to pass loop
        for day in range(2, 7):
            data[f'is_available_{day}'] = 'on'
            data[f'start_time_{day}'] = '09:00'
            data[f'end_time_{day}'] = '17:00'

        response = self.client.post(url, data)
        self.assertRedirects(response, url)

        # Check in DB
        mon_avail = DoctorAvailability.objects.get(doctor=self.doctor, day_of_week=0)
        self.assertTrue(mon_avail.is_available)
        self.assertEqual(mon_avail.start_time, time(10, 0))
        self.assertEqual(mon_avail.end_time, time(14, 0))

        tue_avail = DoctorAvailability.objects.get(doctor=self.doctor, day_of_week=1)
        self.assertFalse(tue_avail.is_available)
