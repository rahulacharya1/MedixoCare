import json
import razorpay
from io import BytesIO
from datetime import datetime, time, date as date_cls, timedelta
from reportlab.lib.pagesizes import A4
from reportlab.lib import colors
from reportlab.pdfgen import canvas

from django.shortcuts import get_object_or_404
from django.http import HttpResponse
from django.utils import timezone
from django.db.models import Q
from django.conf import settings
from django.urls import reverse

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.pagination import PageNumberPagination

from core.activity import log_activity
from core.notifications import (
    notify_appointment_booked,
    notify_appointment_cancelled,
)
from hospitals.utils import get_current_hospital
from doctors.models import Doctor, DoctorAvailability
from users.models import Patient
from appointments.models import Appointment, MedicalDocument
from appointments.serializers import AppointmentSerializer, MedicalDocumentSerializer
from payments.models import Payment

# Setup razorpay client
client = razorpay.Client(
    auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET)
)

class AppointmentPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = 'page_size'
    max_page_size = 50

# --------------------------------------

class BookAppointmentAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, slug):
        current_hospital = get_current_hospital(request)
        doctor_qs = Doctor.objects.filter(slug=slug)
        if current_hospital:
            doctor_qs = doctor_qs.filter(Q(hospital=current_hospital) | Q(hospital__isnull=True))
        doctor = get_object_or_404(doctor_qs)

        name = request.data.get('name', '').strip()
        email = request.data.get('email', '').strip()
        phone = request.data.get('phone', '').strip()
        date_str = request.data.get('date')
        time_str = request.data.get('time')
        message = request.data.get('message', '')

        if not (name and email and phone and date_str and time_str):
            return Response({"detail": "Missing required booking details."}, status=status.HTTP_400_BAD_REQUEST)

        try:
            selected_date = datetime.strptime(date_str, "%Y-%m-%d").date()
            selected_time = datetime.strptime(time_str, "%H:%M").time()
        except ValueError:
            return Response({"detail": "Invalid date or time format."}, status=status.HTTP_400_BAD_REQUEST)

        # Date validations
        today = timezone.localtime(timezone.now()).date()
        if selected_date < today:
            return Response({"detail": "You cannot book appointments in the past."}, status=status.HTTP_400_BAD_REQUEST)

        # Validate Slot availability against doctor schedule
        day_num = selected_date.weekday()
        avail = DoctorAvailability.objects.filter(doctor=doctor, day_of_week=day_num).first()
        is_valid_slot = False

        if avail and avail.is_available:
            start_dt = datetime.combine(selected_date, avail.start_time)
            end_dt = datetime.combine(selected_date, avail.end_time)
            temp_dt = start_dt
            while temp_dt < end_dt:
                if temp_dt.time() == selected_time:
                    is_valid_slot = True
                    break
                temp_dt += timedelta(minutes=30)
        elif not avail and day_num != 6:
            # Default Monday-Saturday (0-5) from 9:00 to 17:00
            if time(9, 0) <= selected_time < time(17, 0) and (selected_time.minute in (0, 30)):
                is_valid_slot = True

        if not is_valid_slot:
            return Response({"detail": "Doctor is not available at the selected date and time."}, status=status.HTTP_400_BAD_REQUEST)

        # Double book check
        is_booked = Appointment.objects.filter(
            doctor=doctor,
            date=selected_date,
            time=selected_time
        ).exclude(status="Cancelled").exists()

        if is_booked:
            return Response({"detail": "This time slot has already been booked. Please choose another one."}, status=status.HTTP_400_BAD_REQUEST)

        fees = doctor.fees if doctor.fees else 500
        amount_in_paise = int(fees) * 100

        # Create Appointment
        appointment = Appointment.objects.create(
            user=request.user,
            hospital=current_hospital or doctor.hospital,
            doctor=doctor,
            name=name,
            email=email,
            phone=phone,
            date=selected_date,
            time=selected_time,
            message=message,
            status="Pending"
        )

        notify_appointment_booked(appointment)

        try:
            order = client.order.create({
                "amount": amount_in_paise,
                "currency": "INR",
                "payment_capture": 1,
                "notes": {
                    "appointment_id": appointment.id
                }
            })

            return Response({
                "success": True,
                "pay_required": True,
                "order_id": order['id'],
                "amount": order['amount'],
                "razorpay_key": settings.RAZORPAY_KEY_ID,
                "appointment_id": appointment.id
            }, status=status.HTTP_201_CREATED)
        except Exception:
            # Fallback redirect url for local sandbox or payment failure
            fallback_url = f"/payment/successful?doctor_id={doctor.id}&appointment_id={appointment.id}"
            return Response({
                "success": True,
                "pay_required": False,
                "appointment_id": appointment.id,
                "redirect_url": fallback_url,
                "message": "Appointment booked. Payment gateway unavailable, so appointment is kept pending."
            }, status=status.HTTP_201_CREATED)

