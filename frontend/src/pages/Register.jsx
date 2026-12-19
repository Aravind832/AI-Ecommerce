
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

function Register() {
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const navigate = useNavigate();

    const handleRegister = async (e) => {
        e.preventDefault();

        setError("");
        setSuccess("");
        setLoading(true);

        try {
            await api.post("accounts/register/", {
                username,
                email,
                password,
            });

            setSuccess("Account created successfully! Redirecting to login...");

            setUsername("");
            setEmail("");
            setPassword("");

            setTimeout(() => {
                navigate("/login");
            }, 1500);

        } catch (error) {
            console.error("Registration error:", error);

            const data = error.response?.data;

            if (data && typeof data === "object") {
                const message = Object.entries(data)
                    .map(([key, value]) =>
                        `${key}: ${Array.isArray(value) ? value.join(", ") : value}`
                    )
                    .join(" | ");

                setError(message || "Registration failed. Please try again.");
            } else {
                setError("Unable to connect to the server. Please try again.");
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <main className="auth-page">
            <div className="auth-decoration auth-decoration-one"></div>
            <div className="auth-decoration auth-decoration-two"></div>

            <section className="auth-card">
                <div className="auth-brand">
                    <div className="auth-logo">N</div>
                    <div>
                        <h2>NEXORA</h2>
                        <span>AI SHOPPING</span>
                    </div>
                </div>

                <div className="auth-heading">
                    <span className="auth-eyebrow">JOIN NEXORA</span>
                    <h1>Create your account</h1>
                    <p>Start your smarter shopping experience today.</p>
                </div>

                {error && (
                    <div className="auth-error">
                        {error}
                    </div>
                )}

                {success && (
                    <div className="auth-success">
                        {success}
                    </div>
                )}

                <form onSubmit={handleRegister} className="auth-form">
                    <div className="auth-field">
                        <label htmlFor="register-username">Username</label>
                        <input
                            id="register-username"
                            type="text"
                            placeholder="Choose a username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            autoComplete="username"
                            required
                        />
                    </div>

                    <div className="auth-field">
                        <label htmlFor="register-email">Email address</label>
                        <input
                            id="register-email"
                            type="email"
                            placeholder="Enter your email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="email"
                            required
                        />
                    </div>

                    <div className="auth-field">
                        <label htmlFor="register-password">Password</label>
                        <input
                            id="register-password"
                            type="password"
                            placeholder="Create a password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="new-password"
                            minLength="8"
                            required
                        />
                        <small className="auth-hint">
                            Use at least 8 characters.
                        </small>
                    </div>

                    <button
                        type="submit"
                        className="auth-submit"
                        disabled={loading}
                    >
                        {loading ? "Creating account..." : "Create Account"}
                        {!loading && <span>→</span>}
                    </button>
                </form>

                <div className="auth-footer">
                    Already have an account?
                    <Link to="/login"> Login</Link>
                </div>

                <div className="auth-bottom-text">
                    SMARTER CHOICES. BETTER SHOPPING.
                </div>
            </section>
        </main>
    );
}

export default Register;
