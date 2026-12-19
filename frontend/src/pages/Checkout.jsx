
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

function Checkout() {
    const navigate = useNavigate();

    const [cartItems, setCartItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);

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
            alert("Unable to load your cart.");
        } finally {
            setLoading(false);
        }
    };

    const grandTotal = cartItems.reduce(
        (total, item) => total + Number(item.total_price),
        0
    );

    // Load Razorpay Checkout script
    const loadRazorpay = () => {
        return new Promise((resolve) => {
            if (window.Razorpay) {
                resolve(true);
                return;
            }

            const script = document.createElement("script");

            script.src = "https://checkout.razorpay.com/v1/checkout.js";
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);

            document.body.appendChild(script);
        });
    };

    const placeOrder = async (e) => {
        e.preventDefault();

        if (!address.trim() || !phone.trim()) {
            alert("Please enter address and phone number.");
            return;
        }

        if (cartItems.length === 0) {
            alert("Your cart is empty.");
            return;
        }

        if (!/^[0-9]{10}$/.test(phone.trim())) {
            alert("Please enter a valid 10-digit phone number.");
            return;
        }

        setProcessing(true);

        try {
            const token = localStorage.getItem("access_token");

            if (!token) {
                alert("Please login first.");
                navigate("/login");
                return;
            }

            // Step 1: Load Razorpay
            const scriptLoaded = await loadRazorpay();

            if (!scriptLoaded) {
                alert("Razorpay failed to load. Please check your internet connection.");
                return;
            }

            // Step 2: Create order on Django backend
            const response = await api.post(
                "orders/checkout/",
                {
                    address: address.trim(),
                    phone: phone.trim(),
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            const orderData = response.data;

            console.log("RAZORPAY ORDER:", orderData);

            // Step 3: Configure Razorpay Checkout
            const options = {
                key: orderData.razorpay_key_id,

                amount: orderData.amount,
                currency: orderData.currency,

                name: "AI E-Commerce",
                description: "Payment for your order",

                order_id: orderData.razorpay_order_id,

                prefill: {
                    contact: phone.trim(),
                },

                notes: {
                    delivery_address: address.trim(),
                },

                theme: {
                    color: "#3399cc",
                },

                // Step 4: Verify payment on Django backend
                handler: async function (paymentResponse) {
                    try {
                        const verifyResponse = await api.post(
                            "orders/verify-payment/",
                            {
                                order_id: orderData.order_id,
                                razorpay_order_id:
                                    paymentResponse.razorpay_order_id,
                                razorpay_payment_id:
                                    paymentResponse.razorpay_payment_id,
                                razorpay_signature:
                                    paymentResponse.razorpay_signature,
                            },
                            {
                                headers: {
                                    Authorization: `Bearer ${token}`,
                                },
                            }
                        );

                        console.log(
                            "PAYMENT VERIFIED:",
                            verifyResponse.data
                        );

                        alert("Payment successful! Your order is confirmed.");

                        navigate("/orders");

                    } catch (error) {
                        console.error(
                            "PAYMENT VERIFICATION ERROR:",
                            error
                        );

                        alert(
                            error.response?.data?.message ||
                            "Payment verification failed. Please contact support before retrying."
                        );
                    } finally {
                        setProcessing(false);
                    }
                },

                modal: {
                    ondismiss: function () {
                        setProcessing(false);
                        alert("Payment window closed. Your cart is still available.");
                    },
                },
            };

            const razorpay = new window.Razorpay(options);

            razorpay.on("payment.failed", function (response) {
                console.error("PAYMENT FAILED:", response.error);

                alert(
                    response.error.description ||
                    "Payment failed. Please try again."
                );

                setProcessing(false);
            });

            // Step 5: Open payment window
            razorpay.open();

        } catch (error) {
            console.error("ORDER ERROR:", error);

            if (error.response) {
                console.log("STATUS:", error.response.status);
                console.log("DATA:", error.response.data);
            }

            alert(
                error.response?.data?.message ||
                "Unable to create payment order. Please try again."
            );

            setProcessing(false);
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
                        Grand Total: ₹{grandTotal.toFixed(2)}
                    </h2>

                    <form onSubmit={placeOrder}>
                        <div>
                            <label>Delivery Address</label>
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
                            <label>Phone Number</label>
                            <br />

                            <input
                                type="tel"
                                value={phone}
                                onChange={(e) =>
                                    setPhone(e.target.value)
                                }
                                maxLength={10}
                                required
                            />
                        </div>

                        <br />

                        <button
                            type="submit"
                            disabled={processing || cartItems.length === 0}
                        >
                            {processing
                                ? "Processing..."
                                : "Pay Now"}
                        </button>
                    </form>
                </>
            )}
        </div>
    );
}

export default Checkout;
