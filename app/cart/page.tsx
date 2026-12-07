"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type CartItem = {
  _id: string;
  name: string;
  category: string;
  price: number;
  image?: string;
  quantity: number;
};

export default function CartPage() {
  const [cart, setCart] = useState<CartItem[]>([]);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem("ergospace-cart");
      if (savedCart) {
        const parsedCart = JSON.parse(savedCart);
        if (Array.isArray(parsedCart)) setCart(parsedCart);
      }
    } catch {
      setCart([]);
    }
  }, []);

  const saveCart = (updatedCart: CartItem[]) => {
    setCart(updatedCart);
    localStorage.setItem("ergospace-cart", JSON.stringify(updatedCart));
    window.dispatchEvent(new Event("cartUpdated"));
  };

  const increaseQuantity = (id: string) => {
    saveCart(
      cart.map((item) =>
        item._id === id ? { ...item, quantity: item.quantity + 1 } : item
      )
    );
  };

  const decreaseQuantity = (id: string) => {
    saveCart(
      cart
        .map((item) =>
          item._id === id ? { ...item, quantity: item.quantity - 1 } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeItem = (id: string) => {
    saveCart(cart.filter((item) => item._id !== id));
  };

  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  const shipping = subtotal >= 2000 || subtotal === 0 ? 0 : 100;
  const total = subtotal + shipping;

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
            className="bg-[#174c49] text-white px-4 py-2 rounded-full text-sm font-medium shrink-0"
          >
            Cart ({totalItems})
          </Link>
        </div>

        <nav className="md:hidden flex justify-around border-t border-gray-100 py-2.5 text-xs font-medium">
          <Link href="/" className="px-2 py-1">Home</Link>
          <Link href="/products" className="px-2 py-1">Products</Link>
          <Link href="/compare" className="px-2 py-1">Compare</Link>
          <Link href="/about" className="px-2 py-1">About</Link>
        </nav>
      </header>

      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-7 sm:py-12">
        <Link
  href="/products"
  className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#DCE5E1] bg-white px-4 py-2 text-sm font-semibold text-[#123C3A] shadow-sm transition hover:border-[#2E7770] hover:text-[#2E7770]"
>
  ← Back to Products
</Link>
        <h1 className="text-2xl sm:text-4xl font-bold mb-2">
          Your Shopping Cart
        </h1>
        <p className="text-gray-500 mb-7 sm:mb-10 text-sm sm:text-base">
          Review your products before proceeding.
        </p>

        {cart.length === 0 ? (
          <div className="bg-white rounded-2xl p-6 sm:p-12 text-center border border-gray-100">
            <div className="text-5xl sm:text-6xl mb-4">🛒</div>
            <h2 className="text-xl sm:text-2xl font-bold">Your cart is empty</h2>
            <p className="text-gray-500 mt-3 text-sm sm:text-base">
              Explore our ergonomic products and find what you need.
            </p>
            <Link
              href="/products"
              className="inline-block mt-6 bg-[#174c49] text-white px-7 py-3 rounded-xl font-semibold"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 sm:gap-8">
            <div className="lg:col-span-2 space-y-4">
              {cart.map((item) => (
                <article
                  key={item._id}
                  className="bg-white rounded-2xl border border-gray-100 p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:gap-5"
                >
                  <div className="w-full sm:w-40 h-48 sm:h-40 bg-[#edf4f1] rounded-xl flex items-center justify-center p-3 shrink-0">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        loading="lazy"
                        decoding="async"
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <span className="text-6xl">🪑</span>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="text-orange-500 text-xs uppercase font-semibold tracking-wide">
                      {item.category}
                    </p>
                    <h2 className="text-lg sm:text-xl font-bold mt-2 break-words">
                      {item.name}
                    </h2>
                    <p className="text-[#174c49] font-bold mt-2">
                      ₹{item.price.toLocaleString("en-IN")}
                    </p>

                    <div className="flex items-center gap-3 mt-5 flex-wrap">
                      <button
                        onClick={() => decreaseQuantity(item._id)}
                        aria-label={`Decrease quantity of ${item.name}`}
                        className="w-10 h-10 border border-gray-200 rounded-lg hover:bg-[#edf4f1] text-lg"
                      >
                        −
                      </button>

                      <span className="font-semibold min-w-5 text-center">
                        {item.quantity}
                      </span>

                      <button
                        onClick={() => increaseQuantity(item._id)}
                        aria-label={`Increase quantity of ${item.name}`}
                        className="w-10 h-10 border border-gray-200 rounded-lg hover:bg-[#edf4f1] text-lg"
                      >
                        +
                      </button>

                      <button
                        onClick={() => removeItem(item._id)}
                        className="sm:ml-auto text-red-500 text-sm font-medium px-2 py-2 hover:text-red-700"
                      >
                        Remove
                      </button>
                    </div>
                  </div>

                  <div className="sm:text-right border-t sm:border-t-0 pt-3 sm:pt-0">
                    <p className="text-xs sm:text-sm text-gray-500">Item Total</p>
                    <p className="text-lg font-bold mt-1">
                      ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                    </p>
                  </div>
                </article>
              ))}
            </div>

            <aside className="bg-white rounded-2xl border border-gray-100 p-5 sm:p-6 h-fit lg:sticky lg:top-28">
              <h2 className="text-xl font-bold mb-5">Order Summary</h2>

              <div className="flex justify-between py-3 border-b border-gray-100 text-sm sm:text-base">
                <span className="text-gray-500">Items</span>
                <span>{totalItems}</span>
              </div>

              <div className="flex justify-between py-3 border-b border-gray-100 text-sm sm:text-base">
                <span className="text-gray-500">Subtotal</span>
                <span>₹{subtotal.toLocaleString("en-IN")}</span>
              </div>

              <div className="flex justify-between py-3 border-b border-gray-100 text-sm sm:text-base">
                <span className="text-gray-500">Shipping</span>
                <span className={shipping === 0 ? "text-green-600" : "text-gray-700"}>{shipping === 0 ? "Free" : "₹" + shipping}</span>
              </div>

              {subtotal > 0 && subtotal < 2000 && (
                <p className="pb-3 text-xs text-gray-500">
                  Add ₹{(2000 - subtotal).toLocaleString("en-IN")} more for free shipping.
                </p>
              )}

              <div className="flex justify-between py-5 text-lg font-bold gap-3">
                <span>Total</span>
                <span>₹{total.toLocaleString("en-IN")}</span>
              </div>

              <Link
                href="/checkout"
                className="block w-full text-center bg-[#174c49] text-white py-4 rounded-xl font-semibold hover:bg-[#103b39]"
              >
                Proceed to Checkout
              </Link>

              <Link
                href="/products"
                className="block text-center mt-4 text-[#174c49] text-sm font-medium hover:text-orange-500 py-2"
              >
                Continue Shopping
              </Link>
            </aside>
          </div>
        )}
      </section>

      <footer className="bg-[#173b3a] text-white text-center py-7 px-4 mt-8">
        <p className="text-sm">© 2026 ErgoSpace. Designed for better workspaces.</p>
      </footer>
    </main>
  );
}