# --------------------------------------

class EditAppointmentAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def put(self, request, id):
        appointment = get_object_or_404(Appointment, id=id, user=request.user)
        
        date_str = request.data.get('date')
        time_str = request.data.get('time')
        name = request.data.get('name', appointment.name)
        email = request.data.get('email', appointment.email)
        phone = request.data.get('phone', appointment.phone)
        message = request.data.get('message', appointment.message)

        if date_str and time_str:
            try:
                selected_date = datetime.strptime(date_str, "%Y-%m-%d").date()
                selected_time = datetime.strptime(time_str, "%H:%M").time()
            except ValueError:
                return Response({"detail": "Invalid date or time format."}, status=status.HTTP_400_BAD_REQUEST)

            # Validations
            day_num = selected_date.weekday()
            avail = DoctorAvailability.objects.filter(doctor=appointment.doctor, day_of_week=day_num).first()
            is_valid_slot = False

            if avail and avail.is_available:
                start_dt = datetime.combine(selected_date, avail.start_time)
                end_dt = datetime.combine(selected_date, avail.end_time)
                temp_dt = start_dt
                while temp_dt < end_dt:
                    if temp_dt.time() == selected_time:
                        is_valid_slot = True
                        break
                    temp_dt += timedelta(minutes=30)
            elif not avail and day_num != 6:
                if time(9, 0) <= selected_time < time(17, 0) and (selected_time.minute in (0, 30)):
                    is_valid_slot = True

            if not is_valid_slot:
                return Response({"detail": "Doctor is not available at the selected date and time."}, status=status.HTTP_400_BAD_REQUEST)

            # Double book check
            is_booked = Appointment.objects.filter(
                doctor=appointment.doctor,
                date=selected_date,
                time=selected_time
            ).exclude(id=appointment.id).exclude(status="Cancelled").exists()

            if is_booked:
                return Response({"detail": "This slot is already booked."}, status=status.HTTP_400_BAD_REQUEST)

            appointment.date = selected_date
            appointment.time = selected_time

        appointment.name = name
        appointment.email = email
        appointment.phone = phone
        appointment.message = message
        appointment.status = "Pending"
        appointment.save()

        return Response({
            "success": True,
            "message": "Appointment updated successfully. Please make the payment to confirm your booking.",
            "appointment": AppointmentSerializer(appointment).data
        }, status=status.HTTP_200_OK)

# --------------------------------------

class GetBookedSlotsAPIView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        doctor_id = request.GET.get("doctor_id")
        date_str = request.GET.get("date")
        current_appointment_id = request.GET.get("appointment_id")

        if not doctor_id or not date_str:
            return Response({"booked_slots": [], "available_slots": []}, status=status.HTTP_200_OK)

        try:
            selected_date = datetime.strptime(date_str, "%Y-%m-%d").date()
        except ValueError:
            return Response({"detail": "Invalid date format"}, status=status.HTTP_400_BAD_REQUEST)

        doctor = get_object_or_404(Doctor, id=doctor_id)
        day_num = selected_date.weekday()

        # Query DoctorAvailability database
        avail = DoctorAvailability.objects.filter(doctor=doctor, day_of_week=day_num).first()

        if avail:
            if not avail.is_available:
                available_slots = []
            else:
                available_slots = []
                start_dt = datetime.combine(selected_date, avail.start_time)
                end_dt = datetime.combine(selected_date, avail.end_time)
                temp_dt = start_dt
                while temp_dt < end_dt:
                    available_slots.append(temp_dt.time().strftime("%H:%M"))
                    temp_dt += timedelta(minutes=30)
        else:
            if day_num == 6:
                available_slots = []
            else:
                available_slots = []
                start_dt = datetime.combine(selected_date, time(9, 0))
                end_dt = datetime.combine(selected_date, time(17, 0))
                temp_dt = start_dt
                while temp_dt < end_dt:
                    available_slots.append(temp_dt.time().strftime("%H:%M"))
                    temp_dt += timedelta(minutes=30)

        booked_qs = Appointment.objects.filter(
            doctor_id=doctor_id,
            date=selected_date
        ).exclude(status="Cancelled")

        if current_appointment_id:
            booked_qs = booked_qs.exclude(id=current_appointment_id)

        booked_slots = [a.time.strftime("%H:%M") for a in booked_qs]
        return Response({
            "success": True,
            "booked_slots": booked_slots,
            "available_slots": available_slots
        }, status=status.HTTP_200_OK)

