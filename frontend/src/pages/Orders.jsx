
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

function Orders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const navigate = useNavigate();

    useEffect(() => {
        const fetchOrders = async () => {
            const token = localStorage.getItem("access_token");

            if (!token) {
                navigate("/login");
                return;
            }

            try {
                const response = await api.get("orders/");

                setOrders(response.data);

            } catch (err) {
                console.error("Orders error:", err);

                if (err.response?.status === 401) {
                    navigate("/login");
                    return;
                }

                setError(
                    err.response?.data?.detail ||
                    "Unable to load your orders."
                );

            } finally {
                setLoading(false);
            }
        };

        fetchOrders();
    }, [navigate]);

    const formatPrice = (price) => {
        return new Intl.NumberFormat("en-IN", {
            style: "currency",
            currency: "INR",
        }).format(Number(price));
    };

    const formatDate = (date) => {
        return new Date(date).toLocaleDateString("en-IN", {
            day: "numeric",
            month: "long",
            year: "numeric",
        });
    };

    if (loading) {
        return (
            <div style={styles.center}>
                Loading your orders...
            </div>
        );
    }

    if (error) {
        return (
            <div style={styles.center}>
                <p>{error}</p>
                <button onClick={() => window.location.reload()}>
                    Try Again
                </button>
            </div>
        );
    }

    return (
        <div style={styles.container}>

            <h1 style={styles.heading}>My Orders</h1>

            <p style={styles.subtitle}>
                View and track your purchases.
            </p>

            {orders.length === 0 ? (

                <div style={styles.empty}>
                    <h2>No orders yet</h2>

                    <p>
                        You haven't purchased any products.
                    </p>

                    <button
                        style={styles.shopButton}
                        onClick={() => navigate("/")}
                    >
                        Start Shopping
                    </button>
                </div>

            ) : (

                <div style={styles.orderList}>

                    {orders.map((order) => (

                        <div key={order.id} style={styles.card}>

                            <div style={styles.cardHeader}>

                                <div>
                                    <h3>
                                        Order #{order.id}
                                    </h3>

                                    <p style={styles.muted}>
                                        {formatDate(order.created_at)}
                                    </p>
                                </div>

                                <div style={styles.badges}>
                                    <span style={styles.badge}>
                                        {order.status}
                                    </span>

                                    <span style={{
                                        ...styles.badge,
                                        background:
                                            order.payment_status === "Paid"
                                                ? "#dcfce7"
                                                : "#fef3c7",
                                        color:
                                            order.payment_status === "Paid"
                                                ? "#166534"
                                                : "#92400e",
                                    }}>
                                        {order.payment_status}
                                    </span>
                                </div>

                            </div>

                            <div style={styles.items}>

                                {order.items.map((item) => (

                                    <div
                                        key={item.id}
                                        style={styles.item}
                                    >

                                        {item.product_details?.image ? (
                                            <img
                                                src={
                                                    item.product_details.image
                                                }
                                                alt={
                                                    item.product_details.name
                                                }
                                                style={styles.image}
                                            />
                                        ) : (
                                            <div style={styles.imagePlaceholder}>
                                                No Image
                                            </div>
                                        )}

                                        <div style={styles.productInfo}>

                                            <strong>
                                                {item.product_details?.name ||
                                                    `Product #${item.product}`}
                                            </strong>

                                            <p style={styles.muted}>
                                                Quantity: {item.quantity}
                                            </p>

                                            <p>
                                                {formatPrice(item.price)}
                                            </p>

                                        </div>

                                    </div>

                                ))}

                            </div>

                            <div style={styles.summary}>

                                <p>
                                    Total: {formatPrice(order.total_amount)}
                                </p>

                                <p>
                                    Discount: {formatPrice(order.discount)}
                                </p>

                                <h3>
                                    Final Amount:{" "}
                                    {formatPrice(order.final_amount)}
                                </h3>

                                <p style={styles.muted}>
                                    Payment: {order.payment_method || "Not specified"}
                                </p>

                            </div>

                            <button
                                style={styles.detailsButton}
                                onClick={() =>
                                    navigate(`/orders/${order.id}`)
                                }
                            >
                                View Order Details
                            </button>

                        </div>

                    ))}

                </div>

            )}

        </div>
    );
}

const styles = {
    container: {
        maxWidth: "1000px",
        margin: "40px auto",
        padding: "20px",
    },

    heading: {
        fontSize: "32px",
        marginBottom: "8px",
    },

    subtitle: {
        color: "#777",
        marginBottom: "30px",
    },

    center: {
        textAlign: "center",
        padding: "80px 20px",
    },

    empty: {
        textAlign: "center",
        padding: "60px 20px",
        background: "#f8fafc",
        borderRadius: "12px",
    },

    shopButton: {
        padding: "12px 24px",
        background: "#2563eb",
        color: "white",
        border: "none",
        borderRadius: "6px",
        cursor: "pointer",
    },

    orderList: {
        display: "grid",
        gap: "24px",
    },

    card: {
        border: "1px solid #e5e7eb",
        borderRadius: "12px",
        padding: "24px",
        background: "white",
    },

    cardHeader: {
        display: "flex",
        justifyContent: "space-between",
        alignItems: "center",
        flexWrap: "wrap",
        gap: "12px",
        borderBottom: "1px solid #eee",
        paddingBottom: "15px",
    },

    badges: {
        display: "flex",
        gap: "8px",
        flexWrap: "wrap",
    },

    badge: {
        background: "#e0e7ff",
        color: "#3730a3",
        padding: "6px 12px",
        borderRadius: "20px",
        fontSize: "12px",
    },

    muted: {
        color: "#777",
        fontSize: "13px",
    },

    items: {
        marginTop: "20px",
    },

    item: {
        display: "flex",
        alignItems: "center",
        gap: "16px",
        padding: "12px 0",
        borderBottom: "1px solid #eee",
    },

    image: {
        width: "85px",
        height: "85px",
        objectFit: "contain",
        borderRadius: "8px",
        background: "#f8fafc",
    },

    imagePlaceholder: {
        width: "85px",
        height: "85px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#eee",
        fontSize: "12px",
    },

    productInfo: {
        flex: 1,
    },

    summary: {
        marginTop: "20px",
        textAlign: "right",
    },

    detailsButton: {
        marginTop: "15px",
        padding: "12px 20px",
        background: "#2563eb",
        color: "white",
        border: "none",
        borderRadius: "6px",
        cursor: "pointer",
    },
};

export default Orders;
