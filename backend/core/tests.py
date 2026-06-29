from django.test import TestCase, override_settings
from django.urls import reverse
from django.contrib.auth.models import User
from django.core import mail
from core.models import ActivityLog
from core.activity import log_activity
from core.tasks import send_email_notification_task, send_sms_notification_task
from hospitals.models import Hospital
from doctors.models import Specialist
from django.core.cache import cache

@override_settings(CELERY_TASK_ALWAYS_EAGER=True)
class CoreTests(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(username="testuser", password="Password123!")

    def test_robots_txt(self):
        response = self.client.get('/robots.txt')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response['Content-Type'], 'text/plain')
        self.assertIn(b"User-agent: *", response.content)

    def test_sitemap_xml(self):
        response = self.client.get('/sitemap.xml')
        self.assertEqual(response.status_code, 200)
        self.assertIn(b"<loc>", response.content)

    def test_log_activity_helper(self):
        log_activity(
            actor=self.user,
            action="profile_viewed",
            target_type="user",
            target_id=str(self.user.id),
            description="User viewed their own profile"
        )
        log = ActivityLog.objects.filter(actor=self.user, action="profile_viewed").first()
        self.assertIsNotNone(log)
        self.assertEqual(log.target_type, "user")
        self.assertEqual(log.description, "User viewed their own profile")

    def test_email_task_asynchronously(self):
        result = send_email_notification_task.delay(
            subject="Celery test subject",
            message="Celery test message",
            recipient_list=["celery@test.com"]
        )
        self.assertTrue(result.successful())
        self.assertEqual(len(mail.outbox), 1)
        self.assertEqual(mail.outbox[0].subject, "Celery test subject")

    def test_footer_context_processor_caching(self):
        cache.clear()
        hosp = Hospital.objects.create(name="Cache Hospital", slug="cache-hosp")
        spec = Specialist.objects.create(name="Dermatology", hospital=hosp)

        # First request populates cache
        response = self.client.get(reverse('home'))
        self.assertEqual(response.status_code, 200)
        
        cached_specs = cache.get('footer_specialists')
        self.assertIsNotNone(cached_specs)
        self.assertEqual(cached_specs[0].name, "Dermatology")
