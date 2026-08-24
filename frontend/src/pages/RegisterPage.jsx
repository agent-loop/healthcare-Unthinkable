import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { User, Mail, Lock, Hash, ArrowRight, Eye, EyeOff } from "lucide-react";
import api from "../api/client.js";
import { useNavigate } from "react-router-dom";

export default function RegisterPage() {
  const [form, setForm] = useState({ name: "", email: "", password: "", age: "" });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      await api.post("/api/auth/register", { ...form, role: "patient" });
      setMessage("Account created successfully. Redirecting to sign in...");
      setTimeout(() => navigate("/login"), 1500);
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    { name: "name", type: "text", placeholder: "Full Name", label: "Full Name", Icon: User },
    { name: "email", type: "email", placeholder: "you@email.com", label: "Email Address", Icon: Mail },
    { name: "password", type: showPw ? "text" : "password", placeholder: "••••••••", label: "Password", Icon: Lock, isPassword: true },
    { name: "age", type: "number", placeholder: "Optional", label: "Age", Icon: Hash },
  ];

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
        style={{ width: "100%", maxWidth: 460, padding: "2.5rem" }}
      >
        {/* Header */}
        <div style={{ marginBottom: "2rem" }}>
          <div className="text-label" style={{ marginBottom: "0.6rem" }}>
            Patient Registration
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
            Create your account.
          </h1>
          <p
            style={{
              fontSize: "0.875rem",
              color: "rgba(248,250,252,0.45)",
              marginTop: "0.5rem",
            }}
          >
            Book appointments and manage your health records
          </p>
        </div>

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

        {message && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="alert-success"
            style={{ marginBottom: "1.25rem" }}
          >
            {message}
          </motion.div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1.1rem" }}>
          {fields.map(({ name, type, placeholder, label, Icon, isPassword }) => (
            <div key={name}>
              <label className="input-label">{label}</label>
              <div style={{ position: "relative" }}>
                <Icon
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
                  name={name}
                  type={type}
                  placeholder={placeholder}
                  className="input-field"
                  style={{
                    paddingLeft: "2.75rem",
                    paddingRight: isPassword ? "3rem" : "1rem",
                  }}
                  value={form[name]}
                  onChange={handleChange}
                  required={name !== "age"}
                  min={name === "age" ? 1 : undefined}
                  max={name === "age" ? 120 : undefined}
                />
                {isPassword && (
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
                )}
              </div>
            </div>
          ))}

          <button
            type="submit"
            className="btn-primary"
            disabled={loading}
            style={{ width: "100%", justifyContent: "center", marginTop: "0.5rem", padding: "0.875rem" }}
          >
            {loading ? (
              <span style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                  style={{ animation: "spin 0.8s linear infinite" }}>
                  <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
                  <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
                </svg>
                Creating account...
              </span>
            ) : (
              <>
                Create Account <ArrowRight size={15} />
              </>
            )}
          </button>
        </form>

        <div
          style={{
            marginTop: "1.75rem",
            paddingTop: "1.5rem",
            borderTop: "1px solid rgba(248,250,252,0.06)",
            textAlign: "center",
          }}
        >
          <p style={{ fontSize: "0.82rem", color: "rgba(248,250,252,0.4)" }}>
            Already have an account?{" "}
            <Link
              to="/login"
              style={{ color: "var(--teal-light)", textDecoration: "none", fontWeight: 600 }}
            >
              Sign in
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
