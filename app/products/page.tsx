"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

type Product = {
  _id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  image?: string;
  features?: string[];
};

function ProductDetailsContent() {
  const params = useParams();
  const id = params.id as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [cartMessage, setCartMessage] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    let timedOut = false;

    setLoading(true);
    setError("");
    setProduct(null);

    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 20000);

    fetch("https://ergospace-backend.onrender.com/api/products", {
      signal: controller.signal,
    })
      .then((res) => {
        if (!res.ok) throw new Error("Unable to load products.");
        return res.json();
      })
      .then((data) => {
        const products = Array.isArray(data) ? data : data.products || [];
        const found = products.find((item: Product) => item._id === id);
        if (!found) throw new Error("Product not found.");
        setProduct(found);
      })
      .catch((err) => {
        if (timedOut) {
          setError("The server is taking longer than expected. Please try again.");
        } else if (err.name !== "AbortError") {
          setError(err.message || "Unable to load this product.");
        }
      })
      .finally(() => {
        clearTimeout(timeout);
        setLoading(false);
      });

    return () => {
      clearTimeout(timeout);
      controller.abort();
    };
  }, [id, retry]);

  const addToCart = () => {
    if (!product) return;

    try {
      const savedCart = localStorage.getItem("ergospace-cart");
      const cart = savedCart ? JSON.parse(savedCart) : [];

      const existingItem = cart.find(
        (item: { _id: string }) => item._id === product._id
      );

      const updatedCart = existingItem
        ? cart.map((item: { _id: string; quantity: number }) =>
            item._id === product._id
              ? { ...item, quantity: item.quantity + 1 }
              : item
          )
        : [...cart, { ...product, quantity: 1 }];

      localStorage.setItem("ergospace-cart", JSON.stringify(updatedCart));
      window.dispatchEvent(new Event("cartUpdated"));
      setCartMessage("Added to cart successfully!");
    } catch {
      setCartMessage("Unable to update your cart. Please try again.");
    }
  };

  const getBenefits = (category: string) => {
    const value = category.toLowerCase();

    if (value.includes("chair")) {
      return [
        "Designed to support a comfortable seated working posture.",
        "May help you maintain a more neutral sitting position.",
        "Adjust your chair and desk to suit your body and comfort.",
      ];
    }

    if (value.includes("stand") || value.includes("laptop")) {
      return [
        "Raises your laptop screen to a more comfortable viewing height.",
        "May encourage a more upright neck and upper-body posture.",
        "Pair with a separate keyboard and mouse for a comfortable setup.",
      ];
    }

    if (value.includes("wrist") || value.includes("mouse")) {
      return [
        "Designed to support comfort during desk work.",
        "Helps you arrange your workspace for a relaxed wrist position.",
        "Take regular breaks and avoid prolonged pressure on your wrists.",
      ];
    }

    return [
      "Designed to make your desk setup more comfortable.",
      "Helps you organize your workspace to suit your daily routine.",
      "Combine with regular movement and comfortable workstation adjustments.",
    ];
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#f5faf9] flex flex-col items-center justify-center px-5">
        <div className="w-12 h-12 border-4 border-[#dcebe7] border-t-[#174c49] rounded-full animate-spin" />
        <p className="mt-4 text-[#174c49] font-medium">Loading product...</p>
        <p className="mt-2 text-sm text-gray-500 text-center">
          Please wait while we fetch the product details.
        </p>
      </main>
    );
  }

  if (error || !product) {
    return (
      <main className="min-h-screen bg-[#f5faf9] flex items-center justify-center px-5">
        <div className="max-w-md w-full bg-white rounded-2xl p-7 text-center shadow-sm">
          <div className="text-4xl mb-3">📦</div>
          <h1 className="text-2xl font-bold text-[#173b3a]">
            {error || "Product not found"}
          </h1>
          <p className="mt-3 text-gray-500">
            We couldn't load this product right now.
          </p>
          <button
            onClick={() => setRetry((value) => value + 1)}
            className="mt-6 w-full rounded-xl bg-[#174c49] text-white py-3.5 font-semibold hover:bg-[#103b39]"
          >
            Try Again
          </button>
          <Link
            href="/products"
            className="block mt-3 rounded-xl border border-[#174c49] text-[#174c49] py-3.5 font-medium"
          >
            Back to Products
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f9f7] text-[#173b3a]">
      <header className="sticky top-0 z-50 bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-3">
          <Link href="/" className="text-xl sm:text-2xl font-bold text-[#174c49] shrink-0">
            ErgoSpace
          </Link>

          <nav className="hidden md:flex gap-6 text-sm font-medium">
            <Link href="/" className="hover:text-orange-500">Home</Link>
            <Link href="/products" className="hover:text-orange-500">Products</Link>
            <Link href="/compare" className="hover:text-orange-500">Compare</Link>
            <Link href="/about" className="hover:text-orange-500">About</Link>
          </nav>

          <Link
            href="/cart"
            className="bg-[#174c49] text-white rounded-full px-4 py-2 text-sm font-medium"
          >
            Cart
          </Link>
        </div>

        <nav className="md:hidden flex justify-around border-t border-gray-100 py-2.5 text-xs font-medium">
          <Link href="/" className="px-2 py-1">Home</Link>
          <Link href="/products" className="text-orange-600 px-2 py-1">Products</Link>
          <Link href="/compare" className="px-2 py-1">Compare</Link>
          <Link href="/about" className="px-2 py-1">About</Link>
        </nav>
      </header>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <Link
          href="/products"
          className="inline-flex items-center gap-2 text-sm text-[#174c49] font-medium hover:text-orange-500 mb-6"
        >
          ← Back to Products
        </Link>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-12 items-start">
          <div className="bg-[#edf4f1] rounded-2xl sm:rounded-3xl min-h-[280px] sm:min-h-[420px] flex items-center justify-center p-5 sm:p-8">
            {product.image ? (
              <img
                src={product.image}
                alt={product.name}
                loading="eager"
                decoding="async"
                className="w-full h-[280px] sm:h-[400px] object-contain"
              />
            ) : (
              <span className="text-7xl sm:text-9xl">🪑</span>
            )}
          </div>

          <div className="py-1 sm:py-4">
            <p className="text-orange-500 uppercase tracking-widest font-semibold text-xs sm:text-sm">
              {product.category}
            </p>

            <h1 className="text-2xl sm:text-4xl font-bold mt-3 leading-tight">
              {product.name}
            </h1>

            <p className="text-2xl sm:text-3xl font-bold text-[#174c49] mt-5">
              ₹{product.price.toLocaleString("en-IN")}
            </p>

            <div className="w-16 h-1 bg-orange-400 rounded-full my-5" />

            <h2 className="text-lg sm:text-xl font-semibold">
              Product Description
            </h2>
            <p className="text-gray-600 leading-7 mt-3 text-sm sm:text-base">
              {product.description}
            </p>

            {product.features && product.features.length > 0 && (
              <div className="mt-6">
                <h2 className="text-lg sm:text-xl font-semibold">Key Features</h2>
                <ul className="mt-3 space-y-3">
                  {product.features.map((feature, index) => (
                    <li key={index} className="flex gap-3 text-gray-600 text-sm sm:text-base">
                      <span className="text-[#174c49] font-bold">✓</span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {cartMessage && (
              <p className="mt-4 text-center text-green-700 font-medium text-sm">
                {cartMessage}
              </p>
            )}

            <button
              onClick={addToCart}
              className="mt-7 w-full bg-[#174c49] hover:bg-[#103b39] active:scale-[0.99] text-white py-4 rounded-xl font-semibold text-base"
            >
              🛒 Add to Cart
            </button>

            <Link
              href="/cart"
              className="block text-center mt-3 border border-[#174c49] text-[#174c49] py-3.5 rounded-xl hover:bg-[#edf4f1] font-medium"
            >
              View Cart
            </Link>
          </div>
        </section>

        <section className="mt-10 sm:mt-16 bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-[#e7ede9]">
          <p className="text-orange-500 font-semibold text-xs uppercase tracking-widest">
            Workspace Wellness
          </p>
          <h2 className="text-xl sm:text-2xl font-bold mt-2">
            How this product can help your workspace
          </h2>
          <p className="text-gray-500 text-sm mt-2 leading-6">
            Small workspace adjustments can make your daily work more comfortable.
            Benefits depend on your setup and how you use the product.
          </p>

          <ul className="mt-5 space-y-4">
            {getBenefits(product.category).map((benefit, index) => (
              <li key={index} className="flex items-start gap-3 text-sm sm:text-base text-gray-700">
                <span className="mt-0.5 flex-shrink-0 w-6 h-6 rounded-full bg-[#edf4f1] text-[#174c49] flex items-center justify-center font-bold">
                  ✓
                </span>
                <span className="leading-6">{benefit}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="mt-8 sm:mt-10 bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-[#e7ede9]">
          <p className="text-orange-500 font-semibold text-xs uppercase tracking-widest">
            Customer Feedback
          </p>
          <h2 className="text-xl sm:text-2xl font-bold mt-2">
            Customer Reviews
          </h2>
          <div className="mt-5 bg-[#f5faf9] rounded-xl p-5 sm:p-6 text-center">
            <div className="text-2xl mb-2">💬</div>
            <h3 className="font-semibold text-[#174c49]">
              Reviews coming soon
            </h3>
            <p className="text-sm text-gray-500 mt-2 leading-6">
              Customer reviews will appear here once verified feedback is
              available. We don't display sample or made-up reviews.
            </p>
          </div>
        </section>

        <div className="mt-8 text-center">
          <Link
            href="/products"
            className="inline-block border border-[#174c49] text-[#174c49] px-6 py-3 rounded-xl hover:bg-[#edf4f1] font-medium"
          >
            Continue Shopping
          </Link>
        </div>
      </div>

      <footer className="bg-[#173b3a] text-white text-center py-7 px-4 mt-8">
        <p className="text-sm">© 2026 ErgoSpace. Designed for better workspaces.</p>
      </footer>
    </main>
  );
}

export default function ProductDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen flex items-center justify-center bg-[#f8f9f7]">
          <p className="text-[#174c49] text-lg">Loading product...</p>
        </main>
      }
    >
      <ProductDetailsContent />
    </Suspense>
  );
}
