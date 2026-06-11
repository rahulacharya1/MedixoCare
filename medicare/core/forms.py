from django import forms
from users.utils import is_valid_indian_phone

class ContactForm(forms.Form):
    name = forms.CharField(max_length=100, required=True)
    email = forms.EmailField(required=True)
    phone = forms.CharField(max_length=15, required=False)
    message = forms.CharField(widget=forms.Textarea, required=True)

    def clean_phone(self):
        phone = self.cleaned_data.get('phone')
        if phone:
            phone = phone.strip()
            # Clean non-digit characters if any, but since the original allows "Not provided", we will allow any digits-only or fallback to empty.
            if phone and not phone.isdigit():
                raise forms.ValidationError("Phone number must contain digits only.")
        return phone
