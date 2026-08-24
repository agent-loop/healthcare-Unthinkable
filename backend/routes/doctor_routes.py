from flask import Blueprint, request, jsonify
from flask_jwt_extended import jwt_required, get_jwt_identity, get_jwt
from datetime import datetime
from flask_mail import Message

try:
    from ..models import User, DoctorProfile, DoctorLeave, Appointment
    from ..extensions import db, mail
except (ImportError, ValueError):
    from models import User, DoctorProfile, DoctorLeave, Appointment
    from extensions import db, mail

doctor_bp = Blueprint("doctor", __name__, url_prefix="/api/doctors")


@doctor_bp.route("/", methods=["GET"])
@jwt_required(optional=True)
def list_doctors():
    doctors = (
        User.query.filter_by(role="doctor")
        .join(DoctorProfile, DoctorProfile.user_id == User.id)
        .all()
    )

    result = []
    for doc in doctors:
        profile = doc.doctor_profile
        result.append(
            {
                "id": doc.id,
                "name": doc.name,
                "email": doc.email,
                "specialty": profile.specialty if profile else None,
                "experience_years": profile.experience_years if profile else 0,
                "rating": profile.rating if profile else 0.0,
                "start_time": profile.start_time if profile else "09:00",
                "end_time": profile.end_time if profile else "17:00",
                "slot_duration_mins": profile.slot_duration_mins if profile else 30,
            }
        )

    return jsonify(result), 200


@doctor_bp.route("/schedule", methods=["PUT"])
@jwt_required()
def update_schedule():
    """Doctor or Admin updates doctor working hours & slot duration"""
    claims = get_jwt()
    role = claims.get("role")
    user_id = int(get_jwt_identity())

    data = request.get_json()
    doctor_id = data.get("doctor_id", user_id) if role == "admin" else user_id

    if role not in ["doctor", "admin"]:
        return jsonify({"message": "Unauthorized"}), 403

    doctor = User.query.filter_by(id=doctor_id, role="doctor").first()
    if not doctor or not doctor.doctor_profile:
        return jsonify({"message": "Doctor profile not found"}), 404

    profile = doctor.doctor_profile
    if "start_time" in data:
        profile.start_time = data["start_time"]
    if "end_time" in data:
        profile.end_time = data["end_time"]
    if "slot_duration_mins" in data:
        profile.slot_duration_mins = int(data["slot_duration_mins"])

    db.session.commit()

    return jsonify({
        "message": "Schedule updated successfully",
        "schedule": {
            "start_time": profile.start_time,
            "end_time": profile.end_time,
            "slot_duration_mins": profile.slot_duration_mins
        }
    }), 200


@doctor_bp.route("/leave", methods=["GET"])
@jwt_required()
def get_doctor_leaves():
    """Get leave dates for a doctor"""
    claims = get_jwt()
    role = claims.get("role")
    user_id = int(get_jwt_identity())

    doctor_id = request.args.get("doctor_id", type=int)
    if not doctor_id or role == "doctor":
        doctor_id = user_id

    leaves = DoctorLeave.query.filter_by(doctor_id=doctor_id).order_by(DoctorLeave.leave_date.asc()).all()

    result = []
    for l in leaves:
        result.append({
            "id": l.id,
            "doctor_id": l.doctor_id,
            "leave_date": l.leave_date.strftime("%Y-%m-%d"),
            "reason": l.reason,
            "created_at": l.created_at.isoformat()
        })

    return jsonify(result), 200


@doctor_bp.route("/leave", methods=["POST"])
@jwt_required()
def add_doctor_leave():
    """Doctor or Admin marks a doctor on leave for a specific date and cancels existing appointments"""
    claims = get_jwt()
    role = claims.get("role")
    user_id = int(get_jwt_identity())

    data = request.get_json()
    doctor_id = data.get("doctor_id", user_id) if role == "admin" else user_id
    leave_date_str = data.get("leave_date")
    reason = data.get("reason", "Doctor on leave")

    if not leave_date_str:
        return jsonify({"message": "leave_date is required (YYYY-MM-DD)"}), 400

    try:
        leave_date = datetime.strptime(leave_date_str, "%Y-%m-%d").date()
    except ValueError:
        return jsonify({"message": "Invalid date format, use YYYY-MM-DD"}), 400

    doctor = User.query.filter_by(id=doctor_id, role="doctor").first()
    if not doctor:
        return jsonify({"message": "Doctor not found"}), 404

    # Check if leave already exists
    existing = DoctorLeave.query.filter_by(doctor_id=doctor_id, leave_date=leave_date).first()
    if existing:
        return jsonify({"message": "Leave already recorded for this date"}), 400

    leave = DoctorLeave(doctor_id=doctor_id, leave_date=leave_date, reason=reason)
    db.session.add(leave)

    # Cancel all scheduled appointments on that leave date & notify patients
    start_of_day = datetime.combine(leave_date, datetime.min.time())
    end_of_day = datetime.combine(leave_date, datetime.max.time())

    affected_appointments = Appointment.query.filter(
        Appointment.doctor_id == doctor_id,
        Appointment.start_time >= start_of_day,
        Appointment.start_time <= end_of_day,
        Appointment.status == "scheduled"
    ).all()

    cancelled_count = len(affected_appointments)
    for apt in affected_appointments:
        apt.status = "cancelled"
        patient = User.query.get(apt.patient_id)
        if patient and patient.email:
            try:
                msg = Message(
                    subject="IMPORTANT: Appointment Cancelled - Doctor on Leave",
                    recipients=[patient.email],
                    body=f"""Dear {patient.name},

We regret to inform you that Dr. {doctor.name} will be on leave on {leave_date_str} ({reason}).

Your appointment scheduled for {apt.start_time.strftime('%H:%M')} has been cancelled. Please log in to Unthinkable Health to reschedule your visit.

We apologize for any inconvenience.

Regards,
Unthinkable Health Team"""
                )
                mail.send(msg)
            except Exception as e:
                print(f"Failed to send leave cancellation email to {patient.email}: {e}")

    db.session.commit()

    return jsonify({
        "message": f"Leave added for {leave_date_str}. {cancelled_count} appointments cancelled and patients notified.",
        "leave": {
            "id": leave.id,
            "leave_date": leave_date_str,
            "reason": reason,
            "cancelled_appointments_count": cancelled_count
        }
    }), 201


@doctor_bp.route("/leave/<int:leave_id>", methods=["DELETE"])
@jwt_required()
def delete_doctor_leave(leave_id):
    """Delete doctor leave"""
    claims = get_jwt()
    role = claims.get("role")
    user_id = int(get_jwt_identity())

    leave = DoctorLeave.query.get(leave_id)
    if not leave:
        return jsonify({"message": "Leave record not found"}), 404

    if role == "doctor" and leave.doctor_id != user_id:
        return jsonify({"message": "Unauthorized"}), 403

    db.session.delete(leave)
    db.session.commit()

    return jsonify({"message": "Leave cancelled successfully"}), 200

