import { useEffect, useState } from "react";
import api from "../api/client.js";
import CalendarBooking from "../components/CalendarBooking.jsx";
import UrgencyBadge from "../components/UrgencyBadge.jsx";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import {
  Calendar,
  Brain,
  CalendarDays,
  Star,
  Clock,
  X,
  Pill,
  FileText,
  Loader,
  ArrowRight,
  ChevronRight,
  XCircle,
} from "lucide-react";

const TABS = [
  { id: "book", label: "Book Appointment", Icon: CalendarDays },
  { id: "appointments", label: "My Appointments", Icon: Calendar },
  { id: "ai", label: "Symptom Analysis", Icon: Brain },
];

export default function PatientDashboard() {
  const [doctors, setDoctors] = useState([]);
  const [appointments, setAppointments] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [activeTab, setActiveTab] = useState("book");
  const [symptoms, setSymptoms] = useState("");
  const [aiRecommendation, setAiRecommendation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [viewSummaryApt, setViewSummaryApt] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);

  const loadDoctors = async () => {
    try {
      const res = await api.get("/api/doctors/");
      setDoctors(res.data);
    } catch {}
  };

  const loadAppointments = async () => {
    try {
      const res = await api.get("/api/appointments/my");
      setAppointments(res.data);
    } catch {}
  };

  useEffect(() => {
    loadDoctors();
    loadAppointments();
  }, []);

  const handleBookingSuccess = () => {
    loadAppointments();
    setActiveTab("appointments");
  };

  const handleAiRecommend = async () => {
    if (!symptoms.trim()) return;
    setLoading(true);
    setAiRecommendation(null);
    try {
      const res = await api.post("/api/ai/recommend-doctor", { symptoms });
      setAiRecommendation(res.data);
    } catch {}
    finally { setLoading(false); }
  };

  const handleCancelAppointment = async (id) => {
    if (!window.confirm("Cancel this appointment?")) return;
    setCancellingId(id);
    try {
      await api.post(`/api/appointments/${id}/cancel`);
      loadAppointments();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to cancel");
    } finally {
      setCancellingId(null);
    }
  };

  const upcoming = appointments.filter(
    (a) => new Date(a.start_time) > new Date() && a.status === "scheduled"
  );
  const past = appointments.filter(
    (a) => new Date(a.start_time) <= new Date() || a.status !== "scheduled"
  );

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
      <div style={{ marginBottom: "2rem" }}>
        <div className="text-label" style={{ marginBottom: "0.4rem" }}>Patient Portal</div>
        <h1 className="section-title">Your Health Dashboard</h1>
      </div>

      {/* Tabs */}
      <div className="tabs-bar" style={{ marginBottom: "2rem" }}>
        {TABS.map(({ id, label, Icon }) => (
          <button
            key={id}
            onClick={() => setActiveTab(id)}
            className={`tab-btn ${activeTab === id ? "active" : ""}`}
          >
            <span style={{ display: "flex", alignItems: "center", gap: "0.4rem", justifyContent: "center" }}>
              <Icon size={14} />
              {label}
              {id === "appointments" && appointments.length > 0 && (
                <span
                  style={{
                    padding: "0 6px",
                    background: activeTab === id ? "rgba(255,255,255,0.2)" : "rgba(13,148,136,0.2)",
                    color: activeTab === id ? "white" : "var(--teal-light)",
                    borderRadius: 999,
                    fontSize: "0.7rem",
                    fontWeight: 700,
                  }}
                >
                  {appointments.length}
                </span>
              )}
            </span>
          </button>
        ))}
      </div>

      {/* ── Book Tab ── */}
      <AnimatePresence mode="wait">
        {activeTab === "book" && (
          <motion.div
            key="book"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}
          >
            <div className="glass" style={{ padding: "2rem" }}>
              <div style={{ marginBottom: "1.5rem" }}>
                <div className="text-label" style={{ marginBottom: "0.4rem" }}>Step 1</div>
                <h2 className="section-title">Select a Physician</h2>
              </div>
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(250px, 1fr))",
                  gap: "1rem",
                }}
              >
                {doctors.map((doc) => (
                  <motion.div
                    key={doc.id}
                    onClick={() => setSelectedDoctor(doc.id)}
                    className={`doctor-card ${selectedDoctor === doc.id ? "selected" : ""}`}
                    whileHover={{ y: -2 }}
                    whileTap={{ scale: 0.98 }}
                  >
                    <div style={{ display: "flex", alignItems: "flex-start", gap: "0.875rem" }}>
                      <div className="doctor-avatar">{getInitials(doc.name)}</div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div
                          style={{
                            fontWeight: 700,
                            fontSize: "0.95rem",
                            color: "var(--white)",
                            marginBottom: "0.2rem",
                          }}
                        >
                          Dr. {doc.name}
                        </div>
                        <div
                          style={{
                            fontSize: "0.78rem",
                            color: "var(--teal-light)",
                            fontWeight: 600,
                            marginBottom: "0.5rem",
                          }}
                        >
                          {doc.specialty}
                        </div>
                        <div
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: "0.75rem",
                            fontSize: "0.75rem",
                            color: "rgba(248,250,252,0.4)",
                          }}
                        >
                          {doc.rating && (
                            <span style={{ display: "flex", alignItems: "center", gap: "0.2rem" }}>
                              <Star size={11} style={{ color: "#fbbf24" }} />
                              {doc.rating.toFixed(1)}
                            </span>
                          )}
                          <span style={{ display: "flex", alignItems: "center", gap: "0.2rem" }}>
                            <Clock size={11} />
                            {doc.slot_duration_mins || 30}m slots
                          </span>
                        </div>
                      </div>
                      {selectedDoctor === doc.id && (
                        <ChevronRight size={16} style={{ color: "var(--teal-light)", flexShrink: 0 }} />
                      )}
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>

            {selectedDoctor && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.35 }}
              >
                <div style={{ marginBottom: "1rem" }}>
                  <div className="text-label" style={{ marginBottom: "0.2rem" }}>Step 2</div>
                </div>
                <CalendarBooking doctorId={selectedDoctor} onBookingSuccess={handleBookingSuccess} />
              </motion.div>
            )}
          </motion.div>
        )}

        {/* ── Appointments Tab ── */}
        {activeTab === "appointments" && (
          <motion.div
            key="appointments"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}
          >
            {/* Upcoming */}
            <div className="glass" style={{ padding: "2rem" }}>
              <h2 className="section-title" style={{ marginBottom: "1.25rem", fontSize: "1.2rem" }}>
                Upcoming Appointments
              </h2>
              {upcoming.length === 0 ? (
                <div
                  style={{
                    textAlign: "center",
                    padding: "2.5rem",
                    color: "rgba(248,250,252,0.3)",
                    fontSize: "0.9rem",
                  }}
                >
                  No upcoming appointments.{" "}
                  <button
                    onClick={() => setActiveTab("book")}
                    style={{
                      color: "var(--teal-light)",
                      background: "none",
                      border: "none",
                      cursor: "pointer",
                      fontWeight: 600,
                      fontSize: "0.9rem",
                    }}
                  >
                    Book one now →
                  </button>
                </div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {upcoming.map((apt) => (
                    <motion.div
                      key={apt.id}
                      className="appointment-card"
                      style={{ "--card-accent": "var(--teal)" }}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.625rem", marginBottom: "0.25rem", flexWrap: "wrap" }}>
                            <span style={{ fontWeight: 700, color: "var(--white)", fontSize: "0.95rem" }}>
                              Dr. {apt.doctor.name}
                            </span>
                            <UrgencyBadge urgency={apt.urgency_level} />
                          </div>
                          <div style={{ fontSize: "0.78rem", color: "var(--teal-light)", fontWeight: 600, marginBottom: "0.5rem" }}>
                            {apt.doctor.specialty}
                          </div>
                          <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.82rem", color: "rgba(248,250,252,0.5)" }}>
                            <Calendar size={12} />
                            {format(new Date(apt.start_time), "MMMM d, yyyy 'at' h:mm a")}
                          </div>
                          {apt.pre_visit_summary && (
                            <div
                              className="alert-info"
                              style={{ marginTop: "0.875rem", fontSize: "0.8rem" }}
                            >
                              <div style={{ fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: "var(--teal-light)", marginBottom: "0.3rem" }}>
                                Clinical Pre-Analysis
                              </div>
                              {apt.pre_visit_summary}
                            </div>
                          )}
                        </div>
                        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.5rem" }}>
                          <span className={statusClass(apt.status)}>{apt.status}</span>
                          <button
                            onClick={() => handleCancelAppointment(apt.id)}
                            className="btn-danger btn-sm"
                            disabled={cancellingId === apt.id}
                          >
                            {cancellingId === apt.id ? <Loader size={11} /> : <XCircle size={11} />}
                            Cancel
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </div>

            {/* Past */}
            <div className="glass" style={{ padding: "2rem" }}>
              <h2 className="section-title" style={{ marginBottom: "1.25rem", fontSize: "1.2rem" }}>
                Visit History
              </h2>
              {past.length === 0 ? (
                <p style={{ color: "rgba(248,250,252,0.3)", fontSize: "0.9rem" }}>No past appointments.</p>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {past.map((apt) => (
                    <div
                      key={apt.id}
                      className="appointment-card"
                      style={{
                        "--card-accent":
                          apt.status === "completed"
                            ? "#818cf8"
                            : apt.status === "cancelled"
                            ? "var(--crimson)"
                            : "rgba(248,250,252,0.15)",
                        opacity: apt.status === "cancelled" ? 0.7 : 1,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                        <div>
                          <div style={{ fontWeight: 700, color: "var(--white)", fontSize: "0.95rem", marginBottom: "0.2rem" }}>
                            Dr. {apt.doctor.name}
                          </div>
                          <div style={{ fontSize: "0.78rem", color: "var(--teal-light)", fontWeight: 600, marginBottom: "0.4rem" }}>
                            {apt.doctor.specialty}
                          </div>
                          <div style={{ fontSize: "0.82rem", color: "rgba(248,250,252,0.4)", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                            <Calendar size={12} />
                            {format(new Date(apt.start_time), "MMMM d, yyyy 'at' h:mm a")}
                          </div>
                          {apt.status === "completed" && (
                            <button
                              onClick={() => setViewSummaryApt(apt)}
                              className="btn-primary btn-sm"
                              style={{ marginTop: "0.875rem" }}
                            >
                              <FileText size={12} />
                              View Summary & Prescription
                            </button>
                          )}
                        </div>
                        <span className={statusClass(apt.status)}>{apt.status}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* ── AI Symptom Tab ── */}
        {activeTab === "ai" && (
          <motion.div
            key="ai"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
          >
            <div className="glass" style={{ padding: "2rem" }}>
              <div style={{ marginBottom: "1.5rem" }}>
                <div className="text-label" style={{ marginBottom: "0.4rem" }}>Clinical Intelligence</div>
                <h2 className="section-title">Specialist Recommendation</h2>
                <p style={{ fontSize: "0.875rem", color: "rgba(248,250,252,0.45)", marginTop: "0.5rem" }}>
                  Describe your symptoms in detail and our clinical analysis engine will recommend the most appropriate specialist.
                </p>
              </div>

              <textarea
                className="textarea-field"
                rows={6}
                placeholder="Describe your symptoms in detail — e.g. severe headache on left side, nausea for 2 days, light sensitivity..."
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                style={{ marginBottom: "1rem" }}
              />

              <button
                onClick={handleAiRecommend}
                disabled={loading || !symptoms.trim()}
                className="btn-primary"
                style={{ marginBottom: "1.5rem" }}
              >
                {loading ? (
                  <>
                    <Loader size={15} style={{ animation: "spin 0.8s linear infinite" }} />
                    <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
                    Analyzing symptoms...
                  </>
                ) : (
                  <>
                    <Brain size={15} />
                    Analyze & Recommend
                  </>
                )}
              </button>

              <AnimatePresence>
                {aiRecommendation && (
                  <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    style={{
                      padding: "1.5rem",
                      background: "rgba(13,148,136,0.06)",
                      border: "1px solid rgba(13,148,136,0.2)",
                      borderRadius: 14,
                    }}
                  >
                    <div className="text-label" style={{ marginBottom: "0.75rem" }}>Recommendation</div>
                    <p
                      style={{
                        fontSize: "1.05rem",
                        fontFamily: "var(--font-serif)",
                        color: "var(--white)",
                        marginBottom: "1rem",
                        lineHeight: 1.5,
                      }}
                    >
                      {aiRecommendation.message}
                    </p>

                    {aiRecommendation.specialty && (
                      <div>
                        <p style={{ fontSize: "0.78rem", fontWeight: 600, color: "rgba(248,250,252,0.4)", marginBottom: "0.75rem", letterSpacing: "0.06em", textTransform: "uppercase" }}>
                          Available Specialists
                        </p>
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "0.75rem" }}>
                          {doctors
                            .filter((d) => d.specialty === aiRecommendation.specialty)
                            .map((doc) => (
                              <div
                                key={doc.id}
                                style={{
                                  padding: "0.875rem",
                                  background: "rgba(0,0,0,0.3)",
                                  border: "1px solid rgba(248,250,252,0.08)",
                                  borderRadius: 10,
                                  display: "flex",
                                  alignItems: "center",
                                  gap: "0.75rem",
                                }}
                              >
                                <div className="doctor-avatar" style={{ width: 36, height: 36, fontSize: "0.9rem" }}>
                                  {getInitials(doc.name)}
                                </div>
                                <div>
                                  <div style={{ fontWeight: 700, fontSize: "0.875rem", color: "var(--white)" }}>
                                    Dr. {doc.name}
                                  </div>
                                  <div style={{ fontSize: "0.72rem", color: "var(--teal-light)" }}>
                                    {doc.specialty}
                                  </div>
                                </div>
                              </div>
                            ))}
                        </div>
                        <button
                          onClick={() => { setActiveTab("book"); }}
                          className="btn-primary"
                          style={{ marginTop: "1.25rem" }}
                        >
                          Book with a Specialist <ArrowRight size={14} />
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Visit Summary Modal */}
      <AnimatePresence>
        {viewSummaryApt && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => e.target === e.currentTarget && setViewSummaryApt(null)}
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
                  <div className="text-label" style={{ marginBottom: "0.3rem" }}>Visit Record</div>
                  <h2
                    style={{
                      fontFamily: "var(--font-serif)",
                      fontSize: "1.4rem",
                      color: "var(--white)",
                    }}
                  >
                    Dr. {viewSummaryApt.doctor.name}
                  </h2>
                  <p style={{ fontSize: "0.8rem", color: "rgba(248,250,252,0.4)", marginTop: "0.25rem" }}>
                    {format(new Date(viewSummaryApt.start_time), "MMMM d, yyyy")}
                  </p>
                </div>
                <button
                  onClick={() => setViewSummaryApt(null)}
                  style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(248,250,252,0.4)", padding: "0.25rem" }}
                >
                  <X size={20} />
                </button>
              </div>

              {viewSummaryApt.post_visit_summary && (
                <div style={{ marginBottom: "1rem" }}>
                  <div className="text-label" style={{ marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <FileText size={11} /> Clinical Summary
                  </div>
                  <div
                    className="glass-inset"
                    style={{ padding: "1rem", fontSize: "0.875rem", color: "rgba(248,250,252,0.8)", lineHeight: 1.65 }}
                  >
                    {viewSummaryApt.post_visit_summary}
                  </div>
                </div>
              )}

              {viewSummaryApt.prescription ? (
                <div style={{ marginBottom: "1.5rem" }}>
                  <div className="text-label" style={{ marginBottom: "0.5rem", display: "flex", alignItems: "center", gap: "0.4rem" }}>
                    <Pill size={11} /> Prescribed Medications
                  </div>
                  <div
                    className="glass-inset"
                    style={{
                      padding: "1rem",
                      fontSize: "0.825rem",
                      fontFamily: "monospace",
                      color: "rgba(248,250,252,0.75)",
                      lineHeight: 1.7,
                      whiteSpace: "pre-wrap",
                    }}
                  >
                    {viewSummaryApt.prescription}
                  </div>
                </div>
              ) : (
                <p style={{ color: "rgba(248,250,252,0.3)", fontSize: "0.85rem", marginBottom: "1.5rem" }}>
                  No prescription recorded for this visit.
                </p>
              )}

              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <button onClick={() => setViewSummaryApt(null)} className="btn-primary">
                  Close Record
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
