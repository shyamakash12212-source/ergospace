
"use client";

import { useEffect, useState } from "react";

type Offer = {
  _id: string;
  title: string;
  description: string;
  imageUrl: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  category: string;
  ctaText: string;
  isActive: boolean;
  startDate: string;
  endDate: string;
  displayOrder: number;
};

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

const HERO_SLIDES = [
  {
    category: "Laptop Stands",
    image: "https://images.unsplash.com/photo-1752223638233-4c9545333f89?auto=format&fit=crop&w=1000&q=85",
    benefit: "Bring your screen closer to eye level and create a more comfortable viewing position.",
    headline: "A better view. A better workspace.",
  },
  {
    category: "Ergonomic Chairs",
    image: "https://images.unsplash.com/photo-1758607010203-d6b7f6ec9262?auto=format&fit=crop&w=1000&q=85",
    benefit: "Support a comfortable sitting position throughout your workday.",
    headline: "Make comfort part of your workday.",
  },
  {
    category: "Desk Accessories",
    image: "https://images.unsplash.com/photo-1777917845221-f92884c1b61b?auto=format&fit=crop&w=1000&q=85",
    benefit: "Keep everyday essentials organised and make your desk work better for you.",
    headline: "A clear desk. A focused mind.",
  },
  {
    category: "Mouse & Wrist Support",
    image: "https://images.unsplash.com/photo-1707858023897-a64ca9cc94e9?auto=format&fit=crop&w=1000&q=85",
    benefit: "Add comfortable support for everyday mouse and keyboard use.",
    headline: "Give your hands a little more support.",
  },
  {
    category: "Monitor Risers",
    image: "https://images.unsplash.com/photo-1638881902145-52476ebb210f?auto=format&fit=crop&w=1000&q=85",
    benefit: "Raise your monitor to help create a more comfortable screen position.",
    headline: "Bring your screen to a better height.",
  },
];

const API_URL = "https://ergospace-backend.onrender.com/api/products";


