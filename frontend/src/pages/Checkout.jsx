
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

    const formatPrice = (price) =>
        new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        }).format(Number(price || 0));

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

            const data = response.data;
            setCartItems(
                Array.isArray(data) ? data : data.results || []
            );
        } catch (error) {
            console.error("CHECKOUT CART ERROR:", error);
            alert("Unable to load your cart.");
        } finally {
            setLoading(false);
        }
    };

    const grandTotal = cartItems.reduce(
        (total, item) =>
            total +
            Number(
                item.total_price ??
                Number(item.product_details?.price || 0) * item.quantity
            ),
        0
    );

    const totalQuantity = cartItems.reduce(
        (total, item) => total + Number(item.quantity || 0),
        0
    );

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

        if (!/^[0-9]{10}$/.test(phone.trim())) {
            alert("Please enter a valid 10-digit phone number.");
            return;
        }

        if (cartItems.length === 0) {
            alert("Your cart is empty.");
            return;
        }

        setProcessing(true);

        try {
            const token = localStorage.getItem("access_token");

            if (!token) {
                alert("Please login first.");
                navigate("/login");
                setProcessing(false);
                return;
            }

            const scriptLoaded = await loadRazorpay();

            if (!scriptLoaded) {
                alert("Razorpay failed to load. Please check your internet connection.");
                setProcessing(false);
                return;
            }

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

            const options = {
                key: orderData.razorpay_key_id,
                amount: orderData.amount,
                currency: orderData.currency,
                name: "NEXORA",
                description: "Payment for your order",
                order_id: orderData.razorpay_order_id,

                prefill: {
                    contact: phone.trim(),
                },

                notes: {
                    delivery_address: address.trim(),
                },

                theme: {
                    color: "#635bff",
                },

                handler: async function (paymentResponse) {
                    try {
                        await api.post(
                            "orders/verify-payment/",
                            {
                                order_id: orderData.order_id,
                                razorpay_order_id: paymentResponse.razorpay_order_id,
                                razorpay_payment_id: paymentResponse.razorpay_payment_id,
                                razorpay_signature: paymentResponse.razorpay_signature,
                            },
                            {
                                headers: {
                                    Authorization: `Bearer ${token}`,
                                },
                            }
                        );

                        alert("Payment successful! Your order is confirmed.");
                        navigate("/orders");
                    } catch (error) {
                        console.error("PAYMENT VERIFICATION ERROR:", error);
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

            razorpay.open();
        } catch (error) {
            console.error("ORDER ERROR:", error);

            alert(
                error.response?.data?.message ||
                "Unable to create payment order. Please try again."
            );

            setProcessing(false);
        }
    };

    if (loading) {
        return (
            <div className="checkout-loading">
                <div className="checkout-spinner"></div>
                <p>Preparing your checkout...</p>
            </div>
        );
    }

    return (
        <div className="checkout-page">
            <style>{`
                .checkout-page {
                    min-height: 100vh;
                    background: #f5f6fa;
                    padding: 45px 20px 70px;
                    color: #20243a;
                    font-family: Inter, Arial, sans-serif;
                }

                .checkout-container {
                    max-width: 1120px;
                    margin: auto;
                }

                .checkout-heading {
                    margin-bottom: 30px;
                }

                .checkout-heading h1 {
                    font-size: 32px;
                    margin: 0 0 9px;
                    font-weight: 800;
                    letter-spacing: -1px;
                }

                .checkout-heading p {
                    color: #777d90;
                    margin: 0;
                    font-size: 14px;
                }

                .checkout-steps {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    margin-top: 22px;
                    font-size: 13px;
                    color: #9298a8;
                }

                .checkout-step {
                    color: #635bff;
                    font-weight: 700;
                }

                .checkout-layout {
                    display: grid;
                    grid-template-columns: minmax(0, 1.5fr) minmax(300px, 0.9fr);
                    gap: 25px;
                    align-items: start;
                }

                .checkout-card {
                    background: #fff;
                    border: 1px solid #eaecf2;
                    border-radius: 17px;
                    padding: 26px;
                    margin-bottom: 20px;
                    box-shadow: 0 5px 22px rgba(25, 30, 60, 0.035);
                }

                .checkout-card-title {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    margin-bottom: 23px;
                }

                .checkout-card-title h2 {
                    font-size: 18px;
                    margin: 0;
                    font-weight: 750;
                }

                .checkout-number {
                    width: 32px;
                    height: 32px;
                    display: grid;
                    place-items: center;
                    border-radius: 10px;
                    background: #eeedff;
                    color: #635bff;
                    font-weight: 800;
                    font-size: 14px;
                }

                .checkout-field {
                    margin-bottom: 19px;
                }

                .checkout-field label {
                    display: block;
                    margin-bottom: 9px;
                    font-size: 13px;
                    font-weight: 700;
                    color: #444a5d;
                }

                .checkout-field input,
                .checkout-field textarea {
                    width: 100%;
                    box-sizing: border-box;
                    border: 1px solid #e1e4ed;
                    border-radius: 10px;
                    padding: 14px 15px;
                    font-size: 14px;
                    font-family: inherit;
                    outline: none;
                    color: #24283b;
                    background: #fff;
                    transition: border .2s, box-shadow .2s;
                }

                .checkout-field textarea {
                    min-height: 110px;
                    resize: vertical;
                }

                .checkout-field input:focus,
                .checkout-field textarea:focus {
                    border-color: #7168ff;
                    box-shadow: 0 0 0 3px rgba(99, 91, 255, .10);
                }

                .checkout-field input::placeholder,
                .checkout-field textarea::placeholder {
                    color: #a4a9b6;
                }

                .checkout-summary {
                    position: sticky;
                    top: 25px;
                }

                .checkout-summary h2 {
                    font-size: 19px;
                    margin: 0 0 22px;
                }

                .checkout-product {
                    display: flex;
                    gap: 14px;
                    padding: 15px 0;
                    border-bottom: 1px solid #eff0f4;
                }

                .checkout-product-image {
                    width: 72px;
                    height: 78px;
                    flex-shrink: 0;
                    border-radius: 11px;
                    background: #f5f6fa;
                    display: grid;
                    place-items: center;
                    overflow: hidden;
                    color: #a0a5b4;
                    font-size: 12px;
                }

                .checkout-product-image img {
                    width: 100%;
                    height: 100%;
                    object-fit: contain;
                }

                .checkout-product-info {
                    flex: 1;
                    min-width: 0;
                }

                .checkout-product-info h3 {
                    font-size: 14px;
                    margin: 4px 0 8px;
                    font-weight: 700;
                    line-height: 1.4;
                }

                .checkout-product-info p {
                    font-size: 12px;
                    color: #858b9c;
                    margin: 0;
                }

                .checkout-product-price {
                    font-size: 14px;
                    font-weight: 750;
                    white-space: nowrap;
                    margin-top: 5px;
                }

                .checkout-total-row {
                    display: flex;
                    justify-content: space-between;
                    gap: 12px;
                    margin: 17px 0;
                    font-size: 14px;
                    color: #777d8e;
                }

                .checkout-total-row strong {
                    color: #30354a;
                }

                .checkout-grand-total {
                    border-top: 1px dashed #dfe1e9;
                    padding-top: 19px;
                    margin-top: 20px;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 10px;
                }

                .checkout-grand-total span {
                    font-size: 15px;
                    font-weight: 750;
                }

                .checkout-grand-total strong {
                    font-size: 23px;
                    color: #635bff;
                    white-space: nowrap;
                }

                .checkout-pay-button {
                    width: 100%;
                    border: none;
                    border-radius: 11px;
                    padding: 16px;
                    margin-top: 24px;
                    color: white;
                    background: linear-gradient(135deg, #7168ff, #5145d8);
                    font-size: 15px;
                    font-weight: 750;
                    cursor: pointer;
                    box-shadow: 0 7px 17px rgba(99, 91, 255, .22);
                    transition: transform .2s, opacity .2s;
                }

                .checkout-pay-button:hover:not(:disabled) {
                    transform: translateY(-2px);
                }

                .checkout-pay-button:disabled {
                    opacity: .6;
                    cursor: not-allowed;
                }

                .checkout-secure {
                    text-align: center;
                    font-size: 12px;
                    color: #8b91a0;
                    margin: 15px 0 0;
                }

                .checkout-empty {
                    text-align: center;
                    background: white;
                    border-radius: 16px;
                    padding: 55px 20px;
                    max-width: 600px;
                    margin: 35px auto;
                }

                .checkout-empty h2 {
                    margin-bottom: 10px;
                }

                .checkout-empty p {
                    color: #858b9c;
                }

                .checkout-back-button {
                    background: #635bff;
                    color: white;
                    border: 0;
                    border-radius: 9px;
                    padding: 12px 22px;
                    font-weight: 700;
                    cursor: pointer;
                    margin-top: 12px;
                }

                .checkout-loading {
                    min-height: 60vh;
                    display: flex;
                    flex-direction: column;
                    justify-content: center;
                    align-items: center;
                    color: #777d90;
                }

                .checkout-spinner {
                    width: 34px;
                    height: 34px;
                    border: 3px solid #e7e7f2;
                    border-top-color: #635bff;
                    border-radius: 50%;
                    animation: checkout-spin .8s linear infinite;
                }

                @keyframes checkout-spin {
                    to { transform: rotate(360deg); }
                }

                @media (max-width: 760px) {
                    .checkout-page {
                        padding: 28px 14px 45px;
                    }

                    .checkout-heading h1 {
                        font-size: 27px;
                    }

                    .checkout-layout {
                        grid-template-columns: 1fr;
                    }

                    .checkout-summary {
                        position: static;
                    }

                    .checkout-card {
                        padding: 20px;
                    }
                }
            `}</style>

            <div className="checkout-container">
                <div className="checkout-heading">
                    <h1>Secure Checkout</h1>
                    <p>Almost there! Confirm your delivery details and complete your order.</p>

                    <div className="checkout-steps">
                        <span>Cart</span>
                        <span>→</span>
                        <span className="checkout-step">Checkout</span>
                        <span>→</span>
                        <span>Payment</span>
                    </div>
                </div>

                {cartItems.length === 0 ? (
                    <div className="checkout-empty">
                        <h2>Your cart is empty</h2>
                        <p>Add some products before proceeding to checkout.</p>
                        <button
                            className="checkout-back-button"
                            onClick={() => navigate("/")}
                        >
                            Continue Shopping
                        </button>
                    </div>
                ) : (
                    <div className="checkout-layout">
                        <div>
                            <div className="checkout-card">
                                <div className="checkout-card-title">
                                    <span className="checkout-number">1</span>
                                    <h2>Delivery Information</h2>
                                </div>

                                <form onSubmit={placeOrder}>
                                    <div className="checkout-field">
                                        <label>Delivery Address</label>
                                        <textarea
                                            value={address}
                                            onChange={(e) => setAddress(e.target.value)}
                                            placeholder="Enter your house number, street, city, state and PIN code"
                                            required
                                        />
                                    </div>

                                    <div className="checkout-field">
                                        <label>Mobile Number</label>
                                        <input
                                            type="tel"
                                            value={phone}
                                            onChange={(e) =>
                                                setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                                            }
                                            placeholder="Enter your 10-digit mobile number"
                                            maxLength={10}
                                            required
                                        />
                                    </div>

                                    <div className="checkout-card-title" style={{ marginTop: 28 }}>
                                        <span className="checkout-number">2</span>
                                        <h2>Payment Method</h2>
                                    </div>

                                    <div style={{
                                        padding: "15px",
                                        background: "#f7f7ff",
                                        border: "1px solid #e7e5ff",
                                        borderRadius: "11px",
                                        display: "flex",
                                        alignItems: "center",
                                        gap: "12px"
                                    }}>
                                        <span style={{ fontSize: 23 }}>💳</span>
                                        <div>
                                            <strong style={{ fontSize: 14 }}>Razorpay Secure Payment</strong>
                                            <p style={{ margin: "5px 0 0", fontSize: 12, color: "#858b9c" }}>
                                                Pay securely using available payment options.
                                            </p>
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        className="checkout-pay-button"
                                        disabled={processing}
                                    >
                                        {processing
                                            ? "Processing your order..."
                                            : `Continue to Payment · ${formatPrice(grandTotal)}`}
                                    </button>
                                </form>
                            </div>
                        </div>

                        <div className="checkout-card checkout-summary">
                            <h2>Order Summary</h2>

                            <p style={{
                                fontSize: 13,
                                color: "#858b9c",
                                marginTop: -12,
                                marginBottom: 10
                            }}>
                                {totalQuantity} item(s) in your order
                            </p>

                            {cartItems.map((item) => {
                                const product = item.product_details || {};
                                const image = product.image;
                                const imageUrl = image
                                    ? image.startsWith("http")
                                        ? image
                                        : `http://127.0.0.1:8000${image.startsWith("/") ? "" : "/"}${image}`
                                    : null;

                                const itemTotal = Number(
                                    item.total_price ??
                                    Number(product.price || 0) * item.quantity
                                );

                                return (
                                    <div className="checkout-product" key={item.id}>
                                        <div className="checkout-product-image">
                                            {imageUrl ? (
                                                <img
                                                    src={imageUrl}
                                                    alt={product.name || "Product"}
                                                />
                                            ) : (
                                                "Product"
                                            )}
                                        </div>

                                        <div className="checkout-product-info">
                                            <h3>{product.name || "Product"}</h3>
                                            <p>Quantity: {item.quantity}</p>
                                            <p>{formatPrice(product.price)} each</p>
                                        </div>

                                        <div className="checkout-product-price">
                                            {formatPrice(itemTotal)}
                                        </div>
                                    </div>
                                );
                            })}

                            <div className="checkout-total-row">
                                <span>Subtotal</span>
                                <strong>{formatPrice(grandTotal)}</strong>
                            </div>

                            <div className="checkout-total-row">
                                <span>Delivery</span>
                                <strong style={{ color: "#159b69" }}>Free</strong>
                            </div>

                            <div className="checkout-grand-total">
                                <span>Total Amount</span>
                                <strong>{formatPrice(grandTotal)}</strong>
                            </div>

                            <p className="checkout-secure">
                                🔒 Secure payment powered by Razorpay
                            </p>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}

export default Checkout;
