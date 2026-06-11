# MedixoCare 🏥

MedixoCare is a premium, multi-tenant healthcare administration and appointment scheduling platform designed to bridge patients, doctors, and hospital administrators. It features dynamic scheduling constraints, automated email notifications, payment gateway integration, and high-fidelity analytics dashboard panels.

---

## 🌟 Key Features

### 👥 User Roles & Access Control
- **Patients**: OTP-based authentication (password-less sign-in), customizable dashboard, appointment history, profile completion tracker, and PDF slip downloads.
- **Hospital Administrators**: Full dashboard access, manage hospital configurations, add/remove doctors, manage specialists, view active/cancelled appointments, and monitor hospital analytics.
- **Super Administrators**: Manage all hospitals, manage hospital admins, assign roles, and view aggregate platform-wide analytics/revenue.
- **Doctors**: Manage dashboards, check upcoming schedules, confirm/cancel, and reschedule appointment slots.

### 📅 Advanced Appointment Scheduling
- Conflict-preventing slot selector with 30-minute block increments.
- Clinic operation enforcement (e.g., restricting slots between 9:00 AM and 5:00 PM).
- Automatic restriction of past times and dates.
- Clean PDF slip generation for patient offline carry-in.

### 💳 Payment Gateway Integration
- Secure transaction flow powered by **Razorpay API**.
- Seamless fallback handling for offline/pending payments if the gateway connection is interrupted.

### 🛡️ Django Security & Code Quality
- **Django Forms & ModelForms**: Structured server-side input verification replacing raw request parsing.
- **Security Protections**: Login lockout system (throttles brute force requests), secure password strength verification rules, and SQL injection prevention via ORM.
- **Activity Log Audit Trail**: Actor actions are recorded to audit trails dynamically.

---

## 🛠️ Tech Stack

- **Backend**: Django 5.x / Python 3.12+
- **Frontend**: HTML5, Vanilla CSS (harmonious slate/cyan palette, clean typography, responsive layouts)
- **Database**: SQLite (Development) / Prepared for PostgreSQL (Production)
- **Third-Party APIs**: Razorpay, Django SMTP Mail Server, ReportLab (PDF Generation)

---

## 📂 Codebase Architecture

```text
medicare/
├── appointments/  # Appointment slots, booking views, and slip downloads
├── core/          # Notifications, audit log middleware, and shared assets
├── doctors/       # Doctor dashboard, specialists directory, and profile views
├── hospitals/     # Hospital configurations and admin management
├── medicare/      # Project settings, settings environments, and global URLs
├── payments/      # Razorpay payment checkout logic
├── templates/     # UI layouts (public, auth, patient, doctor, admin views)
└── users/         # Patient registration, OTP flow, and logins
```

---

## 🚀 Getting Started

### Prerequisites
- Python 3.12 or higher
- Git

### Installation

1. **Clone the Repository**
   ```bash
   git clone https://github.com/<your-username>/MedixoCare.git
   cd MedixoCare
   ```

2. **Setup Virtual Environment**
   ```bash
   python -m venv .venv
   # On Windows:
   .venv\Scripts\activate
   # On macOS/Linux:
   source .venv/bin/activate
   ```

3. **Install Dependencies**
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure Environment Variables**
   Create a `.env` file in the root directory and configure the following variables:
   ```env
   SECRET_KEY=your-django-secret-key
   DEBUG=True
   
   # Database (if utilizing postgres in development, defaults to sqlite3)
   # DB_NAME=medixocare
   # DB_USER=postgres
   
   # Razorpay Credentials
   RAZORPAY_KEY_ID=rzp_test_...
   RAZORPAY_KEY_SECRET=your_razorpay_secret
   
   # Email Configurations (Gmail SMTP example)
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_HOST_USER=support.medixocare@gmail.com
   EMAIL_HOST_PASSWORD=your-app-password
   ```

5. **Run Migrations & Run Server**
   ```bash
   cd medicare
   python manage.py migrate
   python manage.py runserver
   ```
   Open your browser and navigate to `http://127.0.0.1:8000`.

---

## 🤝 Contributing
1. Fork the Project.
2. Create your Feature Branch (`git checkout -b feature/AmazingFeature`).
3. Commit your Changes (`git commit -m 'Add some AmazingFeature'`).
4. Push to the Branch (`git push origin feature/AmazingFeature`).
5. Open a Pull Request.
