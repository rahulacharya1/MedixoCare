import os
from django.conf import settings
from django.core.mail import send_mail
from django.db.utils import OperationalError, ProgrammingError
from django.http import HttpResponse

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny

from hospitals.utils import get_current_hospital
from hospitals.models import Hospital
from doctors.models import Specialist, Doctor
from doctors.serializers import SpecialistSerializer
from users.models import Patient

# --------------------------------------

class HomeAPIView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        current_hospital = get_current_hospital(request)

        try:
            specialists_qs = Specialist.objects.all()
            if current_hospital:
                specialists_qs = specialists_qs.filter(Q(hospital=current_hospital) | Q(hospital__isnull=True))

            specialists = SpecialistSerializer(specialists_qs, many=True).data
            hospitals = [{"id": h.id, "name": h.name, "city": h.city} for h in Hospital.objects.filter(is_active=True).order_by("name")]
        except (OperationalError, ProgrammingError):
            specialists = []
            hospitals = []
            current_hospital = None

        return Response({
            "specialists": specialists,
            "hospitals": hospitals,
            "current_hospital": {"id": current_hospital.id, "name": current_hospital.name} if current_hospital else None
        }, status=status.HTTP_200_OK)

# --------------------------------------

class AboutAPIView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        hospitals_count = Hospital.objects.filter(is_active=True).count()
        doctors_count = Doctor.objects.count()
        patients_count = Patient.objects.count()

        return Response({
            "hospitals_count": hospitals_count,
            "doctors_count": doctors_count,
            "patients_count": patients_count,
        }, status=status.HTTP_200_OK)

# --------------------------------------

class ContactAPIView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        name = request.data.get('name', '').strip()
        email = request.data.get('email', '').strip()
        phone = request.data.get('phone', '').strip() or 'Not provided'
        message_body = request.data.get('message', '').strip()

        if not (name and email and message_body):
            return Response({"detail": "Name, email, and message are required."}, status=status.HTTP_400_BAD_REQUEST)

        subject = f"New Contact Message from {name}"
        body = (
            f"You received a new message from the contact form on MedixoCare website:\n\n"
            f"Name: {name}\n"
            f"Email: {email}\n"
            f"Phone: {phone}\n\n"
            f"Message:\n{message_body}"
        )

        try:
            recipient = os.getenv("CONTACT_RECIPIENT_EMAIL", "support.medixocare@gmail.com")
            send_mail(
                subject=subject,
                message=body,
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[recipient],
                fail_silently=False,
            )
            return Response({"success": True, "message": "Message sent successfully!"}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"detail": f"Email delivery failed: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

# --------------------------------------

class RobotsTxtAPIView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        lines = [
            "User-agent: *",
            "Disallow: /superadmin/",
            "Disallow: /admin/",
            "Disallow: /dashboard/",
            "Sitemap: http://127.0.0.1:8000/sitemap.xml",
        ]
        return HttpResponse("\n".join(lines), content_type="text/plain")