# --------------------------------------

class CancelAppointmentAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        appointment = get_object_or_404(Appointment, id=id, user=request.user)

        if appointment.status in ("Cancelled", "Completed"):
            return Response({"detail": "This appointment cannot be cancelled."}, status=status.HTTP_400_BAD_REQUEST)

        appointment.status = "Cancelled"
        appointment.save(update_fields=['status'])
        notify_appointment_cancelled(appointment, cancelled_by="patient")
        log_activity(
            actor=request.user,
            action="appointment_cancelled",
            target_type="appointment",
            target_id=str(appointment.id),
            description="Patient cancelled appointment",
            extra_data={"doctor_id": appointment.doctor_id},
        )

        return Response({
            "success": True,
            "message": "Appointment cancelled successfully"
        }, status=status.HTTP_200_OK)

# --------------------------------------

class MyAppointmentsAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        current_hospital = get_current_hospital(request)
        appointments_list = Appointment.objects.filter(
            user=request.user
        ).order_by('-date', '-time')
        if current_hospital:
            appointments_list = appointments_list.filter(Q(hospital=current_hospital) | Q(hospital__isnull=True))

        paginator = AppointmentPagination()
        paginated_appointments = paginator.paginate_queryset(appointments_list, request)
        serializer = AppointmentSerializer(paginated_appointments, many=True, context={'request': request})
        return paginator.get_paginated_response(serializer.data)

# --------------------------------------

class DownloadAppointmentSlipAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, id):
        appointment = get_object_or_404(Appointment.objects.select_related("doctor", "hospital"), id=id, user=request.user)
        
        payment = Payment.objects.filter(appointment=appointment, status='success').order_by("-created_at").first()
        amount = payment.amount if payment else (appointment.doctor.fees or 500)

        buffer = BytesIO()
        pdf = canvas.Canvas(buffer, pagesize=A4)
        width, height = A4

        pdf.setFillColor(colors.HexColor("#f3f7fc"))
        pdf.rect(0, 0, width, height, fill=1, stroke=0)

        card_x = 28
        card_y = 34
        card_w = width - 56
        card_h = height - 68

        pdf.setFillColor(colors.white)
        pdf.roundRect(card_x, card_y, card_w, card_h, 14, fill=1, stroke=0)

        header_h = 92
        pdf.setFillColor(colors.HexColor("#165a9a"))
        pdf.roundRect(card_x, height - card_y - header_h, card_w, header_h, 14, fill=1, stroke=0)

        pdf.setFillColor(colors.white)
        pdf.setFont("Helvetica-Bold", 26)
        pdf.drawString(card_x + 18, height - card_y - 35, "MEDIXOCARE")
        pdf.setFont("Helvetica", 11)
        pdf.drawString(card_x + 18, height - card_y - 52, "Compassionate Care, Trusted Excellence")

        generated_text = timezone.localtime(timezone.now()).strftime("%d %b %Y, %I:%M %p")
        pdf.setFont("Helvetica-Bold", 10)
        pdf.drawRightString(card_x + card_w - 16, height - card_y - 30, "SLIP GENERATED")
        pdf.setFont("Helvetica-Bold", 12)
        pdf.drawRightString(card_x + card_w - 16, height - card_y - 48, generated_text)

        y = height - card_y - header_h - 34
        pdf.setFillColor(colors.HexColor("#1c2f47"))
        pdf.setFont("Helvetica-Bold", 24)
        pdf.drawCentredString(card_x + card_w / 2, y, "APPOINTMENT SLIP")

        y -= 42
        summary_h = 66
        summary_w = card_w - 28
        summary_x = card_x + 14

        pdf.setFillColor(colors.HexColor("#eef3f9"))
        pdf.roundRect(summary_x, y - summary_h, summary_w, summary_h, 8, fill=1, stroke=0)

        for i in range(1, 4):
            x = summary_x + (summary_w / 4) * i
            pdf.setStrokeColor(colors.HexColor("#d5dfec"))
            pdf.line(x, y - summary_h + 8, x, y - 8)

        status_val = (appointment.status or "Pending").strip()
        status_color = {
            "Pending": colors.HexColor("#f59e0b"),
            "Confirmed": colors.HexColor("#0ea5a8"),
            "Completed": colors.HexColor("#188a52"),
            "Cancelled": colors.HexColor("#dc2626"),
        }.get(status_val, colors.HexColor("#64748b"))

        blocks = [
            ("APPOINTMENT ID", str(appointment.id)),
            ("STATUS", status_val),
            ("DATE", appointment.date.strftime("%d %b %Y")),
            ("TIME", appointment.time.strftime("%I:%M %p")),
        ]

        for idx, (k, v) in enumerate(blocks):
            bx = summary_x + (summary_w / 4) * idx + (summary_w / 8)
            pdf.setFillColor(colors.HexColor("#35547a"))
            pdf.setFont("Helvetica-Bold", 10)
            pdf.drawCentredString(bx, y - 20, k)

            if k == "STATUS":
                pill_w = max(58, len(v) * 6.2 + 16)
                pill_x = bx - (pill_w / 2)
                pill_y = y - 46
                pdf.setFillColor(status_color)
                pdf.roundRect(pill_x, pill_y, pill_w, 18, 9, fill=1, stroke=0)
                pdf.setFillColor(colors.white)
                pdf.setFont("Helvetica-Bold", 10)
                pdf.drawCentredString(bx, pill_y + 5, v)
            else:
                pdf.setFillColor(colors.HexColor("#1c2f47"))
                pdf.setFont("Helvetica-Bold", 14)
                pdf.drawCentredString(bx, y - 43, v)

        y -= (summary_h + 20)
        card_h2 = 132
        gap = 12
        col_w = (summary_w - gap) / 2

        def draw_detail_card(x, top_y, title, rows):
            pdf.setFillColor(colors.white)
            pdf.roundRect(x, top_y - card_h2, col_w, card_h2, 8, fill=1, stroke=0)
            pdf.setStrokeColor(colors.HexColor("#d8e2ef"))
            pdf.roundRect(x, top_y - card_h2, col_w, card_h2, 8, fill=0, stroke=1)
            pdf.setFillColor(colors.HexColor("#165a9a"))
            pdf.roundRect(x, top_y - 28, col_w, 28, 8, fill=1, stroke=0)
            pdf.rect(x, top_y - 28, col_w, 14, fill=1, stroke=0)
            pdf.setFillColor(colors.white)
            pdf.setFont("Helvetica-Bold", 11)
            pdf.drawString(x + 10, top_y - 18, title)

            ry = top_y - 45
            for label, value in rows:
                pdf.setFont("Helvetica", 10)
                pdf.setFillColor(colors.HexColor("#6b7c93"))
                pdf.drawString(x + 10, ry, label)
                pdf.setFillColor(colors.HexColor("#1f3551"))
                pdf.setFont("Helvetica-Bold", 10)
                pdf.drawRightString(x + col_w - 10, ry, value[:38])
                ry -= 24

        draw_detail_card(
            summary_x,
            y,
            "PATIENT DETAILS",
            [
                ("Name", appointment.name or "N/A"),
                ("Phone", appointment.phone or "N/A"),
                ("Email", appointment.email or "N/A"),
            ],
        )

        draw_detail_card(
            summary_x + col_w + gap,
            y,
            "DOCTOR & HOSPITAL DETAILS",
            [
                ("Doctor", f"Dr. {appointment.doctor.name}" if appointment.doctor else "N/A"),
                ("Specialist", appointment.doctor.specialist.name if appointment.doctor and appointment.doctor.specialist else "N/A"),
                ("Hospital", appointment.hospital.name if appointment.hospital else "N/A"),
            ],
        )

        y -= (card_h2 + 16)
        pay_h = 95
        pdf.setFillColor(colors.HexColor("#eaf7ef"))
        pdf.roundRect(summary_x, y - pay_h, summary_w, pay_h, 8, fill=1, stroke=0)
        pdf.setStrokeColor(colors.HexColor("#c9e8d3"))
        pdf.roundRect(summary_x, y - pay_h, summary_w, pay_h, 8, fill=0, stroke=1)

        pdf.setFillColor(colors.HexColor("#1d7a48"))
        pdf.setFont("Helvetica-Bold", 12)
        pdf.drawString(summary_x + 10, y - 18, "PAYMENT DETAILS")

        inner_x = summary_x + 10
        inner_y = y - 80
        inner_w = summary_w - 20
        inner_h = 48
        pdf.setFillColor(colors.white)
        pdf.roundRect(inner_x, inner_y, inner_w, inner_h, 6, fill=1, stroke=0)
        pdf.setStrokeColor(colors.HexColor("#d7ecdf"))
        pdf.roundRect(inner_x, inner_y, inner_w, inner_h, 6, fill=0, stroke=1)

        for i in range(1, 3):
            x = inner_x + (inner_w / 3) * i
            pdf.setStrokeColor(colors.HexColor("#e4efe8"))
            pdf.line(x, inner_y + 8, x, inner_y + inner_h - 8)

        pay_cells = [
            ("Payment ID", payment.payment_id if payment else "N/A"),
            ("Order ID", payment.order_id if payment else "N/A"),
            ("Amount", f"INR {amount}"),
        ]
        for idx, (k, v) in enumerate(pay_cells):
            cx = inner_x + (inner_w / 3) * idx + 8
            pdf.setFont("Helvetica-Bold", 8)
            pdf.setFillColor(colors.HexColor("#6a7e74"))
            pdf.drawString(cx, inner_y + inner_h - 14, k.upper())
            pdf.setFont("Helvetica-Bold", 11)
            pdf.setFillColor(colors.HexColor("#1f3a2d"))
            pdf.drawString(cx, inner_y + 13, str(v)[:30])

        footer_y = card_y + 16
        pdf.setFillColor(colors.HexColor("#165a9a"))
        pdf.roundRect(summary_x, footer_y, summary_w, 24, 6, fill=1, stroke=0)
        pdf.setFillColor(colors.white)
        pdf.setFont("Helvetica-Bold", 10)
        pdf.drawCentredString(summary_x + summary_w / 2, footer_y + 8, "Please carry this slip to the hospital. For any queries, contact support.")

        pdf.showPage()
        pdf.save()
        buffer.seek(0)

        response = HttpResponse(buffer.getvalue(), content_type="application/pdf")
        response["Content-Disposition"] = f'attachment; filename="appointment-slip-{appointment.id}.pdf"'
        return response

