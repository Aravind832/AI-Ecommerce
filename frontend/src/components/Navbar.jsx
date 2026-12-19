
import { Link, useNavigate } from "react-router-dom";

function Navbar() {
    const navigate = useNavigate();
    const token = localStorage.getItem("access_token");

    const logout = () => {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");
        alert("Logged out successfully!");
        navigate("/login");
        window.location.reload();
    };

    return (
        <header className="site-navbar">
            <div className="navbar-inner">

                <Link to="/" className="brand">
                    <span className="brand-mark">N</span>
                    <span className="brand-name">
                        NEXORA
                        <small>AI SHOPPING</small>
                    </span>
                </Link>

                <nav className="nav-links">
                    <Link to="/">Home</Link>

                    <Link to="/#products">Shop</Link>

                    {token && (
                        <Link to="/wishlist">
                            Wishlist <span>♡</span>
                        </Link>
                    )}

                    <Link to="/cart">
                        Cart <span className="cart-symbol">🛒</span>
                    </Link>

                    {token ? (
                        <>
                            <Link to="/orders">My Orders</Link>

                            <button
                                type="button"
                                className="nav-register logout-button"
                                onClick={logout}
                            >
                                Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <Link to="/login" className="nav-login">
                                Login
                            </Link>

                            <Link to="/register" className="nav-register">
                                Get Started
                            </Link>
                        </>
                    )}
                </nav>

            </div>
        </header>
    );
}

export default Navbar;
