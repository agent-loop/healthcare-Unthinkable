# Unthinkable Health — Clinical Appointment & Practice Management Platform

<div align="center">

[![React](https://img.shields.io/badge/React-19.2-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://reactjs.org/)
[![Vite](https://img.shields.io/badge/Vite-7.2-646CFF?style=flat-square&logo=vite&logoColor=FFD62E)](https://vitejs.dev/)
[![Flask](https://img.shields.io/badge/Flask-3.0-000000?style=flat-square&logo=flask&logoColor=white)](https://flask.palletsprojects.com/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.1-38B2AC?style=flat-square&logo=tailwind-css&logoColor=white)](https://tailwindcss.com/)
[![JWT](https://img.shields.io/badge/JWT-Extended-black?style=flat-square&logo=json-web-tokens&logoColor=white)](https://jwt.io/)
[![APScheduler](https://img.shields.io/badge/APScheduler-3.10-blue?style=flat-square)](https://apscheduler.readthedocs.io/)
[![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

An institutional-grade clinical appointment and practice management platform featuring intelligent symptom intake, pre/post-visit clinical summaries, automated prescription dispatches, physician leave management, asynchronous medication reminders, and bidirectional calendar synchronization.

[System Architecture Document](SYSTEM_DESIGN.md) &bull; [Quick Start](#quick-start) &bull; [API Reference](#api-endpoints-reference) &bull; [Demo Accounts](#demo-test-accounts)

</div>

---

## System Overview

Unthinkable Health bridges clinical intake with physician workflows. Designed for direct hospital and multi-specialty clinic deployments, the system replaces manual administrative overhead with structured clinical summaries and automated patient communication.

```
+-----------------------------------------------------------------------------------+
|                                  CLIENT LAYER                                     |
|  React 19 + Vite  |  Dynamic Mouse-Reactive Canvas  |  Role-Based Dashboards      |
+-----------------------------------------------------------------------------------+
                                         │
                                  REST API / JWT
                                         │
+-----------------------------------------------------------------------------------+
|                               APPLICATION LAYER                                   |
|               Flask Application Server + Blueprint Route Controllers              |
|  • Auth & RBAC       • Slot Engine         • Clinical Summarizer   • Admin Audit  |
+-----------------------------------------------------------------------------------+
           │                               │                           │
+───────────────────────+     +────────────────────────+     +──────────────────────+
|    DATA LAYER         |     |  ASYNC WORKERS         |     | EXTERNAL INTEGRATIONS|
| SQLite / PostgreSQL   |     | APScheduler Background |     | Google Calendar API  |
| Flask-SQLAlchemy ORM  |     | • Medication Reminders |     | SMTP Mail Service    |
| Bcrypt Security       |     | • Email Retry Queue    |     | Clinical AI Engine   |
+───────────────────────+     +────────────────────────+     +──────────────────────+
```

---

## Core Capabilities

### 1. Role-Based Portals & Access Control
- **Patient Portal**: Physician directory by specialty, interactive date/slot selection, symptom reporting, pre-visit analysis status, and historical prescription records.
- **Physician Command Center**: Live consultation queue, real-time patient urgency badges (`Critical`, `High Priority`, `Moderate`, `Routine`), consultation notes and digital prescription builder.
- **Executive Administration**: System-wide analytics (patient volume, booking ratios), staff credentialing, physician roster management, and complete audit logging.

### 2. Clinical Intelligence & Pre-Visit Triage
- **Structured Intake**: Patients describe symptoms during booking.
- **Pre-Visit Clinical Summary**: Generates concise, two-sentence clinical briefing notes for the consulting physician before intake.
- **Dynamic Urgency Classifier**: Tags each consultation with color-coded priority levels to prioritize acute patient care.
- **Post-Visit Instructions**: Converts complex clinical observations into accessible patient guidelines, dispatched automatically via email.

### 3. Dynamic Scheduling & Leave Management
- **Autonomous Slot Generator**: Computes available consultation intervals dynamically based on working hours (`09:00` - `17:00`), customizable slot intervals (`15m`, `30m`, `45m`, `60m`), and existing bookings.
- **Physician Leave Engine**: When a physician registers leave, conflicting appointments are automatically cancelled and affected patients are notified immediately.

### 4. Asynchronous Background Services
- **Medication Reminders**: Evaluates active prescriptions every 12 hours and dispatches automated compliance reminders to patients.
- **Fault-Tolerant Email Retry Queue**: Intercepts failed network/SMTP deliveries in `failed_emails` and retries execution periodically (up to 5 exponential retry cycles).

### 5. Google Calendar Synchronization
- Creates synchronized calendar events for both physician and patient upon booking confirmation (`backend/google_calendar.py`).
- Cleans up calendar events automatically on consultation cancellations.
- Zero-downtime graceful fallback simulates event identifiers if OAuth keys are omitted.

---

## Architecture & Technology Stack

| Layer | Technologies | Key Responsibilities |
|---|---|---|
| **Frontend** | React 19, Vite, Tailwind CSS, Framer Motion, Lucide | Dark-mode medical UI, mouse-reactive background canvas, responsive dashboards |
| **Backend** | Python 3.10+, Flask, Flask-SQLAlchemy, Flask-JWT-Extended | REST API endpoints, JWT token verification, RBAC middleware |
| **Database** | SQLite (Default Dev) / PostgreSQL (Production) | Normalized relational models for Users, Profiles, Appointments, Leaves, Email Queue |
| **Scheduler** | APScheduler (Advanced Python Scheduler) | Background cron tasks for medication follow-ups and dead-letter email queue |
| **Integrations** | Flask-Mail (SMTP), Google Calendar API, Clinical AI Engine | Outbound notifications, calendar sync, symptom triage |

---

## Quick Start

### Prerequisites
- Python 3.10 or higher
- Node.js 18 or higher & npm

### 1. Backend Setup

```bash
# Navigate to backend directory
cd backend

# Create & activate virtual environment
# Windows:
python -m venv venv
venv\Scripts\activate
# Linux/macOS:
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Seed database with demo accounts & mock data
python -m seed_data

# Start Flask API server (runs on http://127.0.0.1:5000)
python -m app
```

### 2. Frontend Setup

```bash
# Open a second terminal window
cd frontend

# Install node dependencies
npm install

# Start Vite development server (runs on http://localhost:5173)
npm run dev
```

---

## Demo Test Accounts

The seed script (`python -m seed_data`) populates the database with pre-configured accounts:

| Role | Email | Password | Primary Functions |
|---|---|---|---|
| **Physician** | `sarah.jenkins@unthinkablehealth.com` | `doctor123` | Review urgency badges, complete visits, write prescriptions, configure working hours, schedule leaves |
| **Patient** | `john.doe@gmail.com` | `patient123` | Book dynamic slots, submit symptoms, view clinical summaries & medication instructions |
| **Admin** | `admin@unthinkablehealth.com` | `admin123` | System analytics dashboard, physician credentialing, global consultation oversight |

---

## Environment Configuration

### Backend (`backend/.env`)

```env
SECRET_KEY=e3a44da4d0fccab68bb14eb46970a791678900e37250c6199f0e26de6ade2bf8
DATABASE_URL=sqlite:///healthcare.db

# Email Notification Service (SMTP)
MAIL_SERVER=smtp.gmail.com
MAIL_PORT=587
MAIL_USE_TLS=True
MAIL_USERNAME=your-email@gmail.com
MAIL_PASSWORD=your-16-char-app-password
MAIL_DEFAULT_SENDER=your-email@gmail.com

# Optional Third-Party Integrations
# GROK_API_KEY=sk-...
# GOOGLE_CLIENT_ID=your-google-client-id
# GOOGLE_CLIENT_SECRET=your-google-client-secret
# GOOGLE_REFRESH_TOKEN=your-google-refresh-token
```

### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://127.0.0.1:5000
```

---

## API Endpoints Reference

### Authentication (`/api/auth`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/auth/register` | Register new patient account | No |
| `POST` | `/api/auth/login` | Authenticate user & return JWT token | No |

### Physician & Scheduling (`/api/doctors`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/doctors/` | List all physicians with schedules and ratings | No |
| `PUT` | `/api/doctors/schedule` | Update working hours and slot duration | Physician / Admin |
| `GET` | `/api/doctors/leave` | Fetch registered physician leave dates | Physician / Admin |
| `POST` | `/api/doctors/leave` | Register leave date & auto-cancel affected bookings | Physician / Admin |
| `DELETE` | `/api/doctors/leave/<id>` | Remove registered leave date | Physician / Admin |

### Consultations (`/api/appointments`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/appointments/available-slots` | Dynamic open consultation slots for selected date | No |
| `POST` | `/api/appointments/book` | Book slot with symptoms (triggers AI pre-visit summary) | Patient |
| `GET` | `/api/appointments/my` | Fetch user appointments (role-scoped) | JWT User |
| `POST` | `/api/appointments/<id>/cancel` | Cancel appointment (removes Calendar event) | JWT User |
| `POST` | `/api/appointments/<id>/complete` | Physician submits notes & prescription (triggers post-summary) | Physician |

### Clinical Intelligence (`/api/ai`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `POST` | `/api/ai/recommend-doctor` | Specialist recommendation based on symptom narrative | JWT User |

### Executive Administration (`/api/admin`)
| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/api/admin/analytics` | Fetch total counts and appointment distribution | Admin |
| `GET` | `/api/admin/doctors` | Retrieve all physician profiles | Admin |
| `POST` | `/api/admin/doctors` | Provision new physician profile | Admin |
| `PUT` | `/api/admin/doctors/<id>` | Update physician credentials/schedule | Admin |
| `DELETE` | `/api/admin/doctors/<id>` | Deprovision physician account | Admin |
| `GET` | `/api/admin/appointments` | System-wide audit log of all appointments | Admin |

---

## Project Structure

```
Unthinkable-Health/
├── backend/
│   ├── routes/
│   │   ├── admin_routes.py         # Admin analytics & staff management
│   │   ├── ai_routes.py            # Symptom analysis & recommendations
│   │   ├── appointment_routes.py   # Slot generator, booking & completion
│   │   ├── auth_routes.py          # Registration & JWT issuance
│   │   └── doctor_routes.py        # Schedule & leave management
│   ├── app.py                      # Flask factory & blueprint registration
│   ├── config.py                   # App configuration & environment loader
│   ├── extensions.py               # SQLAlchemy, JWT, Bcrypt, Mail instances
│   ├── google_calendar.py          # Google Calendar API integration service
│   ├── jobs.py                     # APScheduler background tasks & retry queue
│   ├── models.py                   # Relational database schema models
│   ├── seed_data.py                # Database seeding & dummy generator
│   └── requirements.txt            # Python dependencies
│
├── frontend/
│   ├── src/
│   │   ├── api/
│   │   │   └── client.js           # Axios instance with JWT interceptors
│   │   ├── components/
│   │   │   ├── CalendarBooking.jsx # Interactive date & slot picker
│   │   │   ├── GlassCard.jsx       # Reusable frosted glass card container
│   │   │   ├── MouseBackground.jsx # 60fps lerped mouse-reactive canvas
│   │   │   └── UrgencyBadge.jsx    # Clinical urgency indicators
│   │   ├── context/
│   │   │   └── AuthContext.jsx     # User session & token management
│   │   ├── pages/
│   │   │   ├── AdminDashboard.jsx  # Administrative executive control
│   │   │   ├── DoctorDashboard.jsx # Physician command center
│   │   │   ├── LandingPage.jsx     # Typographic hero & capabilities showcase
│   │   │   ├── LoginPage.jsx       # Frosted glass authentication
│   │   │   ├── PatientDashboard.jsx# Patient booking & history portal
│   │   │   └── RegisterPage.jsx    # Patient registration
│   │   ├── App.jsx                 # Route manager & page transitions
│   │   ├── index.css               # Design system & dark styling
│   │   └── main.jsx                # Application root entry point
│   ├── package.json
│   └── vite.config.js
│
├── SYSTEM_DESIGN.md                # Comprehensive architectural design document
└── README.md                       # Project documentation
```

---

## License

This project is distributed under the MIT License. See `LICENSE` for further details.
