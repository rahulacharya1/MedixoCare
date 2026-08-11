from django.db import models
from django.utils.text import slugify
from django.utils import timezone
from datetime import timedelta
import re

class Hospital(models.Model):
    SUBSCRIPTION_STATUS_CHOICES = (
        ('TRIAL', '14-Day Free Trial'),
        ('ACTIVE', 'Active Subscription'),
        ('EXPIRED', 'Trial Expired'),
        ('CANCELLED', 'Cancelled'),
    )

    name = models.CharField(max_length=150, unique=True)
    slug = models.SlugField(unique=True, blank=True, null=True)
    subdomain = models.CharField(max_length=50, unique=True, blank=True, null=True, db_index=True)
    address = models.TextField(blank=True, null=True)
    phone = models.CharField(max_length=15, blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    logo_url = models.CharField(max_length=500, blank=True, null=True)
    accent_color = models.CharField(max_length=20, default="#0ea5e9")
    
    # 14-Day Free Trial Workflow fields
    trial_start_date = models.DateField(default=timezone.now)
    trial_end_date = models.DateField(blank=True, null=True)
    subscription_status = models.CharField(max_length=20, choices=SUBSCRIPTION_STATUS_CHOICES, default='TRIAL')
    
    is_active = models.BooleanField(default=True)

    def save(self, *args, **kwargs):
        # Auto-slugify name
        base_slug = slugify(self.name) if self.name else "hospital"
        slug_candidate = base_slug
        count = 1

        while Hospital.objects.filter(slug=slug_candidate).exclude(pk=self.pk).exists():
            slug_candidate = f"{base_slug}-{count}"
            count += 1

        self.slug = slug_candidate

        # Auto subdomain if not provided
        if not self.subdomain:
            raw_sub = re.sub(r'[^a-z0-9]', '', (self.name or 'hospital').lower())
            sub_candidate = raw_sub or 'hospital'
            sub_count = 1
            while Hospital.objects.filter(subdomain=sub_candidate).exclude(pk=self.pk).exists():
                sub_candidate = f"{raw_sub}{sub_count}"
                sub_count += 1
            self.subdomain = sub_candidate
        else:
            self.subdomain = re.sub(r'[^a-z0-9]', '', self.subdomain.lower())

        # Auto initialize trial dates
        if not self.trial_start_date:
            self.trial_start_date = timezone.now().date()
            
        if not self.trial_end_date:
            self.trial_end_date = self.trial_start_date + timedelta(days=14)

        super().save(*args, **kwargs)

    @property
    def days_remaining(self):
        if not self.trial_end_date:
            return 0
        today = timezone.now().date()
        diff = (self.trial_end_date - today).days
        return max(0, diff)

    @property
    def is_trial_expired(self):
        if self.subscription_status != 'TRIAL':
            return self.subscription_status == 'EXPIRED'
        today = timezone.now().date()
        return self.trial_end_date is not None and today > self.trial_end_date

    def __str__(self):
        return f"{self.name} ({self.subdomain})"

