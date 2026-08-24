from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from datetime import datetime, timedelta, time
from flask_mail import Message

try:
    from ..extensions import db, mail
    from ..models import Appointment, User, DoctorProfile, DoctorLeave, FailedEmail
    from .ai_routes import generate_pre_visit_summary, generate_post_visit_summary
    from ..google_calendar import create_calendar_event, delete_calendar_event
except (ImportError, ValueError):
    from extensions import db, mail
    from models import Appointment, User, DoctorProfile, DoctorLeave, FailedEmail
    from routes.ai_routes import generate_pre_visit_summary, generate_post_visit_summary
    from google_calendar import create_calendar_event, delete_calendar_event

appointment_bp = Blueprint("appointment", __name__, url_prefix="/api/appointments")


# ==========================================================
# HELPERS
# ==========================================================

def is_conflict(doctor_id, start_time, end_time, exclude_id=None):
    query = Appointment.query.filter(
        Appointment.doctor_id == doctor_id,
        Appointment.start_time < end_time,
        Appointment.end_time > start_time,
        Appointment.status == "scheduled",
    )
    if exclude_id:
        query = query.filter(Appointment.id != exclude_id)
    return query.first() is not None


def is_patient_conflict(patient_id, start_time, end_time, exclude_id=None):
    query = Appointment.query.filter(
        Appointment.patient_id == patient_id,
        Appointment.start_time < end_time,
        Appointment.end_time > start_time,
        Appointment.status == "scheduled",
    )
    if exclude_id:
        query = query.filter(Appointment.id != exclude_id)
    return query.first() is not None


def safe_send_email(recipient, subject, body):
    """Sends email via Flask-Mail, queuing to FailedEmail model on failure for background retry"""
    if not recipient:
        return
    try:
        msg = Message(subject, recipients=[recipient], body=body)
        mail.send(msg)
        print(f"✉️ Email sent successfully to {recipient}")
    except Exception as e:
        print(f"⚠️ Email send failed for {recipient}: {e}. Queuing in FailedEmail table for retry.")
        try:
            failed_entry = FailedEmail(recipient=recipient, subject=subject, body=body, attempts=1, status="pending")
            db.session.add(failed_entry)
            db.session.commit()
        except Exception as db_e:
            print(f"Failed to log email retry: {db_e}")


def send_appointment_email(user_email, user_name, doctor_name, doctor_email, start_time, end_time, action="confirmed"):
    if action == "confirmed":
        subject_patient = "Appointment Confirmation - Unthinkable Health"
        body_patient = f"""Dear {user_name},

Your appointment with Dr. {doctor_name} has been confirmed.

Date & Time: {start_time.strftime('%Y-%m-%d %H:%M')} - {end_time.strftime('%H:%M')}

Please arrive 10 minutes early.

Regards,
Unthinkable Health Team"""

        subject_doctor = f"New Appointment Scheduled - {user_name}"
        body_doctor = f"""Dear Dr. {doctor_name},

New appointment scheduled with patient {user_name}.

Date & Time: {start_time.strftime('%Y-%m-%d %H:%M')} - {end_time.strftime('%H:%M')}

Log in to your Unthinkable Health dashboard to view patient symptoms and AI pre-visit summary.

Regards,
Unthinkable Health Team"""

        safe_send_email(user_email, subject_patient, body_patient)
        safe_send_email(doctor_email, subject_doctor, body_doctor)

    elif action == "cancelled":
        subject = "Appointment Cancelled - Unthinkable Health"
        body_patient = f"""Dear {user_name},

Your appointment with Dr. {doctor_name} scheduled for {start_time.strftime('%Y-%m-%d %H:%M')} has been cancelled.

Regards,
Unthinkable Health Team"""

        body_doctor = f"""Dear Dr. {doctor_name},

The appointment with patient {user_name} scheduled for {start_time.strftime('%Y-%m-%d %H:%M')} has been cancelled.

Regards,
Unthinkable Health Team"""

        safe_send_email(user_email, subject, body_patient)
        safe_send_email(doctor_email, subject, body_doctor)


# ==========================================================
# BOOK APPOINTMENT
# ==========================================================

