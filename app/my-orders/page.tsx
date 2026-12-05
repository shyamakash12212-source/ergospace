
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

type CartItem = {
  _id: string;
  name: string;
  price: number;
  image?: string;
  quantity: number;
};

type Customer = {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
};
type Cancellation = {
  requested?: boolean;
  reason?: string;
  requestedAt?: string;
  status?: string;
  adminNote?: string;
};

type ReturnRequest = {
  requested?: boolean;
  reason?: string;
  requestedAt?: string;
  status?: string;
  adminNote?: string;
};

type Refund = {
  status?: string;
  amount?: number;
  transactionReference?: string;
  completedAt?: string;
};
type Order = {
  customer: Customer;
  items: CartItem[];
  subtotal: number;
  shipping: number;
  total: number;
  orderDate: string;
  backendOrderId?: string;
  trackingToken?: string;
  status?: string;
  createdAt?: string;
  cancellation?: Cancellation;
  returnRequest?: ReturnRequest;
  refund?: Refund;
};

const API_BASE = "https://ergospace-backend.onrender.com";

const stages = ["Order Received", "Packed", "Shipped", "Delivered"];

const progressMap: Record<string, number> = {
  Pending: 1,
  Confirmed: 1,
  Packed: 2,
  Shipped: 3,
  Delivered: 4,
};

