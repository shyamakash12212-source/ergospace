
"use client";

import { useEffect, useState } from "react";

type Product = {
  _id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  image?: string;
  features?: string[];
  featured?: boolean;
};

const categories = [
  { name: "Laptop Stands", icon: "💻" },
  { name: "Ergonomic Chairs", icon: "🪑" },
  { name: "Desk Accessories", icon: "🖥️" },
  { name: "Mouse & Wrist Support", icon: "🖱️" },
];

const API_URL = "https://ergospace-backend.onrender.com/api/products";

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [menuOpen, setMenuOpen] = useState(false);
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
      setProducts(Array.isArray(data) ? data : []);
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

  const filteredProducts = products.filter((product) => {
    const keyword = search.trim().toLowerCase();

    return (
      product.featured === true &&
      (product.name?.toLowerCase().includes(keyword) ||
      product.category?.toLowerCase().includes(keyword) ||
      product.description?.toLowerCase().includes(keyword))
    );
  });

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#f8f9f7] text-[#173b3a]">
      {/* HEADER */}
      <header className="sticky top-0 z-50 border-b border-[#e7ede9] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 md:px-10">
          <a href="/" aria-label="ErgoSpace Home" className="inline-flex items-center">
            <img
              src="/ergospace-logo.webp"
              alt="ErgoSpace"
              className="h-12 w-12 object-contain sm:h-14 sm:w-14"
            />
          </a>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-7 text-sm font-medium md:flex">
            <a href="/" className="text-[#174c49]">Home</a>
            <a href="/products" className="transition hover:text-[#e9a15b]">
  Products
</a>
            <a href="/compare" className="transition hover:text-[#e9a15b]">Compare</a>
            <a href="/my-orders" className="transition hover:text-[#e9a15b]">My Orders</a>
            <a href="/about" className="transition hover:text-[#e9a15b]">About</a>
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
                ["Compare", "/compare"],
                ["My Orders", "/my-orders"],
                ["About", "/about"],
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


      {/* HERO */}
      <section className="bg-gradient-to-br from-[#F5FAF9] via-white to-[#E7EDE9] px-4 py-14 sm:px-6 sm:py-20 md:px-10 md:py-24">
        <div className="mx-auto grid max-w-7xl items-center gap-10 md:grid-cols-2 md:gap-12">
          <div>
            <span className="inline-flex rounded-full bg-[#edf4f1] px-4 py-2 text-xs font-semibold tracking-wide text-[#174c49]">
              YOUR COMFORT, OUR PRIORITY
            </span>

            <h1 className="mt-5 text-4xl font-bold leading-[1.12] tracking-tight sm:text-5xl md:text-6xl">
              Work Better.
              <br />
              <span className="text-[#e9a15b]">Feel Better.</span>
            </h1>

            <p className="mt-5 max-w-lg text-sm leading-7 text-gray-600 sm:text-base">
              Create a workspace that works for you. Discover thoughtfully
              selected ergonomic accessories for comfort, focus and productivity.
            </p>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
              <a
                href="/products"
                className="inline-flex items-center justify-center rounded-full bg-[#174c49] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#103b39] sm:text-base"
              >
                Explore Products →
              </a>

              <a
                href="/compare"
                className="inline-flex items-center justify-center rounded-full border border-[#174c49] px-7 py-3.5 text-sm font-semibold text-[#174c49] transition hover:bg-[#edf4f1] sm:text-base"
              >
                Compare Products
              </a>
            </div>

            <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-xs font-medium text-gray-500 sm:text-sm">
              <span>✓ Workspace essentials</span>
              <span>✓ Product comparison</span>
              <span>✓ Easy shopping</span>
            </div>
          </div>

          <div className="flex min-h-[260px] items-center justify-center rounded-[1.75rem] border border-[#dce9e4] bg-gradient-to-br from-white to-[#E7EDE9] p-6 shadow-lg shadow-[#123C3A]/5 sm:min-h-[340px] sm:p-8 md:min-h-[440px]">
            <div className="text-center">
              <div className="text-7xl sm:text-8xl md:text-9xl">🪑</div>
              <p className="mt-4 text-xs font-semibold tracking-wide text-[#174c49] sm:mt-5 sm:text-sm">
                DESIGN YOUR COMFORTABLE WORKSPACE
              </p>
              <p className="mt-2 text-xs text-gray-500 sm:text-sm">
                Small changes. Better workdays.
              </p>
            </div>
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

          {/* SEARCH */}
          <div className="mx-auto mt-7 max-w-xl">
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400">
                🔎
              </span>
              <input
                type="search"
                placeholder="Search products or categories..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="w-full rounded-full border border-gray-200 bg-white py-3.5 pl-11 pr-5 text-sm outline-none transition focus:border-[#174c49] focus:ring-2 focus:ring-[#174c49]/10 sm:py-4 sm:text-base"
              />
            </div>
          </div>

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
              {filteredProducts.slice(0, 8).map((product) => (
                <article
                  key={product._id}
                  className="overflow-hidden rounded-3xl border border-[#E7EDE9] bg-white shadow-sm transition duration-300 hover:-translate-y-1 hover:border-[#2E7770]/40 hover:shadow-xl hover:shadow-[#123C3A]/10"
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
                          className="h-full w-full object-contain"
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

                    <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <span className="text-sm font-bold text-[#174c49] sm:text-base">
                        ₹{product.price.toLocaleString("en-IN")}
                      </span>

                      <a
                        href={`/products/${product._id}`}
                        className="inline-flex items-center justify-center rounded-full bg-[#174c49] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#103b39] sm:px-4"
                      >
                        View Product
                      </a>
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
      <section className="bg-gradient-to-br from-[#123C3A] to-[#205B55] px-4 py-14 text-white sm:px-6 sm:py-16 md:px-10">
        <div className="mx-auto max-w-7xl">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#e9a15b] sm:text-sm">
              Why ErgoSpace
            </p>
            <h2 className="mt-3 text-2xl font-bold sm:text-3xl">
              Comfort Meets Productivity
            </h2>
          </div>

          <div className="mt-9 grid grid-cols-2 gap-6 sm:mt-12 sm:gap-8 lg:grid-cols-4">
            {[
              {
                icon: "🌿",
                title: "Comfort Focused",
                text: "Discover products designed with everyday comfort in mind.",
              },
              {
                icon: "✨",
                title: "Thoughtfully Selected",
                text: "Explore useful accessories for your daily workspace.",
              },
              {
                icon: "🔎",
                title: "Easy Comparison",
                text: "Compare products and their features in one place.",
              },
              {
                icon: "💻",
                title: "Work Smarter",
                text: "Create a workspace that supports your productivity.",
              },
            ].map((item) => (
              <div key={item.title} className="rounded-2xl border border-white/10 bg-white/5 p-4 text-center transition duration-300 hover:bg-white/10 sm:p-6">
                <div className="text-3xl sm:text-4xl">{item.icon}</div>
                <h3 className="mt-3 text-sm font-bold sm:mt-4 sm:text-lg">
                  {item.title}
                </h3>
                <p className="mt-2 text-xs leading-5 text-teal-100 sm:mt-3 sm:text-sm sm:leading-6">
                  {item.text}
                </p>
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
