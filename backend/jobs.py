from apscheduler.schedulers.background import BackgroundScheduler
from flask_mail import Message
from datetime import datetime
import atexit

scheduler = BackgroundScheduler()

def init_scheduler(app):
    """Initialize background scheduler within Flask application context"""
    from .models import Appointment, User, FailedEmail
    from .extensions import mail, db

    def check_and_send_medication_reminders():
        with app.app_context():
            # Find completed appointments with prescriptions
            completed_appts = Appointment.query.filter(
                Appointment.status == "completed",
                Appointment.prescription.isnot(None)
            ).all()

            for apt in completed_appts:
                patient = User.query.get(apt.patient_id)
                doctor = User.query.get(apt.doctor_id)
                
                if patient and patient.email and apt.prescription:
                    try:
                        msg = Message(
                            subject="💊 Daily Medication Reminder - Unthinkable Health",
                            recipients=[patient.email],
                            body=f"""Dear {patient.name},

This is your automated medication reminder from Unthinkable Health.

Prescription Details (Dr. {doctor.name if doctor else 'your doctor'}):
{apt.prescription}

Please remember to take your medications as directed. If you experience any severe side effects, contact your doctor immediately.

Stay Healthy!
Unthinkable Health Team"""
                        )
                        mail.send(msg)
                        print(f"Sent medication reminder email to {patient.email}")
                    except Exception as e:
                        print(f"Medication reminder email error for {patient.email}: {e}")

    def retry_failed_emails():
        with app.app_context():
            pending_emails = FailedEmail.query.filter(
                FailedEmail.status == "pending",
                FailedEmail.attempts < 5
            ).all()

            for fe in pending_emails:
                try:
                    fe.attempts += 1
                    msg = Message(
                        subject=fe.subject,
                        recipients=[fe.recipient],
                        body=fe.body
                    )
                    mail.send(msg)
                    fe.status = "sent"
                    print(f"✉️ Retried failed email to {fe.recipient} successfully.")
                except Exception as e:
                    print(f"⚠️ Retry failed for email to {fe.recipient}: {e}")
                    if fe.attempts >= 5:
                        fe.status = "failed"
            db.session.commit()

    # Add scheduled job every 12 hours for medication reminders
    if not scheduler.get_job('medication_reminders'):
        scheduler.add_job(
            id='medication_reminders',
            func=check_and_send_medication_reminders,
            trigger='interval',
            hours=12,
            replace_existing=True
        )

    # Add scheduled job every 5 minutes for email retries
    if not scheduler.get_job('retry_failed_emails'):
        scheduler.add_job(
            id='retry_failed_emails',
            func=retry_failed_emails,
            trigger='interval',
            minutes=5,
            replace_existing=True
        )

    if not scheduler.running:
        scheduler.start()
        print("APScheduler Background Job Runner initialized with Medication Reminders & Email Retry Queue.")
        atexit.register(lambda: scheduler.shutdown())

