import razorpay
import json
from django.shortcuts import render, redirect, get_object_or_404
from django.contrib import messages
from django.contrib.auth.decorators import login_required
from django.conf import settings
from django.http import HttpResponse
from django.views.decorators.csrf import csrf_exempt

from doctors.models import Doctor
from payments.models import Payment
from appointments.models import Appointment
from users.models import Patient
from users.utils import is_patient_profile_complete

# --------------------------------------

# Setup razorpay client
client = razorpay.Client(
    auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
)

# --------------------------------------

@login_required(login_url='login')
def payment(request, id):
    doctor = get_object_or_404(Doctor, id=id)
    appointment_id = request.GET.get("appointment_id") or request.POST.get("appointment_id")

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

    order = client.order.create(order_data)

    return render(request, "patient/payment.html", {
        "doctor": doctor,
        "order_id": order["id"],
        "amount": order["amount"],
        "razorpay_key": settings.RAZORPAY_KEY_ID,
        "appointment_id": appointment.id if appointment else None
    })

# --------------------------------------

@login_required(login_url='login')
def successful_payment(request):
    if request.method == "POST":
        payment_id = request.POST.get("razorpay_payment_id")
        order_id = request.POST.get("razorpay_order_id")
        signature = request.POST.get("razorpay_signature")
        doctor_id = request.POST.get("doctor_id")
        appointment_id = request.POST.get("appointment_id")

        # Verify Razorpay signature
        params_dict = {
            'razorpay_order_id': order_id,
            'razorpay_payment_id': payment_id,
            'razorpay_signature': signature
        }
        try:
            client.utility.verify_payment_signature(params_dict)
        except Exception:
            messages.error(request, "Payment signature verification failed. Please contact support.")
            return redirect("patient_dashboard")
    else:
        # GET fallback
        if request.GET.get("payment_id") or request.GET.get("order_id"):
            messages.error(request, "Direct access to success page with payment parameters is not allowed.")
            return redirect("patient_dashboard")

        doctor_id = request.GET.get("doctor_id")
        appointment_id = request.GET.get("appointment_id")
        payment_id = None
        order_id = None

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
        messages.error(request, "Appointment not found")
        return redirect("patient_dashboard")

    # Payment successful hone par appointment pending rahega.
    # Doctor dashboard se doctor khud Confirm/Complete karega.
    appointment.status = "Pending"
    appointment.save()

    if payment_id:
        Payment.objects.get_or_create(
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
    messages.success(request, "Appointment booked successfully.")
    
    if not is_patient_profile_complete(patient):
        messages.warning(request, "Please complete your profile details for faster future bookings.")
    return redirect("patient_dashboard")

# --------------------------------------

@csrf_exempt
def payment_webhook(request):
    if request.method != "POST":
        return HttpResponse("Method not allowed", status=405)

    signature = request.headers.get('x-razorpay-signature') or request.META.get('HTTP_X_RAZORPAY_SIGNATURE', '')
    if not signature:
        return HttpResponse("Missing signature", status=400)

    body_str = request.body.decode('utf-8') if isinstance(request.body, bytes) else request.body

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
