import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Brain,
  Calendar,
  Shield,
  Clock,
  FileText,
  Bell,
  ArrowRight,
  ChevronRight,
} from "lucide-react";

const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.6, delay: i * 0.1, ease: [0.22, 1, 0.36, 1] },
  }),
};

const features = [
  {
    icon: Brain,
    title: "Clinical Intelligence",
    desc: "Proprietary AI analyzes patient symptoms before each visit — generating structured clinical summaries with urgency classification for every appointment.",
  },
  {
    icon: Calendar,
    title: "Dynamic Scheduling",
    desc: "Real-time slot generation respects physician leave days, slot durations, and existing bookings. Patients see only genuinely available times.",
  },
  {
    icon: FileText,
    title: "Post-Visit Summaries",
    desc: "After every consultation, AI converts clinical observations into patient-friendly summaries delivered instantly via email.",
  },
  {
    icon: Bell,
    title: "Medication Reminders",
    desc: "Automated daily reminders for active prescriptions. Missed emails are retried automatically — zero manual follow-up required.",
  },
  {
    icon: Shield,
    title: "Role-Based Access",
    desc: "Distinct portals for Patients, Physicians, and Administrators. JWT-secured with bcrypt password hashing.",
  },
  {
    icon: Clock,
    title: "Google Calendar Sync",
    desc: "Appointments are automatically added and removed from Google Calendar for both patient and physician on every booking or cancellation.",
  },
];

const stats = [
  { value: "< 30s", label: "Booking time" },
  { value: "AI", label: "Pre-visit analysis" },
  { value: "3", label: "Role portals" },
  { value: "24/7", label: "Automated reminders" },
];