@appointment_bp.route("/book", methods=["POST"])
@jwt_required()
def book_appointment():
    claims = get_jwt()
    role = claims.get("role")
    user_id = int(get_jwt_identity())

    if role != "patient":
        return jsonify({"message": "Only patients can book appointments"}), 403

    data = request.get_json()
    doctor_id = data.get("doctor_id")
    start_time_str = data.get("start_time")
    end_time_str = data.get("end_time")
    reason = data.get("reason", "")
    symptoms = data.get("symptoms", reason)

    # Parse datetime safely
    try:
        if start_time_str.endswith("Z"):
            start_time_str = start_time_str.replace("Z", "+00:00")
        if end_time_str.endswith("Z"):
            end_time_str = end_time_str.replace("Z", "+00:00")

        start_time = datetime.fromisoformat(start_time_str)
        end_time = datetime.fromisoformat(end_time_str)

        if start_time.tzinfo:
            start_time = start_time.replace(tzinfo=None)
        if end_time.tzinfo:
            end_time = end_time.replace(tzinfo=None)

    except Exception:
        return jsonify({"message": "Invalid datetime format"}), 400

    # Leave check
    leave = DoctorLeave.query.filter_by(doctor_id=doctor_id, leave_date=start_time.date()).first()
    if leave:
        return jsonify({"message": f"Doctor is on leave on {start_time.date().strftime('%Y-%m-%d')} ({leave.reason})"}), 400

    # Conflict checks
    if is_conflict(doctor_id, start_time, end_time):
        return jsonify({"message": "Doctor time slot already booked"}), 409

    if is_patient_conflict(user_id, start_time, end_time):
        return jsonify({"message": "You already have an appointment at this time"}), 409

    if start_time < datetime.utcnow():
        return jsonify({"message": "Cannot book appointments in the past"}), 400

    doctor = User.query.get(doctor_id)
    if not doctor or doctor.role != "doctor":
        return jsonify({"message": "Invalid doctor"}), 404

    patient = User.query.get(user_id)

    # Generate AI Pre-visit summary & Urgency
    pre_summary, urgency = generate_pre_visit_summary(symptoms)

    # Google Calendar Event Creation
    g_event_id = create_calendar_event(
        doctor_name=doctor.name,
        patient_name=patient.name,
        doctor_email=doctor.email,
        patient_email=patient.email,
        start_time=start_time,
        end_time=end_time,
        summary=reason or symptoms
    )

    appointment = Appointment(
        patient_id=user_id,
        doctor_id=doctor_id,
        start_time=start_time,
        end_time=end_time,
        reason=reason,
        symptoms=symptoms,
        pre_visit_summary=pre_summary,
        urgency_level=urgency,
        google_event_id=g_event_id,
        status="scheduled",
    )

    db.session.add(appointment)
    db.session.commit()

    send_appointment_email(
        patient.email, patient.name, doctor.name, doctor.email,
        start_time, end_time, action="confirmed"
    )

    return jsonify({
        "message": "Appointment booked successfully",
        "appointment": {
            "id": appointment.id,
            "start_time": appointment.start_time.isoformat(),
            "end_time": appointment.end_time.isoformat(),
            "status": appointment.status,
            "symptoms": appointment.symptoms,
            "pre_visit_summary": appointment.pre_visit_summary,
            "urgency_level": appointment.urgency_level,
            "google_event_id": appointment.google_event_id,
        }
    }), 201



# ==========================================================
# GET MY APPOINTMENTS
# ==========================================================

@appointment_bp.route("/my", methods=["GET"])
@jwt_required()
def my_appointments():
    claims = get_jwt()
    role = claims.get("role")
    user_id = int(get_jwt_identity())

    if role == "patient":
        appts = Appointment.query.filter_by(patient_id=user_id).order_by(Appointment.start_time.desc()).all()
    elif role == "doctor":
        appts = Appointment.query.filter_by(doctor_id=user_id).order_by(Appointment.start_time.desc()).all()
    else:
        return jsonify({"message": "Invalid role"}), 403

    result = []
    for a in appts:
        patient = User.query.get(a.patient_id)
        doctor = User.query.get(a.doctor_id)

        result.append({
            "id": a.id,
            "patient": {
                "id": patient.id if patient else None,
                "name": patient.name if patient else "Unknown",
                "email": patient.email if patient else None,
            },
            "doctor": {
                "id": doctor.id if doctor else None,
                "name": doctor.name if doctor else "Unknown",
                "specialty": doctor.doctor_profile.specialty if doctor and doctor.doctor_profile else None,
            },
            "start_time": a.start_time.isoformat(),
            "end_time": a.end_time.isoformat(),
            "status": a.status,
            "reason": a.reason,
            "symptoms": a.symptoms,
            "pre_visit_summary": a.pre_visit_summary,
            "urgency_level": a.urgency_level or "Low",
            "clinical_notes": a.clinical_notes,
            "prescription": a.prescription,
            "post_visit_summary": a.post_visit_summary,
            "created_at": a.created_at.isoformat() if a.created_at else None,
        })

    return jsonify(result), 200


# ==========================================================
# CANCEL APPOINTMENT
# ==========================================================

@appointment_bp.route("/<int:appointment_id>/cancel", methods=["POST"])
@jwt_required()
def cancel_appointment(appointment_id):
    claims = get_jwt()
    role = claims.get("role")
    user_id = int(get_jwt_identity())

    appointment = Appointment.query.get(appointment_id)
    if not appointment:
        return jsonify({"message": "Appointment not found"}), 404

    if role == "patient" and appointment.patient_id != user_id:
        return jsonify({"message": "Unauthorized"}), 403

    if role == "doctor" and appointment.doctor_id != user_id:
        return jsonify({"message": "Unauthorized"}), 403

    if appointment.status != "scheduled":
        return jsonify({"message": "Only scheduled appointments can be cancelled"}), 400

    appointment.status = "cancelled"
    
    # Delete from Google Calendar if event ID exists
    if appointment.google_event_id:
        try:
            delete_calendar_event(appointment.google_event_id)
        except Exception as e:
            print(f"Failed to delete Google Calendar event: {e}")

    db.session.commit()

    patient = User.query.get(appointment.patient_id)
    doctor = User.query.get(appointment.doctor_id)

    send_appointment_email(
        patient.email if patient else "", patient.name if patient else "", doctor.name if doctor else "", doctor.email if doctor else "",
        appointment.start_time, appointment.end_time, action="cancelled"
    )

    return jsonify({"message": "Appointment cancelled successfully"}), 200


