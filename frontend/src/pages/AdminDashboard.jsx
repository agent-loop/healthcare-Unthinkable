import { useEffect, useState } from "react";
import api from "../api/client.js";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import {
  Users,
  UserCheck,
  Calendar,
  Clock,
  Plus,
  Edit2,
  Trash2,
  Star,
  X,
  Loader,
  ShieldCheck,
  Stethoscope,
  Activity,
  CheckCircle,
} from "lucide-react";

export default function AdminDashboard() {
  const [analytics, setAnalytics] = useState(null);
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    specialty: "",
    experience_years: 0,
    rating: 0.0,
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [formLoading, setFormLoading] = useState(false);

  const loadAnalytics = async () => {
    try {
      const res = await api.get("/api/admin/analytics");
      setAnalytics(res.data);
    } catch (err) {
      console.error("Failed to load analytics:", err);
    }
  };

  const loadDoctors = async () => {
    try {
      const res = await api.get("/api/admin/doctors");
      setDoctors(res.data);
    } catch (err) {
      console.error("Failed to load doctors:", err);
    }
  };

  const loadAppointments = async () => {
    try {
      const res = await api.get("/api/admin/appointments");
      setAppointments(res.data);
    } catch (err) {
      console.error("Failed to load appointments:", err);
    }
  };

  useEffect(() => {
    loadAnalytics();
    loadDoctors();
    loadAppointments();
  }, []);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCreateDoctor = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setFormLoading(true);
    try {
      await api.post("/api/admin/doctors", formData);
      setMessage("Physician provisioned successfully.");
      setShowCreateForm(false);
      resetForm();
      loadDoctors();
      loadAnalytics();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create physician profile");
    } finally {
      setFormLoading(false);
    }
  };

  const handleEditDoctor = (doctor) => {
    setEditingDoctor(doctor);
    setFormData({
      name: doctor.name,
      email: doctor.email,
      password: "",
      specialty: doctor.specialty,
      experience_years: doctor.experience_years || 0,
      rating: doctor.rating || 0.0,
    });
    setShowCreateForm(true);
  };

  const handleUpdateDoctor = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setFormLoading(true);
    try {
      const updateData = { ...formData };
      if (!updateData.password) delete updateData.password;
      await api.put(`/api/admin/doctors/${editingDoctor.id}`, updateData);
      setMessage("Physician details updated successfully.");
      setShowCreateForm(false);
      setEditingDoctor(null);
      resetForm();
      loadDoctors();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update physician profile");
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteDoctor = async (doctorId) => {
    if (!window.confirm("Are you sure you want to remove this physician account?")) return;
    try {
      await api.delete(`/api/admin/doctors/${doctorId}`);
      setMessage("Physician account removed.");
      loadDoctors();
      loadAnalytics();
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete physician");
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      password: "",
      specialty: "",
      experience_years: 0,
      rating: 0.0,
    });
  };

  const getInitials = (name) =>
    name
      .split(" ")
      .map((w) => w[0])
      .slice(0, 2)
      .join("");

  const statusClass = (status) => {
    if (status === "scheduled") return "status-scheduled";
    if (status === "completed") return "status-completed";
    return "status-cancelled";
  };

  return (
    <div className="page-content">
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginBottom: "2rem", flexWrap: "wrap", gap: "1rem" }}>
        <div>
          <div className="text-label" style={{ marginBottom: "0.4rem" }}>Executive Oversight</div>
          <h1 className="section-title">Hospital Administration Command</h1>
        </div>

        <button
          onClick={() => {
            setEditingDoctor(null);
            resetForm();
            setShowCreateForm(true);
          }}
          className="btn-primary"
        >
          <Plus size={16} />
          Provision Physician
        </button>
      </div>

      {/* Analytics Overview */}
      {analytics && (
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "1.25rem",
            marginBottom: "2.5rem",
          }}
        >
          <motion.div
            className="glass stat-card"
            style={{ "--accent-color": "var(--teal)" }}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.05 }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <div className="stat-number" style={{ color: "var(--teal-light)" }}>{analytics.total_doctors}</div>
                <div className="stat-label">Active Physicians</div>
              </div>
              <div style={{ padding: "0.75rem", background: "rgba(13,148,136,0.12)", borderRadius: 10, color: "var(--teal-light)" }}>
                <Stethoscope size={20} />
              </div>
            </div>
          </motion.div>

          <motion.div
            className="glass stat-card"
            style={{ "--accent-color": "#818cf8" }}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <div className="stat-number" style={{ color: "#a5b4fc" }}>{analytics.total_patients}</div>
                <div className="stat-label">Registered Patients</div>
              </div>
              <div style={{ padding: "0.75rem", background: "rgba(99,102,241,0.12)", borderRadius: 10, color: "#a5b4fc" }}>
                <Users size={20} />
              </div>
            </div>
          </motion.div>

          <motion.div
            className="glass stat-card"
            style={{ "--accent-color": "#38bdf8" }}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <div className="stat-number" style={{ color: "#7dd3fc" }}>{analytics.total_appointments}</div>
                <div className="stat-label">Total Appointments</div>
              </div>
              <div style={{ padding: "0.75rem", background: "rgba(56,189,248,0.12)", borderRadius: 10, color: "#7dd3fc" }}>
                <Activity size={20} />
              </div>
            </div>
          </motion.div>

          <motion.div
            className="glass stat-card"
            style={{ "--accent-color": "#34d399" }}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
              <div>
                <div className="stat-number" style={{ color: "#6ee7b7" }}>{analytics.upcoming_appointments}</div>
                <div className="stat-label">Upcoming Slots</div>
              </div>
              <div style={{ padding: "0.75rem", background: "rgba(52,211,153,0.12)", borderRadius: 10, color: "#6ee7b7" }}>
                <Calendar size={20} />
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Global Alerts */}
      <AnimatePresence>
        {message && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="alert-success" style={{ marginBottom: "1.5rem" }}>
            {message}
          </motion.div>
        )}
        {error && (
          <motion.div initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="alert-error" style={{ marginBottom: "1.5rem" }}>
            {error}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Physician Roster */}
      <div className="glass" style={{ padding: "2rem", marginBottom: "2.5rem" }}>
        <div style={{ marginBottom: "1.5rem" }}>
          <div className="text-label" style={{ marginBottom: "0.3rem" }}>Staff Management</div>
          <h2 className="section-title" style={{ fontSize: "1.3rem" }}>Medical Staff Roster ({doctors.length})</h2>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))",
            gap: "1.25rem",
          }}
        >
          {doctors.map((doc) => (
            <motion.div
              key={doc.id}
              className="glass-light"
              style={{ padding: "1.25rem", display: "flex", flexDirection: "column", justifyContent: "space-between" }}
              whileHover={{ y: -2 }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "0.875rem", marginBottom: "0.75rem" }}>
                  <div className="doctor-avatar" style={{ width: 44, height: 44 }}>{getInitials(doc.name)}</div>
                  <div>
                    <h3 style={{ fontWeight: 700, fontSize: "1rem", color: "var(--white)" }}>Dr. {doc.name}</h3>
                    <p style={{ fontSize: "0.8rem", color: "var(--teal-light)", fontWeight: 600 }}>{doc.specialty}</p>
                  </div>
                </div>

                <div style={{ fontSize: "0.78rem", color: "rgba(248,250,252,0.5)", marginBottom: "0.5rem" }}>
                  {doc.email}
                </div>

                <div style={{ display: "flex", gap: "1rem", fontSize: "0.75rem", color: "rgba(248,250,252,0.4)" }}>
                  <span>{doc.experience_years || 0} Years Experience</span>
                  <span style={{ display: "flex", alignItems: "center", gap: "0.2rem" }}>
                    <Star size={11} style={{ color: "#fbbf24" }} />
                    {doc.rating ? doc.rating.toFixed(1) : "5.0"}
                  </span>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "0.5rem",
                  marginTop: "1.25rem",
                  paddingTop: "0.75rem",
                  borderTop: "1px solid rgba(248,250,252,0.06)",
                }}
              >
                <button
                  onClick={() => handleEditDoctor(doc)}
                  className="btn-ghost btn-sm"
                  style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}
                >
                  <Edit2 size={12} /> Edit
                </button>
                <button
                  onClick={() => handleDeleteDoctor(doc.id)}
                  className="btn-danger btn-sm"
                  style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}
                >
                  <Trash2 size={12} /> Remove
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* System-Wide Appointments Activity */}
      <div className="glass" style={{ padding: "2rem" }}>
        <div style={{ marginBottom: "1.5rem" }}>
          <div className="text-label" style={{ marginBottom: "0.3rem" }}>System Audit</div>
          <h2 className="section-title" style={{ fontSize: "1.3rem" }}>All Scheduled & Past Consultations</h2>
        </div>

        {appointments.length === 0 ? (
          <p style={{ color: "rgba(248,250,252,0.3)", fontSize: "0.85rem", textAlign: "center", padding: "2rem" }}>
            No appointments on record.
          </p>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", maxHeight: 420, overflowY: "auto" }}>
            {appointments.map((apt) => (
              <div
                key={apt.id}
                className="appointment-card"
                style={{
                  "--card-accent":
                    apt.status === "completed"
                      ? "#818cf8"
                      : apt.status === "cancelled"
                      ? "var(--crimson)"
                      : "var(--teal)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem", flexWrap: "wrap" }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: "0.95rem", color: "var(--white)", marginBottom: "0.2rem" }}>
                      {apt.patient.name} <span style={{ color: "rgba(248,250,252,0.4)" }}>→</span> Dr. {apt.doctor.name}
                    </div>
                    <div style={{ fontSize: "0.78rem", color: "var(--teal-light)", marginBottom: "0.4rem" }}>
                      {apt.doctor.specialty}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.8rem", color: "rgba(248,250,252,0.4)" }}>
                      <Clock size={12} />
                      {new Date(apt.start_time).toLocaleString()}
                    </div>
                    {apt.reason && (
                      <div style={{ fontSize: "0.78rem", color: "rgba(248,250,252,0.6)", marginTop: "0.3rem" }}>
                        Intake Reason: {apt.reason}
                      </div>
                    )}
                  </div>
                  <span className={statusClass(apt.status)}>{apt.status}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create / Edit Physician Modal */}
      <AnimatePresence>
        {showCreateForm && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => e.target === e.currentTarget && setShowCreateForm(false)}
          >
            <motion.div
              className="modal-box"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.5rem" }}>
                <div>
                  <div className="text-label" style={{ marginBottom: "0.3rem" }}>Staff Credentialing</div>
                  <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "1.5rem", color: "var(--white)" }}>
                    {editingDoctor ? "Update Physician Profile" : "Provision Physician Profile"}
                  </h2>
                </div>
                <button
                  onClick={() => setShowCreateForm(false)}
                  style={{ background: "none", border: "none", color: "rgba(248,250,252,0.4)", cursor: "pointer" }}
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={editingDoctor ? handleUpdateDoctor : handleCreateDoctor} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                  <div>
                    <label className="input-label">Full Name</label>
                    <input
                      type="text"
                      name="name"
                      placeholder="e.g. Sarah Jenkins"
                      value={formData.name}
                      onChange={handleInputChange}
                      required
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="input-label">Email Address</label>
                    <input
                      type="email"
                      name="email"
                      placeholder="physician@hospital.com"
                      value={formData.email}
                      onChange={handleInputChange}
                      required
                      className="input-field"
                    />
                  </div>
                </div>

                <div>
                  <label className="input-label">
                    {editingDoctor ? "Password (leave blank to maintain current)" : "Initial Password"}
                  </label>
                  <input
                    type="password"
                    name="password"
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={handleInputChange}
                    required={!editingDoctor}
                    className="input-field"
                  />
                </div>

                <div>
                  <label className="input-label">Clinical Specialty</label>
                  <input
                    type="text"
                    name="specialty"
                    placeholder="e.g. Cardiology, Neurology, Pediatrics"
                    value={formData.specialty}
                    onChange={handleInputChange}
                    required
                    className="input-field"
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
                  <div>
                    <label className="input-label">Experience (Years)</label>
                    <input
                      type="number"
                      name="experience_years"
                      placeholder="e.g. 10"
                      value={formData.experience_years}
                      onChange={handleInputChange}
                      min="0"
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="input-label">Initial Rating (0 - 5.0)</label>
                    <input
                      type="number"
                      name="rating"
                      placeholder="4.9"
                      value={formData.rating}
                      onChange={handleInputChange}
                      min="0"
                      max="5"
                      step="0.1"
                      className="input-field"
                    />
                  </div>
                </div>

                <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", marginTop: "1rem" }}>
                  <button
                    type="button"
                    onClick={() => setShowCreateForm(false)}
                    className="btn-ghost"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="btn-primary"
                    disabled={formLoading}
                  >
                    {formLoading ? (
                      <Loader size={14} style={{ animation: "spin 0.8s linear infinite" }} />
                    ) : editingDoctor ? (
                      "Save Profile Changes"
                    ) : (
                      "Provision Account"
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