export default function LandingPage() {
  return (
    <div style={{ position: "relative", zIndex: 1 }}>
      {/* Hero Section */}
      <section
        style={{
          minHeight: "calc(100vh - 72px)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: "4rem 1.5rem",
          position: "relative",
        }}
      >
        {/* Eyebrow label */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          custom={0}
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "0.5rem",
            padding: "0.35rem 1rem",
            background: "rgba(13,148,136,0.12)",
            border: "1px solid rgba(13,148,136,0.3)",
            borderRadius: "999px",
            fontSize: "0.72rem",
            fontWeight: 700,
            letterSpacing: "0.1em",
            color: "var(--teal-light)",
            textTransform: "uppercase",
            marginBottom: "2rem",
          }}
        >
          <span
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: "var(--teal-light)",
              animation: "pulse-critical 2s infinite",
            }}
          />
          Hospital-Grade Clinical Platform
        </motion.div>

        {/* Main headline */}
        <motion.h1
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          custom={1}
          className="text-display"
          style={{ maxWidth: 900, marginBottom: "1.5rem" }}
        >
          Medicine,{" "}
          <span
            style={{
              fontStyle: "italic",
              background: "linear-gradient(135deg, var(--teal-light), #67e8f9)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              backgroundClip: "text",
            }}
          >
            Redefined.
          </span>
        </motion.h1>

        {/* Sub-headline */}
        <motion.p
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          custom={2}
          style={{
            fontSize: "clamp(1rem, 2vw, 1.2rem)",
            color: "rgba(248,250,252,0.55)",
            maxWidth: 600,
            lineHeight: 1.7,
            marginBottom: "3rem",
          }}
        >
          A complete healthcare appointment platform with AI-powered clinical analysis,
          intelligent scheduling, and role-based portals for every stakeholder.
        </motion.p>

        {/* CTA Buttons */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          custom={3}
          style={{ display: "flex", gap: "1rem", flexWrap: "wrap", justifyContent: "center", marginBottom: "5rem" }}
        >
          <Link
            to="/register"
            className="btn-primary"
            style={{ padding: "0.875rem 2rem", fontSize: "0.95rem" }}
          >
            Book an Appointment <ArrowRight size={16} />
          </Link>
          <Link
            to="/login"
            className="btn-ghost"
            style={{ padding: "0.875rem 2rem", fontSize: "0.95rem" }}
          >
            Sign in to Portal <ChevronRight size={16} />
          </Link>
        </motion.div>

        {/* Stats Bar */}
        <motion.div
          variants={fadeUp}
          initial="hidden"
          animate="visible"
          custom={4}
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: "1px",
            background: "rgba(248,250,252,0.06)",
            border: "1px solid rgba(248,250,252,0.06)",
            borderRadius: 16,
            overflow: "hidden",
            width: "100%",
            maxWidth: 700,
          }}
        >
          {stats.map((s, i) => (
            <div
              key={i}
              style={{
                padding: "1.25rem 1rem",
                background: "rgba(3,7,18,0.6)",
                backdropFilter: "blur(10px)",
                textAlign: "center",
              }}
            >
              <div
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: "1.4rem",
                  fontWeight: 800,
                  color: "var(--teal-light)",
                  letterSpacing: "-0.02em",
                }}
              >
                {s.value}
              </div>
              <div
                style={{
                  fontSize: "0.7rem",
                  fontWeight: 500,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: "rgba(248,250,252,0.4)",
                  marginTop: "0.25rem",
                }}
              >
                {s.label}
              </div>
            </div>
          ))}
        </motion.div>
      </section>

      {/* Features Section */}
      <section style={{ padding: "5rem 1.5rem", maxWidth: 1200, margin: "0 auto" }}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          style={{ textAlign: "center", marginBottom: "3.5rem" }}
        >
          <div className="text-label" style={{ marginBottom: "0.75rem" }}>
            Platform Capabilities
          </div>
          <h2 className="text-display-sm" style={{ color: "var(--white)" }}>
            Every layer of care, covered.
          </h2>
        </motion.div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
            gap: "1px",
            background: "rgba(248,250,252,0.05)",
            border: "1px solid rgba(248,250,252,0.06)",
            borderRadius: 20,
            overflow: "hidden",
          }}
        >
          {features.map((feat, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: i * 0.07 }}
              viewport={{ once: true }}
              whileHover={{ backgroundColor: "rgba(13,148,136,0.04)" }}
              style={{
                padding: "2rem",
                background: "rgba(3,7,18,0.7)",
                backdropFilter: "blur(12px)",
                transition: "background 0.3s",
              }}
            >
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 10,
                  background: "rgba(13,148,136,0.15)",
                  border: "1px solid rgba(13,148,136,0.25)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  marginBottom: "1.25rem",
                  color: "var(--teal-light)",
                }}
              >
                <feat.icon size={20} />
              </div>
              <h3
                style={{
                  fontFamily: "var(--font-sans)",
                  fontSize: "1rem",
                  fontWeight: 700,
                  color: "var(--white)",
                  marginBottom: "0.6rem",
                  letterSpacing: "-0.01em",
                }}
              >
                {feat.title}
              </h3>
              <p
                style={{
                  fontSize: "0.875rem",
                  color: "rgba(248,250,252,0.45)",
                  lineHeight: 1.65,
                }}
              >
                {feat.desc}
              </p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA Footer Banner */}
      <section style={{ padding: "4rem 1.5rem 6rem", textAlign: "center" }}>
        <motion.div
          initial={{ opacity: 0, scale: 0.97 }}
          whileInView={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
          viewport={{ once: true }}
          style={{
            maxWidth: 700,
            margin: "0 auto",
            padding: "3rem 2rem",
            background: "rgba(13,148,136,0.06)",
            border: "1px solid rgba(13,148,136,0.2)",
            borderRadius: 24,
            backdropFilter: "blur(16px)",
          }}
        >
          <h2
            className="text-display-sm"
            style={{ marginBottom: "1rem" }}
          >
            Ready to transform your clinic?
          </h2>
          <p
            style={{
              color: "rgba(248,250,252,0.5)",
              marginBottom: "2rem",
              fontSize: "1rem",
              lineHeight: 1.65,
            }}
          >
            Register as a patient to get started. Physician accounts are provisioned
            by your clinic administrator.
          </p>
          <Link to="/register" className="btn-primary" style={{ padding: "0.875rem 2.5rem", fontSize: "0.95rem" }}>
            Create Patient Account <ArrowRight size={16} />
          </Link>
        </motion.div>
      </section>
    </div>
  );
}