# ==========================================================
# COMPLETE APPOINTMENT & ADD PRESCRIPTION (DOCTOR ONLY)
# ==========================================================

@appointment_bp.route("/<int:appointment_id>/complete", methods=["POST"])
@jwt_required()
def complete_appointment(appointment_id):
    claims = get_jwt()
    role = claims.get("role")
    user_id = int(get_jwt_identity())

    if role != "doctor":
        return jsonify({"message": "Only doctors can complete appointments"}), 403

    appointment = Appointment.query.get(appointment_id)
    if not appointment:
        return jsonify({"message": "Appointment not found"}), 404

    if appointment.doctor_id != user_id:
        return jsonify({"message": "Unauthorized"}), 403

    data = request.get_json()
    clinical_notes = data.get("clinical_notes", "")
    prescription = data.get("prescription", "")

    # Generate patient friendly post-visit summary via LLM
    post_summary = generate_post_visit_summary(clinical_notes, prescription)

    appointment.clinical_notes = clinical_notes
    appointment.prescription = prescription
    appointment.post_visit_summary = post_summary
    appointment.status = "completed"

    db.session.commit()

    patient = User.query.get(appointment.patient_id)
    doctor = User.query.get(appointment.doctor_id)

    # Email summary to patient
    if patient and patient.email:
        try:
            msg = Message(
                subject="Your Visit Summary & Prescription - Unthinkable Health",
                recipients=[patient.email],
                body=f"""Dear {patient.name},

Thank you for visiting Dr. {doctor.name} on {appointment.start_time.strftime('%Y-%m-%d')}.

--- VISIT SUMMARY & INSTRUCTIONS ---
{post_summary}

--- PRESCRIPTION DETAILS ---
{prescription if prescription else 'No medication prescribed.'}

Take care of your health!

Regards,
Unthinkable Health Team"""
            )
            mail.send(msg)
        except Exception as e:
            print("Failed to send post-visit email:", e)

    return jsonify({
        "message": "Appointment completed successfully",
        "appointment": {
            "id": appointment.id,
            "status": appointment.status,
            "clinical_notes": appointment.clinical_notes,
            "prescription": appointment.prescription,
            "post_visit_summary": appointment.post_visit_summary
        }
    }), 200


# ==========================================================
# AVAILABLE SLOTS
# ==========================================================

@appointment_bp.route("/available-slots", methods=["GET"])
@jwt_required()
def get_available_slots():
    doctor_id = request.args.get("doctor_id", type=int)
    date_str = request.args.get("date")

    if not doctor_id or not date_str:
        return jsonify({"message": "doctor_id and date are required"}), 400

    try:
        date = datetime.strptime(date_str, "%Y-%m-%d").date()
    except ValueError:
        return jsonify({"message": "Invalid date format, use YYYY-MM-DD"}), 400

    # Check if doctor is on leave
    leave = DoctorLeave.query.filter_by(doctor_id=doctor_id, leave_date=date).first()
    if leave:
        return jsonify({
            "date": date_str,
            "doctor_id": doctor_id,
            "is_on_leave": True,
            "leave_reason": leave.reason,
            "available_slots": []
        }), 200

    # Get doctor working hours & slot duration
    doctor = User.query.get(doctor_id)
    if not doctor or not doctor.doctor_profile:
        return jsonify({"message": "Doctor not found"}), 404

    profile = doctor.doctor_profile
    start_str = profile.start_time or "09:00"
    end_str = profile.end_time or "17:00"
    duration = profile.slot_duration_mins or 30

    start_h, start_m = map(int, start_str.split(":"))
    end_h, end_m = map(int, end_str.split(":"))

    current_slot = datetime.combine(date, time(start_h, start_m))
    end_time_boundary = datetime.combine(date, time(end_h, end_m))

    start_of_day = datetime.combine(date, time.min)
    end_of_day = datetime.combine(date, time.max)

    existing_appointments = Appointment.query.filter(
        Appointment.doctor_id == doctor_id,
        Appointment.start_time >= start_of_day,
        Appointment.start_time < end_of_day,
        Appointment.status == "scheduled"
    ).all()

    booked_start_times = {apt.start_time for apt in existing_appointments}

    available_slots = []
    while current_slot + timedelta(minutes=duration) <= end_time_boundary:
        if current_slot not in booked_start_times:
            available_slots.append(current_slot.isoformat())
        current_slot += timedelta(minutes=duration)

    return jsonify({
        "date": date_str,
        "doctor_id": doctor_id,
        "is_on_leave": False,
        "available_slots": available_slots
    }), 200

