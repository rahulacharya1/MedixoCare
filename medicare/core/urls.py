from django.urls import path
from core.views import (
    home,
    about,
    contact,
    send_email_view,
    send_html_email_view,
)

urlpatterns = [
    path('', home, name='home'),
    path('about/', about, name='about'),
    path('contact/', contact, name='contact'),

    # ⚠️ Debug/test routes — REMOVE before going to production
    path('test-email/', send_email_view, name='test_email'),
    path('test-html-email/', send_html_email_view, name='test_html_email'),
]
