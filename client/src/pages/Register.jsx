
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { Trophy, User, Mail, Phone, Lock } from "lucide-react";
import "./Auth.css";

function Register() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password.length < 6) {
      setError("Password must contain at least 6 characters.");
      return;
    }

    setLoading(true);

    try {
      const response = await axios.post(
        "http://localhost:5000/api/auth/register",
        {
          name,
          email,
          phone,
          password,
          role: "customer",
        }
      );

      localStorage.setItem("token", response.data.token);
      localStorage.setItem(
        "user",
        JSON.stringify(response.data.user)
      );

      window.dispatchEvent(new Event("auth-changed"));

      navigate("/");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      <form className="register-card" onSubmit={handleRegister}>

        {/* BOOKIN LOGO */}
        <Link to="/" className="register-logo">
          <span className="register-logo-icon">
            <Trophy size={25} />
          </span>
          <span>
            Book<span>IN</span>
          </span>
        </Link>

        {/* PAGE HEADING */}
        <div className="register-heading">
          <h1>Create Account</h1>
          <p>Join BookIN and get started.</p>
        </div>

        {/* ERROR MESSAGE */}
        {error && (
          <div className="auth-error">
            {error}
          </div>
        )}

        {/* SUCCESS MESSAGE */}
        {success && (
          <div className="auth-success">
            {success}
            <p>
              <Link to="/login">Go to Login</Link>
            </p>
          </div>
        )}

        {!success && (
          <>
            {/* FULL NAME */}
            <div className="register-field">
              <label>Full Name</label>
              <div className="register-input-wrapper">
                <User size={19} />
                <input
                  type="text"
                  placeholder="Enter your full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* EMAIL */}
            <div className="register-field">
              <label>Email Address</label>
              <div className="register-input-wrapper">
                <Mail size={19} />
                <input
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            {/* PHONE */}
            <div className="register-field">
              <label>Phone Number</label>
              <div className="register-input-wrapper">
                <Phone size={19} />
                <input
                  type="tel"
                  placeholder="Enter your phone number"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </div>
            </div>

            {/* PASSWORD */}
            <div className="register-field">
              <label>Password</label>
              <div className="register-input-wrapper">
                <Lock size={19} />
                <input
                  type="password"
                  placeholder="Create a password (minimum 6 characters)"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  required
                />
              </div>
            </div>

            {/* REGISTER BUTTON */}
            <button
              className="register-submit"
              type="submit"
              disabled={loading}
            >
              {loading ? "Creating Account..." : "Create Account"}
            </button>
          </>
        )}

        {/* LOGIN LINK */}
        <p className="register-switch">
          Already have an account?{" "}
          <Link to="/login">Login</Link>
        </p>

        {/* BACK HOME */}
        <Link className="register-back-home" to="/">
          ← Back to Home
        </Link>

      </form>
    </div>
  );
}

export default Register;
