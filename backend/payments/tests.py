import json
from unittest.mock import patch
from django.test import TestCase, Client
from django.urls import reverse
from django.contrib.auth.models import User
from django.contrib.messages import get_messages
from django.utils import timezone
from datetime import date, time, timedelta

from hospitals.models import Hospital
from doctors.models import Specialist, Doctor
from appointments.models import Appointment
from payments.models import Payment
from users.models import Patient
import razorpay

class RazorpayPaymentTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="patient1", password="Password123!")
        self.patient = Patient.objects.create(
            user=self.user,
            name="Patient One",
            email="patient1@example.com",
            phone="9876543210"
        )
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
        self.appointment = Appointment.objects.create(
            user=self.user,
            hospital=self.hospital,
            doctor=self.doctor,
            name="Patient One",
            email="patient1@example.com",
            phone="9876543210",
            date=self.tomorrow,
            time=time(10, 0),
            status="Pending"
        )
        self.client_auth = Client()
        self.client_auth.force_login(self.user)

    @patch('payments.views.client.order.create')
    def test_payment_page_renders_successfully(self, mock_order_create):
        mock_order_create.return_value = {
            "id": "order_test123",
            "amount": 80000,
            "currency": "INR",
            "status": "created"
        }
        url = reverse('payment', kwargs={'id': self.doctor.id}) + f"?appointment_id={self.appointment.id}"
        response = self.client_auth.get(url)
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Checkout")
        self.assertContains(response, "order_test123")

    @patch('payments.views.client.utility.verify_payment_signature')
    def test_successful_payment_post_valid_signature(self, mock_verify_signature):
        # Mock successful verification (no exception raised)
        mock_verify_signature.return_value = True

        url = reverse('successful_payment')
        data = {
            'razorpay_payment_id': 'pay_test123',
            'razorpay_order_id': 'order_test123',
            'razorpay_signature': 'sig_test123',
            'doctor_id': self.doctor.id,
            'appointment_id': self.appointment.id
        }
        response = self.client_auth.post(url, data)
        self.assertRedirects(response, reverse('patient_dashboard'))

        # Check Payment model created
        payment_record = Payment.objects.filter(payment_id='pay_test123').first()
        self.assertIsNotNone(payment_record)
        self.assertEqual(payment_record.status, 'success')
        self.assertEqual(payment_record.order_id, 'order_test123')
        self.assertEqual(payment_record.user, self.user)

        # Check appointment status is Pending
        self.appointment.refresh_from_db()
        self.assertEqual(self.appointment.status, "Pending")

    @patch('payments.views.client.utility.verify_payment_signature')
    def test_successful_payment_post_invalid_signature(self, mock_verify_signature):
        # Mock verification failure (raise Exception)
        mock_verify_signature.side_effect = Exception("Signature verification failed")

        url = reverse('successful_payment')
        data = {
            'razorpay_payment_id': 'pay_test123',
            'razorpay_order_id': 'order_test123',
            'razorpay_signature': 'invalid_sig',
            'doctor_id': self.doctor.id,
            'appointment_id': self.appointment.id
        }
        response = self.client_auth.post(url, data)
        self.assertRedirects(response, reverse('patient_dashboard'))

        # Check Payment model NOT created
        payment_record = Payment.objects.filter(payment_id='pay_test123').first()
        self.assertIsNone(payment_record)

        # Check error message is added
        messages = list(get_messages(response.wsgi_request))
        self.assertTrue(any("Payment signature verification failed" in m.message for m in messages))

    def test_successful_payment_get_direct_access_rejected(self):
        url = reverse('successful_payment') + "?payment_id=pay_test&order_id=order_test"
        response = self.client_auth.get(url)
        self.assertRedirects(response, reverse('patient_dashboard'))

        messages = list(get_messages(response.wsgi_request))
        self.assertTrue(any("Direct access to success page with payment parameters is not allowed" in m.message for m in messages))

    def test_successful_payment_get_fallback_allowed(self):
        url = reverse('successful_payment') + f"?doctor_id={self.doctor.id}&appointment_id={self.appointment.id}"
        response = self.client_auth.get(url)
        self.assertRedirects(response, reverse('patient_dashboard'))

        self.appointment.refresh_from_db()
        self.assertEqual(self.appointment.status, "Pending")

    def test_webhook_missing_signature(self):
        url = reverse('payment_webhook')
        response = self.client.post(url, data={}, content_type="application/json")
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.content.decode(), "Missing signature")

    @patch('payments.views.client.utility.verify_webhook_signature')
    def test_webhook_invalid_signature(self, mock_verify_webhook):
        mock_verify_webhook.side_effect = Exception("Invalid signature")
        url = reverse('payment_webhook')
        headers = {'HTTP_X_RAZORPAY_SIGNATURE': 'invalid_sig'}
        response = self.client.post(url, data={}, content_type="application/json", **headers)
        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.content.decode(), "Invalid signature")

    @patch('payments.views.client.utility.verify_webhook_signature')
    def test_webhook_order_paid_event(self, mock_verify_webhook):
        mock_verify_webhook.return_value = True
        url = reverse('payment_webhook')
        headers = {'HTTP_X_RAZORPAY_SIGNATURE': 'valid_sig'}
        
        payload_data = {
            "event": "order.paid",
            "payload": {
                "payment": {
                    "entity": {
                        "id": "pay_web123",
                        "order_id": "order_web123",
                        "amount": 80000,
                        "status": "captured",
                        "notes": {
                            "appointment_id": self.appointment.id
                        }
                    }
                }
            }
        }
        
        response = self.client.post(url, data=json.dumps(payload_data), content_type="application/json", **headers)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.content.decode(), "Success")

        # Verify Payment model is created/updated
        payment_record = Payment.objects.filter(payment_id="pay_web123").first()
        self.assertIsNotNone(payment_record)
        self.assertEqual(payment_record.status, "success")
        self.assertEqual(payment_record.amount, 800.0)
        self.assertEqual(payment_record.appointment, self.appointment)

    @patch('payments.views.client.utility.verify_webhook_signature')
    def test_webhook_payment_failed_event(self, mock_verify_webhook):
        mock_verify_webhook.return_value = True
        url = reverse('payment_webhook')
        headers = {'HTTP_X_RAZORPAY_SIGNATURE': 'valid_sig'}
        
        payload_data = {
            "event": "payment.failed",
            "payload": {
                "payment": {
                    "entity": {
                        "id": "pay_fail123",
                        "order_id": "order_fail123",
                        "amount": 80000,
                        "status": "failed",
                        "notes": {
                            "appointment_id": self.appointment.id
                        }
                    }
                }
            }
        }
        
        response = self.client.post(url, data=json.dumps(payload_data), content_type="application/json", **headers)
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.content.decode(), "Success")

        # Verify Payment model is created/updated with failed status
        payment_record = Payment.objects.filter(payment_id="pay_fail123").first()
        self.assertIsNotNone(payment_record)
        self.assertEqual(payment_record.status, "failed")

