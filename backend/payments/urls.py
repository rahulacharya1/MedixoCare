from django.urls import path
from payments.views import (
    PaymentInitiateAPIView,
    PaymentVerifyAPIView,
    PaymentWebhookAPIView,
)

urlpatterns = [
    path('payment/initiate/', PaymentInitiateAPIView.as_view(), name='payment_initiate'),
    path('payment/verify/', PaymentVerifyAPIView.as_view(), name='payment_verify'),
    path('payment/webhook/', PaymentWebhookAPIView.as_view(), name='payment_webhook'),
]
