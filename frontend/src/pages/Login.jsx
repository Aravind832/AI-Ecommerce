import { useState } from "react";
import api from "../services/api";

function Login() {
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");

    const handleLogin = async (e) => {
        e.preventDefault();

        console.log("Username:", username);
        console.log("Trying login...");

        try {
            const response = await api.post("token/", {
                username: username,
                password: password,
            });

            console.log("SUCCESS:", response.data);

            localStorage.setItem(
                "access_token",
                response.data.access
            );

            localStorage.setItem(
                "refresh_token",
                response.data.refresh
            );

            alert("Login successful!");

        } catch (error) {
            console.log("ERROR:", error);
            console.log("ERROR MESSAGE:", error.message);
            console.log("ERROR RESPONSE:", error.response);

            alert("Login failed: " + error.message);
        }
    };

    return (
        <div>
            <h1>Login</h1>

            <form onSubmit={handleLogin}>

                <input
                    type="text"
                    placeholder="Username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                />

                <br /><br />

                <input
                    type="password"
                    placeholder="Password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                />

                <br /><br />

                <button type="submit">
                    Login
                </button>

            </form>
        </div>
    );
}

export default Login;