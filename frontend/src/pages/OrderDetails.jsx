
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../services/api";

function OrderDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [order, setOrder] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const fetchOrder = async () => {
            if (!localStorage.getItem("access_token")) {
                navigate("/login");
                return;
            }

            try {
                const response = await api.get(`orders/${id}/`);
                setOrder(response.data);

            } catch (err) {
                console.error("Order details error:", err);

                if (err.response?.status === 401) {
                    navigate("/login");
                    return;
                }

                setError(
                    err.response?.data?.detail ||
                    "Unable to load order details."
                );

            } finally {
                setLoading(false);
            }
        };

        fetchOrder();
    }, [id, navigate]);

    const formatPrice = (price) =>
        new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
        }).format(Number(price));

    if (loading) {
        return <div style={styles.center}>Loading order details...</div>;
    }

    if (error) {
        return (
            <div style={styles.center}>
                <h2>{error}</h2>
                <button onClick={() => navigate("/orders")}>
                    Back to My Orders
                </button>
            </div>
        );
    }

    if (!order) return null;

    return (
        <div style={styles.container}>

            <button
                style={styles.backButton}
                onClick={() => navigate("/orders")}
            >
                ← Back to My Orders
            </button>

            <h1>Order Details</h1>

            <div style={styles.card}>

                <h2>Order #{order.id}</h2>

                <p>
                    Date:{" "}
                    {new Date(order.created_at).toLocaleString("en-IN")}
                </p>

                <p>
                    Order Status: <strong>{order.status}</strong>
                </p>

                <p>
                    Payment Status:{" "}
                    <strong>{order.payment_status}</strong>
                </p>

                <p>
                    Payment Method:{" "}
                    {order.payment_method || "Not specified"}
                </p>

                <hr />

                <h3>Purchased Products</h3>

                {order.items.map((item) => (

                    <div key={item.id} style={styles.item}>

                        {item.product_details?.image && (
                            <img
                                src={item.product_details.image}
                                alt={item.product_details.name}
                                style={styles.image}
                            />
                        )}

                        <div style={{ flex: 1 }}>
                            <strong>
                                {item.product_details?.name ||
                                    `Product #${item.product}`}
                            </strong>

                            <p>Quantity: {item.quantity}</p>

                            <p>
                                Unit Price: {formatPrice(item.price)}
                            </p>

                            <p>
                                Subtotal:{" "}
                                {formatPrice(
                                    Number(item.price) * item.quantity
                                )}
                            </p>
                        </div>

                    </div>

                ))}

                <hr />

                <div style={styles.total}>
                    <p>
                        Total Amount: {formatPrice(order.total_amount)}
                    </p>

                    <p>
                        Discount: {formatPrice(order.discount)}
                    </p>

                    <h2>
                        Final Amount: {formatPrice(order.final_amount)}
                    </h2>
                </div>

                {order.coupon_code && (
                    <p>Coupon Applied: {order.coupon_code}</p>
                )}

                {order.razorpay_payment_id && (
                    <p>
                        Payment Reference: {order.razorpay_payment_id}
                    </p>
                )}

            </div>

        </div>
    );
}

const styles = {
    container: {
        maxWidth: "850px",
        margin: "40px auto",
        padding: "20px",
    },

    center: {
        textAlign: "center",
        padding: "80px 20px",
    },

    backButton: {
        padding: "10px 16px",
        marginBottom: "20px",
        cursor: "pointer",
    },

    card: {
        background: "white",
        border: "1px solid #e5e7eb",
        borderRadius: "12px",
        padding: "25px",
    },

    item: {
        display: "flex",
        alignItems: "center",
        gap: "18px",
        padding: "18px 0",
        borderBottom: "1px solid #eee",
    },

    image: {
        width: "100px",
        height: "100px",
        objectFit: "contain",
        background: "#f8fafc",
        borderRadius: "8px",
    },

    total: {
        textAlign: "right",
        marginTop: "20px",
    },
};

export default OrderDetails;
