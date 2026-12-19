
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./Wishlist.css";

function Wishlist() {
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const navigate = useNavigate();

    const getImageUrl = (image) => {
        if (!image) return "";
        if (image.startsWith("http")) return image;
        return `http://127.0.0.1:8000${image}`;
    };

    const formatPrice = (price) => {
        return Number(price).toLocaleString("en-IN", {
            style: "currency",
            currency: "INR",
            maximumFractionDigits: 2,
        });
    };

    const loadWishlist = async () => {
        try {
            setLoading(true);
            setError("");

            const response = await api.get("wishlist/");

            const data = response.data;

            setItems(
                Array.isArray(data)
                    ? data
                    : data.results || []
            );

        } catch (err) {
            if (err.response?.status === 401) {
                navigate("/login");
                return;
            }

            setError("Unable to load wishlist. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadWishlist();
    }, []);

    const removeItem = async (wishlistId) => {
        try {
            await api.delete(`wishlist/${wishlistId}/`);

            setItems((previous) =>
                previous.filter((item) => item.id !== wishlistId)
            );

        } catch (err) {
            alert("Unable to remove product from wishlist.");
        }
    };

    const addToCart = async (productId) => {
        try {
            await api.post("cart/", {
                product: productId,
                quantity: 1,
            });

            alert("Product added to cart!");

        } catch (err) {
            if (err.response?.status === 401) {
                navigate("/login");
                return;
            }

            alert(
                err.response?.data?.detail ||
                "Unable to add product to cart."
            );
        }
    };

    if (loading) {
        return (
            <div className="wishlist-message">
                Loading your wishlist...
            </div>
        );
    }

    return (
        <main className="wishlist-page">

            <div className="wishlist-heading">
                <div>
                    <span className="wishlist-eyebrow">
                        YOUR COLLECTION
                    </span>

                    <h1>
                        My Wishlist <span>♡</span>
                    </h1>

                    <p>
                        Your favourite products, all in one place.
                    </p>
                </div>

                <span className="wishlist-count">
                    {items.length} {items.length === 1 ? "ITEM" : "ITEMS"}
                </span>
            </div>

            {error && (
                <div className="wishlist-error">
                    {error}
                    <button onClick={loadWishlist}>
                        Try Again
                    </button>
                </div>
            )}

            {!error && items.length === 0 && (
                <div className="wishlist-empty">

                    <div className="wishlist-empty-icon">
                        ♡
                    </div>

                    <h2>Your wishlist is empty</h2>

                    <p>
                        Save products you love and find them here later.
                    </p>

                    <button onClick={() => navigate("/")}>
                        Explore Products
                    </button>

                </div>
            )}

            {!error && items.length > 0 && (
                <div className="wishlist-grid">

                    {items.map((item) => (
                        <article
                            className="wishlist-card"
                            key={item.id}
                        >

                            <button
                                className="wishlist-remove"
                                onClick={() => removeItem(item.id)}
                                title="Remove from wishlist"
                            >
                                ×
                            </button>

                            <div className="wishlist-image">

                                {item.product_image ? (
                                    <img
                                        src={getImageUrl(item.product_image)}
                                        alt={item.product_name}
                                        onError={(e) => {
                                            e.currentTarget.style.display = "none";
                                        }}
                                    />
                                ) : (
                                    <span>No image available</span>
                                )}

                            </div>

                            <div className="wishlist-info">

                                <h3>{item.product_name}</h3>

                                <strong>
                                    {formatPrice(item.product_price)}
                                </strong>

                                <button
                                    className="wishlist-cart-button"
                                    onClick={() => addToCart(item.product)}
                                >
                                    Add to Cart
                                </button>

                            </div>

                        </article>
                    ))}

                </div>
            )}

        </main>
    );
}

export default Wishlist;
