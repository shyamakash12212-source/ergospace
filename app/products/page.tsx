
"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";

type Product = {
  _id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  image?: string;
  features?: string[];
};

type ReviewSummary = {
  averageRating: number;
  totalReviews: number;
};

const API_URL = "https://ergospace-backend.onrender.com";

const categories = [
  { name: "Laptop Stands", icon: "💻", description: "Better laptop positioning" },
  { name: "Ergonomic Chairs", icon: "🪑", description: "Comfortable seating" },
  { name: "Desk Accessories", icon: "🖥️", description: "Organise your workspace" },
  { name: "Mouse & Wrist Support", icon: "🖱️", description: "Everyday wrist support" },
  { name: "Monitor Risers", icon: "🖥️", description: "Improve screen positioning" },
];

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<Record<string, ReviewSummary>>({});
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("featured");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cartCount, setCartCount] = useState(0);
  const [cartMessage, setCartMessage] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const homeCategory = params.get("category");

    if (homeCategory) {
      setCategory(homeCategory);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadProducts = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/api/products`, {
          headers: { Accept: "application/json" },
        });

        if (!response.ok) {
          throw new Error("Unable to load products. Please try again.");
        }

        const data = await response.json();
        const productList: Product[] = Array.isArray(data)
          ? data
          : Array.isArray(data.products)
            ? data.products
            : [];

        if (cancelled) return;

        setProducts(productList);

        const summaries = await Promise.all(
          productList.map(async (product) => {
            try {
              const reviewResponse = await fetch(
                `${API_URL}/api/products/${encodeURIComponent(product._id)}/reviews`,
                { headers: { Accept: "application/json" } }
              );

              if (!reviewResponse.ok) {
                return [product._id, { averageRating: 0, totalReviews: 0 }] as const;
              }

              const data = await reviewResponse.json();

              return [
                product._id,
                {
                  averageRating:
                    typeof data.averageRating === "number"
                      ? data.averageRating
                      : 0,
                  totalReviews:
                    typeof data.totalReviews === "number"
                      ? data.totalReviews
                      : 0,
                },
              ] as const;
            } catch {
              return [product._id, { averageRating: 0, totalReviews: 0 }] as const;
            }
          })
        );

        if (!cancelled) {
          setReviews(Object.fromEntries(summaries));
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Something went wrong while loading products."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadProducts();

    return () => {
      cancelled = true;
    };
  }, []);

  const updateCartCount = () => {
    try {
      const savedCart = localStorage.getItem("ergospace-cart");
      const cart = savedCart ? JSON.parse(savedCart) : [];

      setCartCount(
        Array.isArray(cart)
          ? cart.reduce(
              (total: number, item: { quantity?: number }) =>
                total + (Number(item.quantity) || 0),
              0
            )
          : 0
      );
    } catch {
      setCartCount(0);
    }
  };

  useEffect(() => {
    updateCartCount();

    window.addEventListener("cartUpdated", updateCartCount);
    window.addEventListener("storage", updateCartCount);

    return () => {
      window.removeEventListener("cartUpdated", updateCartCount);
      window.removeEventListener("storage", updateCartCount);
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const searchTerm = search.toLowerCase().trim();

    const filtered = products.filter((product) => {
      const productName = (product.name || "").toLowerCase();
      const productCategory = (product.category || "").toLowerCase();
      const description = (product.description || "").toLowerCase();

      const matchesSearch =
        productName.includes(searchTerm) ||
        productCategory.includes(searchTerm) ||
        description.includes(searchTerm) ||
        (product.features || []).some((feature) =>
          feature.toLowerCase().includes(searchTerm)
        );

      let matchesCategory = true;

      switch (category) {
        case "Laptop Stands":
          matchesCategory =
            productCategory === "laptop accessories" ||
            productName.includes("laptop stand");
          break;

        case "Ergonomic Chairs":
          matchesCategory =
            productCategory === "furniture" ||
            productName.includes("chair");
          break;

       case "Desk Accessories":
  matchesCategory = productCategory === "desk accessories";
  break;

        case "Mouse & Wrist Support":
          matchesCategory =
            productName.includes("wrist") ||
            productName.includes("mouse") ||
            productName.includes("mousepad");
          break;

        case "Monitor Risers":
          matchesCategory =
            productName.includes("monitor") ||
            productCategory.includes("monitor");
          break;

        default:
          matchesCategory = true;
      }

      return matchesSearch && matchesCategory;
    });

    return [...filtered].sort((a, b) => {
      switch (sort) {
        case "price-low":
          return a.price - b.price;
        case "price-high":
          return b.price - a.price;
        case "name":
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    });
  }, [products, search, category, sort]);

  const addToCart = (product: Product) => {
    try {
      const savedCart = localStorage.getItem("ergospace-cart");
      const cart = savedCart ? JSON.parse(savedCart) : [];

      if (!Array.isArray(cart)) {
        throw new Error("Your saved cart is invalid.");
      }

      const existingItem = cart.find(
        (item: { _id: string }) => item._id === product._id
      );

      const updatedCart = existingItem
        ? cart.map((item: Product & { quantity: number }) =>
            item._id === product._id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          )
        : [...cart, { ...product, quantity: 1 }];

      localStorage.setItem("ergospace-cart", JSON.stringify(updatedCart));
      window.dispatchEvent(new Event("cartUpdated"));

      setCartMessage(`${product.name} added to cart!`);
      updateCartCount();

      window.setTimeout(() => setCartMessage(""), 3000);
    } catch {
      setCartMessage("Unable to add this product. Please try again.");
      window.setTimeout(() => setCartMessage(""), 3000);
    }
  };

  return (
    <main className="min-h-screen bg-[#F5FAF9] text-[#123C3A]">
      <header className="sticky top-0 z-50 border-b border-[#E7EDE9] bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <img
              src="/ergospace-logo.webp"
              alt="ErgoSpace"
              className="h-12 w-12 object-contain"
            />
            <span className="text-xl font-bold text-[#123C3A]">ErgoSpace</span>
          </Link>

          <nav className="flex flex-wrap items-center gap-4 text-sm font-medium sm:gap-6">
            <Link href="/" className="hover:text-[#D99A55]">Home</Link>
            <Link href="/products" className="font-semibold text-[#2E7770]">Products</Link>
            <Link href="/compare" className="hover:text-[#D99A55]">Compare</Link>
            <Link href="/about" className="hover:text-[#D99A55]">About</Link>
          </nav>

          <Link
            href="/cart"
            className="rounded-full bg-[#123C3A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2E7770]"
          >
            Cart ({cartCount})
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-5 py-10 sm:px-6 sm:py-14">
        <div className="mb-10 text-center">
          <p className="text-sm font-semibold tracking-[0.2em] text-[#D99A55]">
            ERGOSPACE COLLECTION
          </p>
          <h1 className="mt-3 text-3xl font-bold text-[#123C3A] sm:text-4xl">
            Browse &amp; Search
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-gray-600 sm:text-base">
            Discover ergonomic essentials designed to make your workspace more comfortable.
          </p>
        </div>

        <section className="mb-12">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold text-[#123C3A] sm:text-2xl">
              Browse Categories
            </h2>
            <button
              onClick={() => setCategory("All")}
              className="text-sm font-semibold text-[#2E7770] hover:underline"
            >
              View all
            </button>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((item) => (
              <button
                key={item.name}
                onClick={() => setCategory(item.name)}
                className={`rounded-2xl border p-4 text-left transition hover:-translate-y-1 hover:shadow-md ${
                  category === item.name
                    ? "border-[#2E7770] bg-[#E7EDE9] shadow-sm"
                    : "border-[#E7EDE9] bg-white hover:border-[#2E7770]"
                }`}
              >
                <span className="flex h-14 w-14 items-center justify-center rounded-xl bg-[#F5FAF9] text-3xl">
                  {item.icon}
                </span>
                <h3 className="mt-4 text-sm font-bold text-[#123C3A]">
                  {item.name}
                </h3>
                <p className="mt-1 text-xs text-gray-500">
                  {item.description}
                </p>
              </button>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-[#123C3A] sm:text-2xl">
                Explore Products
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                {filteredProducts.length} product(s) found
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="search"
                aria-label="Search products"
                placeholder="Search products..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-[#E7EDE9] bg-white px-5 py-3 text-sm outline-none focus:border-[#2E7770] sm:w-72"
              />

              <select
                aria-label="Sort products"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="rounded-xl border border-[#E7EDE9] bg-white px-4 py-3 text-sm outline-none focus:border-[#2E7770]"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="name">Name: A to Z</option>
              </select>
            </div>
          </div>

          {category !== "All" && (
            <div className="mb-5 flex items-center gap-3 text-sm">
              <span className="text-gray-600">
                Category: <strong>{category}</strong>
              </span>
              <button
                onClick={() => setCategory("All")}
                className="font-semibold text-[#2E7770] hover:underline"
              >
                Clear filter
              </button>
            </div>
          )}

          {loading ? (
            <div className="py-20 text-center text-gray-600">
              Loading products...
            </div>
          ) : error ? (
            <div className="rounded-2xl bg-white px-5 py-16 text-center">
              <p className="font-semibold text-red-600">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-4 rounded-lg bg-[#123C3A] px-5 py-2.5 text-sm font-semibold text-white"
              >
                Try again
              </button>
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-2xl bg-white px-5 py-16 text-center">
              <h3 className="text-xl font-bold">No products found</h3>
              <p className="mt-2 text-sm text-gray-500">
                Try another search term or category.
              </p>
              <button
                onClick={() => {
                  setSearch("");
                  setCategory("All");
                }}
                className="mt-4 font-semibold text-[#2E7770] hover:underline"
              >
                Clear filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {filteredProducts.map((product) => {
                const summary = reviews[product._id];

                return (
                  <article
                    key={product._id}
                    className="overflow-hidden rounded-2xl border border-[#E7EDE9] bg-white transition duration-200 hover:-translate-y-1 hover:shadow-lg"
                  >
                    <Link
                      href={`/products/${product._id}`}
                      className="block"
                    >
                      <div className="flex h-52 items-center justify-center bg-[#EDF4F1] p-5">
                        {product.image ? (
                          <img
                            src={product.image}
                            alt={product.name}
                            loading="lazy"
                            className="h-full w-full object-contain"
                          />
                        ) : (
                          <span className="text-6xl text-[#2E7770]">◇</span>
                        )}
                      </div>
                    </Link>

                    <div className="p-5">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#D99A55]">
                        {product.category}
                      </p>

                      <Link href={`/products/${product._id}`}>
                        <h3 className="mt-2 line-clamp-2 min-h-12 text-base font-bold text-[#123C3A] hover:text-[#2E7770]">
                          {product.name}
                        </h3>
                      </Link>

                      <div className="mt-2 flex min-h-5 items-center gap-2 text-sm">
                        {summary && summary.totalReviews > 0 ? (
                          <>
                            <span className="text-[#D99A55]">
                              {"★".repeat(Math.max(0, Math.min(5, Math.round(summary.averageRating))))}
                            </span>
                            <span className="font-semibold text-[#123C3A]">
                              {summary.averageRating.toFixed(1)}
                            </span>
                            <span className="text-xs text-gray-500">
                              ({summary.totalReviews} reviews)
                            </span>
                          </>
                        ) : (
                          <span className="text-xs text-gray-400">
                            No reviews yet
                          </span>
                        )}
                      </div>

                      <p className="mt-3 line-clamp-2 min-h-10 text-sm text-gray-500">
                        {product.description}
                      </p>

                      <div className="mt-4 flex items-center justify-between gap-2">
                        <p className="text-lg font-bold text-[#123C3A]">
                          ₹{product.price.toLocaleString("en-IN")}
                        </p>
                        <Link
                          href={`/products/${product._id}`}
                          className="text-xs font-semibold text-[#2E7770] hover:underline"
                        >
                          Details
                        </Link>
                      </div>

                      <button
                        onClick={() => addToCart(product)}
                        className="mt-4 w-full rounded-lg bg-[#123C3A] py-3 text-sm font-semibold text-white transition hover:bg-[#2E7770]"
                      >
                        Add to Cart
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </section>

      {cartMessage && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-[60] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-xl bg-[#123C3A] px-5 py-4 text-center text-sm font-medium text-white shadow-xl"
        >
          {cartMessage}
          <Link href="/cart" className="ml-2 font-bold underline">
            View Cart
          </Link>
        </div>
      )}

      <footer className="bg-[#123C3A] px-5 py-9 text-center text-white">
        <p className="font-semibold">ErgoSpace</p>
        <p className="mt-2 text-sm text-[#E7EDE9]">
          © 2026 ErgoSpace. Designed for better workspaces.
        </p>
      </footer>
    </main>
  );
}
