import { useState } from "react";
import api from "../services/api";

function Register() {
    const [username, setUsername] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const handleRegister = async (e) => {
        e.preventDefault();

        console.log("Sending registration data:", {
            username,
            email,
            password,
        });

        try {
            const response = await api.post(
                "accounts/register/",
                {
                    username: username,
                    email: email,
                    password: password,
                }
            );

            console.log("Registration response:", response.data);

            alert("Registration successful!");

            setUsername("");
            setEmail("");
            setPassword("");

        } catch (error) {
            console.error("Registration error:", error);

            if (error.response) {
                console.log("Status:", error.response.status);
                console.log("Data:", error.response.data);

                alert(
                    "Registration failed:\n" +
                    JSON.stringify(error.response.data)
                );
            } else {
                console.log("Error message:", error.message);

                alert(
                    "Unable to connect to the Django server.\n" +
                    error.message
                );
            }
        }
    };

    return (
        <div>
            <h1>Register</h1>

            <form onSubmit={handleRegister}>

                <div>
                    <label>Username</label>
                    <br />

                    <input
                        type="text"
                        placeholder="Enter username"
                        value={username}
                        onChange={(e) =>
                            setUsername(e.target.value)
                        }
                        required
                    />
                </div>

                <br />

                <div>
                    <label>Email</label>
                    <br />

                    <input
                        type="email"
                        placeholder="Enter email"
                        value={email}
                        onChange={(e) =>
                            setEmail(e.target.value)
                        }
                        required
                    />
                </div>

                <br />

                <div>
                    <label>Password</label>
                    <br />

                    <input
                        type="password"
                        placeholder="Enter password"
                        value={password}
                        onChange={(e) =>
                            setPassword(e.target.value)
                        }
                        required
                    />
                </div>

                <br />

                <button type="submit">
                    Register
                </button>

            </form>
        </div>
    );
}

export default Register;