"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";

const API_BASE = "https://ergospace-backend.onrender.com";

export default function ContactPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    subject: "",
    message: "",
  });
  const [loading, setLoading] = useState(false);
  const [feedback, setFeedback] = useState("");

  function updateField(
    field: keyof typeof form,
    value: string
  ) {
    setForm((previous) => ({ ...previous, [field]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback("");
    setLoading(true);

    try {
      const response = await fetch(`${API_BASE}/api/contact`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to submit your enquiry.");
      }

      setFeedback(data.message || "Your enquiry has been submitted successfully.");
      setForm({
        name: "",
        email: "",
        phone: "",
        subject: "",
        message: "",
      });
    } catch (error) {
      setFeedback(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-[#dce5e1] bg-white px-4 py-3 text-sm text-[#173b3a] outline-none transition focus:border-[#2e7770] focus:ring-2 focus:ring-[#2e7770]/10";

  return (
    <main className="min-h-screen bg-[#f5faf9] px-4 py-12 text-[#173b3a] sm:px-6">
      <div className="mx-auto max-w-6xl">
        <Link
          href="/"
          className="mb-8 inline-flex text-sm font-semibold text-[#2e7770] hover:underline"
        >
          ← Back to Home
        </Link>

        <section className="mb-10 text-center">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-[#2e7770]">
            Customer Support
          </p>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Contact Us
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-gray-600 sm:text-base">
            Have a question about an order, product, or your ErgoSpace
            experience? Send us a message and our team will review your enquiry.
          </p>
        </section>

        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr]">
          <aside className="rounded-3xl bg-[#123c3a] p-7 text-white sm:p-9">
            <h2 className="text-2xl font-semibold">We are here to help.</h2>
            <p className="mt-4 text-sm leading-7 text-white/75">
              Use the form to contact our support team. Please include your
              order details in your message when asking about an existing order.
            </p>

            <div className="mt-9 space-y-6">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#d99a55]">
                  Order support
                </p>
                <p className="mt-2 text-sm text-white/85">
                  Questions about orders and delivery.
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#d99a55]">
                  Product assistance
                </p>
                <p className="mt-2 text-sm text-white/85">
                  Help with product details and selection.
                </p>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#d99a55]">
                  Returns and refunds
                </p>
                <p className="mt-2 text-sm text-white/85">
                  Enquiries about return requests and refund updates.
                </p>
              </div>
            </div>

            <div className="mt-10 border-t border-white/15 pt-6">
              <Link
                href="/faq"
                className="text-sm font-semibold text-[#f0b875] hover:underline"
              >
                Visit Frequently Asked Questions →
              </Link>
            </div>
          </aside>

          <section className="rounded-3xl border border-[#e7ede9] bg-white p-6 shadow-sm sm:p-9">
            <h2 className="text-xl font-bold">Send us a message</h2>
            <p className="mt-2 text-sm text-gray-500">
              Fields marked with * are required.
            </p>

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  Full Name *
                  <input
                    className={`${inputClass} mt-2`}
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                    placeholder="Enter your name"
                    minLength={2}
                    maxLength={80}
                    required
                  />
                </label>

                <label className="block text-sm font-semibold">
                  Email Address *
                  <input
                    type="email"
                    className={`${inputClass} mt-2`}
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    placeholder="you@example.com"
                    maxLength={254}
                    required
                  />
                </label>
              </div>

              <label className="block text-sm font-semibold">
                Phone Number
                <input
                  type="tel"
                  className={`${inputClass} mt-2`}
                  value={form.phone}
                  onChange={(e) =>
                    updateField("phone", e.target.value.replace(/\D/g, "").slice(0, 10))
                  }
                  placeholder="10-digit mobile number"
                  maxLength={10}
                  inputMode="numeric"
                />
              </label>

              <label className="block text-sm font-semibold">
                Subject *
                <input
                  className={`${inputClass} mt-2`}
                  value={form.subject}
                  onChange={(e) => updateField("subject", e.target.value)}
                  placeholder="How can we help?"
                  minLength={3}
                  maxLength={120}
                  required
                />
              </label>

              <label className="block text-sm font-semibold">
                Your Message *
                <textarea
                  className={`${inputClass} mt-2 min-h-36 resize-y`}
                  value={form.message}
                  onChange={(e) => updateField("message", e.target.value)}
                  placeholder="Write your enquiry here..."
                  minLength={10}
                  maxLength={2000}
                  required
                />
                <span className="mt-1 block text-right text-xs font-normal text-gray-400">
                  {form.message.length}/2000
                </span>
              </label>

              {feedback && (
                <p
                  role="status"
                  aria-live="polite"
                  className="rounded-xl bg-[#f5faf9] px-4 py-3 text-sm text-[#173b3a]"
                >
                  {feedback}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-xl bg-[#123c3a] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#2e7770] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
              >
                {loading ? "Submitting..." : "Submit Enquiry"}
              </button>
            </form>
          </section>
        </div>
      </div>
    </main>
  );
}
