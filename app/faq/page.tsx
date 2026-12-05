"use client";

import { useState } from "react";
import Link from "next/link";

const faqs = [
  {
    category: "Orders",
    questions: [
      {
        q: "How can I place an order?",
        a: "Browse our products, add your preferred items to the cart, and continue to checkout. Sign in to your customer account to complete your order.",
      },
      {
        q: "How can I track my order?",
        a: "Sign in to your account and visit My Orders to view your order status and available tracking information.",
      },
      {
        q: "Can I cancel my order?",
        a: "Cancellation is currently available for Pending and Confirmed orders through My Orders. Once an order is Packed or Shipped, the cancellation option is unavailable.",
      },
    ],
  },
  {
    category: "Returns & Refunds",
    questions: [
      {
        q: "Can I request a return?",
        a: "You can submit a return request for an order marked Delivered through the My Orders page. Your request will be reviewed by our team.",
      },
      {
        q: "How can I check my refund status?",
        a: "Sign in and visit My Orders. Available refund status and transaction details will be displayed with the relevant order.",
      },
      {
        q: "When will my refund be completed?",
        a: "Refund timelines depend on the review and payment process. The displayed refund status will be updated by our team.",
      },
    ],
  },
  {
    category: "Products & Payments",
    questions: [
      {
        q: "Are your products designed for ergonomic comfort?",
        a: "ErgoSpace offers workspace accessories intended to support a more comfortable and organized working environment. Individual comfort and results may vary.",
      },
      {
        q: "How do I compare products?",
        a: "Visit the Compare page to review available product information and make an informed choice.",
      },
      {
        q: "How can I contact ErgoSpace?",
        a: "Visit our Contact Us page for support with orders, products, returns, or other questions.",
      },
    ],
  },
];

export default function FAQPage() {
  const [activeQuestion, setActiveQuestion] = useState<string | null>(null);

  return (
    <main className="min-h-screen bg-[#F5FAF9] text-[#123C3A]">
      <header className="border-b border-[#E7EDE9] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
          <Link href="/" className="text-2xl font-bold">
            ErgoSpace<span className="text-[#D99A55]">.</span>
          </Link>
          <Link href="/" className="text-sm font-semibold transition hover:text-[#D99A55]">
            ← Back to Home
          </Link>
        </div>
      </header>

      <section className="mx-auto max-w-4xl px-5 py-14 sm:py-20">
        <div className="text-center">
          <p className="text-sm font-bold uppercase tracking-[0.2em] text-[#2E7770]">
            Help Centre
          </p>
          <h1 className="mt-3 text-4xl font-bold sm:text-5xl">
            Frequently Asked Questions
          </h1>
          <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-gray-600 sm:text-base">
            Find answers to common questions about orders, products, returns,
            refunds, and your ErgoSpace shopping experience.
          </p>
        </div>

        <div className="mt-12 space-y-9">
          {faqs.map((group) => (
            <section key={group.category}>
              <h2 className="mb-4 text-xl font-bold">{group.category}</h2>
              <div className="space-y-3">
                {group.questions.map((item) => {
                  const key = `${group.category}-${item.q}`;
                  const isOpen = activeQuestion === key;

                  return (
                    <div
                      key={key}
                      className="overflow-hidden rounded-xl border border-[#E7EDE9] bg-white shadow-sm"
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setActiveQuestion(isOpen ? null : key)
                        }
                        aria-expanded={isOpen}
                        className="flex w-full items-center justify-between gap-4 px-5 py-5 text-left font-semibold transition hover:text-[#2E7770]"
                      >
                        <span>{item.q}</span>
                        <span className="text-xl text-[#2E7770]">
                          {isOpen ? "−" : "+"}
                        </span>
                      </button>

                      {isOpen && (
                        <div className="border-t border-[#E7EDE9] px-5 py-4 text-sm leading-7 text-gray-600">
                          {item.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        <div className="mt-14 rounded-2xl bg-[#123C3A] px-6 py-9 text-center text-white sm:px-10">
          <h2 className="text-2xl font-bold">Still have questions?</h2>
          <p className="mt-3 text-sm leading-6 text-teal-100">
            Our Contact Us page will help you reach the ErgoSpace support team.
          </p>
          <Link
            href="/contact"
            className="mt-6 inline-flex rounded-lg bg-[#D99A55] px-6 py-3 text-sm font-bold text-[#123C3A] transition hover:bg-white"
          >
            Contact Us
          </Link>
        </div>
      </section>

      <footer className="bg-[#123C3A] px-5 py-6 text-center text-xs text-teal-100">
        © 2026 ErgoSpace. All rights reserved.
      </footer>
    </main>
  );
}
