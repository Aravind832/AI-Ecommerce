import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";

function Cart() {
    const navigate = useNavigate();

    const [cartItems, setCartItems] = useState([]);
    const [loading, setLoading] = useState(true);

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
                    Authorization: "Bearer " + token
                }
            });

            console.log("CART:", response.data);

            if (response.data.results) {
                setCartItems(response.data.results);
            } else {
                setCartItems(response.data);
            }
        } catch (error) {
            console.error("CART ERROR:", error);
        } finally {
            setLoading(false);
        }
    };

    const updateQuantity = async (id, quantity) => {
        if (quantity < 1) {
            return;
        }

        try {
            const token = localStorage.getItem("access_token");

            await api.patch(
                "cart/" + id + "/",
                { quantity: quantity },
                {
                    headers: {
                        Authorization: "Bearer " + token
                    }
                }
            );

            fetchCart();
        } catch (error) {
            console.error("UPDATE CART ERROR:", error);
        }
    };

    const removeFromCart = async (id) => {
        try {
            const token = localStorage.getItem("access_token");

            await api.delete("cart/" + id + "/", {
                headers: {
                    Authorization: "Bearer " + token
                }
            });

            fetchCart();
        } catch (error) {
            console.error("REMOVE CART ERROR:", error);
        }
    };

    const grandTotal = cartItems.reduce(
        (total, item) => total + Number(item.total_price),
        0
    );

    if (loading) {
        return <h2>Loading cart...</h2>;
    }

    return (
        <div>
            <h1>Shopping Cart</h1>

            {cartItems.length === 0 ? (
                <p>Your cart is empty.</p>
            ) : (
                <>
                    {cartItems.map((item) => (
                        <div key={item.id}>
                            <h2>{item.product_details.name}</h2>

                            <p>
                                Price: ₹{item.product_details.price}
                            </p>

                            <div>
                                <button
                                    onClick={() =>
                                        updateQuantity(
                                            item.id,
                                            item.quantity - 1
                                        )
                                    }
                                >
                                    -
                                </button>

                                <span> {item.quantity} </span>

                                <button
                                    onClick={() =>
                                        updateQuantity(
                                            item.id,
                                            item.quantity + 1
                                        )
                                    }
                                >
                                    +
                                </button>
                            </div>

                            <p>
                                Item Total: ₹{item.total_price}
                            </p>

                            <button
                                onClick={() =>
                                    removeFromCart(item.id)
                                }
                            >
                                Remove
                            </button>

                            <hr />
                        </div>
                    ))}

                    <h2>
                        Grand Total: ₹{grandTotal.toFixed(2)}
                    </h2>

                    <button
                        onClick={() => navigate("/checkout")}
                    >
                        Proceed to Checkout
                    </button>
                </>
            )}
        </div>
    );
}

export default Cart;