"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type CartItem = {
  _id: string;
  name: string;
  price: number;
  image?: string;
  quantity: number;
};

export default function CheckoutPage() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("UPI");
  const [upiId, setUpiId] = useState("");

  const [customer, setCustomer] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });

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

  const subtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  const shipping = subtotal >= 2000 || subtotal === 0 ? 0 : 100;
  const total = subtotal + shipping;

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setCustomer({
      ...customer,
      [e.target.name]: e.target.value,
    });
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();

    if (cart.length === 0) {
      alert("Your cart is empty!");
      return;
    }

    setLoading(true);

    try {
      const fullAddress = [
        customer.address,
        customer.city,
        customer.state,
        customer.pincode,
      ]
        .filter(Boolean)
        .join(", ");

      const customerToken = localStorage.getItem(
        "ergospace-customer-token"
      );

      const isLoggedIn = Boolean(customerToken);

      const endpoint = isLoggedIn
        ? "https://ergospace-backend.onrender.com/api/customer/orders"
        : "https://ergospace-backend.onrender.com/api/orders";

      const headers: HeadersInit = {
        "Content-Type": "application/json",
      };

      if (customerToken) {
        headers.Authorization = `Bearer ${customerToken}`;
      }

      const requestBody = isLoggedIn
        ? {
            address: fullAddress,
            items: cart.map((item) => ({
              productId: item._id,
              quantity: item.quantity,
            })),
          }
        : {
            customer: {
              name: customer.name,
              phone: customer.phone,
              address: fullAddress,
            },
            items: cart.map((item) => ({
              productId: item._id,
              quantity: item.quantity,
            })),
          };

      const response = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to place order.");
      }

      const order = {
        ...data.order,
        customer,
        items: cart,
        subtotal,
        shipping,
        total,
        paymentMethod,
        orderDate: new Date().toISOString(),
        backendOrderId: data.order._id,
        trackingToken: data.trackingToken,
      };

      if (isLoggedIn) {
        localStorage.setItem(
          "ergospace-customer-last-order",
          JSON.stringify(order)
        );
      } else {
        localStorage.setItem(
          "ergospace-last-order",
          JSON.stringify(order)
        );

        const savedOrders = localStorage.getItem("ergospace-orders");
        const previousOrders = savedOrders
          ? JSON.parse(savedOrders)
          : [];

        localStorage.setItem(
          "ergospace-orders",
          JSON.stringify([order, ...previousOrders])
        );
      }

      localStorage.removeItem("ergospace-cart");
      setCart([]);

      window.dispatchEvent(new Event("cartUpdated"));

      window.location.href = "/order-success";
    } catch (error) {
      console.error("Order placement error:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Unable to place order. Please try again."
      );

      setLoading(false);
    }
  };

  const inputClass =
    "w-full min-w-0 rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-base outline-none focus:border-[#477b62] focus:ring-2 focus:ring-[#477b62]/10";

  return (
    <main className="min-h-screen bg-[#f7f7f5] text-[#26332d]">
      <header className="sticky top-0 z-40 border-b bg-white px-4 sm:px-6 py-4">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <Link href="/" className="text-xl sm:text-2xl font-bold text-[#234b3c] shrink-0">
            ErgoSpace
          </Link>

          <div className="text-[10px] sm:text-sm text-gray-500 text-right leading-5">
            Cart → <span className="font-semibold text-[#234b3c]">Checkout</span> → Confirmation
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 sm:px-6 py-6 sm:py-10">
        <h1 className="mb-2 text-2xl sm:text-3xl font-bold">Checkout</h1>
        <p className="mb-6 sm:mb-8 text-sm sm:text-base text-gray-500">
          Complete your details to place your order.
        </p>

        <div className="grid gap-5 sm:gap-8 lg:grid-cols-3">
          {/* Delivery and Payment Form */}
          <section className="lg:col-span-2 min-w-0">
            <form
              onSubmit={handlePlaceOrder}
              className="rounded-2xl border border-gray-100 bg-white p-4 sm:p-6 shadow-sm"
            >
              <h2 className="mb-5 sm:mb-6 text-lg sm:text-xl font-semibold">
                Delivery Information
              </h2>

              <div className="grid gap-4 sm:gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="customer-name" className="mb-2 block text-sm font-medium">
                    Full Name
                  </label>
                  <input
                    id="customer-name"
                    name="name"
                    autoComplete="name"
                    value={customer.name}
                    onChange={handleChange}
                    required
                    placeholder="Enter your full name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="customer-email" className="mb-2 block text-sm font-medium">
                    Email Address
                  </label>
                  <input
                    id="customer-email"
                    type="email"
                    name="email"
                    autoComplete="email"
                    value={customer.email}
                    onChange={handleChange}
                    required
                    placeholder="Enter your email"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="customer-phone" className="mb-2 block text-sm font-medium">
                    Phone Number
                  </label>
                  <input
                    id="customer-phone"
                    type="tel"
                    name="phone"
                    autoComplete="tel"
                    inputMode="numeric"
                    value={customer.phone}
                    onChange={handleChange}
                    required
                    pattern="[0-9]{10}"
                    maxLength={10}
                    placeholder="10-digit phone number"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="customer-pincode" className="mb-2 block text-sm font-medium">
                    Pincode
                  </label>
                  <input
                    id="customer-pincode"
                    name="pincode"
                    autoComplete="postal-code"
                    inputMode="numeric"
                    value={customer.pincode}
                    onChange={handleChange}
                    required
                    maxLength={6}
                    pattern="[0-9]{6}"
                    placeholder="6-digit pincode"
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="customer-address" className="mb-2 block text-sm font-medium">
                    Full Address
                  </label>
                  <textarea
                    id="customer-address"
                    name="address"
                    autoComplete="street-address"
                    value={customer.address}
                    onChange={handleChange}
                    required
                    rows={3}
                    placeholder="House number, street, landmark..."
                    className={`${inputClass} resize-y`}
                  />
                </div>

                <div>
                  <label htmlFor="customer-city" className="mb-2 block text-sm font-medium">
                    City
                  </label>
                  <input
                    id="customer-city"
                    name="city"
                    autoComplete="address-level2"
                    value={customer.city}
                    onChange={handleChange}
                    required
                    placeholder="City"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="customer-state" className="mb-2 block text-sm font-medium">
                    State
                  </label>
                  <input
                    id="customer-state"
                    name="state"
                    autoComplete="address-level1"
                    value={customer.state}
                    onChange={handleChange}
                    required
                    placeholder="State"
                    className={inputClass}
                  />
                </div>
              </div>

              {/* Delivery Details */}
              <div className="mt-7 sm:mt-8 border-t border-gray-100 pt-5 sm:pt-6">
                <h2 className="mb-4 text-lg sm:text-xl font-semibold">
                  Delivery & Payment
                </h2>

                <div className="rounded-xl border border-[#e7ede9] bg-[#f5faf9] p-4">
                  <p className="font-medium">Standard Delivery</p>
                  <p className="mt-1 text-sm text-gray-500">
                    Estimated delivery within 3–5 business days
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#234b3c]">
                    {shipping === 0 ? "Free delivery" : `Shipping ₹${shipping}`}
                  </p>
                </div>

                <h3 className="mb-3 mt-5 font-medium">Choose Payment Method</h3>

                <div className="space-y-3">
                  {/* UPI */}
                  <label className={`block cursor-pointer rounded-xl border p-4 ${
                    paymentMethod === "UPI" ? "border-[#477b62] bg-[#f5faf9]" : "border-gray-200"
                  }`}>
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="UPI"
                        checked={paymentMethod === "UPI"}
                        onChange={() => setPaymentMethod("UPI")}
                        className="mt-1 accent-[#234b3c]"
                      />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium">UPI</p>
                        <p className="text-sm text-gray-500">
                          Demo payment option
                        </p>

                        {paymentMethod === "UPI" && (
                          <div className="mt-3">
                            <input
                              type="text"
                              value={upiId}
                              onChange={(e) => setUpiId(e.target.value)}
                              placeholder="name@bank (demo)"
                              className={inputClass}
                            />
                            <p className="mt-2 text-xs text-gray-500 leading-5">
                              Demo field only. No real payment is processed or UPI ID stored.
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </label>

                  {/* Card */}
                  <label className={`block cursor-pointer rounded-xl border p-4 ${
                    paymentMethod === "Card" ? "border-[#477b62] bg-[#f5faf9]" : "border-gray-200"
                  }`}>
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="Card"
                        checked={paymentMethod === "Card"}
                        onChange={() => setPaymentMethod("Card")}
                        className="mt-1 accent-[#234b3c]"
                      />
                      <div>
                        <p className="font-medium">Credit / Debit Card</p>
                        <p className="mt-1 text-sm text-gray-500 leading-5">
                          Card payment provider is not connected. This is a demo selection only.
                        </p>
                      </div>
                    </div>
                  </label>

                  {/* COD */}
                  <label className={`block cursor-pointer rounded-xl border p-4 ${
                    paymentMethod === "COD" ? "border-[#477b62] bg-[#f5faf9]" : "border-gray-200"
                  }`}>
                    <div className="flex items-start gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value="COD"
                        checked={paymentMethod === "COD"}
                        onChange={() => setPaymentMethod("COD")}
                        className="mt-1 accent-[#234b3c]"
                      />
                      <div>
                        <p className="font-medium">Cash on Delivery</p>
                        <p className="mt-1 text-sm text-gray-500 leading-5">
                          Demo order option. Actual delivery/payment arrangements are not verified here.
                        </p>
                      </div>
                    </div>
                  </label>
                </div>
              </div>

              <div className="mt-7 border-t border-gray-100 pt-5 sm:pt-6">
                <button
                  type="submit"
                  disabled={loading || cart.length === 0}
                  className="w-full rounded-xl bg-[#234b3c] px-5 py-4 font-semibold text-white transition hover:bg-[#315f4d] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? "Processing Order..." : `Place Order • ₹${total.toLocaleString("en-IN")}`}
                </button>

                <p className="mt-3 text-center text-xs text-gray-500 leading-5">
                  Review your delivery details before placing your order.
                </p>
              </div>
            </form>
          </section>

          {/* Order Summary */}
          <section className="min-w-0">
            <div className="rounded-2xl border border-gray-100 bg-white p-4 sm:p-6 shadow-sm lg:sticky lg:top-24">
              <h2 className="mb-5 text-lg sm:text-xl font-semibold">Order Summary</h2>

              {cart.length === 0 ? (
                <div className="py-6 text-center">
                  <p className="text-gray-500">Your cart is empty.</p>
                  <Link
                    href="/products"
                    className="mt-4 inline-block font-medium text-[#477b62]"
                  >
                    Browse Products →
                  </Link>
                </div>
              ) : (
                <>
                  <div className="space-y-4 sm:space-y-5">
                    {cart.map((item) => (
                      <div key={item._id} className="flex gap-3 sm:gap-4">
                        {item.image ? (
                          <img
                            src={item.image}
                            alt={item.name}
                            loading="lazy"
                            decoding="async"
                            className="h-16 w-16 sm:h-20 sm:w-20 shrink-0 rounded-lg border object-contain bg-[#f5faf9]"
                          />
                        ) : (
                          <div className="flex h-16 w-16 sm:h-20 sm:w-20 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-2xl">
                            📦
                          </div>
                        )}

                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-sm sm:text-base break-words">
                            {item.name}
                          </h3>
                          <p className="mt-1 text-sm text-gray-500">
                            Qty: {item.quantity}
                          </p>
                          <p className="mt-1 font-semibold text-sm sm:text-base">
                            ₹{(item.price * item.quantity).toLocaleString("en-IN")}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="mt-6 space-y-3 border-t border-gray-100 pt-5">
                    <div className="flex justify-between text-sm gap-3">
                      <span>Subtotal</span>
                      <span>₹{subtotal.toLocaleString("en-IN")}</span>
                    </div>

                    <div className="flex justify-between text-sm gap-3">
                      <span>Shipping</span>
                      <span>{shipping === 0 ? "FREE" : `₹${shipping}`}</span>
                    </div>

                    {subtotal < 2000 && subtotal > 0 && (
                      <p className="text-xs text-gray-500 leading-5">
                        Add ₹{(2000 - subtotal).toLocaleString("en-IN")} more for free shipping.
                      </p>
                    )}

                    <div className="flex justify-between border-t border-gray-100 pt-4 text-base sm:text-lg font-bold gap-3">
                      <span>Total</span>
                      <span>₹{total.toLocaleString("en-IN")}</span>
                    </div>
                  </div>
                </>
              )}
            </div>

            <Link
              href="/cart"
              className="mt-4 block text-center text-sm font-medium text-[#477b62] hover:underline py-2"
            >
              ← Back to Cart
            </Link>
          </section>
        </div>
      </div>
    </main>
  );
}
