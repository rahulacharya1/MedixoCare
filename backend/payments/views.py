import razorpay
import json
from django.shortcuts import get_object_or_404
from django.conf import settings
from django.http import HttpResponse

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, AllowAny

from doctors.models import Doctor
from payments.models import Payment
from appointments.models import Appointment
from users.models import Patient
from users.utils import is_patient_profile_complete

# Setup razorpay client
client = razorpay.Client(
    auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
)

# --------------------------------------

class PaymentInitiateAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        doctor_id = request.data.get("doctor_id")
        appointment_id = request.data.get("appointment_id")

        if not doctor_id:
            return Response({"detail": "Doctor ID is required."}, status=status.HTTP_400_BAD_REQUEST)

        doctor = get_object_or_404(Doctor, id=doctor_id)

        if appointment_id:
            appointment = get_object_or_404(Appointment, id=appointment_id, user=request.user)
        else:
            appointment = Appointment.objects.filter(
                doctor=doctor,
                user=request.user
            ).order_by('-created_at').first()

        fees = doctor.fees if doctor.fees else 500

        order_data = {
            "amount": int(fees) * 100,
            "currency": "INR",
            "payment_capture": 1
        }
        if appointment:
            order_data["notes"] = {"appointment_id": appointment.id}

        try:
            order = client.order.create(order_data)
            return Response({
                "success": True,
                "order_id": order["id"],
                "amount": order["amount"],
                "razorpay_key": settings.RAZORPAY_KEY_ID,
                "appointment_id": appointment.id if appointment else None
            }, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"detail": f"Razorpay order creation failed: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

# --------------------------------------

class PaymentVerifyAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        payment_id = request.data.get("razorpay_payment_id")
        order_id = request.data.get("razorpay_order_id")
        signature = request.data.get("razorpay_signature")
        doctor_id = request.data.get("doctor_id")
        appointment_id = request.data.get("appointment_id")

        if not (payment_id and order_id and signature and doctor_id):
            return Response({"detail": "Missing payment verification parameters."}, status=status.HTTP_400_BAD_REQUEST)

        # Verify Razorpay signature
        params_dict = {
            'razorpay_order_id': order_id,
            'razorpay_payment_id': payment_id,
            'razorpay_signature': signature
        }
        try:
            client.utility.verify_payment_signature(params_dict)
        except Exception:
            return Response({"detail": "Payment signature verification failed."}, status=status.HTTP_400_BAD_REQUEST)

        doctor = get_object_or_404(Doctor, id=doctor_id)

        appointment = None
        if appointment_id and appointment_id != 'None':
            appointment = Appointment.objects.filter(
                id=appointment_id,
                user=request.user
            ).first()

        if not appointment:
            appointment = Appointment.objects.filter(
                doctor=doctor,
                user=request.user
            ).order_by('-created_at').first()

        if not appointment:
            return Response({"detail": "Appointment not found"}, status=status.HTTP_404_NOT_FOUND)

        # Mark appointment as Pending
        appointment.status = "Pending"
        appointment.save()

        # Create/Get Payment Record
        payment_record, created = Payment.objects.get_or_create(
            payment_id=payment_id,
            defaults={
                'appointment': appointment,
                'order_id': order_id,
                'amount': doctor.fees if doctor.fees else 500,
                'status': 'success',
                'user': request.user
            }
        )

        patient = Patient.objects.filter(user=request.user).first()
        is_complete = is_patient_profile_complete(patient)

        return Response({
            "success": True,
            "message": "Appointment booked successfully.",
            "is_profile_complete": is_complete
        }, status=status.HTTP_200_OK)

# --------------------------------------

class PaymentWebhookAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        signature = request.headers.get('x-razorpay-signature') or request.META.get('HTTP_X_RAZORPAY_SIGNATURE', '')
        if not signature:
            return HttpResponse("Missing signature", status=400)

        # Handle DRF raw payload vs Django standard request.body
        body_bytes = request.body
        body_str = body_bytes.decode('utf-8') if isinstance(body_bytes, bytes) else body_bytes

        try:
            client.utility.verify_webhook_signature(
                body_str,
                signature,
                settings.RAZORPAY_WEBHOOK_SECRET
            )
        except Exception:
            return HttpResponse("Invalid signature", status=400)

        try:
            data = json.loads(body_str)
        except json.JSONDecodeError:
            return HttpResponse("Invalid JSON payload", status=400)

        event = data.get('event')
        payload = data.get('payload', {})

        if event in ['order.paid', 'payment.captured']:
            payment_entity = payload.get('payment', {}).get('entity', {})
            order_entity = payload.get('order', {}).get('entity', {})

            payment_id = payment_entity.get('id') if payment_entity else None
            order_id = payment_entity.get('order_id') if payment_entity else (order_entity.get('id') if order_entity else None)
            amount_paise = payment_entity.get('amount') if payment_entity else (order_entity.get('amount') if order_entity else None)
            amount = float(amount_paise) / 100 if amount_paise else None

            appointment_id = None
            if payment_entity:
                appointment_id = payment_entity.get('notes', {}).get('appointment_id')
            if not appointment_id and order_entity:
                appointment_id = order_entity.get('notes', {}).get('appointment_id')

            if not appointment_id and order_id:
                existing_payment = Payment.objects.filter(order_id=order_id).first()
                if existing_payment:
                    appointment = existing_payment.appointment
                else:
                    return HttpResponse("Appointment ID not found", status=400)
            elif appointment_id:
                appointment = Appointment.objects.filter(id=appointment_id).first()
            else:
                return HttpResponse("Appointment ID not found", status=400)

            if not appointment:
                return HttpResponse("Appointment not found", status=404)

            if appointment.status != 'Pending':
                appointment.status = 'Pending'
                appointment.save()

            payment_record, created = Payment.objects.get_or_create(
                payment_id=payment_id,
                defaults={
                    'appointment': appointment,
                    'order_id': order_id,
                    'amount': amount or appointment.doctor.fees or 500,
                    'status': 'success',
                    'user': appointment.user
                }
            )
            if not created:
                payment_record.status = 'success'
                if amount:
                    payment_record.amount = amount
                payment_record.save()

            return HttpResponse("Success", status=200)

        elif event == 'payment.failed':
            payment_entity = payload.get('payment', {}).get('entity', {})
            payment_id = payment_entity.get('id')
            order_id = payment_entity.get('order_id')
            amount_paise = payment_entity.get('amount')
            amount = float(amount_paise) / 100 if amount_paise else None

            appointment_id = payment_entity.get('notes', {}).get('appointment_id')

            if not appointment_id and order_id:
                existing_payment = Payment.objects.filter(order_id=order_id).first()
                if existing_payment:
                    appointment = existing_payment.appointment
                else:
                    return HttpResponse("Appointment ID not found", status=400)
            elif appointment_id:
                appointment = Appointment.objects.filter(id=appointment_id).first()
            else:
                return HttpResponse("Appointment ID not found", status=400)

            if appointment:
                payment_record, created = Payment.objects.get_or_create(
                    payment_id=payment_id,
                    defaults={
                        'appointment': appointment,
                        'order_id': order_id,
                        'amount': amount or appointment.doctor.fees or 500,
                        'status': 'failed',
                        'user': appointment.user
                    }
                )
                if not created:
                    payment_record.status = 'failed'
                    payment_record.save()

            return HttpResponse("Success", status=200)

        return HttpResponse("Unhandled event", status=200)
