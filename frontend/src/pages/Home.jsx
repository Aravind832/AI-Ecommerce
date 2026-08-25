import { useEffect, useState } from "react";
import api from "../services/api";
import "./Home.css";

function Home() {
    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");

    useEffect(() => {
        fetchProducts();
    }, []);

    const fetchProducts = async () => {
        try {
            const response = await api.get("products/");

            if (response.data.results) {
                setProducts(response.data.results);
            } else {
                setProducts(response.data);
            }
        } catch (error) {
            console.error("PRODUCT ERROR:", error);
        } finally {
            setLoading(false);
        }
    };

    const addToCart = async (productId) => {
        try {
            const token = localStorage.getItem("access_token");

            if (!token) {
                alert("Please login first.");
                return;
            }

            await api.post(
                "cart/",
                {
                    product: productId,
                    quantity: 1,
                },
                {
                    headers: {
                        Authorization: `Bearer ${token}`,
                    },
                }
            );

            alert("Product added to cart!");
        } catch (error) {
            console.error("CART ERROR:", error);

            if (error.response?.status === 401) {
                alert("Please login again.");
            } else {
                alert("Failed to add product to cart.");
            }
        }
    };

    const filteredProducts = products.filter((product) =>
        product.name?.toLowerCase().includes(search.toLowerCase())
    );

    if (loading) {
        return (
            <div className="loading-container">
                <div className="loader"></div>
                <p>Loading products...</p>
            </div>
        );
    }

    return (
        <div className="home-page">

            <section className="hero-section">

                <div className="hero-badge">
                    ✨ AI Powered Shopping
                </div>

                <h1 className="hero-title">
                    Shop Smarter. Live Better.
                </h1>

                <p className="hero-description">
                    Discover amazing products with intelligent
                    recommendations and a seamless shopping experience.
                </p>

                <a href="#products" className="hero-button">
                    Explore Products
                </a>

            </section>

            <section
                className="products-section"
                id="products"
            >

                <div className="section-header">

                    <div>
                        <div className="section-label">
                            OUR COLLECTION
                        </div>

                        <h2 className="section-title">
                            Featured Products
                        </h2>
                    </div>

                    <div className="search-box">
                        <span>🔍</span>

                        <input
                            type="text"
                            placeholder="Search products..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>

                </div>

                {filteredProducts.length === 0 ? (

                    <div className="empty-products">
                        <h3>No products found</h3>
                        <p>Try searching for another product.</p>
                    </div>

                ) : (

                    <div className="product-grid">

                        {filteredProducts.map((product) => {

                            const imageUrl = product.image
                                ? product.image.startsWith("http")
                                    ? product.image
                                    : `http://127.0.0.1:8000${product.image}`
                                : null;

                            const finalPrice =
                                Number(product.price) *
                                (1 - Number(product.discount || 0) / 100);

                            return (
                                <div
                                    className="product-card"
                                    key={product.id}
                                >

                                    <div className="product-image-container">

                                        {imageUrl ? (
                                            <img
                                                className="product-image"
                                                src={imageUrl}
                                                alt={product.name}
                                            />
                                        ) : (
                                            <div className="product-image-placeholder">
                                                🛍️
                                            </div>
                                        )}

                                        {product.discount > 0 && (
                                            <span className="discount-badge">
                                                {product.discount}% OFF
                                            </span>
                                        )}

                                        {product.is_featured && (
                                            <span className="featured-badge">
                                                Featured
                                            </span>
                                        )}

                                    </div>

                                    <div className="product-info">

                                        <div className="product-category">
                                            {product.category || "PRODUCT"}
                                        </div>

                                        <h3 className="product-name">
                                            {product.name}
                                        </h3>

                                        <p className="product-description">
                                            {product.description}
                                        </p>

                                        <div className="product-rating">
                                            ⭐ {product.rating || "4.0"}
                                        </div>

                                        <div className="product-bottom">

                                            <div>

                                                <div className="product-price">
                                                    ₹
                                                    {finalPrice.toLocaleString(
                                                        "en-IN",
                                                        {
                                                            minimumFractionDigits: 2,
                                                            maximumFractionDigits: 2,
                                                        }
                                                    )}
                                                </div>

                                                {product.discount > 0 && (
                                                    <div className="original-price">
                                                        ₹
                                                        {Number(
                                                            product.price
                                                        ).toLocaleString(
                                                            "en-IN",
                                                            {
                                                                minimumFractionDigits: 2,
                                                                maximumFractionDigits: 2,
                                                            }
                                                        )}
                                                    </div>
                                                )}

                                                <div className="product-stock">
                                                    {product.stock} in stock
                                                </div>

                                            </div>

                                            <button
                                                className="add-button"
                                                onClick={() =>
                                                    addToCart(product.id)
                                                }
                                            >
                                                🛒 Add
                                            </button>

                                        </div>

                                    </div>

                                </div>
                            );
                        })}

                    </div>
                )}

            </section>

        </div>
    );
}

export default Home;