export default function MyOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [actionReasons, setActionReasons] = useState<Record<string, string>>({});
  const [actionLoading, setActionLoading] = useState<Record<string, boolean>>({});
  const [actionMessages, setActionMessages] = useState<Record<string, string>>({});

  const loadOrders = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);

    setError("");

    let history: Order[] = [];
    const customerToken = localStorage.getItem("ergospace-customer-token");

    if (!customerToken) {
    try {
      const savedOrders = localStorage.getItem("ergospace-orders");

      if (savedOrders) {
        const parsed = JSON.parse(savedOrders);
        if (Array.isArray(parsed)) history = parsed;
      }

      const latestOrder = localStorage.getItem("ergospace-last-order");

      if (latestOrder) {
        const parsedOrder: Order = JSON.parse(latestOrder);

        const exists = history.some(
          (order) =>
            (order.backendOrderId &&
              order.backendOrderId === parsedOrder.backendOrderId) ||
            order.orderDate === parsedOrder.orderDate
        );

        if (!exists) history = [parsedOrder, ...history];
      }
    } catch (err) {
      console.error("Unable to read order history:", err);
      setError("We couldn't read your saved orders. Please refresh the page.");
    }

    }

    // Keep the existing locally saved orders available while fetching.
    setOrders(history);

    // Fetch orders belonging to the logged-in customer.
    let customerOrders: Order[] = [];

    if (customerToken) {
      try {
        const response = await fetch(`${API_BASE}/api/customer/orders`, {
          headers: {
            Authorization: `Bearer ${customerToken}`,
          },
        });

        if (response.ok) {
          const data = await response.json();

          if (Array.isArray(data.orders)) {
            customerOrders = data.orders.map((backendOrder: any) => {
              const backendItems = Array.isArray(backendOrder.items)
                ? backendOrder.items
                : [];

              const mappedItems: CartItem[] = backendItems.map(
                (item: any, itemIndex: number) => ({
                  _id: String(
                    item.product || item._id || `${backendOrder._id}-${itemIndex}`
                  ),
                  name: item.name || "Product",
                  price: Number(item.price) || 0,
                  image: item.image || "",
                  quantity: Number(item.quantity) || 1,
                })
              );

              const subtotal = mappedItems.reduce(
                (sum, item) => sum + item.price * item.quantity,
                0
              );

              return {
                backendOrderId: String(backendOrder._id),
                customer: {
                  name: backendOrder.customer?.name || "",
                  email: "",
                  phone: backendOrder.customer?.phone || "",
                  address: backendOrder.customer?.address || "",
                  city: "",
                  state: "",
                  pincode: "",
                },
                items: mappedItems,
                subtotal,
                shipping: 0,
                total: Number(
                  backendOrder.totalAmount ?? backendOrder.total ?? subtotal
                ),
                orderDate:
                  backendOrder.createdAt ||
                  backendOrder.updatedAt ||
                  new Date().toISOString(),
                createdAt: backendOrder.createdAt,
status: backendOrder.status || "Pending",
cancellation: backendOrder.cancellation || {
  requested: false,
  reason: "",
  status: "None",
  adminNote: "",
},
returnRequest: backendOrder.returnRequest || {
  requested: false,
  reason: "",
  status: "None",
  adminNote: "",
},
refund: backendOrder.refund || {
  status: "Not Applicable",
  amount: 0,
  transactionReference: "",
  completedAt: "",
},
              } as Order;
            });
          }
        } else if (response.status === 401) {
          console.warn("Customer session expired. Showing saved orders.");
        }
      } catch (err) {
        console.error("Unable to fetch customer orders:", err);
      }
    }

    // Merge orders by backend ID. Backend data/status always takes priority.
    const uniqueOrders = new Map<string, Order>();

    history.forEach((order, index) => {
      const key = order.backendOrderId
        ? `backend-${order.backendOrderId}`
        : `local-${order.orderDate}-${index}`;

      if (!uniqueOrders.has(key)) {
        uniqueOrders.set(key, order);
      }
    });

    customerOrders.forEach((backendOrder) => {
      const key = `backend-${backendOrder.backendOrderId}`;
      const existing = uniqueOrders.get(key);

      if (existing) {
        uniqueOrders.set(key, {
          ...existing,
          ...backendOrder,
          // Preserve guest tracking token if the local copy has one.
          trackingToken: existing.trackingToken,
          // Backend status is authoritative.
          status: backendOrder.status,
        });
      } else {
        uniqueOrders.set(key, backendOrder);
      }
    });

    const mergedOrders = Array.from(uniqueOrders.values()).sort(
      (a, b) =>
        new Date(b.createdAt || b.orderDate).getTime() -
        new Date(a.createdAt || a.orderDate).getTime()
    );

    // Refresh guest checkout tracking using its tracking token.
    const updatedOrders = await Promise.all(
      mergedOrders.map(async (order) => {
        if (!order.backendOrderId || !order.trackingToken) return order;

        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 12000);

        try {
          const response = await fetch(
            `${API_BASE}/api/orders/${order.backendOrderId}/status`,
            {
              headers: {
                "X-Order-Tracking-Token": order.trackingToken,
              },
              signal: controller.signal,
            }
          );

          if (!response.ok) return order;

          const data = await response.json();

          return {
            ...order,
            status: data.status || order.status,
            createdAt: data.createdAt || order.createdAt,
          };
        } catch (err) {
          console.error("Unable to refresh guest order status:", err);
          return order;
        } finally {
          clearTimeout(timeout);
        }
      })
    );

    setOrders(updatedOrders);

    if (!customerToken) {
    try {
      localStorage.setItem("ergospace-orders", JSON.stringify(updatedOrders));

      const latest = updatedOrders[0];
      if (latest) {
        localStorage.setItem("ergospace-last-order", JSON.stringify(latest));
      }
    } catch (err) {
      console.error("Unable to save refreshed order history:", err);
    }

    }

    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const submitOrderAction = async (
    order: Order,
    action: "cancel" | "return"
  ) => {
    const orderId = order.backendOrderId;
    const token = localStorage.getItem("ergospace-customer-token");
    const reason = (actionReasons[orderId || ""] || "").trim();

    if (!orderId || !token) {
      setError("Please sign in to manage this order.");
      return;
    }

    if (reason.length < 3 || reason.length > 500) {
      setActionMessages((previous) => ({
        ...previous,
        [orderId]: "Please enter a reason between 3 and 500 characters.",
      }));
      return;
    }

    setActionLoading((previous) => ({ ...previous, [orderId]: true }));
    setActionMessages((previous) => ({ ...previous, [orderId]: "" }));

    try {
      const response = await fetch(
        `${API_BASE}/api/customer/orders/${orderId}/${action}`,
        {
          method: action === "cancel" ? "PATCH" : "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ reason }),
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to process your request.");
      }

      setActionReasons((previous) => ({ ...previous, [orderId]: "" }));
      setActionMessages((previous) => ({
        ...previous,
        [orderId]: data.message || "Your request was submitted successfully.",
      }));

      await loadOrders(true);
    } catch (err) {
      setActionMessages((previous) => ({
        ...previous,
        [orderId]:
          err instanceof Error
            ? err.message
            : "Something went wrong. Please try again.",
      }));
    } finally {
      setActionLoading((previous) => ({ ...previous, [orderId]: false }));
    }
  };

  const formatPrice = (price: number) =>
    `₹${(Number(price) || 0).toLocaleString("en-IN")}`;

  const formatDate = (date: string) => {
    const parsed = new Date(date);
    if (Number.isNaN(parsed.getTime())) return "Date unavailable";
    return parsed.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const getOrderId = (order: Order) => {
    if (order.backendOrderId) {
      return `ES-${order.backendOrderId.slice(-8).toUpperCase()}`;
    }

    const date = new Date(order.orderDate).getTime();
    return `ES-${Number.isNaN(date) ? "ORDER" : date.toString().slice(-8)}`;
  };

  const getStatusStyle = (status?: string) => {
    switch (status) {
      case "Delivered":
        return "bg-green-100 text-green-700";
      case "Shipped":
        return "bg-blue-100 text-blue-700";
      case "Packed":
        return "bg-purple-100 text-purple-700";
      case "Confirmed":
        return "bg-teal-100 text-teal-700";
      case "Cancelled":
        return "bg-red-100 text-red-700";
      default:
        return "bg-amber-100 text-amber-700";
    }
  };


    const getStatusMessage = (status?: string) => {
    switch (status) {
      case "Delivered":
        return "Your order has been delivered.";
      case "Shipped":
        return "Your order is on its way.";
      case "Packed":
        return "Your order has been packed and is getting ready for shipment.";
      case "Confirmed":
        return "Your order has been confirmed.";
      case "Cancelled":
        return "This order has been cancelled.";
      default:
        return "We have received your order.";
    }
  };
  return (
    <main className="min-h-screen bg-[#F5FAF9] text-[#123C3A]">
      {/* Header */}
      <header className="sticky top-0 z-40 border-b border-[#E7EDE9] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <Link href="/" className="text-xl font-bold tracking-tight sm:text-2xl">
            ErgoSpace
          </Link>

          <nav className="flex items-center gap-3 text-sm font-medium sm:gap-6">
            <Link href="/" className="hidden hover:text-[#2E7770] sm:inline">
              Home
            </Link>
            <Link href="/products" className="hover:text-[#2E7770]">
              Products
            </Link>
            <Link href="/cart" className="hover:text-[#2E7770]">
              Cart
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
        {/* Page heading */}
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4 sm:mb-9">
          <div>
            <p className="mb-2 text-sm font-medium text-[#648581]">
              Your Account
            </p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              My Orders
            </h1>
            <p className="mt-2 text-sm text-gray-500 sm:text-base">
              View your purchases and track order progress.
            </p>
          </div>

          <button
            onClick={() => loadOrders(true)}
            disabled={refreshing || loading}
            className="rounded-xl border border-[#D5E4DE] bg-white px-4 py-2.5 text-sm font-semibold text-[#2E7770] transition hover:bg-[#E7EDE9] disabled:opacity-60"
          >
            {refreshing ? "Refreshing..." : "↻ Refresh Orders"}
          </button>
        </div>

        {/* Loading state */}
        {loading && (
          <div className="rounded-2xl border border-[#E7EDE9] bg-white p-12 text-center shadow-sm">
            <div className="mx-auto mb-4 h-9 w-9 animate-spin rounded-full border-4 border-[#E7EDE9] border-t-[#2E7770]" />
            <p className="font-medium">Loading your orders...</p>
            <p className="mt-1 text-sm text-gray-500">
              Please wait while we retrieve your order history.
            </p>
          </div>
        )}

        {/* Error message */}
        {!loading && error && (
          <div className="mb-5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
            {error}
          </div>
        )}

        {/* Empty state */}
        {!loading && orders.length === 0 && (
          <div className="rounded-2xl border border-[#E7EDE9] bg-white px-5 py-12 text-center shadow-sm sm:px-10">
            <div className="mb-4 text-5xl">📦</div>
            <h2 className="text-2xl font-bold">No Orders Yet</h2>
            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-gray-500">
              Your purchases will appear here once you place an order.
            </p>
            <Link
              href="/products"
              className="mt-6 inline-flex rounded-xl bg-[#123C3A] px-6 py-3 font-semibold text-white transition hover:bg-[#2E7770]"
            >
              Explore Products
            </Link>
          </div>
        )}

        {/* Orders */}
        {!loading && orders.length > 0 && (
          <div className="space-y-5 sm:space-y-7">
            {orders.map((order, index) => {
              const orderId = getOrderId(order);
              const currentStatus = order.status || "Pending";
              const completed = progressMap[currentStatus] || 1;

              return (
                <article
                  key={`${order.orderDate}-${index}`}
                  className="overflow-hidden rounded-2xl border border-[#E7EDE9] bg-white shadow-sm"
                >
                  {/* Order information header */}
                  <div className="bg-[#EAF4F1] p-4 sm:p-6">
                    <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                      <div>
                        <p className="text-xs font-medium text-gray-500 sm:text-sm">
                          Order Reference
                        </p>
                        <p className="mt-1 break-all font-bold text-[#123C3A]">
                          {orderId}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-gray-500 sm:text-sm">
                          Order Date
                        </p>
                        <p className="mt-1 font-semibold text-gray-800">
                          {formatDate(order.orderDate)}
                        </p>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-gray-500 sm:text-sm">
                          Order Status
                        </p>
                        <span
                          className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${getStatusStyle(
                            currentStatus
                          )}`}
                        >
                          {currentStatus}
                        </span>
                      </div>

                      <div>
                        <p className="text-xs font-medium text-gray-500 sm:text-sm">
                          Total Amount
                        </p>
                        <p className="mt-1 text-lg font-bold text-[#123C3A]">
                          {formatPrice(order.total)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Tracking */}
                  <div className="p-4 sm:p-6">
                    {currentStatus === "Cancelled" ? (
                      <div className="rounded-xl border border-red-200 bg-red-50 p-4">
                        <p className="font-semibold text-red-700">
                          Order Cancelled
                        </p>
                        <p className="mt-1 text-sm text-red-600">
                          {getStatusMessage(currentStatus)}
                        </p>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-[#E7EDE9] bg-[#F8FBFA] p-4 sm:p-5">
                        <h3 className="mb-5 font-semibold">
                          Order Tracking
                        </h3>

                        <div className="grid grid-cols-4 gap-1 sm:gap-3">
                          {stages.map((stage, stageIndex) => {
                            const isCompleted = stageIndex < completed;

                            return (
                              <div
                                key={stage}
                                className="flex min-w-0 flex-col items-center text-center"
                              >
                                <div
                                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold sm:h-10 sm:w-10 sm:text-sm ${
                                    isCompleted
                                      ? "bg-[#2E7770] text-white"
                                      : "bg-gray-200 text-gray-500"
                                  }`}
                                >
                                  {isCompleted ? "✓" : stageIndex + 1}
                                </div>

                                <p
                                  className={`mt-2 text-[10px] font-medium leading-tight sm:text-xs ${
                                    isCompleted
                                      ? "text-[#123C3A]"
                                      : "text-gray-400"
                                  }`}
                                >
                                  {stage}
                                </p>
                              </div>
                            );
                          })}
                        </div>

                        <p className="mt-5 text-center text-xs leading-5 text-[#648581] sm:text-sm">
                          {getStatusMessage(currentStatus)}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Ordered products */}
                  <div className="px-4 pb-5 sm:px-6 sm:pb-6">
                    <h2 className="mb-4 text-lg font-semibold text-gray-800">
                      Ordered Products
                    </h2>

                    <div className="space-y-4">
                      {order.items.map((item, itemIndex) => (
                        <div
                          key={`${item._id}-${itemIndex}`}
                          className="flex items-start gap-3 border-b border-gray-100 pb-4 sm:items-center sm:gap-4"
                        >
                          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-xl bg-[#F5FAF9] p-2 sm:h-24 sm:w-24">
                            {item.image ? (
                              <img
                                src={item.image}
                                alt={item.name}
                                loading="lazy"
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <span className="text-3xl">🪑</span>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <h3 className="break-words font-semibold text-gray-800">
                              {item.name}
                            </h3>
                            <p className="mt-1 text-sm text-gray-500">
                              Quantity: {item.quantity}
                            </p>
                            <p className="mt-1 text-sm font-medium text-[#2E7770]">
                              {formatPrice(item.price)} each
                            </p>
                          </div>

                          <div className="shrink-0 text-right">
                            <p className="text-xs text-gray-500 sm:text-sm">
                              Item Total
                            </p>
                            <p className="mt-1 text-sm font-bold text-gray-800 sm:text-base">
                              {formatPrice(item.price * item.quantity)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Delivery address */}
                    <div className="mt-5 rounded-xl bg-[#F5FAF9] p-4 sm:p-5">
                      <h3 className="mb-2 font-semibold text-[#123C3A]">
                        📍 Delivery Address
                      </h3>
                      <p className="text-sm font-medium text-gray-700">
                        {order.customer?.name}
                      </p>
                      <p className="mt-1 break-words text-sm leading-6 text-gray-600">
                        {[
                          order.customer?.address,
                          order.customer?.city,
                          order.customer?.state,
                          order.customer?.pincode
                            ? `- ${order.customer.pincode}`
                            : "",
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                    </div>

                    {/* Price summary */}
                    <div className="mt-5 ml-auto w-full space-y-3 rounded-xl border border-[#E7EDE9] p-4 sm:max-w-sm">
                      <div className="flex justify-between gap-4 text-sm text-gray-600">
                        <span>Subtotal</span>
                        <span>{formatPrice(order.subtotal)}</span>
                      </div>

                      <div className="flex justify-between gap-4 text-sm text-gray-600">
                        <span>Shipping</span>
                        <span>
                          {order.shipping === 0
                            ? "FREE"
                            : formatPrice(order.shipping)}
                        </span>
                      </div>

                      <div className="flex justify-between gap-4 border-t border-[#E7EDE9] pt-3 text-lg font-bold text-[#123C3A]">
                        <span>Total</span>
                        <span>{formatPrice(order.total)}</span>
                      </div>
                    </div>

                    {/* Customer order actions and refund information */}
                    <div className="mt-6 rounded-xl border border-[#E7EDE9] bg-[#F8FBFA] p-4 sm:p-5">
                      <h3 className="font-semibold text-[#123C3A]">
                        Order Actions & Refund Details
                      </h3>

                      {!order.backendOrderId ? (
                        <p className="mt-2 text-sm text-gray-600">
                          Sign in to your customer account to manage this order.
                        </p>
                      ) : (
                        <>
                          {actionMessages[order.backendOrderId] && (
                            <p
                              role="status"
                              className="mt-3 rounded-lg bg-white p-3 text-sm text-[#2E7770]"
                            >
                              {actionMessages[order.backendOrderId]}
                            </p>
                          )}

                          {(currentStatus === "Pending" ||
                            currentStatus === "Confirmed") &&
                            !order.cancellation?.requested && (
                              <div className="mt-4">
                                <p className="text-sm font-semibold text-gray-800">
                                  Need to cancel this order?
                                </p>
                                <p className="mt-1 text-xs text-gray-500">
                                  Cancellation is available before packing.
                                </p>
                                <textarea
                                  value={actionReasons[order.backendOrderId] || ""}
                                  onChange={(event) =>
                                    setActionReasons((previous) => ({
                                      ...previous,
                                      [order.backendOrderId!]: event.target.value,
                                    }))
                                  }
                                  maxLength={500}
                                  rows={3}
                                  placeholder="Please tell us why you want to cancel..."
                                  className="mt-3 w-full rounded-xl border border-[#D5E4DE] bg-white p-3 text-sm outline-none focus:border-[#2E7770]"
                                />
                                <button
                                  type="button"
                                  onClick={() => submitOrderAction(order, "cancel")}
                                  disabled={!!actionLoading[order.backendOrderId]}
                                  className="mt-3 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                                >
                                  {actionLoading[order.backendOrderId]
                                    ? "Processing..."
                                    : "Cancel Order"}
                                </button>
                              </div>
                            )}

                          {order.cancellation?.requested && (
                            <div className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3">
                              <p className="font-semibold text-red-700">
                                Cancellation: {order.cancellation.status || "Requested"}
                              </p>
                              <p className="mt-1 text-sm text-gray-700">
                                Reason: {order.cancellation.reason || "Not provided"}
                              </p>
                              {order.cancellation.adminNote && (
                                <p className="mt-2 text-sm text-gray-600">
                                  Admin note: {order.cancellation.adminNote}
                                </p>
                              )}
                            </div>
                          )}

                          {currentStatus === "Delivered" &&
                            !order.returnRequest?.requested && (
                              <div className="mt-4">
                                <p className="text-sm font-semibold text-gray-800">
                                  Would you like to return this order?
                                </p>
                                <p className="mt-1 text-xs text-gray-500">
                                  You can submit a return request for a delivered order.
                                </p>
                                <textarea
                                  value={actionReasons[order.backendOrderId] || ""}
                                  onChange={(event) =>
                                    setActionReasons((previous) => ({
                                      ...previous,
                                      [order.backendOrderId!]: event.target.value,
                                    }))
                                  }
                                  maxLength={500}
                                  rows={3}
                                  placeholder="Please tell us why you want to return this order..."
                                  className="mt-3 w-full rounded-xl border border-[#D5E4DE] bg-white p-3 text-sm outline-none focus:border-[#2E7770]"
                                />
                                <button
                                  type="button"
                                  onClick={() => submitOrderAction(order, "return")}
                                  disabled={!!actionLoading[order.backendOrderId]}
                                  className="mt-3 rounded-xl bg-[#123C3A] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2E7770] disabled:opacity-60"
                                >
                                  {actionLoading[order.backendOrderId]
                                    ? "Submitting..."
                                    : "Request Return"}
                                </button>
                              </div>
                            )}

                          {order.returnRequest?.requested && (
                            <div className="mt-4 rounded-lg border border-[#D5E4DE] bg-white p-3">
                              <p className="font-semibold text-[#123C3A]">
                                Return Status: {order.returnRequest.status || "Requested"}
                              </p>
                              <p className="mt-1 text-sm text-gray-600">
                                Reason: {order.returnRequest.reason || "Not provided"}
                              </p>
                              {order.returnRequest.adminNote && (
                                <p className="mt-2 text-sm text-gray-600">
                                  Admin note: {order.returnRequest.adminNote}
                                </p>
                              )}
                            </div>
                          )}

                          {order.refund &&
                            order.refund.status &&
                            order.refund.status !== "Not Applicable" && (
                              <div className="mt-4 rounded-lg border border-[#D5E4DE] bg-white p-3">
                                <h4 className="font-semibold text-[#123C3A]">
                                  Refund Information
                                </h4>
                                <div className="mt-2 space-y-2 text-sm text-gray-600">
                                  <p>
                                    Refund Status:{" "}
                                    <span className="font-semibold text-[#2E7770]">
                                      {order.refund.status}
                                    </span>
                                  </p>
                                  <p>
                                    Refund Amount:{" "}
                                    <span className="font-semibold text-gray-800">
                                      {formatPrice(order.refund.amount ?? order.total)}
                                    </span>
                                  </p>
                                  {order.refund.transactionReference && (
                                    <p className="break-all">
                                      Transaction Reference:{" "}
                                      <span className="font-medium text-gray-800">
                                        {order.refund.transactionReference}
                                      </span>
                                    </p>
                                  )}
                                  {order.refund.completedAt && (
                                    <p>
                                      Completed On:{" "}
                                      {formatDate(order.refund.completedAt)}
                                    </p>
                                  )}
                                </div>
                              </div>
                            )}
                        </>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="border-t border-[#E7EDE9] bg-white px-4 py-7 text-center">
        <p className="font-semibold text-[#123C3A]">ErgoSpace</p>
        <p className="mt-1 text-xs text-gray-500">
          Work Better. Live Smarter.
        </p>
      </footer>
    </main>
  );
}
