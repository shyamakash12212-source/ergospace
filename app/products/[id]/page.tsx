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

type ProductReview = {
  _id: string;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
};

type ErgonomicBenefit = {
  icon: string;
  title: string;
  description: string;
};

function getScienceBenefits(product: Product): ErgonomicBenefit[] {
  const category = `${product.category} ${product.name}`.toLowerCase();

  if (category.includes("laptop") || category.includes("stand")) {
    return [
      {
        icon: "🧍",
        title: "Neck Posture",
        description:
          "Raising the laptop screen can help reduce prolonged downward neck bending and support a more neutral head position.",
      },
      {
        icon: "👀",
        title: "Viewing Position",
        description:
          "Positioning the display at a comfortable height and distance can help support a more comfortable viewing setup.",
      },
      {
        icon: "⌨️",
        title: "Better Workstation Setup",
        description:
          "Using an external keyboard and mouse with a laptop stand allows the screen and hands to be positioned more independently.",
      },
      {
        icon: "🔄",
        title: "Posture Variation",
        description:
          "A flexible workstation makes it easier to adjust your setup and change positions throughout your workday.",
      },
    ];
  }

  if (category.includes("chair") || category.includes("seat")) {
    return [
      {
        icon: "🪑",
        title: "Spinal Support",
        description:
          "Suitable back support can help support a more neutral sitting posture while working at a desk.",
      },
      {
        icon: "⚙️",
        title: "Adjustable Position",
        description:
          "Adjusting seat height and back support helps accommodate your desk height and individual sitting needs.",
      },
      {
        icon: "🧍",
        title: "Posture & Comfort",
        description:
          "A suitable chair setup may help reduce discomfort associated with prolonged awkward sitting positions.",
      },
      {
        icon: "🔄",
        title: "Movement Matters",
        description:
          "Even with supportive seating, regularly changing positions and taking movement breaks remains important.",
      },
    ];
  }

  if (
    category.includes("wrist") ||
    category.includes("mouse") ||
    category.includes("keyboard")
  ) {
    return [
      {
        icon: "🤲",
        title: "Neutral Wrist Position",
        description:
          "A well-arranged mouse and keyboard setup can help avoid prolonged bending of the wrists during computer use.",
      },
      {
        icon: "💻",
        title: "Forearm Alignment",
        description:
          "Positioning your input devices comfortably can help maintain relaxed forearms and reduce awkward reaching.",
      },
      {
        icon: "🫧",
        title: "Pressure & Comfort",
        description:
          "A cushioned support may improve comfort. Avoid resting your wrists against hard edges or applying prolonged pressure.",
      },
      {
        icon: "🔄",
        title: "Regular Breaks",
        description:
          "Changing position and taking regular breaks helps avoid staying in the same posture for extended periods.",
      },
    ];
  }

  return [
    {
      icon: "🧩",
      title: "Workspace Organization",
      description:
        "Organizing frequently used items within comfortable reach can reduce unnecessary reaching and awkward movements.",
    },
    {
      icon: "🧍",
      title: "Comfortable Positioning",
      description:
        "Adjust your workstation to help maintain a comfortable position during desk activities.",
    },
    {
      icon: "🔄",
      title: "Flexible Setup",
      description:
        "A flexible workspace makes it easier to make adjustments and vary your posture throughout the day.",
    },
    {
      icon: "🌿",
      title: "Healthy Work Habits",
      description:
        "Ergonomic accessories work best alongside regular movement, breaks and a workstation adjusted to your needs.",
    },
  ];
}

