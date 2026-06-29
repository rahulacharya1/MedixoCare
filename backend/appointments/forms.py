from django import forms
from django.utils import timezone
from datetime import time
from appointments.models import Appointment
from users.utils import is_valid_indian_phone

def validate_slot(doctor, selected_date, selected_time, exclude_id=None):
    # 1. Day & hours check based on DoctorAvailability calendar
    from doctors.models import DoctorAvailability
    day_num = selected_date.weekday()
    
    avail = DoctorAvailability.objects.filter(doctor=doctor, day_of_week=day_num).first()
    
    if avail:
        if not avail.is_available:
            raise forms.ValidationError("The doctor is not available on this day of the week.")
        start_limit = avail.start_time
        end_limit = avail.end_time
        if not (start_limit <= selected_time < end_limit):
            raise forms.ValidationError(
                f"The doctor is only available from {start_limit.strftime('%I:%M %p')} to {end_limit.strftime('%I:%M %p')} on this day."
            )
    else:
        # Fallback default: Monday-Saturday (0-5) open 9:00 AM to 5:00 PM. Sunday (6) closed.
        if day_num == 6:
            raise forms.ValidationError("The clinic is closed on Sundays.")
        start_limit = time(9, 0)
        end_limit = time(17, 0)
        if not (start_limit <= selected_time < end_limit):
            raise forms.ValidationError("The clinic is open from 9:00 AM to 5:00 PM only.")

    # 2. Only 30-minute slots
    if selected_time.minute not in [0, 30]:
        raise forms.ValidationError("Only 30-minute slots are allowed.")

    # 3. No past dates/times
    now_local = timezone.localtime(timezone.now())
    current_date = now_local.date()
    current_time = now_local.time()

    if selected_date < current_date:
        raise forms.ValidationError("Past dates are not allowed.")

    if selected_date == current_date and selected_time <= current_time:
        raise forms.ValidationError("Past times are not allowed.")

    # 4. Slot availability check
    qs = Appointment.objects.filter(
        doctor=doctor,
        date=selected_date,
        time=selected_time
    ).exclude(status="Cancelled")
    if exclude_id:
        qs = qs.exclude(id=exclude_id)
    if qs.exists():
        raise forms.ValidationError("This slot is already booked.")

class BookAppointmentForm(forms.ModelForm):
    class Meta:
        model = Appointment
        fields = ['name', 'email', 'phone', 'date', 'time', 'message']

    def __init__(self, *args, doctor=None, **kwargs):
        self.doctor = doctor
        super().__init__(*args, **kwargs)

    def clean_phone(self):
        phone = self.cleaned_data.get('phone')
        if phone:
            phone = phone.strip()
            if not is_valid_indian_phone(phone):
                raise forms.ValidationError("Phone number must be exactly 10 digits.")
        return phone

    def clean(self):
        cleaned_data = super().clean()
        selected_date = cleaned_data.get('date')
        selected_time = cleaned_data.get('time')

        if selected_date and selected_time and self.doctor:
            try:
                validate_slot(self.doctor, selected_date, selected_time)
            except forms.ValidationError as e:
                raise forms.ValidationError(e.message)
        return cleaned_data

class EditAppointmentForm(forms.ModelForm):
    class Meta:
        model = Appointment
        fields = ['date', 'time']

    def clean(self):
        cleaned_data = super().clean()
        selected_date = cleaned_data.get('date')
        selected_time = cleaned_data.get('time')

        if selected_date and selected_time and self.instance:
            try:
                validate_slot(self.instance.doctor, selected_date, selected_time, exclude_id=self.instance.id)
            except forms.ValidationError as e:
                raise forms.ValidationError(e.message)
        return cleaned_data

class RescheduleForm(forms.ModelForm):
    class Meta:
        model = Appointment
        fields = ['date', 'time']

    def __init__(self, *args, doctor=None, **kwargs):
        self.doctor = doctor
        super().__init__(*args, **kwargs)

    def clean(self):
        cleaned_data = super().clean()
        selected_date = cleaned_data.get('date')
        selected_time = cleaned_data.get('time')

        doctor = self.doctor or (self.instance.doctor if self.instance else None)

        if selected_date and selected_time and doctor:
            exclude_id = self.instance.id if self.instance and self.instance.pk else None
            try:
                validate_slot(doctor, selected_date, selected_time, exclude_id=exclude_id)
            except forms.ValidationError as e:
                raise forms.ValidationError(e.message)
        return cleaned_data
