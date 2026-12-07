
"use client";

import { useCallback, useEffect, useState } from "react";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ||
  "https://ergospace-backend.onrender.com";

interface Product {
  _id: string;
  name: string;
  description: string;
  price: number;
  category: string;
  image?: string;
  features?: string[];
}

export default function ComparePage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [selectionError, setSelectionError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setLoadError("");

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(`${API_BASE}/api/products`, {
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error("Unable to load products");
      }

      const data = await response.json();

      if (!Array.isArray(data)) {
        throw new Error("Invalid products response");
      }

      setProducts(data);
    } catch {
      setLoadError(
        "Products couldn't be loaded. Check your connection and try again."
      );
    } finally {
      clearTimeout(timeout);
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts, retryCount]);

  const toggleProduct = (id: string) => {
    setSelectionError("");

    setSelected((current) => {
      if (current.includes(id)) {
        return current.filter((item) => item !== id);
      }

      if (current.length >= 3) {
        setSelectionError("You can compare up to 3 products at a time.");
        return current;
      }

      return [...current, id];
    });
  };

  const clearSelection = () => {
    setSelected([]);
    setSelectionError("");
  };

  const comparedProducts = products.filter((product) =>
    selected.includes(product._id)
  );

  const formatPrice = (price: number) =>
    `₹${price.toLocaleString("en-IN")}`;

  return (
    <main className="min-h-screen bg-[#F5FAF9] text-[#123C3A]">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#E7EDE9] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
          <a href="/" className="text-xl font-bold tracking-tight text-[#123C3A]">
            ErgoSpace
          </a>

          <nav className="flex items-center gap-4 text-sm font-medium sm:gap-7">
            <a href="/" className="hover:text-[#2E7770]">
              Home
            </a>
            <a href="/products" className="hover:text-[#2E7770]">
              Products
            </a>
            <a href="/compare" className="font-semibold text-[#2E7770]">
              Compare
            </a>
            <a href="/cart" className="hover:text-[#2E7770]">
              Cart
            </a>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        <a href="/products" className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#DCE5E1] bg-white px-4 py-2 text-sm font-semibold text-[#123C3A] shadow-sm transition hover:border-[#2E7770] hover:text-[#2E7770]">← Back to Products</a>
        {/* Page heading */}
        <section className="mb-8 text-center sm:mb-10">
          <span className="inline-block rounded-full bg-[#E7EDE9] px-4 py-1.5 text-xs font-semibold tracking-wide text-[#2E7770]">
            MAKE A SMARTER CHOICE
          </span>

          <h1 className="mt-4 text-3xl font-bold sm:text-4xl">
            Compare Products
          </h1>

          <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-gray-600 sm:text-base">
            Compare prices, features and product details to find the right
            workspace solution for you.
          </p>

          <p className="mt-3 text-sm font-medium text-[#2E7770]">
            Select up to 3 products · {selected.length}/3 selected
          </p>
        </section>

        {/* Loading */}
        {loading && (
          <div className="rounded-2xl border border-[#E7EDE9] bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-[#E7EDE9] border-t-[#2E7770]" />
            <p className="font-medium">Loading products...</p>
            <p className="mt-1 text-sm text-gray-500">
              Please wait while we fetch the products.
            </p>
          </div>
        )}

        {/* Loading error */}
        {!loading && loadError && (
          <div className="rounded-2xl border border-red-200 bg-white px-6 py-12 text-center shadow-sm">
            <h2 className="text-lg font-semibold text-gray-800">
              Couldn't load products
            </h2>
            <p className="mt-2 text-sm text-gray-600">{loadError}</p>

            <button
              onClick={() => setRetryCount((count) => count + 1)}
              className="mt-5 rounded-xl bg-[#123C3A] px-6 py-3 font-semibold text-white transition hover:bg-[#2E7770]"
            >
              Try Again
            </button>
          </div>
        )}

        {/* Product selection */}
        {!loading && !loadError && (
          <>
            {products.length === 0 ? (
              <div className="rounded-2xl bg-white p-10 text-center shadow-sm">
                <p className="text-gray-600">No products are available right now.</p>
                <button
                  onClick={() => setRetryCount((count) => count + 1)}
                  className="mt-4 rounded-xl bg-[#123C3A] px-5 py-3 text-white"
                >
                  Refresh Products
                </button>
              </div>
            ) : (
              <section>
                <div className="mb-5 flex items-center justify-between gap-3">
                  <h2 className="text-lg font-bold sm:text-xl">
                    Choose products
                  </h2>

                  {selected.length > 0 && (
                    <button
                      onClick={clearSelection}
                      className="rounded-lg px-3 py-2 text-sm font-medium text-[#2E7770] hover:bg-[#E7EDE9]"
                    >
                      Clear selection
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                  {products.map((product) => {
                    const isSelected = selected.includes(product._id);

                    return (
                      <article
                        key={product._id}
                        className={`overflow-hidden rounded-2xl border bg-white p-4 shadow-sm transition sm:p-5 ${
                          isSelected
                            ? "border-[#2E7770] ring-2 ring-[#2E7770]/15"
                            : "border-[#E7EDE9] hover:border-[#A9C9C1]"
                        }`}
                      >
                        <div className="mb-4 flex h-44 items-center justify-center rounded-xl bg-[#F5FAF9] p-3 sm:h-48">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={product.name}
                              loading="lazy"
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <span className="text-sm text-gray-400">
                              Image unavailable
                            </span>
                          )}
                        </div>

                        <span className="inline-block rounded-full bg-[#E7EDE9] px-3 py-1 text-xs font-medium text-[#2E7770]">
                          {product.category}
                        </span>

                        <h3 className="mt-3 line-clamp-2 min-h-12 text-lg font-semibold text-gray-800">
                          {product.name}
                        </h3>

                        <p className="mt-2 text-xl font-bold text-[#123C3A]">
                          {formatPrice(product.price)}
                        </p>

                        <button
                          onClick={() => toggleProduct(product._id)}
                          className={`mt-4 w-full rounded-xl px-4 py-3 text-sm font-semibold transition ${
                            isSelected
                              ? "border border-[#E7EDE9] bg-[#E7EDE9] text-[#123C3A] hover:bg-gray-200"
                              : "bg-[#123C3A] text-white hover:bg-[#2E7770]"
                          }`}
                        >
                          {isSelected ? "✓ Selected — Remove" : "+ Add to Compare"}
                        </button>
                      </article>
                    );
                  })}
                </div>

                {selectionError && (
                  <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm text-amber-800">
                    {selectionError}
                  </div>
                )}
              </section>
            )}

            {/* Comparison results */}
            {comparedProducts.length >= 2 && (
              <section className="mt-12 sm:mt-16">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-2xl font-bold sm:text-3xl">
                      Comparison Results
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Side-by-side product comparison
                    </p>
                  </div>

                  <button
                    onClick={clearSelection}
                    className="rounded-xl border border-[#E7EDE9] bg-white px-4 py-2.5 text-sm font-semibold text-[#123C3A] hover:bg-[#E7EDE9]"
                  >
                    Clear All
                  </button>
                </div>

                {/* Mobile comparison cards */}
                <div className="grid grid-cols-1 gap-4 md:hidden">
                  {comparedProducts.map((product) => (
                    <article
                      key={product._id}
                      className="overflow-hidden rounded-2xl border border-[#E7EDE9] bg-white shadow-sm"
                    >
                      <div className="flex h-48 items-center justify-center bg-[#F5FAF9] p-4">
                        {product.image && (
                          <img
                            src={product.image}
                            alt={product.name}
                            loading="lazy"
                            className="h-full w-full object-contain"
                          />
                        )}
                      </div>

                      <div className="p-5">
                        <h3 className="text-lg font-bold">{product.name}</h3>
                        <p className="mt-1 text-sm text-[#2E7770]">
                          {product.category}
                        </p>
                        <p className="mt-3 text-2xl font-bold">
                          {formatPrice(product.price)}
                        </p>

                        <div className="mt-5 border-t border-[#E7EDE9] pt-4">
                          <h4 className="text-sm font-semibold">Description</h4>
                          <p className="mt-2 text-sm leading-6 text-gray-600">
                            {product.description || "Description not available"}
                          </p>
                        </div>

                        <div className="mt-5 border-t border-[#E7EDE9] pt-4">
                          <h4 className="text-sm font-semibold">Key Features</h4>

                          {product.features?.length ? (
                            <ul className="mt-2 space-y-2">
                              {product.features.map((feature, index) => (
                                <li
                                  key={index}
                                  className="flex gap-2 text-sm leading-5 text-gray-600"
                                >
                                  <span className="font-bold text-[#2E7770]">
                                    ✓
                                  </span>
                                  <span>{feature}</span>
                                </li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mt-2 text-sm text-gray-500">
                              Features not available
                            </p>
                          )}
                        </div>

                        <button
                          onClick={() => toggleProduct(product._id)}
                          className="mt-5 w-full rounded-xl border border-[#E7EDE9] px-4 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                        >
                          Remove from comparison
                        </button>
                      </div>
                    </article>
                  ))}
                </div>

                {/* Desktop comparison table */}
                <div className="hidden overflow-x-auto rounded-2xl border border-[#E7EDE9] bg-white shadow-sm md:block">
                  <table className="w-full border-collapse text-left">
                    <thead>
                      <tr className="bg-[#123C3A] text-white">
                        <th className="w-44 p-4 font-semibold">Details</th>
                        {comparedProducts.map((product) => (
                          <th
                            key={product._id}
                            className="min-w-56 p-4 font-semibold"
                          >
                            {product.name}
                          </th>
                        ))}
                      </tr>
                    </thead>

                    <tbody>
                      <tr className="border-b border-[#E7EDE9]">
                        <td className="p-4 font-semibold">Product Image</td>
                        {comparedProducts.map((product) => (
                          <td key={product._id} className="p-4">
                            <div className="flex h-36 items-center justify-center rounded-lg bg-[#F5FAF9] p-3">
                              {product.image && (
                                <img
                                  src={product.image}
                                  alt={product.name}
                                  loading="lazy"
                                  className="h-full w-full object-contain"
                                />
                              )}
                            </div>
                          </td>
                        ))}
                      </tr>

                      <tr className="border-b border-[#E7EDE9]">
                        <td className="p-4 font-semibold">Category</td>
                        {comparedProducts.map((product) => (
                          <td key={product._id} className="p-4 text-sm">
                            {product.category}
                          </td>
                        ))}
                      </tr>

                      <tr className="border-b border-[#E7EDE9]">
                        <td className="p-4 font-semibold">Price</td>
                        {comparedProducts.map((product) => (
                          <td
                            key={product._id}
                            className="p-4 text-lg font-bold text-[#2E7770]"
                          >
                            {formatPrice(product.price)}
                          </td>
                        ))}
                      </tr>

                      <tr className="border-b border-[#E7EDE9]">
                        <td className="p-4 font-semibold">Description</td>
                        {comparedProducts.map((product) => (
                          <td
                            key={product._id}
                            className="p-4 text-sm leading-6 text-gray-600"
                          >
                            {product.description || "Not available"}
                          </td>
                        ))}
                      </tr>

                      <tr className="border-b border-[#E7EDE9]">
                        <td className="p-4 font-semibold">Key Features</td>
                        {comparedProducts.map((product) => (
                          <td key={product._id} className="p-4">
                            {product.features?.length ? (
                              <ul className="space-y-2">
                                {product.features.map((feature, index) => (
                                  <li
                                    key={index}
                                    className="flex gap-2 text-sm text-gray-600"
                                  >
                                    <span className="font-bold text-[#2E7770]">
                                      ✓
                                    </span>
                                    <span>{feature}</span>
                                  </li>
                                ))}
                              </ul>
                            ) : (
                              <span className="text-sm text-gray-500">
                                Not available
                              </span>
                            )}
                          </td>
                        ))}
                      </tr>

                      <tr>
                        <td className="p-4 font-semibold">Action</td>
                        {comparedProducts.map((product) => (
                          <td key={product._id} className="p-4">
                            <button
                              onClick={() => toggleProduct(product._id)}
                              className="rounded-lg border border-[#E7EDE9] px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
                            >
                              Remove
                            </button>
                          </td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>
            )}

            {/* Selection helper */}
            {comparedProducts.length === 1 && (
              <div className="mt-8 rounded-2xl border border-[#E7EDE9] bg-white p-5 text-center shadow-sm">
                <p className="font-semibold">
                  Select one more product to start comparing.
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  You can compare up to 3 products at once.
                </p>
              </div>
            )}

            {comparedProducts.length === 0 && products.length > 0 && (
              <div className="mt-8 rounded-2xl border border-[#E7EDE9] bg-white p-6 text-center shadow-sm">
                <p className="font-semibold">Ready to compare?</p>
                <p className="mt-2 text-sm text-gray-500">
                  Select at least two products above to see their differences.
                </p>
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer */}
      <footer className="mt-16 border-t border-[#E7EDE9] bg-white px-4 py-8 text-center">
        <p className="font-semibold text-[#123C3A]">ErgoSpace</p>
        <p className="mt-2 text-xs text-gray-500">
          Work Better. Live Smarter.
        </p>
      </footer>
    </main>
  );
}
