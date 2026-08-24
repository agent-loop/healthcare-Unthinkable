# Unthinkable Health — System Design & Architecture Specification

This document details the architectural principles, data flow models, state lifecycles, and reliability mechanisms governing the **Unthinkable Health** clinical platform.

---

## 1. High-Level System Architecture

The platform is structured into four decoupled layers: Client Interface, Application Logic, Relational Storage, and Asynchronous Execution Workers.

```mermaid
flowchart TB
    subgraph ClientLayer ["Client Layer (React 19 + Vite)"]
        UI_Patient["Patient Portal"]
        UI_Doctor["Doctor Command Center"]
        UI_Admin["Admin Oversight"]
        UI_Engine["Mouse Reactive Engine / CSS System"]
    end

    subgraph ApiGateway ["API & Controller Layer (Flask 3.0)"]
        AuthModule["JWT Auth & RBAC Middleware"]
        SlotEngine["Dynamic Slot Generator"]
        AppointmentCtrl["Appointment Controller"]
        LeaveCtrl["Doctor Leave Controller"]
        AdminCtrl["Analytics & Admin Controller"]
        AiService["Clinical Intelligence Engine"]
    end

    subgraph StorageLayer ["Data Storage Layer"]
        DB[(Relational DB: SQLite / PostgreSQL)]
    end

    subgraph AsyncWorker ["Asynchronous Background Services (APScheduler)"]
        CronReminders["Medication Reminder Worker (12h Interval)"]
        DeadLetterQueue["Failed Email Retry Queue (5m Interval)"]
    end

    subgraph ExternalServices ["External Integrations"]
        SMTP["SMTP Mail Provider (TLS 587)"]
        GCal["Google Calendar API (OAuth 2.0)"]
        GrokEngine["Clinical Intelligence API (Optional LLM)"]
    end

    %% Connections
    UI_Patient -->|HTTP / JSON + Bearer Token| AuthModule
    UI_Doctor -->|HTTP / JSON + Bearer Token| AuthModule
    UI_Admin -->|HTTP / JSON + Bearer Token| AuthModule

    AuthModule --> SlotEngine
    AuthModule --> AppointmentCtrl
    AuthModule --> LeaveCtrl
    AuthModule --> AdminCtrl
    AuthModule --> AiService

    AppointmentCtrl --> DB
    LeaveCtrl --> DB
    AdminCtrl --> DB
    SlotEngine --> DB
    AuthModule --> DB

    AppointmentCtrl -->|Async Dispatch / Fallback| GCal
    AppointmentCtrl -->|Intake Symptoms| GrokEngine
    AppointmentCtrl -->|Transactional Emails| SMTP

    AsyncWorker -->|Poll Active Prescriptions| DB
    AsyncWorker -->|Poll Pending Failures| DB
    CronReminders -->|Dispatch Reminders| SMTP
    DeadLetterQueue -->|Retry Transmission| SMTP
```

---

## 2. Relational Database Schema & Entity Relationships

The data model maintains strict relational integrity across user identities, clinical profiles, consultation schedules, physician leaves, and asynchronous delivery tracking.

```mermaid
erDiagram
    USERS ||--o| PATIENT_PROFILES : "extends"
    USERS ||--o| DOCTOR_PROFILES : "extends"
    USERS ||--o{ DOCTOR_LEAVES : "registers"
    USERS ||--o{ APPOINTMENTS : "books as patient"
    USERS ||--o{ APPOINTMENTS : "hosts as doctor"

    USERS {
        int id PK
        string name
        string email UK
        string password_hash
        string role "admin | patient | doctor"
    }

    PATIENT_PROFILES {
        int id PK
        int user_id FK
        int age
        string gender
    }

    DOCTOR_PROFILES {
        int id PK
        int user_id FK
        string specialty
        int experience_years
        float rating
        string start_time "09:00"
        string end_time "17:00"
        int slot_duration_mins "15 | 30 | 45 | 60"
    }

    DOCTOR_LEAVES {
        int id PK
        int doctor_id FK
        date leave_date
        string reason
        datetime created_at
    }

    APPOINTMENTS {
        int id PK
        int patient_id FK
        int doctor_id FK
        datetime start_time
        datetime end_time
        string status "scheduled | completed | cancelled"
        string reason
        text symptoms
        text pre_visit_summary
        string urgency_level "Critical | High | Medium | Low"
        text clinical_notes
        text prescription "JSON formatted string"
        text post_visit_summary
        string google_event_id
        datetime created_at
    }

    FAILED_EMAILS {
        int id PK
        string recipient
        string subject
        text body
        int attempts "max 5"
        string status "pending | sent | failed"
        datetime created_at
    }
```

