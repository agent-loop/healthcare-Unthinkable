import { Routes, Route, Navigate, Link, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import { motion, AnimatePresence } from "framer-motion";
import { LogOut, LayoutDashboard, User, ChevronRight } from "lucide-react";
import MouseBackground from "./components/MouseBackground.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import PatientDashboard from "./pages/PatientDashboard.jsx";
import DoctorDashboard from "./pages/DoctorDashboard.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import LandingPage from "./pages/LandingPage.jsx";

function Navbar() {
  const { user, logout } = useAuth();

  const getDashboardLink = () => {
    if (!user) return null;
    if (user.role === "admin") return "/admin";
    if (user.role === "doctor") return "/doctor";
    if (user.role === "patient") return "/patient";
    return "/";
  };

  const roleLabel = user?.role
    ? user.role.charAt(0).toUpperCase() + user.role.slice(1)
    : "";

  return (
    <nav className="navbar">
      <Link to="/" className="navbar-brand">
        <div className="brand-mark" />
        <div>
          <div className="brand-name">Unthinkable Health</div>
          <div className="brand-tagline">Clinical Management System</div>
        </div>
      </Link>

      <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
        {user ? (
          <>
            <Link
              to={getDashboardLink()}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
                fontSize: "0.85rem",
                color: "rgba(248,250,252,0.7)",
                textDecoration: "none",
                transition: "color 0.2s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "white")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(248,250,252,0.7)")}
            >
              <LayoutDashboard size={15} />
              Dashboard
            </Link>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.5rem",
                padding: "0.4rem 0.75rem",
                background: "rgba(248,250,252,0.06)",
                border: "1px solid rgba(248,250,252,0.08)",
                borderRadius: "8px",
                fontSize: "0.8rem",
              }}
            >
              <User size={13} style={{ color: "var(--teal-light)" }} />
              <span style={{ color: "rgba(248,250,252,0.7)" }}>{user.name}</span>
              <span
                style={{
                  fontSize: "0.65rem",
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                  color: "var(--teal-light)",
                  textTransform: "uppercase",
                }}
              >
                {roleLabel}
              </span>
            </div>

            <button
              onClick={logout}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.4rem",
                padding: "0.5rem 1rem",
                background: "rgba(220,38,38,0.12)",
                border: "1px solid rgba(220,38,38,0.25)",
                borderRadius: "8px",
                color: "#f87171",
                fontSize: "0.82rem",
                fontWeight: 600,
                cursor: "pointer",
                transition: "all 0.2s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "rgba(220,38,38,0.22)";
                e.currentTarget.style.borderColor = "rgba(220,38,38,0.4)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "rgba(220,38,38,0.12)";
                e.currentTarget.style.borderColor = "rgba(220,38,38,0.25)";
              }}
            >
              <LogOut size={13} />
              Sign Out
            </button>
          </>
        ) : (
          <>
            <Link
              to="/login"
              style={{
                fontSize: "0.875rem",
                color: "rgba(248,250,252,0.65)",
                textDecoration: "none",
                fontWeight: 500,
                transition: "color 0.2s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.color = "white")}
              onMouseLeave={(e) => (e.currentTarget.style.color = "rgba(248,250,252,0.65)")}
            >
              Sign In
            </Link>
            <Link
              to="/register"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "0.3rem",
                padding: "0.5rem 1.1rem",
                background: "var(--teal)",
                color: "white",
                textDecoration: "none",
                fontSize: "0.875rem",
                fontWeight: 600,
                borderRadius: "8px",
                transition: "all 0.2s",
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.background = "var(--teal-light)";
                e.currentTarget.style.transform = "translateY(-1px)";
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = "var(--teal)";
                e.currentTarget.style.transform = "none";
              }}
            >
              Get Started <ChevronRight size={14} />
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}

function ProtectedRoute({ children, role }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" />;
  if (role && user.role !== role) return <Navigate to="/" />;
  return children;
}

export default function App() {
  const { user } = useAuth();
  const location = useLocation();

  return (
    <>
      <MouseBackground />
      <Navbar />
      <AnimatePresence mode="wait">
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25, ease: "easeInOut" }}
          className="page-wrapper"
        >
          <Routes>
            <Route
              path="/"
              element={
                user ? (
                  user.role === "admin" ? (
                    <Navigate to="/admin" />
                  ) : user.role === "patient" ? (
                    <Navigate to="/patient" />
                  ) : (
                    <Navigate to="/doctor" />
                  )
                ) : (
                  <LandingPage />
                )
              }
            />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/patient"
              element={
                <ProtectedRoute role="patient">
                  <PatientDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/doctor"
              element={
                <ProtectedRoute role="doctor">
                  <DoctorDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute role="admin">
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
          </Routes>
        </motion.div>
      </AnimatePresence>
    </>
  );
}