function ProductDetailsContent() {
  const params = useParams();
  const id = params.id as string;

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState("");
  const [cartMessage, setCartMessage] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);

  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [selectedRating, setSelectedRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [isCustomerLoggedIn, setIsCustomerLoggedIn] = useState(false);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewMessage, setReviewMessage] = useState("");
  const [reviewError, setReviewError] = useState("");

  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const loadProduct = async () => {
      setLoading(true);
      setProduct(null);
      setFetchError("");

      for (let attempt = 0; attempt < 2; attempt++) {
        if (cancelled) return;

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 8000);

        try {
          const response = await fetch(
            `https://ergospace-backend.onrender.com/api/products/${encodeURIComponent(id)}`,
            {
              signal: controller.signal,
              headers: { Accept: "application/json" },
            }
          );

          if (response.status === 404) {
            if (!cancelled) {
              setFetchError("NOT_FOUND");
              setProduct(null);
            }
            return;
          }

          if (!response.ok) {
            throw new Error(`Server error (${response.status})`);
          }

          const data: Product = await response.json();

          if (!cancelled) {
            setProduct(data);
            setFetchError("");
          }
          return;
        } catch (error) {
          if (cancelled) return;

          if (attempt === 1) {
            setFetchError(
              error instanceof Error && error.name === "AbortError"
                ? "Request timed out. Please try again."
                : "Unable to connect to the server. Please try again."
            );
          }
        } finally {
          clearTimeout(timeout);
        }
      }

      if (!cancelled) setLoading(false);
    };

    loadProduct().finally(() => {
      if (!cancelled) setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [id, retryCount]);
    // Fetch related products
  useEffect(() => {
    if (!product) return;

    const loadRelatedProducts = async () => {
      try {
        const response = await fetch(
          "https://ergospace-backend.onrender.com/api/products"
        );

        if (!response.ok) {
          console.error("Related products API failed:", response.status);
          return;
        }

        const data = await response.json();

        const allProducts: Product[] = Array.isArray(data)
          ? data
          : data.products || [];

        const otherProducts = allProducts.filter(
          (item) => item._id !== product._id
        );

        const sameCategory = otherProducts.filter(
          (item) =>
            item.category?.toLowerCase() ===
            product.category?.toLowerCase()
        );

        const selected = [
          ...sameCategory,
          ...otherProducts.filter(
            (item) =>
              !sameCategory.some((related) => related._id === item._id)
          ),
        ].slice(0, 3);

        setRelatedProducts(selected);
      } catch (error) {
        console.error("Related products fetch error:", error);
      }
    };

    loadRelatedProducts();
  }, [product]);

  // Load genuine customer reviews and check login status
  useEffect(() => {
    setIsCustomerLoggedIn(
      Boolean(localStorage.getItem("ergospace-customer-token"))
    );

    let cancelled = false;

    const loadReviews = async () => {
      try {
        const response = await fetch(
          `https://ergospace-backend.onrender.com/api/products/${encodeURIComponent(id)}/reviews`,
          { headers: { Accept: "application/json" } }
        );

        if (!response.ok) {
          throw new Error("Unable to load reviews.");
        }

        const data = await response.json();

        if (!cancelled) {
          setReviews(Array.isArray(data.reviews) ? data.reviews : []);
          setAverageRating(
            typeof data.averageRating === "number" ? data.averageRating : 0
          );
          setTotalReviews(
            typeof data.totalReviews === "number" ? data.totalReviews : 0
          );
        }
      } catch (error) {
        console.error("Product reviews fetch error:", error);
      }
    };

    loadReviews();

    return () => {
      cancelled = true;
    };
  }, [id]);

  const submitReview = async () => {
    setReviewMessage("");
    setReviewError("");

    const token = localStorage.getItem("ergospace-customer-token");

    if (!token) {
      setIsCustomerLoggedIn(false);
      setReviewError("Please log in to submit a review.");
      return;
    }

    if (reviewComment.trim().length < 5 || reviewComment.trim().length > 1000) {
      setReviewError("Your review must contain between 5 and 1000 characters.");
      return;
    }

    setReviewSubmitting(true);

    try {
      const response = await fetch(
        `https://ergospace-backend.onrender.com/api/products/${encodeURIComponent(id)}/reviews`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            rating: selectedRating,
            comment: reviewComment.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit your review.");
      }

      setReviewMessage("Thank you! Your review was submitted successfully.");
      setReviewComment("");

      const refreshResponse = await fetch(
        `https://ergospace-backend.onrender.com/api/products/${encodeURIComponent(id)}/reviews`,
        { headers: { Accept: "application/json" } }
      );

      if (refreshResponse.ok) {
        const refreshedData = await refreshResponse.json();
        setReviews(Array.isArray(refreshedData.reviews) ? refreshedData.reviews : []);
        setAverageRating(
          typeof refreshedData.averageRating === "number"
            ? refreshedData.averageRating
            : 0
        );
        setTotalReviews(
          typeof refreshedData.totalReviews === "number"
            ? refreshedData.totalReviews
            : 0
        );
      }
    } catch (error) {
      setReviewError(
        error instanceof Error ? error.message : "Unable to submit your review."
      );
    } finally {
      setReviewSubmitting(false);
    }
  };

  const addToCart = () => {
    if (!product) return;

    const savedCart = localStorage.getItem("ergospace-cart");
    const cart = savedCart ? JSON.parse(savedCart) : [];

    const existingItem = cart.find(
      (item: { _id: string }) => item._id === product._id
    );

    let updatedCart;

    if (existingItem) {
      updatedCart = cart.map((item: { _id: string; quantity: number }) =>
        item._id === product._id
          ? { ...item, quantity: item.quantity + quantity }
          : item
      );
    } else {
      updatedCart = [...cart, { ...product, quantity }];
    }

    localStorage.setItem("ergospace-cart", JSON.stringify(updatedCart));
    window.dispatchEvent(new Event("cartUpdated"));
    setCartMessage("Product added to cart successfully!");
  };

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#f8f9f7]">
        <p className="text-[#174c49] text-lg">Loading product...</p>
      </main>
    );
  }

  if (!product) {
    const isNotFound = fetchError === "NOT_FOUND";

    return (
      <main className="min-h-screen flex flex-col items-center justify-center bg-[#f8f9f7] px-5 text-center text-[#173b3a]">
        <h1 className="text-2xl sm:text-3xl font-bold">
          {isNotFound ? "Product Not Found" : "Unable to Load Product"}
        </h1>

        {!isNotFound && (
          <>
            <p className="mt-3 max-w-md text-gray-600">
              {fetchError || "Something went wrong while loading this product."}
            </p>
            <button
              onClick={() => setRetryCount((count) => count + 1)}
              className="mt-5 rounded-lg bg-[#174c49] px-6 py-3 font-medium text-white transition hover:bg-[#123c3a]"
            >
              Try Again
            </button>
          </>
        )}

        <Link
          href="/products"
          className="mt-5 rounded-lg border border-[#174c49] px-6 py-3 font-medium text-[#174c49]"
        >
          Back to Products
        </Link>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#f8f9f7] text-[#173b3a]">
      <header className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 md:py-5 flex flex-col sm:flex-row items-center justify-between gap-3 sm:gap-5">
          <Link href="/" className="text-2xl font-bold text-[#174c49]">
            ErgoSpace
          </Link>

          <nav className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm font-medium">
            <Link href="/" className="hover:text-orange-500">Home</Link>
            <Link href="/products" className="hover:text-orange-500">Products</Link>
            <Link href="/compare" className="hover:text-orange-500">Compare</Link>
          </nav>
        </div>
      </header>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-6 md:py-12">
        <Link
          href="/products"
          className="inline-block mb-5 md:mb-8 text-[#174c49] hover:text-orange-500"
        >
          ← Back to Products
        </Link>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-12 items-start">
          <div className="bg-[#edf4f1] rounded-2xl md:rounded-3xl min-h-[280px] sm:min-h-[360px] md:min-h-[420px] flex items-center justify-center p-4 sm:p-8">
            {product.image ? (
              <img
                src={product.image}
                alt={product.name}
                className="w-full h-[260px] sm:h-[340px] md:h-[400px] object-contain"
              />
            ) : (
              <span className="text-9xl">🪑</span>
            )}
          </div>

          <div className="py-2 md:py-4 min-w-0">
            <p className="text-orange-500 uppercase tracking-widest font-semibold text-sm">
              {product.category}
            </p>

            <h1 className="text-3xl md:text-4xl font-bold mt-3 md:mt-4 break-words">{product.name}</h1>

            <p className="text-2xl font-bold text-[#174c49] mt-4 md:mt-6">
              ₹{product.price}
            </p>

            <div className="w-16 h-1 bg-orange-400 rounded-full my-5 md:my-6" />

            <div className="mb-6">
              <label className="block text-sm font-semibold mb-2">Quantity</label>
              <div className="inline-flex items-center border border-gray-300 rounded-xl overflow-hidden bg-white">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((current) => Math.max(1, current - 1))}
                  className="w-12 h-12 text-xl font-semibold text-[#174c49] hover:bg-[#edf4f1] disabled:opacity-40"
                  disabled={quantity <= 1}
                >
                  −
                </button>
                <span aria-live="polite" className="min-w-[56px] text-center font-semibold">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((current) => current + 1)}
                  className="w-12 h-12 text-xl font-semibold text-[#174c49] hover:bg-[#edf4f1]"
                >
                  +
                </button>
              </div>
            </div>

            <h2 className="text-lg sm:text-xl font-semibold">Product Description</h2>
            <p className="text-gray-600 leading-7 mt-3">
              {product.description}
            </p>

            {product.features && product.features.length > 0 && (
              <div className="mt-6 md:mt-8">
                <h2 className="text-xl font-semibold">Key Features</h2>
                <ul className="mt-4 space-y-3">
                  {product.features.map((feature, index) => (
                    <li key={index} className="flex gap-3 text-gray-600">
                      <span className="text-[#174c49] font-bold">✓</span>
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <section className="mt-7 md:mt-9">
              <div className="rounded-2xl md:rounded-3xl bg-[#123c3a] p-5 sm:p-7 text-white">
                <p className="text-xs sm:text-sm uppercase tracking-[0.18em] text-[#b8d8cf] font-semibold">
                  Ergonomics &amp; Wellbeing
                </p>
                <h2 className="mt-2 text-2xl sm:text-3xl font-bold">
                  The Science of Ergonomic Comfort
                </h2>
                <p className="mt-3 text-sm sm:text-base leading-7 text-[#e1eeea]">
                  Thoughtful workstation adjustments can help support comfortable positioning
                  and reduce prolonged awkward postures.
                </p>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
                {getScienceBenefits(product).map((benefit, index) => (
                  <article
                    key={index}
                    className="rounded-2xl border border-[#dce9e4] bg-white p-4 sm:p-5 shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#edf4f1] text-xl">
                        {benefit.icon}
                      </span>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-[#174c49]">
                          {benefit.title}
                        </h3>
                        <p className="mt-2 text-sm leading-6 text-gray-600">
                          {benefit.description}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <p className="mt-4 text-xs leading-5 text-gray-500">
                Ergonomic benefits vary by individual, product fit and workstation setup.
                These products are not intended to diagnose, treat or cure medical conditions.
                Regular movement and professional advice when needed are important.
              </p>
            </section>
\n            {cartMessage && (
              <p className="mt-4 text-center text-green-700 font-medium">
                {cartMessage}
              </p>
            )}

            <button
              onClick={addToCart}
              className="mt-6 md:mt-8 w-full bg-[#174c49] hover:bg-[#103b39] text-white py-4 rounded-xl font-semibold"
            >
              🛒 Add to Cart
            </button>

            <Link
              href="/products"
              className="block text-center mt-4 border border-[#174c49] text-[#174c49] py-4 rounded-xl hover:bg-[#edf4f1]"
            >
              Continue Shopping
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 pb-12">
        <div className="rounded-2xl border border-[#dce9e4] bg-white p-5 shadow-sm sm:p-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-[#2E7770]">
                Customer Feedback
              </p>
              <h2 className="mt-2 text-2xl font-bold text-[#123C3A] sm:text-3xl">
                Customer Reviews
              </h2>
            </div>

            <div className="rounded-xl bg-[#F5FAF9] px-5 py-3">
              <p className="text-2xl font-bold text-[#123C3A]">
                {totalReviews > 0 ? `${averageRating.toFixed(1)} / 5` : "No ratings yet"}
              </p>
              <p className="text-sm text-gray-600">
                {totalReviews} {totalReviews === 1 ? "review" : "reviews"}
              </p>
            </div>
          </div>

          <div className="mt-7">
            {reviews.length === 0 ? (
              <p className="rounded-xl bg-[#F5FAF9] p-5 text-gray-600">
                No customer reviews yet. Be the first to share your experience.
              </p>
            ) : (
              <div className="space-y-4">
                {reviews.map((review) => (
                  <article
                    key={review._id}
                    className="rounded-xl border border-[#e7ede9] p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold text-[#123C3A]">
                        {review.customerName}
                      </h3>
                      <span className="text-sm text-gray-500">
                        {new Date(review.createdAt).toLocaleDateString("en-IN")}
                      </span>
                    </div>
                    <p
                      className="mt-2 text-lg text-[#D99A55]"
                      aria-label={`${review.rating} out of 5 stars`}
                    >
                      {"★".repeat(review.rating)}{"☆".repeat(5 - review.rating)}
                    </p>
                    <p className="mt-2 whitespace-pre-wrap break-words leading-7 text-gray-600">
                      {review.comment}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>

          <div className="mt-8 border-t border-[#e7ede9] pt-7">
            <h3 className="text-xl font-bold text-[#123C3A]">
              Write a Review
            </h3>

            {isCustomerLoggedIn ? (
              <form
                className="mt-4 space-y-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  void submitReview();
                }}
              >
                <div>
                  <label
                    htmlFor="review-rating"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Your Rating
                  </label>
                  <select
                    id="review-rating"
                    value={selectedRating}
                    onChange={(event) => setSelectedRating(Number(event.target.value))}
                    className="w-full max-w-xs rounded-lg border border-gray-300 bg-white px-4 py-3 text-gray-800"
                  >
                    <option value={5}>5 - Excellent</option>
                    <option value={4}>4 - Very Good</option>
                    <option value={3}>3 - Good</option>
                    <option value={2}>2 - Fair</option>
                    <option value={1}>1 - Poor</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="review-comment"
                    className="mb-2 block text-sm font-semibold text-gray-700"
                  >
                    Your Review
                  </label>
                  <textarea
                    id="review-comment"
                    value={reviewComment}
                    onChange={(event) => setReviewComment(event.target.value)}
                    minLength={5}
                    maxLength={1000}
                    required
                    rows={4}
                    placeholder="Share your experience with this product..."
                    className="w-full rounded-xl border border-gray-300 px-4 py-3 text-gray-800 outline-none focus:border-[#2E7770] focus:ring-2 focus:ring-[#2E7770]/20"
                  />
                  <p className="mt-1 text-right text-xs text-gray-500">
                    {reviewComment.length}/1000 characters
                  </p>
                </div>

                {reviewMessage && (
                  <p role="status" className="text-sm font-medium text-green-700">
                    {reviewMessage}
                  </p>
                )}

                {reviewError && (
                  <p role="alert" className="text-sm font-medium text-red-600">
                    {reviewError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="rounded-xl bg-[#123C3A] px-6 py-3 font-semibold text-white transition hover:bg-[#2E7770] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {reviewSubmitting ? "Submitting..." : "Submit Review"}
                </button>
              </form>
            ) : (
              <div className="mt-4 rounded-xl bg-[#F5FAF9] p-5">
                <p className="text-gray-600">
                  Please log in to share your experience with this product.
                </p>
                <Link
                  href={`/login?returnTo=${encodeURIComponent(`/products/${id}`)}`}
                  className="mt-3 inline-block rounded-lg bg-[#123C3A] px-5 py-3 font-semibold text-white hover:bg-[#2E7770]"
                >
                  Log In to Review
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <footer className="bg-[#173b3a] text-white text-center py-8">
        {relatedProducts.length > 0 && (
          <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
            <h2 className="mb-6 text-2xl font-bold text-white sm:text-3xl">
              You May Also Like
            </h2>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {relatedProducts.map((item) => (
                <Link
                  key={item._id}
                  href={`/products/${item._id}`}
                  className="overflow-hidden rounded-2xl border border-gray-200 bg-white transition hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="flex h-56 items-center justify-center bg-[#F5FAF9] p-5">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <span className="text-gray-400">Product image unavailable</span>
                    )}
                  </div>

                  <div className="p-5">
                    <p className="mb-2 text-sm text-[#2E7770]">{item.category}</p>
                    <h3 className="font-semibold text-gray-900">{item.name}</h3>
                    <p className="mt-3 font-bold text-[#123C3A]">
                      ₹{Number(item.price).toLocaleString("en-IN")}
                    </p>
                    <span className="mt-4 inline-block text-sm font-medium text-[#2E7770]">
                      View Details →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        <p>© 2026 ErgoSpace. Designed for better workspaces.</p>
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
