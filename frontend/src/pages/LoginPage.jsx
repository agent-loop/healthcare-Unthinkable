import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Mail, Lock, ArrowRight, Eye, EyeOff } from "lucide-react";
import api from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useNavigate } from "react-router-dom";

export default function LoginPage() {
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/api/auth/login", form);
      login(res.data);
      const role = res.data.user.role;
      if (role === "admin") navigate("/admin");
      else if (role === "patient") navigate("/patient");
      else navigate("/doctor");
    } catch (err) {
      setError(err.response?.data?.message || "Invalid credentials. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "calc(100vh - 72px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "2rem 1rem",
      }}
    >
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="glass"
        style={{ width: "100%", maxWidth: 440, padding: "2.5rem" }}
      >
        {/* Header */}
        <div style={{ marginBottom: "2rem" }}>
          <div className="text-label" style={{ marginBottom: "0.6rem" }}>
            Secure Portal Access
          </div>
          <h1
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "2rem",
              fontWeight: 400,
              color: "var(--white)",
              letterSpacing: "-0.01em",
              lineHeight: 1.2,
            }}
          >
            Welcome back.
          </h1>
          <p
            style={{
              fontSize: "0.875rem",
              color: "rgba(248,250,252,0.45)",
              marginTop: "0.5rem",
            }}
          >
            Sign in to your clinical portal
          </p>
        </div>

        {/* Error */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="alert-error"
            style={{ marginBottom: "1.25rem" }}
          >
            {error}
          </motion.div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          {/* Email */}
          <div>
            <label className="input-label">Email Address</label>
            <div style={{ position: "relative" }}>
              <Mail
                size={15}
                style={{
                  position: "absolute",
                  left: "1rem",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "rgba(248,250,252,0.3)",
                  pointerEvents: "none",
                }}
              />
              <input
                name="email"
                type="email"
                placeholder="you@hospital.com"
                className="input-field"
                style={{ paddingLeft: "2.75rem" }}
                value={form.email}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="input-label">Password</label>
            <div style={{ position: "relative" }}>
              <Lock
                size={15}
                style={{
                  position: "absolute",
                  left: "1rem",
                  top: "50%",
                  transform: "translateY(-50%)",
                  color: "rgba(248,250,252,0.3)",
                  pointerEvents: "none",
                }}
              />
              <input
                name="password"
                type={showPw ? "text" : "password"}
                placeholder="••••••••"
                className="input-field"
                style={{ paddingLeft: "2.75rem", paddingRight: "3rem" }}
                value={form.password}
                onChange={handleChange}
                required
              />
              <button
                type="button"
                onClick={() => setShowPw(!showPw)}
                style={{
                  position: "absolute",
                  right: "1rem",
                  top: "50%",
                  transform: "translateY(-50%)",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  color: "rgba(248,250,252,0.3)",
                  padding: 0,
                  display: "flex",
                }}
              >
                {showPw ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{ width: "100%", justifyContent: "center", marginTop: "0.5rem", padding: "0.875rem" }}
          >
            {loading ? (
              <span style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  style={{ animation: "spin 0.8s linear infinite" }}
                >
                  <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                </svg>
                Authenticating...
              </span>
            ) : (
              <>
                Sign In <ArrowRight size={15} />
              </>
            )}
          </button>
        </form>

        {/* Footer */}
        <div
          style={{
            marginTop: "1.75rem",
            paddingTop: "1.5rem",
            borderTop: "1px solid rgba(248,250,252,0.06)",
            textAlign: "center",
          }}
        >
          <p style={{ fontSize: "0.82rem", color: "rgba(248,250,252,0.4)" }}>
            New patient?{" "}
            <Link
              to="/register"
              style={{
                color: "var(--teal-light)",
                textDecoration: "none",
                fontWeight: 600,
              }}
            >
              Create an account
            </Link>
          </p>
          <p
            style={{
              fontSize: "0.72rem",
              color: "rgba(248,250,252,0.2)",
              marginTop: "0.75rem",
            }}
          >
            Physician accounts are provisioned by your clinic administrator.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