---

## 3. Appointment Lifecycle & State Machine

Every appointment transitions through a deterministic state machine from initial booking and AI pre-analysis to completion or cancellation.

```mermaid
stateDiagram-v2
    [*] --> Scheduled: Patient selects slot & submits symptoms

    state Scheduled {
        [*] --> GenerateAISummary: Background NLP analysis
        GenerateAISummary --> AssignUrgencyBadge: Classify urgency
        AssignUrgencyBadge --> SyncGoogleCalendar: Create calendar event
        SyncGoogleCalendar --> DispatchConfirmationEmail: Notify patient & physician
    }

    Scheduled --> Cancelled: Patient cancels OR Doctor marks leave
    state Cancelled {
        [*] --> RemoveGoogleCalendarEvent
        RemoveGoogleCalendarEvent --> NotifyPatientCancellation: Send email notification
    }

    Scheduled --> Completed: Physician completes consultation
    state Completed {
        [*] --> InputDoctorNotes: Enter observations & prescription
        InputDoctorNotes --> GeneratePatientSummary: Convert notes to patient instructions
        GeneratePatientSummary --> EmailPrescriptionToPatient: Send final instructions
        EmailPrescriptionToPatient --> EnqueueMedicationReminders: Register in 12h scheduler
    }

    Cancelled --> [*]
    Completed --> [*]
```

---

## 4. Dynamic Slot Calculation Algorithm

The available slot engine calculates collision-free appointment windows in real-time.

```mermaid
sequenceDiagram
    autonumber
    actor Patient as Patient Client
    participant API as Slot Engine (/available-slots)
    participant DB as Relational Database

    Patient->>API: GET /available-slots?doctor_id=X&date=YYYY-MM-DD
    API->>DB: Query DoctorLeave for doctor_id & date
    alt Doctor is on Leave
        DB-->>API: Leave Record Found (reason)
        API-->>Patient: { is_on_leave: true, leave_reason: "..." }
    else Doctor is Available
        API->>DB: Query DoctorProfile (start_time, end_time, slot_duration)
        API->>DB: Query Appointments (status='scheduled', date=YYYY-MM-DD)
        API->>API: Compute intervals [start_time -> end_time] stepping by slot_duration
        API->>API: Filter out slots colliding with existing Appointments
        API->>API: Filter out slots occurring in the past (if date is today)
        API-->>Patient: { is_on_leave: false, available_slots: [ISO_TIMESTAMPS] }
    end
```

---

## 5. Clinical Pre-Visit Triage & Urgency Classification

When a patient submits symptoms, the system runs an analysis pipeline to equip the physician with structured intelligence prior to the consultation.

```mermaid
flowchart TD
    A[Patient Submits Symptom Narrative] --> B{External Grok API Key Present?}
    
    B -->|Yes| C[Invoke Grok NLP Model with Clinical Prompt]
    B -->|No / Timeout| D[Trigger Rule-Based Clinical Fallback]

    C --> E[Extract 2-Sentence Structured Summary]
    D --> E

    E --> F[Classify Urgency Level]
    F --> G{Urgency Keyword Match}
    G -->|Chest Pain, Seizure, Bleeding, Unconscious| H[🚨 Critical]
    G -->|High Fever, Fracture, Severe Pain, Vision Loss| I[⚠️ High Urgency]
    G -->|Persistent Cough, Moderate Pain, Migraine| J[⚡ Medium Urgency]
    G -->|General Checkup, Mild Rash, Prescription Renewal| K[🟢 Routine]

    H --> L[Store Summary & Urgency on Appointment Entity]
    I --> L
    J --> L
    K --> L
```

