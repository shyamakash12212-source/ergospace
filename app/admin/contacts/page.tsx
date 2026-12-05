
"use client";

import { useEffect, useMemo, useState } from "react";

const API_BASE = "https://ergospace-backend.onrender.com";

const STATUSES = ["New", "In Progress", "Resolved"] as const;
type EnquiryStatus = (typeof STATUSES)[number];

interface Enquiry {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  status: EnquiryStatus;
  adminNote?: string;
  adminReply?: string;
  createdAt: string;
}

interface EnquiryEdit {
  status: EnquiryStatus;
  adminNote: string;
  adminReply: string;
}

const statusStyle: Record<string, string> = {
  New: "bg-orange-100 text-orange-800",
  "In Progress": "bg-blue-100 text-blue-800",
  Resolved: "bg-green-100 text-green-800",
};

export default function AdminContacts() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [edits, setEdits] = useState<Record<string, EnquiryEdit>>({});

  useEffect(() => {
    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      window.location.href = "/admin/login?next=/admin/contacts";
      return;
    }

    fetchEnquiries();
  }, []);

  async function fetchEnquiries() {
    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      window.location.href = "/admin/login?next=/admin/contacts";
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API_BASE}/api/admin/contacts`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("adminToken");
        window.location.href = "/admin/login?next=/admin/contacts";
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to load enquiries.");
      }

      const records: Enquiry[] = Array.isArray(data.enquiries)
        ? data.enquiries
        : [];

      setEnquiries(records);

      const initialEdits: Record<string, EnquiryEdit> = {};

      records.forEach((item) => {
        initialEdits[item._id] = {
          status: item.status,
          adminNote: item.adminNote || "",
          adminReply: item.adminReply || "",
        };
      });

      setEdits(initialEdits);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  }

  async function saveEnquiry(enquiry: Enquiry) {
    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      window.location.href = "/admin/login?next=/admin/contacts";
      return;
    }

    const edit = edits[enquiry._id];

    if (!edit) return;

    setUpdatingId(enquiry._id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `${API_BASE}/api/admin/contacts/${enquiry._id}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            status: edit.status,
            adminNote: edit.adminNote,
            adminReply: edit.adminReply,
          }),
        }
      );

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        sessionStorage.removeItem("adminToken");
        window.location.href = "/admin/login?next=/admin/contacts";
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Unable to update enquiry.");
      }

      const updated = data.enquiry || data.contact;

      setEnquiries((previous) =>
        previous.map((item) =>
          item._id === enquiry._id
            ? {
                ...item,
                ...(updated || {}),
                status: edit.status,
                adminNote: edit.adminNote,
                adminReply: edit.adminReply,
              }
            : item
        )
      );

      setMessage("Enquiry updated successfully.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update enquiry."
      );
    } finally {
      setUpdatingId(null);
    }
  }

  function logout() {
    sessionStorage.removeItem("adminToken");
    window.location.href = "/admin/login";
  }

  const newCount = enquiries.filter((item) => item.status === "New").length;

  const progressCount = enquiries.filter(
    (item) => item.status === "In Progress"
  ).length;

  const resolvedCount = enquiries.filter(
    (item) => item.status === "Resolved"
  ).length;

  const filteredEnquiries = useMemo(() => {
    const query = search.trim().toLowerCase();

    return enquiries.filter((item) => {
      const matchesStatus =
        filter === "All" || item.status === filter;

      const matchesSearch =
        !query ||
        item.name?.toLowerCase().includes(query) ||
        item.email?.toLowerCase().includes(query) ||
        item.subject?.toLowerCase().includes(query) ||
        item.message?.toLowerCase().includes(query);

      return matchesStatus && matchesSearch;
    });
  }, [enquiries, search, filter]);

  return (
    <main className="min-h-screen bg-[#F5FAF9] px-3 py-5 sm:px-5 md:px-8 md:py-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <a
              href="/admin/dashboard"
              className="mb-2 inline-block text-sm font-medium text-[#2E7770] hover:underline"
            >
              ← Back to Products Dashboard
            </a>

            <h1 className="text-2xl font-bold text-[#123C3A] sm:text-3xl">
              Contact Enquiries
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              View customer messages and manage enquiry responses.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              onClick={fetchEnquiries}
              disabled={loading}
              className="rounded-xl border border-[#D5E5DF] bg-white px-4 py-2.5 text-sm font-semibold text-[#123C3A] hover:bg-[#EDF5F2] disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "↻ Refresh"}
            </button>

            <button
              onClick={logout}
              className="rounded-xl bg-[#123C3A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#205B55]"
            >
              Logout
            </button>
          </div>
        </header>

        <section className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            {
              label: "Total Enquiries",
              value: enquiries.length,
              color: "text-[#123C3A]",
            },
            {
              label: "New",
              value: newCount,
              color: "text-orange-600",
            },
            {
              label: "In Progress",
              value: progressCount,
              color: "text-blue-600",
            },
            {
              label: "Resolved",
              value: resolvedCount,
              color: "text-green-600",
            },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-[#E7EDE9] bg-white p-4 shadow-sm sm:p-5"
            >
              <p className="text-xs font-medium text-gray-500 sm:text-sm">
                {card.label}
              </p>
              <p
                className={`mt-2 text-2xl font-bold sm:text-3xl ${card.color}`}
              >
                {card.value}
              </p>
            </div>
          ))}
        </section>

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

        <section className="rounded-2xl border border-[#E7EDE9] bg-white p-4 shadow-sm sm:p-6">
          <div className="mb-5">
            <h2 className="text-lg font-bold text-[#123C3A] sm:text-xl">
              Customer Messages
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Review customer enquiries and update their status.
            </p>
          </div>

          <div className="mb-6 flex flex-col gap-3 sm:flex-row">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, subject or message..."
              className="min-w-0 flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-[#2E7770] focus:ring-2 focus:ring-[#2E7770]/10"
            />

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 outline-none focus:border-[#2E7770]"
            >
              <option value="All">All Enquiries</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="py-12 text-center text-gray-500">
              Loading enquiries...
            </div>
          ) : filteredEnquiries.length === 0 ? (
            <div className="rounded-xl bg-[#F5FAF9] py-12 text-center">
              <p className="text-lg font-semibold text-[#123C3A]">
                No enquiries found
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Customer messages will appear here when submitted.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredEnquiries.map((item) => {
                const edit = edits[item._id] || {
                  status: item.status,
                  adminNote: item.adminNote || "",
                  adminReply: item.adminReply || "",
                };

                return (
                  <article
                    key={item._id}
                    className="overflow-hidden rounded-2xl border border-[#E7EDE9]"
                  >
                    <div className="flex flex-col gap-3 bg-[#F8FBFA] p-4 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="text-xs font-medium text-gray-500">
                          ENQUIRY REFERENCE
                        </p>
                        <h3 className="mt-1 break-all font-bold text-[#123C3A]">
                          #{item._id.slice(-8).toUpperCase()}
                        </h3>
                        <p className="mt-1 text-xs text-gray-500">
                          {new Date(item.createdAt).toLocaleString("en-IN")}
                        </p>
                      </div>

                      <span
                        className={`w-fit rounded-full px-3 py-1.5 text-xs font-semibold ${
                          statusStyle[item.status] || statusStyle.New
                        }`}
                      >
                        {item.status}
                      </span>
                    </div>

                    <div className="space-y-4 p-4 sm:p-5">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div className="rounded-xl bg-gray-50 p-3">
                          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                            Customer Details
                          </p>
                          <p className="font-semibold text-gray-900">
                            {item.name}
                          </p>
                          <p className="mt-1 break-all text-sm text-gray-600">
                            {item.email}
                          </p>
                          <p className="mt-1 text-sm text-gray-600">
                            {item.phone || "No phone number provided"}
                          </p>
                        </div>

                        <div className="rounded-xl bg-gray-50 p-3">
                          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                            Subject
                          </p>
                          <p className="font-semibold text-gray-900">
                            {item.subject}
                          </p>
                        </div>
                      </div>

                      <div className="rounded-xl border border-[#E7EDE9] p-4">
                        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">
                          Customer Message
                        </p>
                        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-gray-700">
                          {item.message}
                        </p>
                      </div>

                      <div className="space-y-3 border-t border-gray-100 pt-4">
                        <div>
                          <label
                            htmlFor={`status-${item._id}`}
                            className="mb-2 block text-sm font-semibold text-gray-700"
                          >
                            Update Enquiry Status
                          </label>

                          <select
                            id={`status-${item._id}`}
                            value={edit.status}
                            onChange={(e) =>
                              setEdits((previous) => ({
                                ...previous,
                                [item._id]: {
                                  ...edit,
                                  status: e.target.value as EnquiryStatus,
                                },
                              }))
                            }
                            className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#2E7770] sm:w-auto"
                          >
                            {STATUSES.map((status) => (
                              <option key={status} value={status}>
                                {status}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div>
                          <label
                            htmlFor={`note-${item._id}`}
                            className="mb-2 block text-sm font-semibold text-gray-700"
                          >
                            Internal Admin Note
                          </label>

                          <textarea
                            id={`note-${item._id}`}
                            value={edit.adminNote}
                            onChange={(e) =>
                              setEdits((previous) => ({
                                ...previous,
                                [item._id]: {
                                  ...edit,
                                  adminNote: e.target.value,
                                },
                              }))
                            }
                            maxLength={1000}
                            rows={3}
                            placeholder="Add an internal note about this enquiry..."
                            className="w-full rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-[#2E7770]"
                          />

                          <p className="mt-1 text-right text-xs text-gray-400">
                            {edit.adminNote.length}/1000 characters
                          </p>
                        </div>

                        <div>
                          <label
                            htmlFor={`reply-${item._id}`}
                            className="mb-2 block text-sm font-semibold text-gray-700"
                          >
                            Customer Reply (Draft)
                          </label>

                          <textarea
                            id={`reply-${item._id}`}
                            value={edit.adminReply}
                            onChange={(e) =>
                              setEdits((previous) => ({
                                ...previous,
                                [item._id]: {
                                  ...edit,
                                  adminReply: e.target.value,
                                },
                              }))
                            }
                            maxLength={2000}
                            rows={4}
                            placeholder="Write a reply for the customer..."
                            className="w-full rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-[#2E7770]"
                          />

                          <p className="mt-1 text-right text-xs text-gray-400">
                            {edit.adminReply.length}/2000 characters · Draft only; email sending is not configured.
                          </p>
                        </div>

                        <button
                          onClick={() => saveEnquiry(item)}
                          disabled={updatingId === item._id}
                          className="w-full rounded-xl bg-[#123C3A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#205B55] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                        >
                          {updatingId === item._id
                            ? "Saving..."
                            : "Save Changes"}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {!loading && filteredEnquiries.length > 0 && (
            <p className="mt-5 text-center text-xs text-gray-400">
              Showing {filteredEnquiries.length} of {enquiries.length} enquiries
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
