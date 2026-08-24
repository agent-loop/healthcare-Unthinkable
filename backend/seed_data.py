from datetime import datetime, timedelta
import sys
import os

# Add both current directory and parent directory to path
sys.path.insert(0, os.path.abspath(os.path.dirname(__file__)))
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

try:
    from backend.app import create_app
    from backend.extensions import db
    from backend.models import User, DoctorProfile, PatientProfile, Appointment, DoctorLeave
except (ImportError, ValueError):
    from app import create_app
    from extensions import db
    from models import User, DoctorProfile, PatientProfile, Appointment, DoctorLeave

app = create_app()

def seed_all():
    with app.app_context():
        print("Recreating database tables...")
        db.drop_all()
        db.create_all()

        print("Seeding Users...")
        # Admin
        admin = User(name="System Admin", email="admin@unthinkablehealth.com", role="admin")
        admin.set_password("admin123")
        db.session.add(admin)

        # Doctors
        doc1 = User(name="Dr. Sarah Jenkins", email="sarah.jenkins@unthinkablehealth.com", role="doctor")
        doc1.set_password("doctor123")
        db.session.add(doc1)
        db.session.flush()

        p1 = DoctorProfile(
            user_id=doc1.id,
            specialty="Cardiologist",
            experience_years=12,
            rating=4.9,
            start_time="09:00",
            end_time="17:00",
            slot_duration_mins=30
        )
        db.session.add(p1)

        doc2 = User(name="Dr. Marcus Vance", email="marcus.vance@unthinkablehealth.com", role="doctor")
        doc2.set_password("doctor123")
        db.session.add(doc2)
        db.session.flush()

        p2 = DoctorProfile(
            user_id=doc2.id,
            specialty="Dermatologist",
            experience_years=8,
            rating=4.7,
            start_time="10:00",
            end_time="16:00",
            slot_duration_mins=30
        )
        db.session.add(p2)

        doc3 = User(name="Dr. Elena Rostova", email="elena.rostova@unthinkablehealth.com", role="doctor")
        doc3.set_password("doctor123")
        db.session.add(doc3)
        db.session.flush()

        p3 = DoctorProfile(
            user_id=doc3.id,
            specialty="Neurologist",
            experience_years=15,
            rating=5.0,
            start_time="08:30",
            end_time="15:30",
            slot_duration_mins=30
        )
        db.session.add(p3)

        # Patients
        pat1 = User(name="John Doe", email="john.doe@gmail.com", role="patient")
        pat1.set_password("patient123")
        db.session.add(pat1)
        db.session.flush()
        db.session.add(PatientProfile(user_id=pat1.id, age=34, gender="Male"))

        pat2 = User(name="Alice Smith", email="alice.smith@gmail.com", role="patient")
        pat2.set_password("patient123")
        db.session.add(pat2)
        db.session.flush()
        db.session.add(PatientProfile(user_id=pat2.id, age=28, gender="Female"))

        db.session.commit()

        print("Seeding Doctor Leaves...")
        leave1 = DoctorLeave(
            doctor_id=doc2.id,
            leave_date=(datetime.now() + timedelta(days=2)).date(),
            reason="Attending Medical Conference"
        )
        db.session.add(leave1)

        print("Seeding Appointments with AI pre-visit and post-visit summaries...")
        # Upcoming appointment 1
        apt1 = Appointment(
            patient_id=pat1.id,
            doctor_id=doc1.id,
            start_time=datetime.now() + timedelta(days=1, hours=2),
            end_time=datetime.now() + timedelta(days=1, hours=2, minutes=30),
            reason="Chest tightness and irregular heartbeat",
            symptoms="Mild chest discomfort, palpitations after exertion, shortness of breath for 3 days.",
            pre_visit_summary="Patient presents with mild chest discomfort and exertional palpitations for 3 days. Elevated cardiovascular concern.",
            urgency_level="High",
            status="scheduled"
        )
        db.session.add(apt1)

        # Completed appointment with prescription
        apt2 = Appointment(
            patient_id=pat2.id,
            doctor_id=doc2.id,
            start_time=datetime.now() - timedelta(days=3),
            end_time=datetime.now() - timedelta(days=3, minutes=-30),
            reason="Skin rash and itching",
            symptoms="Red itchy patches on arms and neck after using new detergent.",
            pre_visit_summary="Patient reports contact dermatitis symptoms on upper extremities.",
            urgency_level="Low",
            clinical_notes="Diagnosed with acute contact allergic dermatitis. Recommended mild steroid ointment and oral antihistamine.",
            prescription="1. Hydrocortisone 1% Ointment - Apply twice daily for 5 days\n2. Cetirizine 10mg - Take 1 tablet daily at bedtime",
            post_visit_summary="Your skin condition is contact dermatitis. Apply the prescribed Hydrocortisone ointment twice a day to affected areas. Take 1 Cetirizine tablet before sleep to stop itching. Avoid harsh soaps and detergent.",
            status="completed"
        )
        db.session.add(apt2)

        db.session.commit()
        print("Database successfully seeded with dummy data!")
        print("\nAccounts Created:")
        print("Admin: admin@unthinkablehealth.com | password: admin123")
        print("Doctor 1: sarah.jenkins@unthinkablehealth.com | password: doctor123")
        print("Doctor 2: marcus.vance@unthinkablehealth.com | password: doctor123")
        print("Patient 1: john.doe@gmail.com | password: patient123")

if __name__ == "__main__":
    seed_all()
