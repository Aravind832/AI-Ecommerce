
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../services/api";

function Login() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const navigate = useNavigate();

    const handleLogin = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const response = await api.post("token/", {
                username,
                password,
            });

            localStorage.setItem("access_token", response.data.access);
            localStorage.setItem("refresh_token", response.data.refresh);

            navigate("/");
        } catch (error) {
            console.error("Login error:", error);

            setError(
                error.response?.data?.detail ||
                "Invalid username or password. Please try again."
            );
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
                    <span className="auth-eyebrow">WELCOME BACK</span>
                    <h1>Login to your account</h1>
                    <p>Discover smarter shopping with NEXORA.</p>
                </div>

                {error && (
                    <div className="auth-error">
                        {error}
                    </div>
                )}

                <form onSubmit={handleLogin} className="auth-form">
                    <div className="auth-field">
                        <label htmlFor="login-username">Username</label>
                        <input
                            id="login-username"
                            type="text"
                            placeholder="Enter your username"
                            value={username}
                            onChange={(e) => setUsername(e.target.value)}
                            autoComplete="username"
                            required
                        />
                    </div>

                    <div className="auth-field">
                        <label htmlFor="login-password">Password</label>
                        <input
                            id="login-password"
                            type="password"
                            placeholder="Enter your password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="current-password"
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="auth-submit"
                        disabled={loading}
                    >
                        {loading ? "Signing in..." : "Login"}
                        {!loading && <span>→</span>}
                    </button>
                </form>

                <div className="auth-footer">
                    Don't have an account?
                    <Link to="/register"> Create account</Link>
                </div>

                <div className="auth-bottom-text">
                    SMARTER CHOICES. BETTER SHOPPING.
                </div>
            </section>
        </main>
    );
}

export default Login;
