
"use client";

import { useEffect, useState } from "react";

type Product = {
  _id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  image?: string;
  images?: string[];
  features?: string[];
  featured?: boolean;
  averageRating?: number;
  totalReviews?: number;
};

const categories = [
  { name: "Laptop Stands", icon: "💻" },
  { name: "Ergonomic Chairs", icon: "🪑" },
  { name: "Desk Accessories", icon: "🖥️" },
  { name: "Mouse & Wrist Support", icon: "🖱️" },
  { name: "Monitor Risers", icon: "🖥️" },
];

const API_URL = "https://ergospace-backend.onrender.com/api/products";

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [cartMessage, setCartMessage] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [featuredIndex, setFeaturedIndex] = useState(0);
  const [heroIndex, setHeroIndex] = useState(0);
  const [customerName, setCustomerName] = useState("");

  const handleLogout = () => {
    localStorage.removeItem("ergospace-customer-token");
    localStorage.removeItem("ergospace-customer");
    localStorage.removeItem("ergospace-customer-last-order");
    window.location.href = "/";
  };

  const updateCartCount = () => {
    try {
      const savedCart = localStorage.getItem("ergospace-cart");
      const cart = savedCart ? JSON.parse(savedCart) : [];
      const count = cart.reduce(
        (total: number, item: { quantity?: number }) =>
          total + (item.quantity || 0),
        0
      );
      setCartCount(count);
    } catch {
      setCartCount(0);
    }
  };

  const fetchProducts = async () => {
    setLoading(true);
    setError("");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(API_URL, {
        signal: controller.signal,
      });

      if (!response.ok) throw new Error("Unable to load products.");

      const data: Product[] = await response.json();
      const productList = Array.isArray(data) ? data : [];

      const productsWithReviews = await Promise.all(
        productList.map(async (product) => {
          if (!product.featured) return product;

          try {
            const reviewsResponse = await fetch(
              `${API_URL}/${product._id}/reviews`
            );

            if (!reviewsResponse.ok) return product;

            const reviewData = await reviewsResponse.json();

            return {
              ...product,
              averageRating: Number(reviewData.averageRating) || 0,
              totalReviews: Number(reviewData.totalReviews) || 0,
            };
          } catch {
            return product;
          }
        })
      );

      setProducts(productsWithReviews);
    } catch {
      setError("Products could not be loaded. Please try again.");
    } finally {
      clearTimeout(timeout);
      setLoading(false);
    }
  };

  useEffect(() => {
    updateCartCount();

    window.addEventListener("storage", updateCartCount);
    window.addEventListener("cartUpdated", updateCartCount);

    return () => {
      window.removeEventListener("storage", updateCartCount);
      window.removeEventListener("cartUpdated", updateCartCount);
    };
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("ergospace-customer-token");
    const savedCustomer = localStorage.getItem("ergospace-customer");

    if (!token || !savedCustomer) {
      setCustomerName("");
      return;
    }

    try {
      const customer = JSON.parse(savedCustomer);
      setCustomerName(
        typeof customer.name === "string" && customer.name.trim()
          ? customer.name.trim()
          : "there"
      );
    } catch {
      setCustomerName("");
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    if (heroProducts.length <= 1) return;

    const interval = window.setInterval(() => {
      setHeroIndex((current) => (current + 1) % heroProducts.length);
    }, 4000);

    return () => window.clearInterval(interval);
  }, [products]);

  const addToCart = (product: Product) => {
    try {
      const savedCart = localStorage.getItem("ergospace-cart");
      const cart = savedCart ? JSON.parse(savedCart) : [];

      if (!Array.isArray(cart)) {
        throw new Error("Invalid saved cart");
      }

      const existingItem = cart.find(
        (item: { _id: string }) => item._id === product._id
      );

      if (existingItem) {
        const currentQuantity = Math.max(
          1,
          Number(existingItem.quantity) || 1
        );

        if (currentQuantity >= 99) {
          setCartMessage("Maximum quantity of 99 reached.");
          window.setTimeout(() => setCartMessage(""), 3000);
          return;
        }
      }

      const updatedCart = existingItem
        ? cart.map((item: Product & { quantity: number }) =>
            item._id === product._id
              ? {
                  ...item,
                  quantity: Math.min(
                    99,
                    Math.max(1, Number(item.quantity) || 1) + 1
                  ),
                }
              : item
          )
        : [...cart, { ...product, quantity: 1 }];

      localStorage.setItem("ergospace-cart", JSON.stringify(updatedCart));
      window.dispatchEvent(new Event("cartUpdated"));
      updateCartCount();

      setCartMessage(`${product.name} added to cart!`);
      window.setTimeout(() => setCartMessage(""), 3000);
    } catch {
      setCartMessage("Unable to add this product. Please try again.");
      window.setTimeout(() => setCartMessage(""), 3000);
    }
  };

  const heroProducts = products
    .filter((product) => Boolean(product.image || product.images?.length))
    .slice(0, 4);

  const filteredProducts = products.filter((product) => {
    const keyword = search.trim().toLowerCase();

    return (
      product.featured === true &&
      (product.name?.toLowerCase().includes(keyword) ||
      product.category?.toLowerCase().includes(keyword) ||
      product.description?.toLowerCase().includes(keyword))
    );
  });

  const visibleFeaturedProducts = filteredProducts.length
    ? Array.from(
        { length: Math.min(4, filteredProducts.length) },
        (_, index) =>
          filteredProducts[(featuredIndex + index) % filteredProducts.length]
      )
    : [];

  useEffect(() => {
    setFeaturedIndex(0);
  }, [search]);

  useEffect(() => {
    if (filteredProducts.length <= 4) return;

    const interval = setInterval(() => {
      setFeaturedIndex((current) => (current + 1) % filteredProducts.length);
    }, 4500);

    return () => clearInterval(interval);
  }, [filteredProducts.length]);

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#f8f9f7] text-[#173b3a]">
      {/* TOP ANNOUNCEMENT BAR */}
      <div className="bg-[#123C3A] px-4 py-2 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-5 gap-y-2 text-[10px] font-medium sm:text-xs">
          <span>🚚 Free Shipping on Orders Above ₹2000</span>
          <span>🛡️ 30-Day Money-Back Guarantee</span>
          <a href="/contact" className="transition hover:text-[#F3BD7D]">
            🎧 24/7 Customer Support
          </a>
        </div>
      </div>

      {/* HEADER */}
      <header className="sticky top-0 z-50 border-b border-[#e7ede9] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 md:px-10">
          <a href="/" aria-label="ErgoSpace Home" className="inline-flex shrink-0 items-center gap-2">
            <img
              src="/ergospace-logo.webp"
              alt="ErgoSpace"
              className="h-11 w-11 object-contain sm:h-12 sm:w-12"
            />
            <span className="hidden min-[400px]:block">
              <span className="block text-lg font-bold leading-tight tracking-tight text-[#123C3A]">ErgoSpace</span>
              <span className="block text-[9px] font-medium tracking-wide text-[#6B817B]">WORK BETTER. FEEL BETTER.</span>
            </span>
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-4 text-xs font-semibold lg:flex xl:gap-5 xl:text-sm">
            <a href="/" className="text-[#174c49]">Home</a>
            <a href="/products" className="transition hover:text-[#e9a15b]">Products</a>
            <a href="/about" className="transition hover:text-[#e9a15b]">About</a>
            <a href="/contact" className="transition hover:text-[#e9a15b]">Contact</a>
          </nav>

          <div className="flex items-center gap-3 sm:gap-4">
            <a
              href="/cart"
              className="relative whitespace-nowrap text-sm font-semibold hover:text-[#e9a15b]"
            >
              🛒 Cart
              {cartCount > 0 && (
                <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#e9a15b] px-1 text-xs font-bold text-white">
                  {cartCount}
                </span>
              )}
            </a>

            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setAccountOpen(!accountOpen)}
                aria-expanded={accountOpen}
                className="rounded-full border border-[#DCE9E4] px-4 py-2 text-sm font-semibold text-[#123C3A] transition hover:bg-[#F5FAF9]"
              >
                Account <span className="ml-1">⌄</span>
              </button>

              {accountOpen && (
                <div className="absolute right-0 top-full z-50 mt-3 w-72 overflow-hidden rounded-2xl border border-[#E7EDE9] bg-white shadow-xl">
                  {customerName ? (
                    <>
                      <div className="border-b border-[#E7EDE9] bg-[#F5FAF9] px-5 py-4">
                        <p className="text-xs font-medium text-[#71817B]">SIGNED IN AS</p>
                        <p className="mt-1 truncate text-base font-bold text-[#123C3A]">{customerName}</p>
                        <p className="mt-1 text-xs text-[#71817B]">Welcome to ErgoSpace</p>
                      </div>
                      <div className="p-2">
                        {[
                          ["👤", "My Profile", "/profile"],
                          ["📦", "My Orders", "/my-orders"],
                          ["🛒", "Shopping Cart", "/cart"],
                          ["🎧", "Customer Support", "/contact"],
                          ["ℹ️", "About ErgoSpace", "/about"],
                          ["❓", "FAQs", "/faq"],
                        ].map(([icon, label, href]) => (
                          <a
                            key={label}
                            href={href}
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-[#173B3A] transition hover:bg-[#F5FAF9] hover:text-[#2E7770]"
                          >
                            <span className="w-6 text-center">{icon}</span>
                            {label}
                          </a>
                        ))}
                      </div>
                      <div className="border-t border-[#E7EDE9] p-2">
                        <button
                          type="button"
                          onClick={() => {
                            setAccountOpen(false);
                            handleLogout();
                          }}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold text-red-600 transition hover:bg-red-50"
                        >
                          <span className="w-6 text-center">↪</span>
                          Sign Out
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="p-3">
                      <a
                        href="/login"
                        onClick={() => setAccountOpen(false)}
                        className="block rounded-xl bg-[#123C3A] px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-[#2E7770]"
                      >
                        Login
                      </a>
                      <a
                        href="/signup"
                        onClick={() => setAccountOpen(false)}
                        className="mt-2 block rounded-xl border border-[#DCE9E4] px-4 py-3 text-center text-sm font-semibold text-[#123C3A] transition hover:bg-[#F5FAF9]"
                      >
                        Create an Account
                      </a>
                      <a
                        href="/about"
                        onClick={() => setAccountOpen(false)}
                        className="mt-2 block rounded-xl px-4 py-3 text-center text-sm text-[#173B3A] hover:bg-[#F5FAF9]"
                      >
                        About ErgoSpace
                      </a>
                    </div>
                  )}
                </div>
              )}
            </div>

            {customerName ? (
              <>
                <a
                  href="/my-orders"
                  className="hidden rounded-full border border-[#174c49] px-4 py-2 text-sm font-semibold text-[#174c49] transition hover:bg-[#174c49] hover:text-white sm:inline-flex"
                >
                  Hi, {customerName}!
                </a>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex whitespace-nowrap text-sm font-semibold text-[#174c49] transition hover:text-[#e9a15b]"
                >
                  Logout
                </button>
              </>
            ) : (
              <a
                href="/login"
                className="hidden rounded-full border border-[#174c49] px-4 py-2 text-sm font-semibold text-[#174c49] transition hover:bg-[#174c49] hover:text-white sm:inline-flex"
              >
                Login
              </a>
            )}

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-gray-200 text-xl md:hidden"
            >
              {menuOpen ? "✕" : "☰"}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {menuOpen && (
          <nav className="border-t border-gray-100 bg-white px-4 py-3 md:hidden">
            <div className="mx-auto flex max-w-7xl flex-col gap-1">
              {[
                ["Home", "/"],
                ["Products", "/products"],
                ["About", "/about"],
                ["Contact", "/contact"],
                ["Account", customerName ? "/my-orders" : "/login"],
                ...(customerName
                  ? [[`Hi, ${customerName}!`, "/my-orders"]]
                  : [["Login", "/login"], ["Sign Up", "/signup"]]),
              ].map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-xl px-4 py-3 text-sm font-medium transition hover:bg-[#edf4f1] hover:text-[#174c49]"
                >
                  {label}
                </a>
              ))}
              {customerName && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    handleLogout();
                  }}
                  className="rounded-xl px-4 py-3 text-left text-sm font-medium text-[#174c49] transition hover:bg-[#edf4f1] hover:text-[#e9a15b]"
                >
                  Logout
                </button>
              )}
            </div>
          </nav>
        )}
      </header>

      {cartMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 top-24 z-[60] max-w-[calc(100%-2rem)] rounded-2xl bg-[#123C3A] px-5 py-3 text-sm font-semibold text-white shadow-xl"
        >
          {cartMessage}
          <a href="/cart" className="ml-3 text-[#F3BD7D] underline">
            View Cart
          </a>
        </div>
      )}

      {/* HERO */}
      <section className="relative isolate overflow-hidden bg-[radial-gradient(ellipse_at_18%_15%,rgba(46,119,112,0.14),transparent_42%),linear-gradient(120deg,#F5FAF9_0%,#EAF5F0_52%,#F8F9F7_100%)] px-4 py-8 sm:px-6 sm:py-10 md:px-10 md:py-12">
        <div className="mx-auto grid max-w-7xl items-center gap-10 md:grid-cols-2 md:gap-12">
          <div>
            <span className="inline-flex rounded-full bg-[#edf4f1] px-4 py-2 text-xs font-semibold tracking-wide text-[#174c49]">
              YOUR ERGONOMIC PARTNER
            </span>

            <h1 className="mt-5 text-4xl font-bold leading-[1.12] tracking-tight sm:text-5xl md:text-6xl">
              Work Better.
              <br />
              <span className="text-[#e9a15b]">Feel Better.</span>
            </h1>

            <p className="mt-5 max-w-lg text-sm leading-7 text-gray-600 sm:text-base">
              Discover thoughtfully selected ergonomic desk accessories
              designed to support a more comfortable, organised and productive workspace.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
              <a
                href="/products"
                className="inline-flex items-center justify-center rounded-full bg-[#174c49] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#103b39] sm:text-base"
              >
                Explore Products →
              </a>

              <a
                href="/about"
                className="inline-flex items-center justify-center rounded-full border border-[#174c49] px-7 py-3.5 text-sm font-semibold text-[#174c49] transition hover:bg-[#edf4f1] sm:text-base"
              >
                Learn More
              </a>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-gray-500 sm:text-sm">
              <span>✓ Thoughtfully selected products</span>
              <span>✓ Easy and secure shopping</span>
              <span>✓ Customer support</span>
            </div>
          </div>

          <div className="hero-visual relative flex min-h-[260px] items-center justify-center overflow-hidden bg-[#EAF5F0] p-2 sm:min-h-[300px] sm:p-3 md:min-h-[340px]">
            <div className="hero-orb hero-orb-one" />
            <div className="hero-orb hero-orb-two" />

            {heroProducts.length > 0 ? (
              <div className="relative z-10 flex h-full w-full flex-col items-center justify-center text-center">
                {(() => {
                  const product = heroProducts[heroIndex % heroProducts.length];
                  const image = product.image || product.images?.[0] || "";
                  const keepWhiteBackground =
                    /mouse/i.test(product.name) || /mouse/i.test(product.category);

                  return (
                    <>
                      <div key={product._id} className="hero-product-image-wrap flex h-[180px] w-full items-center justify-center sm:h-[220px] md:h-[250px]">
                        <img
                          key={product._id}
                          src={image}
                          alt={product.name}
                          className={`hero-product-image h-full w-full object-contain ${keepWhiteBackground ? "" : "mix-blend-multiply"}`}
                        />
                      </div>

                      <p className="mt-3 text-xs font-semibold uppercase tracking-wider text-[#2E7770]">
                        {product.category}
                      </p>
                      <h2 className="mt-1 text-lg font-bold text-[#123C3A] sm:text-xl">
                        {product.name}
                      </h2>
                      <a
                        href={`/products/${product._id}`}
                        className="mt-3 inline-flex rounded-full bg-[#174c49] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#103b39]"
                      >
                        View Product →
                      </a>
                    </>
                  );
                })()}

                {heroProducts.length > 1 && (
                  <>
                    <div className="absolute left-1 top-1/2 flex -translate-y-1/2 items-center sm:left-2">
                      <button
                        type="button"
                        aria-label="Previous hero product"
                        onClick={() => setHeroIndex((current) => (current - 1 + heroProducts.length) % heroProducts.length)}
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DCE9E4] bg-white/90 text-lg shadow-md transition hover:bg-[#edf4f1] sm:h-11 sm:w-11"
                      >
                        ←
                      </button>
                    </div>

                    <div className="absolute right-1 top-1/2 flex -translate-y-1/2 items-center sm:right-2">
                      <button
                        type="button"
                        aria-label="Next hero product"
                        onClick={() => setHeroIndex((current) => (current + 1) % heroProducts.length)}
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-[#DCE9E4] bg-white/90 text-lg shadow-md transition hover:bg-[#edf4f1] sm:h-11 sm:w-11"
                      >
                        →
                      </button>
                    </div>

                    <div className="mt-4 flex items-center justify-center gap-2">
                      {heroProducts.map((product, index) => (
                        <button
                          key={product._id}
                          type="button"
                          aria-label={`Show hero product ${index + 1}`}
                          aria-current={heroIndex === index ? "true" : undefined}
                          onClick={() => setHeroIndex(index)}
                          className={`h-2.5 rounded-full transition-all ${heroIndex === index ? "w-7 bg-[#174c49]" : "w-2.5 bg-[#b8cbc4] hover:bg-[#2E7770]"}`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>
            ) : (
              <div className="relative z-10 text-center">
                <p className="text-sm font-semibold text-[#174c49]">
                  Discover your comfortable workspace
                </p>
                <p className="mt-2 text-xs text-gray-500">
                  Product images will appear here when available.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="px-4 py-12 sm:px-6 sm:py-14 md:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#e9a15b] sm:text-sm">
                Shop by category
              </p>
              <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
                Explore Categories
              </h2>
            </div>

            <a
              href="/products"
              className="shrink-0 text-xs font-semibold text-[#174c49] hover:underline sm:text-sm"
            >
              View All →
            </a>
          </div>

          <div className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
            {categories.map((category) => (
              <a
                key={category.name}
                href={`/products?category=${encodeURIComponent(category.name)}`}
                className="group rounded-3xl border border-[#E7EDE9] bg-white p-5 text-center shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#2E7770]/40 hover:shadow-lg hover:shadow-[#123C3A]/10 sm:p-6"
              >
                <div className="text-3xl transition group-hover:scale-110 sm:text-4xl">
                  {category.icon}
                </div>
                <h3 className="mt-3 text-sm font-semibold sm:mt-4 sm:text-base">
                  {category.name}
                </h3>
                <p className="mt-2 text-xs text-gray-500">
                  Explore collection →
                </p>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section id="products" className="px-4 py-12 sm:px-6 sm:py-16 md:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#e9a15b] sm:text-sm">
              Handpicked for you
            </p>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
              Featured Products
            </h2>
            <p className="mt-3 text-sm text-gray-500 sm:text-base">
              Upgrade your workspace with comfort-focused essentials.
            </p>
          </div>

          {!loading && !error && filteredProducts.length > 4 && (
            <div className="mt-6 flex items-center justify-center gap-3">
              <button
                type="button"
                aria-label="Previous featured products"
                onClick={() =>
                  setFeaturedIndex((current) =>
                    (current - 1 + filteredProducts.length) % filteredProducts.length
                  )
                }
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE9E4] bg-white text-lg text-[#123C3A] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#F5FAF9]"
              >
                ←
              </button>
              <span className="text-xs font-medium text-gray-500">
                Explore featured products
              </span>
              <button
                type="button"
                aria-label="Next featured products"
                onClick={() =>
                  setFeaturedIndex((current) =>
                    (current + 1) % filteredProducts.length
                  )
                }
                className="flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE9E4] bg-white text-lg text-[#123C3A] shadow-sm transition hover:-translate-y-0.5 hover:bg-[#F5FAF9]"
              >
                →
              </button>
            </div>
          )}

          {loading ? (
            <div className="mt-12 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="animate-pulse overflow-hidden rounded-2xl bg-white"
                >
                  <div className="h-40 bg-[#edf4f1] sm:h-56" />
                  <div className="space-y-3 p-4">
                    <div className="h-3 w-1/3 rounded bg-gray-200" />
                    <div className="h-4 w-3/4 rounded bg-gray-200" />
                    <div className="h-3 w-full rounded bg-gray-100" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="mt-10 rounded-2xl border border-red-100 bg-red-50 p-6 text-center">
              <p className="text-sm text-red-700">{error}</p>
              <button
                type="button"
                onClick={fetchProducts}
                className="mt-4 rounded-full bg-[#174c49] px-6 py-2.5 text-sm font-semibold text-white"
              >
                Retry
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="mt-10 rounded-2xl bg-white p-8 text-center">
              <div className="text-4xl">🔎</div>
              <p className="mt-3 font-semibold">No products found</p>
              <p className="mt-2 text-sm text-gray-500">
                Try another name or category.
              </p>
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  className="mt-4 text-sm font-semibold text-[#174c49] underline"
                >
                  Clear search
                </button>
              )}
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
              {visibleFeaturedProducts.map((product) => (
                <article
                  key={`${product._id}-${featuredIndex}`}
                  className="featured-product-card overflow-hidden rounded-3xl border border-[#E7EDE9] bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#2E7770]/40 hover:shadow-xl hover:shadow-[#123C3A]/10"
                >
                  <a
                    href={`/products/${product._id}`}
                    className="block"
                    aria-label={`View ${product.name}`}
                  >
                    <div className="flex h-40 items-center justify-center bg-[#edf4f1] p-3 sm:h-56 sm:p-5">
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          loading="lazy"
                          className="featured-product-image h-full w-full object-contain"
                        />
                      ) : (
                        <span className="text-5xl sm:text-6xl">🖥️</span>
                      )}
                    </div>
                  </a>

                  <div className="p-3 sm:p-5">
                    <p className="line-clamp-1 text-[10px] font-semibold uppercase tracking-wide text-[#e9a15b] sm:text-xs">
                      {product.category}
                    </p>

                    <a href={`/products/${product._id}`}>
                      <h3 className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-sm font-bold transition hover:text-[#2e7770] sm:mt-2 sm:min-h-0 sm:text-lg">
                        {product.name}
                      </h3>
                    </a>

                    <p className="mt-2 line-clamp-2 text-xs leading-5 text-gray-500 sm:text-sm sm:leading-6">
                      {product.description}
                    </p>

                    {product.totalReviews !== undefined &&
                      product.totalReviews > 0 && (
                        <div
                          className="mt-3 flex flex-wrap items-center gap-1.5 text-xs"
                          aria-label={`${product.averageRating?.toFixed(1)} out of 5 from ${product.totalReviews} reviews`}
                        >
                          <span className="tracking-wide text-[#D99A55]">
                            {Array.from({ length: 5 }, (_, index) =>
                              index < Math.round(product.averageRating || 0)
                                ? "★"
                                : "☆"
                            ).join("")}
                          </span>
                          <span className="font-semibold text-[#123C3A]">
                            {product.averageRating?.toFixed(1)}
                          </span>
                          <span className="text-gray-500">
                            ({product.totalReviews} reviews)
                          </span>
                        </div>
                      )}

                    <div className="mt-4">
                      <p className="text-base font-bold text-[#174c49] sm:text-lg">
                        ₹{product.price.toLocaleString("en-IN")}
                      </p>

                      <div className="mt-3 grid grid-cols-1 gap-2">
                        <button
                          type="button"
                          onClick={() => addToCart(product)}
                          className="inline-flex w-full items-center justify-center rounded-full bg-[#174c49] px-3 py-2.5 text-xs font-semibold text-white transition hover:bg-[#103b39] focus:outline-none focus:ring-2 focus:ring-[#2E7770] focus:ring-offset-2 sm:text-sm"
                        >
                          🛒 Add to Cart
                        </button>

                        <a
                          href={`/products/${product._id}`}
                          className="inline-flex w-full items-center justify-center rounded-full border border-[#174c49] px-3 py-2.5 text-xs font-semibold text-[#174c49] transition hover:bg-[#edf4f1] sm:text-sm"
                        >
                          View Product
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="mt-9 text-center sm:mt-10">
            <a
              href="/products"
              className="inline-flex rounded-full border border-[#174c49] px-6 py-3 text-sm font-semibold text-[#174c49] transition hover:bg-[#174c49] hover:text-white sm:px-7 sm:text-base"
            >
              Explore All Products →
            </a>
          </div>
        </div>
      </section>

      {/* WHY ERGOSPACE */}
      <section className="bg-gradient-to-r from-[#123C3A] to-[#205B55] px-4 py-9 text-white sm:px-6 sm:py-11 md:px-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 lg:flex-row lg:items-center lg:gap-10">
          <div className="shrink-0 text-center lg:w-56 lg:text-left">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F3BD7D]">Why ErgoSpace</p>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">Why Choose Us?</h2>
            <p className="mt-2 text-xs leading-5 text-teal-100">Better essentials for your everyday workspace.</p>
          </div>
          <div className="grid flex-1 grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-4 sm:gap-5">
            {[
              { icon: "🌿", title: "Comfort Focused", text: "Everyday workspace comfort." },
              { icon: "✨", title: "Quality Selection", text: "Thoughtfully selected essentials." },
              { icon: "🔎", title: "Easy Comparison", text: "Compare products with ease." },
              { icon: "💻", title: "Work Smarter", text: "Build a productive workspace." },
            ].map((item) => (
              <div key={item.title} className="text-center">
                <div className="text-3xl">{item.icon}</div>
                <h3 className="mt-2 text-sm font-bold">{item.title}</h3>
                <p className="mt-1 text-xs leading-5 text-teal-100">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* COMPARE CTA */}
      <section className="px-4 py-12 sm:px-6 sm:py-16 md:px-10">
        <div className="mx-auto max-w-7xl rounded-3xl bg-[#edf4f1] px-5 py-10 text-center sm:px-8 sm:py-12 md:px-16">
          <h2 className="text-2xl font-bold sm:text-3xl">
            Find What Works for You
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-gray-600 sm:text-base sm:leading-7">
            Not sure which product is right for your workspace? Compare features
            and make a choice that suits your needs.
          </p>
          <a
            href="/compare"
            className="mt-6 inline-flex rounded-full bg-[#174c49] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#103b39] sm:mt-7 sm:px-7 sm:py-3.5 sm:text-base"
          >
            Compare Products →
          </a>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#123b39] px-4 py-10 text-white sm:px-6 md:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-2 md:grid-cols-4">
            <div className="col-span-2 md:col-span-1">
              <h2 className="text-xl font-bold sm:text-2xl">
                ErgoSpace<span className="text-[#e9a15b]">.</span>
              </h2>
              <p className="mt-3 max-w-xs text-xs leading-6 text-teal-100 sm:text-sm">
                Build a comfortable workspace. Make every workday better.
              </p>
            </div>

            <div>
              <h3 className="text-sm font-semibold sm:text-base">Explore</h3>
              <div className="mt-3 flex flex-col gap-2 text-xs text-teal-100 sm:text-sm">
                <a href="/" className="hover:text-white">Home</a>
                <a href="/products" className="transition hover:text-[#e9a15b]">
  Products
</a>
                <a href="/compare" className="hover:text-white">Compare</a>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold sm:text-base">Account</h3>
              <div className="mt-3 flex flex-col gap-2 text-xs text-teal-100 sm:text-sm">
                <a href="/login" className="hover:text-white">Login</a>
                <a href="/signup" className="hover:text-white">Sign Up</a>
                <a href="/my-orders" className="hover:text-white">My Orders</a>
                <a href="/cart" className="hover:text-white">Cart</a>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold sm:text-base">Discover</h3>
              <div className="mt-3 flex flex-col gap-2 text-xs text-teal-100 sm:text-sm">
                <a href="/about" className="hover:text-white">About ErgoSpace</a>
                <a href="/compare" className="hover:text-white">Product Comparison</a>
                <a href="/contact" className="hover:text-white">Contact Us</a>
<a href="/faq" className="hover:text-white">FAQs</a>
              </div>
            </div>
          </div>

          <div className="mt-8 border-t border-teal-800 pt-6 text-center text-xs text-teal-200 sm:mt-10">
            © 2026 ErgoSpace. All rights reserved.
          </div>
        </div>
      </footer>
    </main>
  );
}
