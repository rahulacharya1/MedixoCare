# MedixoCare 🏥

MedixoCare is a premium, multi-tenant healthcare administration and appointment scheduling platform designed to bridge patients, doctors, and hospital administrators. 

Originally built as a monolithic Django application, the platform has been refactored into a modern, decoupled architecture:
1. **DRF Backend API**: A robust Django Rest Framework service exposing REST APIs, token authentication, automated slot-booking logic, and PDF receipt generators.
2. **React Frontend SPA**: A fast, premium single-page application built using React, Vite, and native Tailwind CSS (v4) with a clean, high-fidelity light theme.

---

## 📂 Architecture & Directory Structure

```text
MedixoCare/
├── backend/                  # Django Rest Framework (DRF) Project
│   ├── appointments/         # Patient bookings, slips, documents, & admin summaries
│   ├── config/               # Settings, routing configurations, and WSGI/ASGI entrypoints
│   ├── core/                 # Shared utilities, audits, and middleware
│   ├── doctors/              # Profiles, slots availability, and review endpoints
│   ├── hospitals/            # Hospital details and specialist categorization
│   ├── payments/             # Razorpay gateway integrations
│   ├── users/                # Custom User profiles, OTP login flow, and authentication
│   ├── requirements.txt      # Python package dependencies
│   └── manage.py             # Django management script
│
├── frontend/                 # React Single Page Application (SPA)
│   ├── public/               # Static assets
│   ├── src/                  # React source files
│   │   ├── components/       # Common UI elements (Navbar, Footer, ProtectedRoute)
│   │   ├── context/          # Authentication and shared global contexts
│   │   ├── pages/            # Application pages (Home, Login, Dashboards, Profiles)
│   │   ├── App.jsx           # Main routing & application wrapper
│   │   ├── index.css         # Tailwind directives & custom CSS masks
│   │   └── main.jsx          # Vite client entrypoint
│   ├── package.json          # Node package manifest
│   └── vite.config.js        # Vite configurations (dev server proxy mappings)
│
├── .gitignore                # Global workspace gitignore (built assets, envs, node_modules)
└── README.md                 # Project documentation
```

---

## 🛠️ Tech Stack

### Backend API
- **Web Framework**: Django 6.0.4 & Django Rest Framework (DRF) 3.15.2
- **Database**: SQLite (Development) / PostgreSQL-ready (Production)
- **Background Tasks**: Celery & Redis (notification queuing, reports)
- **Security**: Django Axes (lockout protections), secure OTP auth
- **APIs & PDF Generation**: Razorpay, ReportLab, Django SMTP

### Frontend SPA
- **Tooling & Build**: Vite + React 18
- **Styling**: Tailwind CSS (v4) (custom slate/blue/light-mode theme with premium micro-interactions)
- **Routing & State**: React Router DOM (v6), Custom Context Provider
- **Client**: Axios (pre-configured relative paths with cookies)

---

## 🚀 Getting Started

### 1. Backend Setup (DRF API)

#### Prerequisites
- Python 3.12 or higher installed on your local machine.

#### Installation
1. **Navigate to the Backend directory**:
   ```bash
   cd backend
   ```

2. **Create and Activate a Virtual Environment**:
   ```bash
   python -m venv .venv
   
   # On Windows:
   .venv\Scripts\activate
   
   # On macOS/Linux:
   source .venv/bin/activate
   ```

3. **Install Dependencies**:
   ```bash
   pip install -r requirements.txt
   ```

4. **Configure Environment Variables**:
   Create a `.env` file inside the `backend/` directory:
   ```env
   SECRET_KEY=your-django-secret-key
   DEBUG=True
   
   # Razorpay Credentials
   RAZORPAY_KEY_ID=rzp_test_...
   RAZORPAY_KEY_SECRET=your_razorpay_secret
   
   # Email Configurations (SMTP example)
   EMAIL_HOST=smtp.gmail.com
   EMAIL_PORT=587
   EMAIL_HOST_USER=support.medixocare@gmail.com
   EMAIL_HOST_PASSWORD=your-app-password
   ```

5. **Run Migrations and Start Server**:
   ```bash
   python manage.py migrate
   python manage.py runserver
   ```
   The backend API will now be running on `http://127.0.0.1:8000`.

---

### 2. Frontend Setup (React SPA)

#### Prerequisites
- Node.js (v18 or higher) and npm installed.

#### Installation
1. **Navigate to the Frontend directory**:
   ```bash
   cd ../frontend
   ```

2. **Install Dependencies**:
   ```bash
   npm install
   ```

3. **Start Development Server**:
   ```bash
   npm run dev
   ```
   The React SPA will launch on `http://localhost:5173`. 
   
> [!NOTE]
> Vite is pre-configured to proxy `/api` requests to the DRF API running at `http://127.0.0.1:8000/api`. Ensure the Django backend is running simultaneously.

---

## 👥 Roles & Workflows

- **Patients**: Sign in passwordlessly via email-based OTPs, view and complete profiles, browse specialist categories, filter doctors, book appointments via an overlay **Razorpay Checkout modal**, manage histories, and download printable confirmation PDFs.
- **Doctors**: Check upcoming patients schedules, customize availability calendar slots, cancel/reschedule active bookings, and maintain credentials profiles.
- **Hospital Administrators**: Edit hospital meta details, manage rosters of clinics, control onboarding of specialists, and review analytics.
- **Super Administrators**: Aggregate platform metrics dashboards, monitor platform activity logs, and edit global hospital profiles.

---

## 🛡️ Security Features
- **Brute Force Defense**: Django Axes limits repeated authentication requests for security enforcement.
- **Auditing Logs**: Dynamic signal capturing logs important CRUD state actions directly to db history records.
- **Cross-Origin Protections**: Pre-configured CORS policies inside `backend/config/settings.py` mapping directly to the Vite frontend hostname.
