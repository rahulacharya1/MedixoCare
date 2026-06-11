from django.shortcuts import render
from django.http import HttpResponse
from django.db.models import Q
from django.conf import settings
from django.contrib import messages
from django.core.mail import send_mail, EmailMessage
from django.db.utils import OperationalError, ProgrammingError
import os

from hospitals.utils import get_current_hospital
from hospitals.models import Hospital
from doctors.models import Specialist
from core.forms import ContactForm

def home(request):
    current_hospital = get_current_hospital(request)

    try:
        specialists_qs = Specialist.objects.all()

        if current_hospital:
            specialists_qs = specialists_qs.filter(Q(hospital=current_hospital) | Q(hospital__isnull=True))

        specialists = list(specialists_qs)
        hospitals = list(Hospital.objects.filter(is_active=True).order_by("name"))
    except (OperationalError, ProgrammingError):
        specialists = []
        hospitals = []
        current_hospital = None

    return render(request, "public/home.html", {
        "specialists": specialists,
        "hospitals": hospitals,
        "current_hospital": current_hospital,
    })

def about(request):
    from doctors.models import Doctor
    from users.models import Patient
    from hospitals.models import Hospital

    hospitals_count = Hospital.objects.filter(is_active=True).count()
    doctors_count = Doctor.objects.count()
    patients_count = Patient.objects.count()

    context = {
        "hospitals_count": hospitals_count,
        "doctors_count": doctors_count,
        "patients_count": patients_count,
    }
    return render(request, "public/about.html", context)

def contact(request):
    if request.method == "POST":
        form = ContactForm(request.POST)
        if form.is_valid():
            name = form.cleaned_data['name']
            email = form.cleaned_data['email']
            phone = form.cleaned_data.get('phone') or 'Not provided'
            message_body = form.cleaned_data['message']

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
                messages.success(request, "Message sent successfully!")
            except Exception as e:
                # Output the exact SMTP error to help diagnose issues in local testing
                messages.error(request, f"Email delivery failed: {str(e)}")
        else:
            for error in form.non_field_errors():
                messages.error(request, error)
            for field in form:
                for error in field.errors:
                    messages.error(request, error)
            
    return render(request, "public/contact.html")

def send_email_view(request):
    try:
        send_mail(
            'Hello User',
            'Welcome to my Django app',
            settings.DEFAULT_FROM_EMAIL,
            ['user@gmail.com'],
            fail_silently=False,
        )
        return HttpResponse("Email Sent ✅")
    except Exception as e:
        return HttpResponse(f"Error sending email: {str(e)}", status=500)

def send_html_email_view(request):
    try:
        email = EmailMessage(
            'Subject',
            '<h1>Hello</h1><p>This is HTML email</p>',
            settings.DEFAULT_FROM_EMAIL,
            ['user@gmail.com'],
        )
        email.content_subtype = 'html'
        email.send(fail_silently=False)
        return HttpResponse("HTML Email Sent ✅")
    except Exception as e:
        return HttpResponse(f"Error sending HTML email: {str(e)}", status=500)
