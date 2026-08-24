import { useState, useEffect } from "react";
import Calendar from "react-calendar";
import api from "../api/client.js";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";
import { Clock, AlertTriangle, CheckCircle, Loader } from "lucide-react";

export default function CalendarBooking({ doctorId, onBookingSuccess }) {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [selectedTime, setSelectedTime] = useState(null);
  const [availableSlots, setAvailableSlots] = useState([]);
  const [isOnLeave, setIsOnLeave] = useState(false);
  const [leaveReason, setLeaveReason] = useState("");
  const [symptoms, setSymptoms] = useState("");
  const [loading, setLoading] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (doctorId && selectedDate) loadAvailableSlots();
  }, [doctorId, selectedDate]);

  const loadAvailableSlots = async () => {
    setSlotsLoading(true);
    try {
      const dateStr = format(selectedDate, "yyyy-MM-dd");
      const res = await api.get("/api/appointments/available-slots", {
        params: { doctor_id: doctorId, date: dateStr },
      });
      if (res.data.is_on_leave) {
        setIsOnLeave(true);
        setLeaveReason(res.data.leave_reason || "Physician unavailable on this date");
        setAvailableSlots([]);
      } else {
        setIsOnLeave(false);
        setLeaveReason("");
        setAvailableSlots(res.data.available_slots || []);
      }
    } catch {
      setAvailableSlots([]);
    } finally {
      setSlotsLoading(false);
    }
  };

  const handleBook = async () => {
    if (!selectedTime || !symptoms.trim()) {
      setError("Please select a time slot and describe your symptoms.");
      return;
    }
    setLoading(true);
    setMessage("");
    setError("");
    try {
      const startTime = new Date(selectedTime);
      const endTime = new Date(startTime);
      endTime.setMinutes(endTime.getMinutes() + 30);
      await api.post("/api/appointments/book", {
        doctor_id: doctorId,
        start_time: format(startTime, "yyyy-MM-dd'T'HH:mm:ss"),
        end_time: format(endTime, "yyyy-MM-dd'T'HH:mm:ss"),
        reason: symptoms.substring(0, 100),
        symptoms,
      });
      setMessage("Appointment confirmed. Clinical pre-analysis initiated.");
      setSymptoms("");
      setSelectedTime(null);
      if (onBookingSuccess) onBookingSuccess();
      setTimeout(() => loadAvailableSlots(), 500);
    } catch (err) {
      setError(err.response?.data?.message || "Booking failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="glass" style={{ padding: "2rem" }}>
      <h3
        style={{
          fontFamily: "var(--font-serif)",
          fontSize: "1.4rem",
          fontWeight: 400,
          color: "var(--white)",
          marginBottom: "1.5rem",
        }}
      >
        Schedule Your Appointment
      </h3>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: "2rem",
          alignItems: "start",
        }}
      >
        {/* Calendar */}
        <div>
          <div className="text-label" style={{ marginBottom: "0.75rem" }}>
            Select Date
          </div>
          <div
            className="dark-calendar glass-inset"
            style={{ padding: "1rem" }}
          >
            <Calendar
              onChange={(date) => {
                setSelectedDate(date);
                setSelectedTime(null);
              }}
              value={selectedDate}
              minDate={new Date()}
            />
          </div>
        </div>

        {/* Time Slots + Form */}
        <div>
          <div className="text-label" style={{ marginBottom: "0.75rem" }}>
            Available Slots — {format(selectedDate, "MMMM d, yyyy")}
          </div>

          {isOnLeave ? (
            <div className="alert-warning" style={{ marginBottom: "1rem" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", fontWeight: 700, marginBottom: "0.25rem" }}>
                <AlertTriangle size={14} />
                Physician Unavailable
              </div>
              <p style={{ fontSize: "0.8rem", opacity: 0.8 }}>{leaveReason}</p>
              <p style={{ fontSize: "0.75rem", opacity: 0.6, marginTop: "0.25rem" }}>
                Please select another date.
              </p>
            </div>
          ) : slotsLoading ? (
            <div
              style={{
                height: 100,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "rgba(248,250,252,0.3)",
                gap: "0.5rem",
              }}
            >
              <Loader size={16} style={{ animation: "spin 0.8s linear infinite" }} />
              <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
              <span style={{ fontSize: "0.85rem" }}>Loading slots...</span>
            </div>
          ) : (
            <div
              className="glass-inset"
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: "0.5rem",
                padding: "0.75rem",
                maxHeight: 200,
                overflowY: "auto",
                marginBottom: "1rem",
              }}
            >
              {availableSlots.length === 0 ? (
                <p
                  style={{
                    gridColumn: "1/-1",
                    textAlign: "center",
                    fontSize: "0.82rem",
                    color: "rgba(248,250,252,0.3)",
                    padding: "1.5rem 0",
                  }}
                >
                  No available slots for this date
                </p>
              ) : (
                availableSlots.map((slotIso, idx) => {
                  const slotDate = new Date(slotIso);
                  const isSelected = selectedTime && selectedTime.getTime() === slotDate.getTime();
                  return (
                    <motion.button
                      key={idx}
                      onClick={() => setSelectedTime(slotDate)}
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.97 }}
                      style={{
                        padding: "0.5rem 0.4rem",
                        borderRadius: 8,
                        border: isSelected
                          ? "1px solid var(--teal)"
                          : "1px solid rgba(248,250,252,0.08)",
                        background: isSelected
                          ? "var(--teal)"
                          : "rgba(248,250,252,0.04)",
                        color: isSelected ? "white" : "rgba(248,250,252,0.7)",
                        fontSize: "0.78rem",
                        fontWeight: isSelected ? 700 : 500,
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        gap: "0.25rem",
                        transition: "background 0.2s, border-color 0.2s, color 0.2s",
                      }}
                    >
                      <Clock size={10} />
                      {format(slotDate, "h:mm a")}
                    </motion.button>
                  );
                })
              )}
            </div>
          )}

          {/* Selected slot indicator */}
          <AnimatePresence>
            {selectedTime && !isOnLeave && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="alert-info"
                style={{ marginBottom: "1rem", display: "flex", alignItems: "center", gap: "0.5rem" }}
              >
                <CheckCircle size={14} style={{ color: "var(--teal-light)", flexShrink: 0 }} />
                <div>
                  <span style={{ fontSize: "0.75rem", color: "rgba(248,250,252,0.5)" }}>Selected: </span>
                  <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--white)" }}>
                    {format(selectedDate, "MMMM d")} at {format(selectedTime, "h:mm a")}
                  </span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Symptoms */}
          {!isOnLeave && (
            <>
              <label className="input-label" style={{ marginBottom: "0.5rem" }}>
                Describe Your Symptoms *
              </label>
              <textarea
                className="textarea-field"
                placeholder="Describe your symptoms in detail — this enables AI clinical pre-analysis for your physician..."
                value={symptoms}
                onChange={(e) => setSymptoms(e.target.value)}
                rows={4}
                style={{ marginBottom: "1rem" }}
              />
            </>
          )}

          {/* Messages */}
          <AnimatePresence>
            {message && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="alert-success" style={{ marginBottom: "1rem" }}>
                {message}
              </motion.div>
            )}
            {error && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                className="alert-error" style={{ marginBottom: "1rem" }}>
                {error}
              </motion.div>
            )}
          </AnimatePresence>

          {!isOnLeave && (
            <motion.button
              onClick={handleBook}
              disabled={loading || !selectedTime || !symptoms.trim()}
              className="btn-primary"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              style={{ width: "100%", justifyContent: "center", padding: "0.875rem" }}
            >
              {loading ? (
                <>
                  <Loader size={15} style={{ animation: "spin 0.8s linear infinite" }} />
                  Analyzing & Confirming...
                </>
              ) : (
                "Confirm Appointment"
              )}
            </motion.button>
          )}
        </div>
      </div>
    </div>
  );
}