# --------------------------------------

class UploadDocumentAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, id):
        appointment = get_object_or_404(Appointment, id=id)

        # Permission check: uploader user must be patient, doctor, or staff admin
        is_patient = appointment.user == request.user
        is_doctor = appointment.doctor.user == request.user if appointment.doctor and appointment.doctor.user else False
        is_admin = request.user.is_staff or request.user.is_superuser

        if not (is_patient or is_doctor or is_admin):
            return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)

        doc_file = request.FILES.get('file')
        doc_type = request.data.get('document_type', 'Other')
        doc_name = request.data.get('name', '').strip()

        if not doc_file:
            return Response({"detail": "Please select a file to upload."}, status=status.HTTP_400_BAD_REQUEST)

        if not doc_name:
            doc_name = doc_file.name

        doc = MedicalDocument.objects.create(
            appointment=appointment,
            uploaded_by=request.user,
            file=doc_file,
            document_type=doc_type,
            name=doc_name
        )

        return Response({
            "success": True,
            "message": "Document uploaded successfully.",
            "document": MedicalDocumentSerializer(doc, context={'request': request}).data
        }, status=status.HTTP_201_CREATED)

# --------------------------------------

class DeleteDocumentAPIView(APIView):
    permission_classes = [IsAuthenticated]

    def delete(self, request, id):
        doc = get_object_or_404(MedicalDocument, id=id)

        # Check permission: uploader or admin
        if doc.uploaded_by == request.user or request.user.is_staff or request.user.is_superuser:
            doc.file.delete()  # Delete file on storage
            doc.delete()      # Delete model instance
            return Response({
                "success": True,
                "message": "Document deleted successfully."
            }, status=status.HTTP_200_OK)
        return Response({"detail": "Permission denied."}, status=status.HTTP_403_FORBIDDEN)
