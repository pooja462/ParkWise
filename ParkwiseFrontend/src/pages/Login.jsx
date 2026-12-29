
import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import api from "../api/axiosConfig";
import "../UserOfficer.css";

function decodeToken(token) {
  try {
    const payload = token.split(".")[1];
    return JSON.parse(atob(payload));
  } catch (error) {
    return null;
  }
}

function Login() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    userEmail: "",
    userPassword: "",
    officerCode: "",
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Forgot password states
  const [forgotMode, setForgotMode] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [forgotData, setForgotData] = useState({
    userEmail: "",
    otp: "",
    newPassword: "",
  });
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotMessage, setForgotMessage] = useState("");
  const [forgotError, setForgotError] = useState("");

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleForgotChange = (e) => {
    setForgotData({
      ...forgotData,
      [e.target.name]: e.target.value,
    });
  };

  const getErrorMessage = (err, fallback) => {
    const message =
      err.response?.data?.message ||
      err.response?.data ||
      fallback;

    return typeof message === "string" ? message : fallback;
  };

  // Login
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.userEmail || !formData.userPassword) {
      setError("Email and password are required.");
      return;
    }

    try {
      setLoading(true);

      const payload = {
        userEmail: formData.userEmail,
        userPassword: formData.userPassword,
      };

      if (formData.officerCode.trim()) {
        payload.officerCode = formData.officerCode.trim();
      }

      const response = await api.post("/auth/login", payload);

      const token = response.data.token;
      const refreshToken = response.data.refreshToken;

      if (!token || !refreshToken) {
        throw new Error(
          "Access or refresh token was not received from server."
        );
      }

      localStorage.setItem("token", token);
      localStorage.setItem("refreshToken", refreshToken);

      const decoded = decodeToken(token);

      if (!decoded) {
        throw new Error("Invalid authentication token.");
      }

      const role = decoded.role;
      const userId = decoded.sub;

      localStorage.setItem("role", role);
      localStorage.setItem("userId", userId);

      const userResponse = await api.get("/users/me");

      localStorage.setItem(
        "user",
        JSON.stringify(userResponse.data)
      );

      if (role === "ADMIN") {
        navigate("/admin");
      } else if (role === "TRAFFIC_OFFICER") {
        navigate("/officer");
      } else {
        navigate("/user");
      }
    } catch (err) {
      console.log("Login error:", err);

      setError(
        getErrorMessage(
          err,
          "Login failed. Please check your credentials."
        )
      );
    } finally {
      setLoading(false);
    }
  };

  // Send OTP
  const handleForgotPassword = async (e) => {
    e.preventDefault();

    setForgotError("");
    setForgotMessage("");

    if (!forgotData.userEmail.trim()) {
      setForgotError("Please enter your registered email.");
      return;
    }

    try {
      setForgotLoading(true);

      const response = await api.post(
        "/auth/forgot-password",
        {
          userEmail: forgotData.userEmail.trim(),
        }
      );

      setOtpSent(true);

      setForgotMessage(
        typeof response.data === "string"
          ? response.data
          : "OTP request submitted. Check your email."
      );
    } catch (err) {
      setForgotError(
        getErrorMessage(err, "Unable to send OTP. Please try again.")
      );
    } finally {
      setForgotLoading(false);
    }
  };

  // Reset password
  const handleResetPassword = async (e) => {
    e.preventDefault();

    setForgotError("");
    setForgotMessage("");

    if (
      !forgotData.otp.trim() ||
      !forgotData.newPassword
    ) {
      setForgotError("OTP and new password are required.");
      return;
    }

    if (forgotData.newPassword.length < 8) {
      setForgotError("Password must be at least 8 characters.");
      return;
    }

    try {
      setForgotLoading(true);

      const response = await api.post(
        "/auth/reset-password",
        {
          userEmail: forgotData.userEmail.trim(),
          otp: forgotData.otp.trim(),
          newPassword: forgotData.newPassword,
        }
      );

      setForgotMessage(
        typeof response.data === "string"
          ? response.data
          : "Password reset successful!"
      );

      setOtpSent(false);
      setForgotData({
        userEmail: "",
        otp: "",
        newPassword: "",
      });
    } catch (err) {
      setForgotError(
        getErrorMessage(
          err,
          "Password reset failed. Check your OTP and try again."
        )
      );
    } finally {
      setForgotLoading(false);
    }
  };

  const openForgotPassword = () => {
    setForgotMode(true);
    setForgotData({
      userEmail: formData.userEmail,
      otp: "",
      newPassword: "",
    });
    setForgotError("");
    setForgotMessage("");
    setOtpSent(false);
  };

  const backToLogin = () => {
    setForgotMode(false);
    setOtpSent(false);
    setForgotError("");
    setForgotMessage("");
  };

  return (
    <div className="auth-page">
      <div className="auth-card">

        <div className="brand-section">
          <div className="brand-logo">P</div>
          <h1>ParkWise</h1>
          <p>Smart Parking Management System</p>
        </div>

        {forgotMode ? (
          <>
            <h2>
              {otpSent ? "Reset Password" : "Forgot Password?"}
            </h2>

            <p className="auth-subtitle">
              {otpSent
                ? "Enter the OTP received on your email and create a new password."
                : "Enter your registered email address to receive an OTP."}
            </p>

            {forgotError && (
              <div className="alert alert-error">
                {forgotError}
              </div>
            )}

            {forgotMessage && (
              <div className="alert alert-success">
                {forgotMessage}
              </div>
            )}

            {!otpSent ? (
              <form onSubmit={handleForgotPassword}>
                <div className="form-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    name="userEmail"
                    placeholder="Enter your registered email"
                    value={forgotData.userEmail}
                    onChange={handleForgotChange}
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="primary-btn full-width"
                  disabled={forgotLoading}
                >
                  {forgotLoading ? "Sending OTP..." : "Send OTP"}
                </button>
              </form>
            ) : (
              <form onSubmit={handleResetPassword}>
                <div className="form-group">
                  <label>Email Address</label>
                  <input
                    type="email"
                    value={forgotData.userEmail}
                    readOnly
                  />
                </div>

                <div className="form-group">
                  <label>Enter OTP</label>
                  <input
                    type="text"
                    name="otp"
                    placeholder="Enter 6-digit OTP"
                    value={forgotData.otp}
                    onChange={handleForgotChange}
                    maxLength="6"
                    required
                  />
                </div>

                <div className="form-group">
                  <label>New Password</label>
                  <input
                    type="password"
                    name="newPassword"
                    placeholder="Enter new password"
                    value={forgotData.newPassword}
                    onChange={handleForgotChange}
                    minLength="8"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="primary-btn full-width"
                  disabled={forgotLoading}
                >
                  {forgotLoading
                    ? "Resetting Password..."
                    : "Reset Password"}
                </button>
              </form>
            )}

            <div className="auth-footer">
              <button
                type="button"
                className="text-btn"
                onClick={backToLogin}
              >
                Back to Login
              </button>
            </div>
          </>
        ) : (
          <>
            <h2>Welcome Back</h2>

            <p className="auth-subtitle">
              Login to continue to your account
            </p>

            {error && (
              <div className="alert alert-error">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  name="userEmail"
                  placeholder="Enter your email"
                  value={formData.userEmail}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  name="userPassword"
                  placeholder="Enter your password"
                  value={formData.userPassword}
                  onChange={handleChange}
                  required
                />
              </div>

              <div style={{ textAlign: "right", marginBottom: "15px" }}>
                <button
                  type="button"
                  onClick={openForgotPassword}
                  style={{
                    background: "none",
                    border: "none",
                    color: "#2563eb",
                    cursor: "pointer",
                    fontSize: "14px",
                    padding: 0,
                  }}
                >
                  Forgot Password?
                </button>
              </div>

              <div className="form-group">
                <label>
                  Officer Code
                  <span className="optional-label">
                    {" "} (Traffic Officer only)
                  </span>
                </label>

                <input
                  type="text"
                  name="officerCode"
                  placeholder="Enter officer code if applicable"
                  value={formData.officerCode}
                  onChange={handleChange}
                  maxLength="6"
                />
              </div>

              <button
                type="submit"
                className="primary-btn full-width"
                disabled={loading}
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>

            <div className="auth-footer">
              Don't have an account?{" "}
              <Link to="/register">
                Create Account
              </Link>
            </div>
          </>
        )}

      </div>
    </div>
  );
}

export default Login;
