import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

function Checkout() {
    const navigate = useNavigate();

    const [cartItems, setCartItems] = useState([]);
    const [loading, setLoading] = useState(true);

    const [address, setAddress] = useState("");
    const [phone, setPhone] = useState("");

    useEffect(() => {
        fetchCart();
    }, []);

    const fetchCart = async () => {
        try {
            const token = localStorage.getItem("access_token");

            if (!token) {
                alert("Please login first.");
                navigate("/login");
                return;
            }

            const response = await api.get("cart/", {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            });

            if (response.data.results) {
                setCartItems(response.data.results);
            } else {
                setCartItems(response.data);
            }
        } catch (error) {
            console.error("CHECKOUT CART ERROR:", error);
        } finally {
            setLoading(false);
        }
    };

    const grandTotal = cartItems.reduce(
        (total, item) => total + Number(item.total_price),
        0
    );

    const placeOrder = async (e) => {
        e.preventDefault();

        if (!address || !phone) {
            alert("Please enter address and phone number.");
            return;
        }

        try {
            const token = localStorage.getItem("access_token");

            const response = await api.post(
                "orders/checkout/",
                {
                    address: address,
                    phone: phone,
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            console.log("ORDER:", response.data);

            alert("Order placed successfully!");

            navigate("/orders");
        } catch (error) {
            console.error("ORDER ERROR:", error);

            if (error.response) {
                console.log("STATUS:", error.response.status);
                console.log("DATA:", error.response.data);
            }

            alert("Failed to place order.");
        }
    };

    if (loading) {
        return <h2>Loading checkout...</h2>;
    }

    return (
        <div>
            <h1>Checkout</h1>

            <h2>Order Summary</h2>

            {cartItems.length === 0 ? (
                <p>Your cart is empty.</p>
            ) : (
                <>
                    {cartItems.map((item) => (
                        <div key={item.id}>
                            <p>
                                {item.product_details.name}
                            </p>

                            <p>
                                Quantity: {item.quantity}
                            </p>

                            <p>
                                ₹{item.total_price}
                            </p>

                            <hr />
                        </div>
                    ))}

                    <h2>
                        Grand Total: ₹
                        {grandTotal.toFixed(2)}
                    </h2>

                    <form onSubmit={placeOrder}>
                        <div>
                            <label>
                                Delivery Address
                            </label>

                            <br />

                            <textarea
                                value={address}
                                onChange={(e) =>
                                    setAddress(e.target.value)
                                }
                                required
                            />
                        </div>

                        <br />

                        <div>
                            <label>
                                Phone Number
                            </label>

                            <br />

                            <input
                                type="tel"
                                value={phone}
                                onChange={(e) =>
                                    setPhone(e.target.value)
                                }
                                required
                            />
                        </div>

                        <br />

                        <button type="submit">
                            Place Order
                        </button>
                    </form>
                </>
            )}
        </div>
    );
}

export default Checkout;