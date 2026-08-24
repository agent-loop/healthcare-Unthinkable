from datetime import datetime
try:
    from .extensions import db, bcrypt
except (ImportError, ValueError):
    from extensions import db, bcrypt

class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(255), unique=True, nullable=False)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), nullable=False)  # "admin", "patient", or "doctor"

    patient_profile = db.relationship("PatientProfile", backref="user", uselist=False)
    doctor_profile = db.relationship("DoctorProfile", backref="user", uselist=False)
    leaves = db.relationship("DoctorLeave", backref="user", lazy=True, cascade="all, delete-orphan")

    def set_password(self, password: str):
        self.password_hash = bcrypt.generate_password_hash(password).decode("utf-8")

    def check_password(self, password: str) -> bool:
        return bcrypt.check_password_hash(self.password_hash, password)


class PatientProfile(db.Model):
    __tablename__ = "patient_profiles"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    age = db.Column(db.Integer)
    gender = db.Column(db.String(20))


class DoctorProfile(db.Model):
    __tablename__ = "doctor_profiles"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    specialty = db.Column(db.String(120), nullable=False)
    experience_years = db.Column(db.Integer, default=0)
    rating = db.Column(db.Float, default=0.0)
    start_time = db.Column(db.String(10), default="09:00")
    end_time = db.Column(db.String(10), default="17:00")
    slot_duration_mins = db.Column(db.Integer, default=30)


class DoctorLeave(db.Model):
    __tablename__ = "doctor_leaves"

    id = db.Column(db.Integer, primary_key=True)
    doctor_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    leave_date = db.Column(db.Date, nullable=False)
    reason = db.Column(db.String(255))
    created_at = db.Column(db.DateTime, default=datetime.utcnow)


class Appointment(db.Model):
    __tablename__ = "appointments"

    id = db.Column(db.Integer, primary_key=True)
    patient_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    doctor_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    start_time = db.Column(db.DateTime, nullable=False)
    end_time = db.Column(db.DateTime, nullable=False)
    status = db.Column(db.String(20), default="scheduled")  # scheduled / cancelled / completed
    reason = db.Column(db.String(255))
    
    # AI & Clinical Pre-Visit
    symptoms = db.Column(db.Text)
    pre_visit_summary = db.Column(db.Text)
    urgency_level = db.Column(db.String(20), default="Low") # Low, Medium, High, Critical
    
    # Clinical Post-Visit & Prescription
    clinical_notes = db.Column(db.Text)
    prescription = db.Column(db.Text) # Stored as JSON string
    post_visit_summary = db.Column(db.Text)
    
    # Google Calendar Integration
    google_event_id = db.Column(db.String(255))
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    patient = db.relationship("User", foreign_keys=[patient_id], backref="patient_appointments")
    doctor = db.relationship("User", foreign_keys=[doctor_id], backref="doctor_appointments")


class FailedEmail(db.Model):
    __tablename__ = "failed_emails"

    id = db.Column(db.Integer, primary_key=True)
    recipient = db.Column(db.String(255), nullable=False)
    subject = db.Column(db.String(255), nullable=False)
    body = db.Column(db.Text, nullable=False)
    attempts = db.Column(db.Integer, default=0)
    status = db.Column(db.String(20), default="pending")  # pending / sent / failed
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
