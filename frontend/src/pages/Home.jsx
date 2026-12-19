
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api";
import "./Home.css";

function Home() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [wishlistItems, setWishlistItems] = useState({});

    const navigate = useNavigate();
    const token = localStorage.getItem("access_token");

    useEffect(() => {
        fetchProducts();

        if (token) {
            fetchWishlist();
        }
    }, []);

    const fetchProducts = async () => {
        try {
            setError("");

            const response = await api.get("products/");
            const data = response.data;
            const productList = Array.isArray(data)
                ? data
                : data.results || [];

            setProducts(productList);
        } catch (err) {
            console.error("PRODUCT ERROR:", err);
            setError("We couldn't load products. Please try again.");
        } finally {
            setLoading(false);
        }
    };

    // Load the logged-in customer's wishlist
    const fetchWishlist = async () => {
        try {
            const response = await api.get("wishlist/");
            const data = response.data;
            const wishlist = Array.isArray(data)
                ? data
                : data.results || [];

            const savedItems = {};

            wishlist.forEach((item) => {
                savedItems[item.product] = item.id;
            });

            setWishlistItems(savedItems);
        } catch (err) {
            console.error("WISHLIST ERROR:", err);
        }
    };

    // Add or remove a product from wishlist
    const toggleWishlist = async (productId) => {
        if (!token) {
            alert("Please login to use your wishlist.");
            navigate("/login");
            return;
        }

        try {
            const wishlistId = wishlistItems[productId];

            if (wishlistId) {
                await api.delete(`wishlist/${wishlistId}/`);

                setWishlistItems((previous) => {
                    const updated = { ...previous };
                    delete updated[productId];
                    return updated;
                });
            } else {
                const response = await api.post("wishlist/", {
                    product: productId,
                });

                setWishlistItems((previous) => ({
                    ...previous,
                    [productId]: response.data.id,
                }));
            }
        } catch (err) {
            console.error("WISHLIST UPDATE ERROR:", err);

            if (err.response?.status === 401) {
                alert("Please login again.");
                navigate("/login");
            } else {
                alert(
                    err.response?.data?.detail ||
                    "Unable to update wishlist. Please try again."
                );
            }
        }
    };

    const addToCart = async (productId) => {
        try {
            const currentToken = localStorage.getItem("access_token");

            if (!currentToken) {
                alert("Please login first.");
                navigate("/login");
                return;
            }

            await api.post("cart/", {
                product: productId,
                quantity: 1,
            });

            alert("Product added to cart!");
        } catch (err) {
            console.error("CART ERROR:", err);

            if (err.response?.status === 401) {
                alert("Your session has expired. Please login again.");
                navigate("/login");
            } else {
                alert(
                    err.response?.data?.detail ||
                    "Failed to add product to cart."
                );
            }
        }
    };

    const filteredProducts = products.filter((product) =>
        product.name?.toLowerCase().includes(search.toLowerCase())
    );

    const getImageUrl = (image) => {
        if (!image) return null;

        if (image.startsWith("http")) {
            return image;
        }

        return `http://127.0.0.1:8000${image}`;
    };

    const formatPrice = (price) =>
        Number(price || 0).toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        });

    if (loading) {
        return (
            <div className="loading-container">
                <div className="loader"></div>
                <p>Preparing your shopping experience...</p>
            </div>
        );
    }

    return (
        <main className="home-page">

            <section className="hero-section">
                <div className="hero-content">
                    <div className="hero-badge">
                        <span className="badge-dot"></span>
                        SMARTER SHOPPING STARTS HERE
                    </div>

                    <h1 className="hero-title">
                        Discover More.
                        <br />
                        <span>Shop Smarter.</span>
                    </h1>

                    <p className="hero-description">
                        Explore products you'll love with a seamless,
                        intelligent shopping experience.
                    </p>

                    <a href="#products" className="hero-button">
                        Explore Collection <span>→</span>
                    </a>

                    <div className="hero-note">
                        <span>✦</span> A smarter way to shop
                    </div>
                </div>

                <div className="hero-visual">
                    <div className="hero-circle hero-circle-one"></div>
                    <div className="hero-circle hero-circle-two"></div>

                    <div className="hero-shopping-card">
                        <div className="shopping-icon">✦</div>
                        <p>YOUR NEXT</p>
                        <h2>Great Find</h2>
                        <span>is just a click away.</span>
                    </div>

                    <div className="floating-tag tag-top">
                        <span>✧</span> Discover
                    </div>

                    <div className="floating-tag tag-bottom">
                        <span>✓</span> Shop with ease
                    </div>
                </div>
            </section>

            <section className="benefits-strip">
                <div className="benefit-item">
                    <span className="benefit-icon">✦</span>
                    <div>
                        <strong>Smart Discovery</strong>
                        <small>Find products easily</small>
                    </div>
                </div>

                <div className="benefit-item">
                    <span className="benefit-icon">↗</span>
                    <div>
                        <strong>Great Value</strong>
                        <small>Explore available deals</small>
                    </div>
                </div>

                <div className="benefit-item">
                    <span className="benefit-icon">♡</span>
                    <div>
                        <strong>Easy Shopping</strong>
                        <small>A smooth experience</small>
                    </div>
                </div>
            </section>

            <section className="products-section" id="products">
                <div className="section-header">
                    <div>
                        <span className="section-label">
                            HANDPICKED FOR YOU
                        </span>

                        <h2 className="section-title">
                            Explore our collection
                        </h2>

                        <p className="section-description">
                            Find something you'll love.
                        </p>
                    </div>

                    <div className="search-box">
                        <span className="search-icon">⌕</span>

                        <input
                            type="text"
                            placeholder="Search products..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />

                        {search && (
                            <button
                                type="button"
                                className="clear-search"
                                onClick={() => setSearch("")}
                                aria-label="Clear search"
                            >
                                ×
                            </button>
                        )}
                    </div>
                </div>

                {error ? (
                    <div className="empty-products">
                        <h3>Something went wrong</h3>
                        <p>{error}</p>

                        <button
                            className="retry-button"
                            onClick={fetchProducts}
                        >
                            Try again
                        </button>
                    </div>
                ) : filteredProducts.length === 0 ? (
                    <div className="empty-products">
                        <div className="empty-icon">⌕</div>
                        <h3>No products found</h3>
                        <p>
                            {search
                                ? "Try another search term."
                                : "Products will appear here when they are available."}
                        </p>
                    </div>
                ) : (
                    <>
                        <div className="results-count">
                            Showing <strong>{filteredProducts.length}</strong>{" "}
                            products
                        </div>

                        <div className="product-grid">
                            {filteredProducts.map((product) => {
                                const imageUrl = getImageUrl(product.image);
                                const discount = Number(product.discount || 0);
                                const originalPrice = Number(product.price || 0);

                                const finalPrice =
                                    originalPrice * (1 - discount / 100);

                                const category =
                                    typeof product.category === "object"
                                        ? product.category?.name
                                        : product.category;

                                const isWishlisted =
                                    Boolean(wishlistItems[product.id]);

                                return (
                                    <article
                                        className="product-card"
                                        key={product.id}
                                    >
                                        <div className="product-image-container">

                                            <button
                                                type="button"
                                                className={`wishlist-heart ${
                                                    isWishlisted ? "active" : ""
                                                }`}
                                                onClick={() =>
                                                    toggleWishlist(product.id)
                                                }
                                                aria-label={
                                                    isWishlisted
                                                        ? "Remove from wishlist"
                                                        : "Add to wishlist"
                                                }
                                                title={
                                                    isWishlisted
                                                        ? "Remove from wishlist"
                                                        : "Add to wishlist"
                                                }
                                            >
                                                {isWishlisted ? "♥" : "♡"}
                                            </button>

                                            {imageUrl ? (
                                                <img
                                                    className="product-image"
                                                    src={imageUrl}
                                                    alt={product.name}
                                                    loading="lazy"
                                                    onError={(e) => {
                                                        e.currentTarget.style.display =
                                                            "none";
                                                    }}
                                                />
                                            ) : (
                                                <div className="product-image-placeholder">
                                                    <span>✧</span>
                                                    <small>Product image</small>
                                                </div>
                                            )}

                                            {discount > 0 && (
                                                <span className="discount-badge">
                                                    {discount}% OFF
                                                </span>
                                            )}

                                            {product.is_featured && (
                                                <span className="featured-badge">
                                                    FEATURED
                                                </span>
                                            )}
                                        </div>

                                        <div className="product-info">
                                            <div className="product-category">
                                                {category || "COLLECTION"}
                                            </div>

                                            <h3 className="product-name">
                                                {product.name}
                                            </h3>

                                            <p className="product-description">
                                                {product.description ||
                                                    "Discover more about this product."}
                                            </p>

                                            <div className="product-bottom">
                                                <div className="price-area">
                                                    <div className="product-price">
                                                        ₹{formatPrice(finalPrice)}
                                                    </div>

                                                    {discount > 0 && (
                                                        <div className="original-price">
                                                            ₹{formatPrice(originalPrice)}
                                                        </div>
                                                    )}

                                                    <div className="product-stock">
                                                        {product.stock > 0
                                                            ? `${product.stock} available`
                                                            : product.stock === 0
                                                            ? "Out of stock"
                                                            : "Check availability"}
                                                    </div>
                                                </div>

                                                <button
                                                    className="add-button"
                                                    type="button"
                                                    disabled={product.stock === 0}
                                                    onClick={() =>
                                                        addToCart(product.id)
                                                    }
                                                >
                                                    {product.stock === 0
                                                        ? "Sold out"
                                                        : "+ Add"}
                                                </button>
                                            </div>
                                        </div>
                                    </article>
                                );
                            })}
                        </div>
                    </>
                )}
            </section>

            <section className="bottom-banner">
                <div>
                    <span>THE NEXORA EXPERIENCE</span>
                    <h2>Better discoveries. Better shopping.</h2>
                    <p>
                        Your next favourite product could be waiting for you.
                    </p>
                </div>

                <a href="#products">Explore now →</a>
            </section>

            <footer className="site-footer">
                <div className="footer-brand">NEXORA</div>
                <p>Smart shopping. Simple living.</p>
                <small>
                    © {new Date().getFullYear()} NEXORA. All rights reserved.
                </small>
            </footer>

        </main>
    );
}

export default Home;