---

## 6. Asynchronous Background Scheduling & Dead-Letter Queue

The platform utilizes **APScheduler** in a non-blocking background thread within the Flask runtime to handle recurring clinical communication and resilient email retries.

```mermaid
flowchart LR
    subgraph Scheduler ["APScheduler Core"]
        Job1["Medication Reminders Job (Every 12h)"]
        Job2["Failed Email Retry Job (Every 5m)"]
    end

    subgraph Processing ["Execution & Resiliency Logic"]
        Job1 -->|Query| DB1[("Completed Appointments with Active Prescriptions")]
        DB1 --> SendEmail1["Dispatch Daily Compliance Email"]
        SendEmail1 -->|Network Exception| QueueFailed["Store in failed_emails Table"]

        Job2 -->|Query| DB2[("failed_emails WHERE status='pending' AND attempts < 5")]
        DB2 --> RetrySend["Retry SMTP Transmission"]
        RetrySend -->|Success| MarkSent["status = 'sent'"]
        RetrySend -->|Failure| IncAttempt["attempts += 1"]
        IncAttempt -->|attempts >= 5| MarkDead["status = 'failed' (Dead Letter)"]
    end
```

---

## 7. Role-Based Access Control (RBAC) Matrix

JWT Bearer tokens are verified against endpoint-level role authorization guards:

| Resource / Action | Public / Unauthenticated | Patient (`patient`) | Physician (`doctor`) | Administrator (`admin`) |
|---|:---:|:---:|:---:|:---:|
| User Registration | Yes | — | — | — |
| User Authentication (Login) | Yes | — | — | — |
| View Physician Directory & Slots | Yes | Yes | Yes | Yes |
| Book Appointment with Symptoms | No | **Full Access** | No | No |
| View Own Appointments | No | Scoped (Own) | Scoped (Own) | Global Audit |
| Cancel Appointment | No | Scoped (Own) | Scoped (Own) | Scoped (Own) |
| Complete Appointment & Prescribe | No | No | **Full Access** | No |
| Configure Working Hours & Slots | No | No | **Full Access** | **Full Access** |
| Register Physician Leave | No | No | **Full Access** | **Full Access** |
| AI Specialist Triage | No | Yes | Yes | Yes |
| System Analytics & Staff Roster | No | No | No | **Full Access** |
| Provision / Deprovision Physicians | No | No | No | **Full Access** |

---

## 8. Google Calendar Integration & Fallback Mechanism

Appointments interface with Google Calendar via OAuth 2.0 to maintain synchronized calendar bookings.

```mermaid
flowchart TD
    A[Booking / Cancellation Event Triggered] --> B{Google Credentials Configured in .env?}
    B -->|Yes| C[Initialize Google Calendar API Client]
    C --> D[Create or Delete Event on Google Calendar]
    D -->|Success| E[Persist google_event_id on Appointment Record]
    D -->|API Error| F[Log Error & Fallback Gracefully without Blocking Booking]
    B -->|No / Development Mode| G[Generate Simulated Local Event ID]
    G --> H[Return Success with Zero Application Downtime]
```

---

## 9. Security & Data Protection Standards

1. **Password Hashing**: Bcrypt encryption with automatic salt generation ensures zero plain-text password persistence.
2. **Stateless JWT Tokens**: Cryptographically signed JSON Web Tokens containing user identity, email, and role claims with configurable expiration periods.
3. **Database Relational Constraints**: Foreign key cascades prevent orphaned records upon physician or appointment deletion.
4. **Input Sanitization & Validation**: Form schemas are validated across both frontend client boundaries and backend route endpoints.
