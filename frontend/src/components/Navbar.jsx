import { Link, useNavigate } from "react-router-dom";

function Navbar() {
    const navigate = useNavigate();

    const token = localStorage.getItem("access_token");

    const logout = () => {
        localStorage.removeItem("access_token");
        localStorage.removeItem("refresh_token");

        alert("Logged out successfully!");

        navigate("/login");
    };

    return (
        <nav>
            <h2>AI Ecommerce</h2>

            <div>
                <Link to="/">
                    Home
                </Link>

                {" | "}

                <Link to="/cart">
                    Cart
                </Link>

                {" | "}

                {!token ? (
                    <>
                        <Link to="/login">
                            Login
                        </Link>

                        {" | "}

                        <Link to="/register">
                            Register
                        </Link>
                    </>
                ) : (
                    <button onClick={logout}>
                        Logout
                    </button>
                )}
            </div>
        </nav>
    );
}

export default Navbar;