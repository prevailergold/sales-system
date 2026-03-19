import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  setLoginExpiration,
  isSessionExpired,
  clearAuthData,
} from "../utils/sessionUtils";

const LoginPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("http://localhost:5000/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Login failed");
      }

      // Store token
      localStorage.setItem("token", data.token);

      // Set login expiration based on next 12AM or 12PM
      setLoginExpiration();

      // Store user data including role
      if (data.user) {
        localStorage.setItem("user", JSON.stringify(data.user));
        localStorage.setItem("userRole", data.user.role);

        // Removed: session duration alert message

        // Redirect based on role
        if (data.user.role === "superadmin") {
          navigate("/admin-dashboard");
        } else {
          navigate("/dashboard");
        }
      } else {
        // Fallback if user data is not provided
        localStorage.setItem("user", JSON.stringify({ email, role: "user" }));
        localStorage.setItem("userRole", "user");
        navigate("/dashboard");
      }
    } catch (err: any) {
      setError(err.message);
      // Clear any existing auth data on error
      clearAuthData();
    } finally {
      setLoading(false);
    }
  };

  // Check if user is already logged in and session is valid
  useEffect(() => {
    const token = localStorage.getItem("token");
    const user = localStorage.getItem("user");

    if (token && user && !isSessionExpired()) {
      // User has valid session, redirect to appropriate dashboard
      try {
        const userData = JSON.parse(user);
        if (userData.role === "superadmin") {
          navigate("/admin-dashboard");
        } else {
          navigate("/dashboard");
        }
      } catch (e) {
        clearAuthData();
      }
    } else if (token && isSessionExpired()) {
      // Session expired, clear data without alert
      clearAuthData();
    }
  }, [navigate]);

  return (
    <div
      style={{
        minHeight: "100vh",
        width: "100vw",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#f5f5f5",
      }}
    >
      <div
        style={{
          backgroundColor: "white",
          padding: "60px 40px",
          borderRadius: "12px",
          boxShadow: "0 8px 20px rgba(0,0,0,0.15)",
          maxWidth: "320px",
          width: "100%",
        }}
      >
        <h2
          style={{
            fontSize: "28px",
            marginBottom: "25px",
            textAlign: "center",
            color: "#007bff",
          }}
        >
          Login to JoDi Bites
        </h2>

        {error && (
          <p
            style={{ color: "red", marginBottom: "20px", textAlign: "center" }}
          >
            {error}
          </p>
        )}

        <form
          style={{ display: "flex", flexDirection: "column", gap: "15px" }}
          onSubmit={handleLogin}
        >
          <label style={{ fontWeight: "semi-bold", color: "#333" }}>
            Username or Email
          </label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{
              padding: "14px",
              borderRadius: "6px",
              border: "1px solid #ccc",
              fontSize: "16px",
              color: "black",
              background: "white",
            }}
            required
          />

          <label style={{ fontWeight: "semi-bold", color: "#333" }}>
            Password
          </label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={{
              padding: "14px",
              borderRadius: "6px",
              border: "1px solid #ccc",
              fontSize: "16px",
              color: "black",
              background: "white",
            }}
            required
          />

          <button
            type="submit"
            disabled={loading}
            style={{
              padding: "14px",
              borderRadius: "6px",
              border: "none",
              backgroundColor: "#007bff",
              color: "white",
              fontSize: "16px",
              fontWeight: "bold",
              cursor: loading ? "not-allowed" : "pointer",
            }}
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <div
          style={{ marginTop: "20px", textAlign: "center", fontSize: "14px" }}
        >
          <a
            href="/forgot-password"
            style={{
              color: "#007bff",
              textDecoration: "none",
              marginRight: "15px",
            }}
          >
            Forgot Password?
          </a>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