function AccountMenuIcon({ name }: { name: string }) {
  const common = {
    width: 19, height: 19, viewBox: "0 0 24 24",
    fill: "none", stroke: "currentColor", strokeWidth: 1.8,
    strokeLinecap: "round" as const, strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };
  return (
    <svg {...common}>
      {name === "user" && <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.7-3.2 3.2-5 7-5s6.3 1.8 7 5" /></>}
      {name === "package" && <><path d="m12 3 8 4.5v9L12 21l-8-4.5v-9L12 3Z" /><path d="m4.3 7.6 7.7 4.3 7.7-4.3M12 12v9M8 5.2l8 4.5" /></>}
      {name === "cart" && <><circle cx="9" cy="20" r="1" /><circle cx="18" cy="20" r="1" /><path d="M2.5 3h2l2.7 12.2a2 2 0 0 0 2 1.6h8.5a2 2 0 0 0 2-1.6L21 8H6" /></>}
      {name === "headset" && <><path d="M3 13v-2a9 9 0 0 1 18 0v2" /><rect x="3" y="12" width="4" height="7" rx="2" /><rect x="17" y="12" width="4" height="7" rx="2" /><path d="M17 20c-1 1-2.5 1-5 1" /></>}
      {name === "info" && <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>}
      {name === "help" && <><circle cx="12" cy="12" r="9" /><path d="M9.6 9a2.5 2.5 0 1 1 4.2 1.8c-1.2 1-1.8 1.3-1.8 2.7M12 17h.01" /></>}
      {name === "logout" && <><path d="M10 17l5-5-5-5M15 12H3" /><path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" /></>}
    </svg>
  );
}

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [adminOffers, setAdminOffers] = useState<Offer[]>([]);
  const [adminOfferIndex, setAdminOfferIndex] = useState(0);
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
    let cancelled = false;

    const fetchAdminOffers = async () => {
      try {
        const response = await fetch(
          "https://ergospace-backend.onrender.com/api/offers"
        );
        if (!response.ok) return;

        const data = await response.json();
        if (!cancelled) {
          setAdminOffers(
            Array.isArray(data.offers) ? data.offers : []
          );
        }
      } catch {
        if (!cancelled) setAdminOffers([]);
      }
    };

    fetchAdminOffers();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (adminOffers.length <= 1) return;

    const interval = window.setInterval(() => {
      setAdminOfferIndex(
        (current) => (current + 1) % adminOffers.length
      );
    }, 5000);

    return () => window.clearInterval(interval);
  }, [adminOffers.length]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setHeroIndex((current) => (current + 1) % HERO_SLIDES.length);
    }, 4000);
    return () => window.clearInterval(interval);
  }, []);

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
      {/* HEADER */}
      <header className="sticky top-0 z-50 border-b border-[#e7ede9] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 md:px-10">
          <a href="/" aria-label="UnoDesk Home" className="inline-flex shrink-0 items-center gap-2">

            <span className="block">
              <span className="block text-lg font-bold leading-tight tracking-tight text-[#123C3A]">UnoDesk</span>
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
                        <p className="mt-1 text-xs text-[#71817B]">Welcome to UnoDesk</p>
                      </div>
                      <div className="p-2">
                        {[
                          ["user", "My Profile", "/profile"],
                          ["package", "My Orders", "/my-orders"],
                          ["cart", "Shopping Cart", "/cart"],
                          ["headset", "Customer Support", "/contact"],
                          ["info", "About UnoDesk", "/about"],
                          ["help", "FAQs", "/faq"],
                        ].map(([icon, label, href]) => (
                          <a
                            key={label}
                            href={href}
                            onClick={() => setAccountOpen(false)}
                            className="flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-[#173B3A] transition hover:bg-[#F5FAF9] hover:text-[#2E7770]"
                          >
                            <span className="flex h-6 w-6 items-center justify-center text-[#2E7770]"><AccountMenuIcon name={icon} /></span>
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
                          <span className="flex h-6 w-6 items-center justify-center"><AccountMenuIcon name="logout" /></span>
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
                        About UnoDesk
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

      {/* HERO - Clean & Fresh */}
      <section className="px-4 pt-5 sm:px-6 sm:pt-8 md:px-10">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-[24px] border border-[#DCE9E4] bg-[#F7F4EE] shadow-sm">
          <div className="grid lg:grid-cols-[0.9fr_1.3fr_0.65fr]">
            <div className="flex flex-col items-start justify-center px-6 py-8 sm:px-10 lg:py-14">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#2E7770]">
                Ergonomic Essentials
              </p>
              <h1 className="font-serif text-3xl font-bold leading-[1.08] tracking-tight text-[#123C3A] sm:text-4xl xl:text-[2.75rem]">
                Upgrade Your Workspace
              </h1>
              <p className="mt-4 max-w-sm text-sm leading-6 text-[#465B56] sm:text-base">
                Work smarter, stay comfortable, and achieve more.
              </p>
              <a
                href={`/products?category=${encodeURIComponent(HERO_SLIDES[heroIndex].category)}`}
                className="mt-6 inline-flex items-center rounded-full bg-[#123C3A] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#2E7770]"
              >
                Explore Collection →
              </a>
            </div>

            <div
              className="min-h-[220px] bg-cover bg-center sm:min-h-[300px] lg:min-h-[390px]"
              role="img"
              aria-label={HERO_SLIDES[heroIndex].category + " workspace"}
              style={{
                backgroundImage: `url("${HERO_SLIDES[heroIndex].image}")`,
              }}
            />

            <div className="flex flex-wrap justify-center gap-4 bg-[#E7F2EE] px-5 py-5 lg:flex-col lg:justify-center">
              {[
                { icon: "✓", title: "Quality Selection" },
                { icon: "₹", title: "Free Shipping ₹2000+" },
                { icon: "◎", title: "Customer Support" },
              ].map((item) => (
                <div key={item.title} className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C4E2DB] text-lg font-bold text-[#123C3A]">
                    {item.icon}
                  </span>
                  <span className="text-sm font-semibold text-[#123C3A]">
                    {item.title}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-center gap-2 bg-[#F7F4EE] py-3">
            {HERO_SLIDES.map((slide, index) => (
              <button
                key={slide.category}
                type="button"
                aria-label={`Show ${slide.category} slide`}
                aria-current={heroIndex === index ? "true" : undefined}
                onClick={() => setHeroIndex(index)}
                className={`h-2 rounded-full transition-all ${
                  heroIndex === index
                    ? "w-5 bg-[#123C3A]"
                    : "w-2 bg-[#A7C7BF]"
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ADMIN-MANAGED OFFER BANNER - compact mobile-app style */}
      {adminOffers.length > 0 && (
        <section className="px-4 pt-4 sm:px-6 sm:pt-5 md:px-10">
          <div className="mx-auto max-w-7xl">
            {(() => {
              const offer = adminOffers[adminOfferIndex % adminOffers.length];
              const discount =
                offer.discountType === "percentage"
                  ? `${offer.discountValue}% OFF`
                  : `₹${offer.discountValue.toLocaleString("en-IN")} OFF`;
              const categoryLink =
                offer.category === "All Products"
                  ? "/products"
                  : `/products?category=${encodeURIComponent(offer.category)}`;

              return (
                <div
                  key={offer._id}
                  className="relative isolate min-h-[166px] overflow-hidden rounded-[22px] border border-[#2E7770] bg-[#123C3A] shadow-sm sm:min-h-[190px] md:min-h-[210px]"
                  style={{
                    backgroundImage: `linear-gradient(rgba(18,60,58,0.78), rgba(18,60,58,0.78)), url("${offer.imageUrl}")`,
                    backgroundPosition: "center",
                    backgroundSize: "cover",
                  }}
                >
                  <div className="relative z-10 flex min-h-[164px] items-center justify-between gap-2 px-4 pb-8 pt-3 sm:min-h-[188px] sm:px-7 sm:pb-9 md:min-h-[208px] md:px-9">
                    <div className="min-w-0 max-w-[64%]">
                      <span className="mb-1.5 inline-flex rounded-full bg-[#2E7770] px-3 py-1 text-[9px] font-bold uppercase tracking-wide text-white sm:text-[10px]">
                        Limited Time Offer
                      </span>
                      <p className="text-[22px] font-black leading-[27px] text-white sm:text-3xl">
                        {discount}
                      </p>
                      <h2 className="mt-1 line-clamp-2 text-base font-extrabold leading-5 text-white sm:text-xl sm:leading-6">
                        {offer.title}
                      </h2>
                      {!!offer.description && (
                        <p className="mt-1 line-clamp-2 text-[11px] leading-[15px] text-[#E0ECE6] sm:text-xs sm:leading-5">
                          {offer.description}
                        </p>
                      )}
                    </div>
                    <a
                      href={categoryLink}
                      className="shrink-0 self-center rounded-full bg-[#D99A55] px-3 py-2.5 text-[11px] font-extrabold text-white transition hover:bg-[#F3BD7D] sm:px-5 sm:text-xs"
                    >
                      {offer.ctaText || "Shop Now"} →
                    </a>
                  </div>

                  {adminOffers.length > 1 && (
                    <div className="absolute bottom-2 left-0 right-0 z-20 flex items-center justify-center gap-2">
                      {adminOffers.map((item, index) => (
                        <button
                          key={item._id}
                          type="button"
                          aria-label={`Show promotion ${index + 1}`}
                          aria-current={adminOfferIndex === index ? "true" : undefined}
                          onClick={() => setAdminOfferIndex(index)}
                          className={`h-2 rounded-full transition-all ${
                            adminOfferIndex === index
                              ? "w-5 bg-[#D99A55]"
                              : "w-2 bg-[#6F9990]"
                          }`}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </section>
      )}

      {/* CATEGORIES */}

      <section className="px-4 py-10 sm:px-6 sm:py-14 md:px-10">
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

          </div>

          <div className="mt-6 flex snap-x snap-mandatory flex-nowrap gap-3 overflow-x-auto pb-3 sm:mt-7 sm:gap-4">
            {categories.map((category) => (
              <a
                key={category.name}
                href={`/products?category=${encodeURIComponent(category.name)}`}
                className="group flex min-h-[76px] w-[125px] shrink-0 snap-start flex-col justify-center rounded-2xl border border-[#E7EDE9] bg-white p-3 text-left shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#2E7770]/40 hover:shadow-lg hover:shadow-[#123C3A]/10 sm:min-h-[100px] sm:w-[160px] sm:p-5"
              >
                <h3 className="text-sm font-bold text-[#123C3A] sm:text-base">
                  {category.name}
                </h3>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* FEATURED PRODUCTS */}
      <section id="products" className="px-4 py-10 sm:px-6 sm:py-14 md:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#e9a15b] sm:text-sm">
              Our picks for your workspace
            </p>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl">
              Featured Products
            </h2>
            <p className="mt-3 text-sm text-gray-500 sm:text-base">
              Explore products selected for your everyday workspace.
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
            <div className="mt-6 grid grid-cols-2 gap-3 sm:mt-8 sm:gap-6 lg:grid-cols-4">
              {visibleFeaturedProducts.map((product) => (
                <article
                  key={`${product._id}-${featuredIndex}`}
                  className="featured-product-card flex h-full flex-col overflow-hidden rounded-3xl border border-[#E7EDE9] bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#2E7770]/40 hover:shadow-xl hover:shadow-[#123C3A]/10"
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

                  <div className="flex flex-1 flex-col p-3 sm:p-5">
                    <p className="line-clamp-1 text-[10px] font-semibold uppercase tracking-wide text-[#e9a15b] sm:text-xs">
                      {product.category}
                    </p>

                    <a href={`/products/${product._id}`}>
                      <h3 className="mt-1.5 line-clamp-2 min-h-[2.5rem] text-sm font-bold transition hover:text-[#2e7770] sm:mt-2 sm:min-h-0 sm:text-lg">
                        {product.name}
                      </h3>
                    </a>

                    <p className="mt-2 min-h-[2.5rem] line-clamp-2 text-xs leading-5 text-gray-500 sm:text-sm sm:leading-6">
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

                    <div className="mt-auto pt-4">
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

      {/* WHY UNODESK */}
      <section className="bg-gradient-to-r from-[#123C3A] to-[#205B55] px-4 py-10 text-white sm:px-6 sm:py-14 md:px-10">
        <div className="mx-auto flex max-w-7xl flex-col gap-8 lg:flex-row lg:items-center lg:gap-10">
          <div className="shrink-0 text-center lg:w-56 lg:text-left">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#F3BD7D]">Why UnoDesk</p>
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
      <section className="px-4 py-10 sm:px-6 sm:py-14 md:px-10">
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
                UnoDesk<span className="text-[#e9a15b]">.</span>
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
                <a href="/about" className="hover:text-white">About UnoDesk</a>
                <a href="/compare" className="hover:text-white">Product Comparison</a>
                <a href="/contact" className="hover:text-white">Contact Us</a>
<a href="/faq" className="hover:text-white">FAQs</a>
              </div>
            </div>
          </div>

          <div className="mt-8 border-t border-teal-800 pt-6 text-center text-xs text-teal-200 sm:mt-10">
            © 2026 UnoDesk. All rights reserved.
          </div>
        </div>
      </footer>
    </main>
  );
}
