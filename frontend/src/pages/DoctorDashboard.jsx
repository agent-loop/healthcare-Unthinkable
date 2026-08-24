import { useEffect, useState } from "react";
import api from "../api/client.js";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import UrgencyBadge from "../components/UrgencyBadge.jsx";
import {
  Calendar,
  Clock,
  CheckCircle2,
  XCircle,
  FileText,
  Pill,
  CalendarOff,
  Sliders,
  Sparkles,
  Stethoscope,
  Trash2,
  X,
  Loader,
  AlertCircle,
  Send,
  User,
} from "lucide-react";

export default function DoctorDashboard() {
  const [appointments, setAppointments] = useState([]);
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [leaves, setLeaves] = useState([]);

  // Complete Visit Modal State
  const [completeModalApt, setCompleteModalApt] = useState(null);
  const [clinicalNotes, setClinicalNotes] = useState("");
  const [prescription, setPrescription] = useState("");
  const [completing, setCompleting] = useState(false);

  // Leave Form State
  const [leaveDate, setLeaveDate] = useState("");
  const [leaveReason, setLeaveReason] = useState("");
  const [leaveMsg, setLeaveMsg] = useState("");
  const [leaveLoading, setLeaveLoading] = useState(false);

  // Schedule Form State
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("17:00");
  const [slotDuration, setSlotDuration] = useState(30);
  const [scheduleMsg, setScheduleMsg] = useState("");
  const [scheduleLoading, setScheduleLoading] = useState(false);

  const loadAppointments = async () => {
    try {
      const res = await api.get("/api/appointments/my");
      setAppointments(res.data);
    } catch (err) {
      console.error("Failed to load appointments:", err);
    }
  };

  const loadLeaves = async () => {
    try {
      const res = await api.get("/api/doctors/leave");
      setLeaves(res.data);
    } catch (err) {
      console.error("Failed to load leaves:", err);
    }
  };

  useEffect(() => {
    loadAppointments();
    loadLeaves();
  }, []);

  const handleCompleteSubmit = async () => {
    if (!completeModalApt) return;
    setCompleting(true);
    try {
      await api.post(`/api/appointments/${completeModalApt.id}/complete`, {
        clinical_notes: clinicalNotes,
        prescription: prescription,
      });
      setCompleteModalApt(null);
      setClinicalNotes("");
      setPrescription("");
      loadAppointments();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to complete appointment");
    } finally {
      setCompleting(false);
    }
  };

  const handleAddLeave = async (e) => {
    e.preventDefault();
    setLeaveMsg("");
    setLeaveLoading(true);
    try {
      const res = await api.post("/api/doctors/leave", {
        leave_date: leaveDate,
        reason: leaveReason,
      });
      setLeaveMsg(res.data.message || "Leave scheduled. Affected patients notified.");
      setLeaveDate("");
      setLeaveReason("");
      loadLeaves();
      loadAppointments();
    } catch (err) {
      setLeaveMsg(err.response?.data?.message || "Failed to add leave");
    } finally {
      setLeaveLoading(false);
    }
  };

  const handleDeleteLeave = async (leaveId) => {
    try {
      await api.delete(`/api/doctors/leave/${leaveId}`);
      loadLeaves();
    } catch {
      alert("Failed to delete leave");
    }
  };

  const handleUpdateSchedule = async (e) => {
    e.preventDefault();
    setScheduleMsg("");
    setScheduleLoading(true);
    try {
      await api.put("/api/doctors/schedule", {
        start_time: startTime,
        end_time: endTime,
        slot_duration_mins: slotDuration,
      });
      setScheduleMsg("Consultation schedule updated successfully!");
    } catch {
      setScheduleMsg("Failed to update schedule");
    } finally {
      setScheduleLoading(false);
    }
  };

  const scheduledCount = appointments.filter((a) => a.status === "scheduled").length;
  const completedCount = appointments.filter((a) => a.status === "completed").length;
  const cancelledCount = appointments.filter((a) => a.status === "cancelled").length;

  const filteredAppointments = appointments.filter((apt) => {
    if (selectedStatus === "all") return true;
    return apt.status === selectedStatus;
  });

  const statusClass = (status) => {
    if (status === "scheduled") return "status-scheduled";
    if (status === "completed") return "status-completed";
    return "status-cancelled";
  };

  return (
    <div className="page-content">
      {/* Header */}
      <div style={{ marginBottom: "2rem" }}>
        <div className="text-label" style={{ marginBottom: "0.4rem" }}>Physician Command Center</div>
        <h1 className="section-title">Clinical Practice & Patient Flow</h1>
      </div>

      {/* Stats Cards */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "1.25rem",
          marginBottom: "2rem",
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
              <div className="stat-number" style={{ color: "var(--teal-light)" }}>{scheduledCount}</div>
              <div className="stat-label">Upcoming Consultations</div>
            </div>
            <div style={{ padding: "0.75rem", background: "rgba(13,148,136,0.12)", borderRadius: 10, color: "var(--teal-light)" }}>
              <Calendar size={20} />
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
              <div className="stat-number" style={{ color: "#a5b4fc" }}>{completedCount}</div>
              <div className="stat-label">Completed Consultations</div>
            </div>
            <div style={{ padding: "0.75rem", background: "rgba(99,102,241,0.12)", borderRadius: 10, color: "#a5b4fc" }}>
              <CheckCircle2 size={20} />
            </div>
          </div>
        </motion.div>

        <motion.div
          className="glass stat-card"
          style={{ "--accent-color": "#f59e0b" }}
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.15 }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
            <div>
              <div className="stat-number" style={{ color: "#fcd34d" }}>{leaves.length}</div>
              <div className="stat-label">Registered Leave Dates</div>
            </div>
            <div style={{ padding: "0.75rem", background: "rgba(245,158,11,0.12)", borderRadius: 10, color: "#fcd34d" }}>
              <CalendarOff size={20} />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Practice Configuration (Working Hours + Leave) */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))",
          gap: "1.5rem",
          marginBottom: "2.5rem",
        }}
      >
        {/* Working Hours & Slot Configuration */}
        <div className="glass" style={{ padding: "1.75rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.25rem" }}>
            <div style={{ padding: "0.5rem", background: "rgba(13,148,136,0.12)", borderRadius: 8, color: "var(--teal-light)" }}>
              <Sliders size={16} />
            </div>
            <div>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--white)" }}>Consultation Hours</h2>
              <p style={{ fontSize: "0.78rem", color: "rgba(248,250,252,0.4)" }}>Set your daily availability and slot length</p>
            </div>
          </div>

          <form onSubmit={handleUpdateSchedule} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "1rem" }}>
              <div>
                <label className="input-label">Start Time</label>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="input-field"
                />
              </div>
              <div>
                <label className="input-label">End Time</label>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="input-label">Slot Duration</label>
              <select
                value={slotDuration}
                onChange={(e) => setSlotDuration(Number(e.target.value))}
                className="input-field"
                style={{ cursor: "pointer" }}
              >
                <option value={15} style={{ background: "#0f172a" }}>15 Minutes (Brief Checkup)</option>
                <option value={30} style={{ background: "#0f172a" }}>30 Minutes (Standard Consultation)</option>
                <option value={45} style={{ background: "#0f172a" }}>45 Minutes (Extended Review)</option>
                <option value={60} style={{ background: "#0f172a" }}>60 Minutes (Comprehensive Intake)</option>
              </select>
            </div>

            <button type="submit" className="btn-primary" disabled={scheduleLoading} style={{ justifyContent: "center" }}>
              {scheduleLoading ? <Loader size={14} style={{ animation: "spin 0.8s linear infinite" }} /> : "Update Availability"}
            </button>

            {scheduleMsg && (
              <div className="alert-success" style={{ fontSize: "0.8rem", padding: "0.6rem 0.8rem" }}>
                {scheduleMsg}
              </div>
            )}
          </form>
        </div>

        {/* Leave Scheduling */}
        <div className="glass" style={{ padding: "1.75rem" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.25rem" }}>
            <div style={{ padding: "0.5rem", background: "rgba(245,158,11,0.12)", borderRadius: 8, color: "#fcd34d" }}>
              <CalendarOff size={16} />
            </div>
            <div>
              <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--white)" }}>Register Leave</h2>
              <p style={{ fontSize: "0.78rem", color: "rgba(248,250,252,0.4)" }}>Auto-cancels conflicts & alerts patients</p>
            </div>
          </div>

          <form onSubmit={handleAddLeave} style={{ display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "1rem" }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1.2fr", gap: "1rem" }}>
              <div>
                <label className="input-label">Date</label>
                <input
                  type="date"
                  value={leaveDate}
                  onChange={(e) => setLeaveDate(e.target.value)}
                  className="input-field"
                  required
                />
              </div>
              <div>
                <label className="input-label">Reason</label>
                <input
                  type="text"
                  placeholder="e.g. Clinical Conference"
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  className="input-field"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary"
              disabled={leaveLoading}
              style={{
                background: "rgba(245,158,11,0.2)",
                border: "1px solid rgba(245,158,11,0.4)",
                color: "#fde68a",
                justifyContent: "center",
              }}
            >
              {leaveLoading ? <Loader size={14} style={{ animation: "spin 0.8s linear infinite" }} /> : "Register Leave Date"}
            </button>

            {leaveMsg && (
              <div className="alert-info" style={{ fontSize: "0.8rem", padding: "0.6rem 0.8rem" }}>
                {leaveMsg}
              </div>
            )}
          </form>

          {/* Active Leave Records */}
          <div style={{ maxHeight: 110, overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.4rem" }}>
            {leaves.length === 0 ? (
              <p style={{ fontSize: "0.78rem", color: "rgba(248,250,252,0.3)", textAlign: "center", padding: "0.5rem 0" }}>
                No active leave scheduled
              </p>
            ) : (
              leaves.map((l) => (
                <div
                  key={l.id}
                  className="glass-inset"
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "0.5rem 0.75rem",
                    fontSize: "0.78rem",
                  }}
                >
                  <span>
                    <strong style={{ color: "var(--white)" }}>{l.leave_date}</strong>{" "}
                    <span style={{ color: "rgba(248,250,252,0.5)" }}>— {l.reason}</span>
                  </span>
                  <button
                    onClick={() => handleDeleteLeave(l.id)}
                    style={{ background: "none", border: "none", color: "#f87171", cursor: "pointer", display: "flex" }}
                    title="Remove leave"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Appointment Queue Management */}
      <div className="glass" style={{ padding: "2rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem", flexWrap: "wrap", gap: "1rem" }}>
          <div>
            <div className="text-label" style={{ marginBottom: "0.2rem" }}>Patient Consultations</div>
            <h2 className="section-title" style={{ fontSize: "1.3rem" }}>Appointment Queue</h2>
          </div>

          {/* Filter Status Tabs */}
          <div className="tabs-bar" style={{ minWidth: 320 }}>
            {[
              { id: "all", label: "All", count: appointments.length },
              { id: "scheduled", label: "Scheduled", count: scheduledCount },
              { id: "completed", label: "Completed", count: completedCount },
              { id: "cancelled", label: "Cancelled", count: cancelledCount },
            ].map(({ id, label, count }) => (
              <button
                key={id}
                onClick={() => setSelectedStatus(id)}
                className={`tab-btn ${selectedStatus === id ? "active" : ""}`}
                style={{ padding: "0.4rem 0.8rem", fontSize: "0.78rem" }}
              >
                {label} ({count})
              </button>
            ))}
          </div>
        </div>

        {/* Appointments List */}
        {filteredAppointments.length === 0 ? (
          <div style={{ textAlign: "center", padding: "3rem 1rem", color: "rgba(248,250,252,0.3)" }}>
            <User size={32} style={{ margin: "0 auto 0.75rem", opacity: 0.4 }} />
            <p style={{ fontSize: "0.9rem" }}>No appointments found in this category.</p>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {filteredAppointments.map((apt) => (
              <motion.div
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
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem", flexWrap: "wrap" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", marginBottom: "0.3rem", flexWrap: "wrap" }}>
                      <span style={{ fontWeight: 700, fontSize: "1.1rem", color: "var(--white)" }}>
                        {apt.patient.name}
                      </span>
                      <UrgencyBadge urgency={apt.urgency_level} />
                    </div>

                    <div style={{ fontSize: "0.8rem", color: "rgba(248,250,252,0.5)", marginBottom: "0.4rem" }}>
                      {apt.patient.email} {apt.patient.age ? `• Age: ${apt.patient.age}` : ""}
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", fontSize: "0.85rem", color: "var(--teal-light)", fontWeight: 500 }}>
                      <Clock size={13} />
                      {format(new Date(apt.start_time), "MMMM d, yyyy 'at' h:mm a")} — {format(new Date(apt.end_time), "h:mm a")}
                    </div>
                  </div>

                  <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                    <span className={statusClass(apt.status)}>{apt.status}</span>
                    {apt.status === "scheduled" && (
                      <button
                        onClick={() => {
                          setCompleteModalApt(apt);
                          setClinicalNotes("");
                          setPrescription("");
                        }}
                        className="btn-primary btn-sm"
                      >
                        <Stethoscope size={13} />
                        Complete & Prescribe
                      </button>
                    )}
                  </div>
                </div>

                {/* Pre-Visit Clinical Intelligence Summary */}
                {apt.pre_visit_summary && (
                  <div
                    className="alert-info"
                    style={{
                      marginTop: "1rem",
                      background: "rgba(13,148,136,0.06)",
                      borderColor: "var(--teal)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "var(--teal-light)", fontWeight: 700, fontSize: "0.72rem", letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: "0.35rem" }}>
                      <Sparkles size={12} />
                      Clinical Intelligence Summary
                    </div>
                    {apt.symptoms && (
                      <p style={{ fontSize: "0.82rem", color: "rgba(248,250,252,0.7)", marginBottom: "0.3rem" }}>
                        <strong>Reported Symptoms:</strong> <span style={{ fontStyle: "italic" }}>{apt.symptoms}</span>
                      </p>
                    )}
                    <p style={{ fontSize: "0.82rem", color: "var(--white)", lineHeight: 1.55 }}>
                      {apt.pre_visit_summary}
                    </p>
                  </div>
                )}

                {/* Completed Notes & Prescription */}
                {apt.status === "completed" && (
                  <div
                    className="glass-inset"
                    style={{
                      marginTop: "1rem",
                      padding: "1rem",
                      display: "flex",
                      flexDirection: "column",
                      gap: "0.75rem",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "0.4rem", color: "#a5b4fc", fontWeight: 700, fontSize: "0.72rem", letterSpacing: "0.08em", textTransform: "uppercase" }}>
                      <FileText size={12} /> Consultation Record
                    </div>

                    {apt.clinical_notes && (
                      <div style={{ fontSize: "0.82rem", color: "rgba(248,250,252,0.85)" }}>
                        <strong style={{ color: "rgba(248,250,252,0.5)" }}>Physician Notes:</strong> {apt.clinical_notes}
                      </div>
                    )}

                    {apt.prescription && (
                      <div>
                        <strong style={{ fontSize: "0.75rem", color: "rgba(248,250,252,0.5)", textTransform: "uppercase", letterSpacing: "0.05em" }}>
                          Prescription:
                        </strong>
                        <pre
                          style={{
                            marginTop: "0.3rem",
                            padding: "0.75rem",
                            background: "rgba(0,0,0,0.4)",
                            borderRadius: 8,
                            fontSize: "0.78rem",
                            fontFamily: "monospace",
                            color: "var(--teal-light)",
                            whiteSpace: "pre-wrap",
                          }}
                        >
                          {apt.prescription}
                        </pre>
                      </div>
                    )}

                    {apt.post_visit_summary && (
                      <div style={{ borderTop: "1px solid rgba(248,250,252,0.06)", paddingTop: "0.5rem", fontSize: "0.8rem", color: "rgba(248,250,252,0.7)", fontStyle: "italic" }}>
                        <span style={{ fontWeight: 600, color: "var(--teal-light)" }}>Patient Instruction Summary: </span>
                        {apt.post_visit_summary}
                      </div>
                    )}
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Complete Visit & Prescription Modal */}
      <AnimatePresence>
        {completeModalApt && (
          <motion.div
            className="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => e.target === e.currentTarget && setCompleteModalApt(null)}
          >
            <motion.div
              className="modal-box"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              transition={{ type: "spring", stiffness: 400, damping: 30 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "1.25rem" }}>
                <div>
                  <div className="text-label" style={{ marginBottom: "0.3rem" }}>Finalize Consultation</div>
                  <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "1.4rem", color: "var(--white)" }}>
                    {completeModalApt.patient.name}
                  </h2>
                  <p style={{ fontSize: "0.78rem", color: "rgba(248,250,252,0.4)", marginTop: "0.2rem" }}>
                    Clinical notes will automatically trigger an AI patient summary and email the prescription.
                  </p>
                </div>
                <button
                  onClick={() => setCompleteModalApt(null)}
                  style={{ background: "none", border: "none", color: "rgba(248,250,252,0.4)", cursor: "pointer" }}
                >
                  <X size={20} />
                </button>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "1rem", marginBottom: "1.5rem" }}>
                <div>
                  <label className="input-label">Clinical Observations & Diagnosis</label>
                  <textarea
                    rows={4}
                    placeholder="Diagnosis, lifestyle guidance, follow-up parameters..."
                    value={clinicalNotes}
                    onChange={(e) => setClinicalNotes(e.target.value)}
                    className="textarea-field"
                  />
                </div>

                <div>
                  <label className="input-label">Prescription & Dosage Details</label>
                  <textarea
                    rows={4}
                    placeholder="1. Amoxicillin 500mg — 1 capsule every 8 hours for 7 days&#10;2. Paracetamol 650mg — 1 tablet as needed for pain"
                    value={prescription}
                    onChange={(e) => setPrescription(e.target.value)}
                    className="textarea-field"
                    style={{ fontFamily: "monospace", fontSize: "0.82rem" }}
                  />
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
                <button onClick={() => setCompleteModalApt(null)} className="btn-ghost">
                  Cancel
                </button>
                <button
                  onClick={handleCompleteSubmit}
                  disabled={completing}
                  className="btn-primary"
                >
                  {completing ? (
                    <>
                      <Loader size={14} style={{ animation: "spin 0.8s linear infinite" }} />
                      Generating Summary...
                    </>
                  ) : (
                    <>
                      <Send size={14} />
                      Complete & Dispatch Summary
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
