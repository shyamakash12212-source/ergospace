"use client";

import { useEffect, useMemo, useState } from "react";

const API_BASE = "https://ergospace-backend.onrender.com";

const STATUSES = [
  "Pending",
  "Confirmed",
  "Shipped",
  "Delivered",
  "Cancelled",
] as const;

const TRACKING_STEPS = ["Pending", "Confirmed", "Shipped", "Delivered"];

interface OrderItem {
  name: string;
  price: number;
  quantity: number;
}

interface Order {
  _id: string;
  customer: {
    name: string;
    phone: string;
    address: string;
  };
  items: OrderItem[];
  totalAmount: number;
  status: string;
  createdAt: string;
}

const money = (amount: number) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

export default function AdminOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      window.location.href = "/admin/login?next=/admin/orders";
      return;
    }

    fetchOrders();
  }, []);

  async function fetchOrders() {
    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      window.location.href = "/admin/login?next=/admin/orders";
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE}/api/admin/orders`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("adminToken");
        window.location.href = "/admin/login?next=/admin/orders";
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to load orders.");
      }

      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function updateStatus(orderId: string, status: string) {
    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      window.location.href = "/admin/login?next=/admin/orders";
      return;
    }

    setUpdatingId(orderId);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_BASE}/api/admin/orders/${orderId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        }
      );

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("adminToken");
        window.location.href = "/admin/login?next=/admin/orders";
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to update order status.");
      }

      const updatedStatus = data.order?.status || status;

      setOrders((previous) =>
        previous.map((order) =>
          order._id === orderId
            ? { ...order, status: updatedStatus }
            : order
        )
      );

      setMessage(`Order status changed to ${updatedStatus}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Status update failed.");
    } finally {
      setUpdatingId(null);
    }
  }

  function logout() {
    sessionStorage.removeItem("adminToken");
    window.location.href = "/admin/login";
  }

  const totalRevenue = orders
    .filter((order) => order.status !== "Cancelled")
    .reduce((sum, order) => sum + Number(order.totalAmount || 0), 0);

  const pendingCount = orders.filter(
    (order) => order.status === "Pending"
  ).length;

  const deliveredCount = orders.filter(
    (order) => order.status === "Delivered"
  ).length;

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const matchesStatus = filter === "All" || order.status === filter;

      const matchesSearch =
        !query ||
        order._id.toLowerCase().includes(query) ||
        order.customer?.name?.toLowerCase().includes(query) ||
        order.customer?.phone?.includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [orders, search, filter]);

  function getStatusStyle(status: string) {
    switch (status) {
      case "Delivered":
        return "bg-green-100 text-green-800";
      case "Shipped":
        return "bg-blue-100 text-blue-800";
      case "Confirmed":
        return "bg-teal-100 text-teal-800";
      case "Cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-orange-100 text-orange-800";
    }
  }

  function renderTimeline(status: string) {
    if (status === "Cancelled") {
      return (
        <div className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-red-700">
          This order has been cancelled.
        </div>
      );
    }

    const currentIndex = TRACKING_STEPS.indexOf(status as (typeof TRACKING_STEPS)[number]);

    return (
      <div className="flex w-full items-start pt-2">
        {TRACKING_STEPS.map((step, index) => {
          const completed = currentIndex >= index;

          return (
            <div key={step} className="flex flex-1 flex-col items-center">
              <div className="flex w-full items-center">
                {index > 0 && (
                  <div
                    className={`h-1 flex-1 ${
                      currentIndex >= index ? "bg-[#2E7770]" : "bg-gray-200"
                    }`}
                  />
                )}

                <div
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    completed
                      ? "bg-[#2E7770] text-white"
                      : "bg-gray-200 text-gray-500"
                  }`}
                >
                  {completed ? "✓" : index + 1}
                </div>

                {index < TRACKING_STEPS.length - 1 && (
                  <div
                    className={`h-1 flex-1 ${
                      currentIndex > index ? "bg-[#2E7770]" : "bg-gray-200"
                    }`}
                  />
                )}
              </div>

              <span
                className={`mt-2 text-center text-[10px] font-medium sm:text-xs ${
                  completed ? "text-[#123C3A]" : "text-gray-400"
                }`}
              >
                {step}
              </span>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5FAF9] px-3 py-5 sm:px-5 md:px-8 md:py-8">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <a
              href="/admin/dashboard"
              className="mb-2 inline-block text-sm font-medium text-[#2E7770] hover:underline"
            >
              ← Back to Products Dashboard
            </a>

            <h1 className="text-2xl font-bold text-[#123C3A] sm:text-3xl">
              Order Management
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              Manage orders, customers and delivery progress.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={fetchOrders}
              disabled={loading}
              className="rounded-xl border border-[#D5E5DF] bg-white px-4 py-2.5 text-sm font-semibold text-[#123C3A] transition hover:bg-[#EDF5F2] disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "↻ Refresh"}
            </button>

            <button
              onClick={logout}
              className="rounded-xl bg-[#123C3A] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#205B55]"
            >
              Logout
            </button>
          </div>
        </header>

        {/* Statistics */}
        <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#E7EDE9] bg-white p-4 shadow-sm sm:p-5">
            <p className="text-xs font-medium text-gray-500 sm:text-sm">
              Total Orders
            </p>
            <p className="mt-2 text-2xl font-bold text-[#123C3A] sm:text-3xl">
              {orders.length}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E7EDE9] bg-white p-4 shadow-sm sm:p-5">
            <p className="text-xs font-medium text-gray-500 sm:text-sm">
              Pending
            </p>
            <p className="mt-2 text-2xl font-bold text-orange-600 sm:text-3xl">
              {pendingCount}
            </p>
          </div>

          <div className="rounded-2xl border border-[#E7EDE9] bg-white p-4 shadow-sm sm:p-5">
            <p className="text-xs font-medium text-gray-500 sm:text-sm">
              Delivered
            </p>
            <p className="mt-2 text-2xl font-bold text-green-600 sm:text-3xl">
              {deliveredCount}
            </p>
          </div>

          <div className="col-span-2 rounded-2xl border border-[#E7EDE9] bg-white p-4 shadow-sm sm:p-5 lg:col-span-1">
            <p className="text-xs font-medium text-gray-500 sm:text-sm">
              Order Value
            </p>
            <p className="mt-2 text-xl font-bold text-[#2E7770] sm:text-2xl">
              {money(totalRevenue)}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Cancelled orders excluded
            </p>
          </div>
        </section>

        {/* Feedback */}
        {message && (
          <div className="mb-4 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-800">
            ✓ {message}
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Orders panel */}
        <section className="rounded-2xl border border-[#E7EDE9] bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-[#123C3A] sm:text-xl">
              Customer Orders
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Search orders and update delivery status.
            </p>
          </div>

          {/* Search and filter */}
          <div className="mb-6 flex flex-col gap-3 sm:flex-row">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ID, customer or phone..."
              className="min-w-0 flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none transition focus:border-[#2E7770] focus:ring-2 focus:ring-[#2E7770]/10"
            />

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none focus:border-[#2E7770]"
            >
              <option value="All">All Statuses</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="py-12 text-center text-gray-500">
              Loading orders...
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="rounded-xl bg-[#F5FAF9] py-12 text-center">
              <p className="text-lg font-semibold text-[#123C3A]">
                No orders found
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Try changing your search or status filter.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => (
                <article
                  key={order._id}
                  className="overflow-hidden rounded-2xl border border-[#E7EDE9]"
                >
                  {/* Order header */}
                  <div className="flex flex-col gap-3 bg-[#F8FBFA] p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-xs font-medium text-gray-500">
                        ORDER REFERENCE
                      </p>
                      <h3 className="mt-1 break-all font-bold text-[#123C3A]">
                        #{order._id.slice(-8).toUpperCase()}
                      </h3>
                      <p className="mt-1 text-xs text-gray-500">
                        {new Date(order.createdAt).toLocaleString("en-IN")}
                      </p>
                    </div>

                    <span
                      className={`w-fit rounded-full px-3 py-1.5 text-xs font-semibold ${getStatusStyle(
                        order.status
                      )}`}
                    >
                      {order.status}
                    </span>
                  </div>

                  <div className="p-4 sm:p-5">
                    {/* Customer information */}
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="rounded-xl bg-gray-50 p-3">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Customer Details
                        </p>
                        <p className="font-semibold text-gray-900">
                          {order.customer?.name || "Customer"}
                        </p>
                        <p className="mt-1 text-sm text-gray-600">
                          {order.customer?.phone || "No phone number"}
                        </p>
                      </div>

                      <div className="rounded-xl bg-gray-50 p-3">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Delivery Address
                        </p>
                        <p className="text-sm leading-relaxed text-gray-700">
                          {order.customer?.address || "No address available"}
                        </p>
                      </div>
                    </div>

                    {/* Items */}
                    <div className="my-4">
                      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Ordered Items
                      </p>

                      <div className="space-y-2">
                        {order.items?.map((item, index) => (
                          <div
                            key={`${order._id}-${index}`}
                            className="flex flex-col justify-between gap-1 rounded-lg border border-gray-100 p-3 sm:flex-row sm:items-center"
                          >
                            <p className="text-sm font-medium text-gray-800">
                              {item.name}
                            </p>

                            <p className="text-xs text-gray-500 sm:text-sm">
                              {money(item.price)} × {item.quantity}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Total */}
                    <div className="flex items-center justify-between border-t border-gray-100 py-3">
                      <span className="text-sm font-medium text-gray-600">
                        Order Total
                      </span>
                      <span className="text-xl font-bold text-[#123C3A]">
                        {money(order.totalAmount)}
                      </span>
                    </div>

                    {/* Timeline */}
                    <div className="my-4 rounded-xl border border-[#E7EDE9] p-3 sm:p-4">
                      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500">
                        Delivery Progress
                      </p>
                      {renderTimeline(order.status)}
                    </div>

                    {/* Status controls */}
                    <div className="flex flex-col gap-2 border-t border-gray-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                      <label
                        htmlFor={`status-${order._id}`}
                        className="text-sm font-semibold text-gray-700"
                      >
                        Update Order Status
                      </label>

                      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                        <select
                          id={`status-${order._id}`}
                          value={order.status}
                          onChange={(e) =>
                            updateStatus(order._id, e.target.value)
                          }
                          disabled={updatingId === order._id}
                          className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-medium text-gray-800 outline-none focus:border-[#2E7770] disabled:opacity-50 sm:w-auto"
                        >
                          {STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>

                        {updatingId === order._id && (
                          <span className="text-xs text-gray-500">
                            Updating...
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {!loading && filteredOrders.length > 0 && (
            <p className="mt-5 text-center text-xs text-gray-400">
              Showing {filteredOrders.length} of {orders.length} orders
            </p>
          )}
        </section>

        <footer className="mt-6 text-center text-xs text-gray-400">
          ErgoSpace Admin · Work Better. Live Smarter.
        </footer>
      </div>
    </main>
  );
}
