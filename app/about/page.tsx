
"use client";

import Link from "next/link";
import { useState } from "react";

const categories = [
  {
    icon: "💻",
    name: "Laptop Stands",
    desc: "Support a more comfortable screen position.",
  },
  {
    icon: "🪑",
    name: "Ergonomic Chairs",
    desc: "Seating designed with comfort and support in mind.",
  },
  {
    icon: "🖥️",
    name: "Desk Accessories",
    desc: "Keep your workspace organized and functional.",
  },
  {
    icon: "🖱️",
    name: "Mouse & Wrist Support",
    desc: "Everyday accessories for your desk setup.",
  },
];

const values = [
  {
    icon: "🌿",
    title: "Comfort Focused",
    desc: "Products selected with workspace comfort in mind.",
  },
  {
    icon: "✨",
    title: "Thoughtfully Selected",
    desc: "Useful essentials for everyday desk setups.",
  },
  {
    icon: "🔎",
    title: "Simple Shopping",
    desc: "Explore products, compare options and shop easily.",
  },
];

export default function AboutPage() {
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinks = [
    ["Home", "/"],
    ["Products", "/products"],
    ["Compare", "/compare"],
    ["My Orders", "/my-orders"],
    ["About", "/about"],
    ["Login", "/login"],
    ["Sign Up", "/signup"],
  ];

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#F5FAF9] text-[#123C3A]">
      {/* HEADER */}
      <header className="sticky top-0 z-50 border-b border-[#E7EDE9] bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 md:px-10">
          <Link href="/" className="text-xl font-bold tracking-tight sm:text-2xl">
            ErgoSpace<span className="text-[#D99A55]">.</span>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-6 text-sm font-medium md:flex">
            <Link href="/" className="transition hover:text-[#D99A55]">
              Home
            </Link>
            <Link href="/products" className="transition hover:text-[#D99A55]">
              Products
            </Link>
            <Link href="/compare" className="transition hover:text-[#D99A55]">
              Compare
            </Link>
            <Link href="/my-orders" className="transition hover:text-[#D99A55]">
              My Orders
            </Link>
            <Link href="/about" className="font-semibold text-[#2E7770]">
              About
            </Link>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              href="/cart"
              className="whitespace-nowrap text-sm font-semibold transition hover:text-[#D99A55]"
            >
              🛒 Cart
            </Link>

            <Link
              href="/login"
              className="hidden rounded-full border border-[#123C3A] px-4 py-2 text-sm font-semibold transition hover:bg-[#123C3A] hover:text-white sm:inline-flex"
            >
              Login
            </Link>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E7EDE9] text-xl md:hidden"
            >
              {menuOpen ? "✕" : "☰"}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {menuOpen && (
          <nav className="border-t border-[#E7EDE9] bg-white px-4 py-3 md:hidden">
            <div className="mx-auto flex max-w-7xl flex-col gap-1">
              {navLinks.map(([label, href]) => (
                <Link
                  key={label}
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  className={`rounded-xl px-4 py-3 text-sm font-medium transition hover:bg-[#F5FAF9] hover:text-[#2E7770] ${
                    href === "/about" ? "bg-[#F5FAF9] text-[#2E7770]" : ""
                  }`}
                >
                  {label}
                </Link>
              ))}
            </div>
          </nav>
        )}
      </header>

      {/* HERO */}
      <section className="px-4 py-14 text-center sm:px-6 sm:py-20 md:px-10 md:py-24">
        <div className="mx-auto max-w-5xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#2E7770] sm:text-sm">
            About ErgoSpace
          </p>

          <h1 className="mx-auto mt-5 text-4xl font-bold leading-tight tracking-tight sm:text-5xl md:text-6xl">
            Better comfort.
            <br />
            Better workspace.
            <br />
            <span className="text-[#2E7770]">Better workdays.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-sm leading-7 text-gray-600 sm:text-base sm:leading-8">
            We believe your workspace should support the way you work.
            ErgoSpace brings thoughtful ergonomic products together to help
            you create a comfortable and productive workspace.
          </p>

          <Link
            href="/products"
            className="mt-8 inline-flex rounded-full bg-[#123C3A] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#2E7770] sm:px-8 sm:text-base"
          >
            Explore Products →
          </Link>

          <div className="mx-auto mt-10 grid max-w-2xl grid-cols-3 gap-3 sm:gap-5">
            {[
              ["🪑", "Comfort"],
              ["💻", "Productivity"],
              ["🌿", "Better workspace"],
            ].map(([icon, label]) => (
              <div
                key={label}
                className="rounded-2xl border border-[#E7EDE9] bg-white p-3 shadow-sm sm:p-5"
              >
                <div className="text-2xl sm:text-3xl">{icon}</div>
                <p className="mt-2 text-xs font-semibold sm:text-sm">{label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* STORY AND MISSION */}
      <section className="px-4 py-12 sm:px-6 sm:py-16 md:px-10">
        <div className="mx-auto grid max-w-6xl gap-5 md:grid-cols-2 md:gap-8">
          <div className="rounded-3xl bg-[#E7EDE9] p-6 sm:p-9 md:p-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#2E7770] sm:text-sm">
              Our Story
            </p>
            <h2 className="mt-4 text-2xl font-bold sm:text-3xl">
              Small changes make a big difference.
            </h2>
            <p className="mt-5 text-sm leading-7 text-gray-600 sm:text-base sm:leading-8">
              Hours at a desk can make workspace comfort an important part
              of everyday life. We created ErgoSpace to make ergonomic
              essentials easier to discover, understand and choose.
            </p>
          </div>

          <div className="rounded-3xl border border-[#E7EDE9] bg-white p-6 sm:p-9 md:p-10">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#D99A55] sm:text-sm">
              Our Mission
            </p>
            <h2 className="mt-4 text-2xl font-bold sm:text-3xl">
              Comfort made easier to discover.
            </h2>
            <p className="mt-5 text-sm leading-7 text-gray-600 sm:text-base sm:leading-8">
              Our mission is to make workspace comfort accessible through
              thoughtfully selected desk accessories and ergonomic products.
              We want to help people build workspaces that feel more
              comfortable, organized and supportive.
            </p>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      <section className="bg-white px-4 py-12 sm:px-6 sm:py-16 md:px-10">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#2E7770] sm:text-sm">
              What We Offer
            </p>
            <h2 className="mt-3 text-2xl font-bold sm:text-3xl md:text-4xl">
              Essentials for your workspace
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-gray-500 sm:text-base sm:leading-7">
              Explore everyday products designed to help you organize and
              improve your workspace.
            </p>
          </div>

          <div className="mt-8 grid grid-cols-2 gap-3 sm:mt-10 sm:gap-5 lg:grid-cols-4">
            {categories.map((item) => (
              <Link
                key={item.name}
                href="/products"
                className="group rounded-2xl border border-[#E7EDE9] bg-[#F5FAF9] p-4 transition hover:-translate-y-1 hover:shadow-md sm:p-6"
              >
                <div className="text-3xl transition group-hover:scale-110 sm:text-4xl">
                  {item.icon}
                </div>
                <h3 className="mt-3 text-sm font-bold sm:mt-4 sm:text-base">
                  {item.name}
                </h3>
                <p className="mt-2 text-xs leading-5 text-gray-600 sm:text-sm sm:leading-6">
                  {item.desc}
                </p>
                <span className="mt-4 inline-block text-xs font-semibold text-[#2E7770] sm:text-sm">
                  Explore collection →
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* VALUES */}
      <section className="px-4 py-12 sm:px-6 sm:py-16 md:px-10">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#D99A55] sm:text-sm">
              Our Values
            </p>
            <h2 className="mt-3 text-2xl font-bold sm:text-3xl md:text-4xl">
              Why ErgoSpace?
            </h2>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 md:mt-10 md:grid-cols-3">
            {values.map((item) => (
              <div
                key={item.title}
                className="rounded-2xl border border-[#E7EDE9] bg-white p-6 text-center shadow-sm"
              >
                <div className="text-3xl">{item.icon}</div>
                <h3 className="mt-3 text-base font-bold sm:text-lg">
                  {item.title}
                </h3>
                <p className="mt-3 text-sm leading-6 text-gray-600">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="px-4 pb-14 sm:px-6 sm:pb-20 md:px-10">
        <div className="mx-auto max-w-6xl rounded-3xl bg-[#123C3A] px-6 py-10 text-center text-white sm:px-8 sm:py-14 md:px-16">
          <h2 className="text-2xl font-bold sm:text-3xl md:text-4xl">
            Build your better workspace.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-white/80 sm:text-base sm:leading-7">
            Discover ergonomic essentials designed to make your everyday
            workspace more comfortable.
          </p>
          <Link
            href="/products"
            className="mt-7 inline-flex rounded-full bg-[#D99A55] px-7 py-3.5 text-sm font-semibold text-[#123C3A] transition hover:bg-[#e8b273] sm:px-8 sm:text-base"
          >
            Shop Now →
          </Link>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-[#E7EDE9] bg-white px-4 py-8 sm:px-6 md:px-10">
        <div className="mx-auto max-w-7xl text-center">
          <Link href="/" className="text-xl font-bold sm:text-2xl">
            ErgoSpace<span className="text-[#D99A55]">.</span>
          </Link>
          <p className="mx-auto mt-3 max-w-sm text-xs leading-6 text-gray-500 sm:text-sm">
            Build a comfortable workspace. Make every workday better.
          </p>

          <div className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-xs font-medium text-gray-500 sm:text-sm">
            <Link href="/" className="hover:text-[#2E7770]">Home</Link>
            <Link href="/products" className="hover:text-[#2E7770]">Products</Link>
            <Link href="/compare" className="hover:text-[#2E7770]">Compare</Link>
            <Link href="/my-orders" className="hover:text-[#2E7770]">My Orders</Link>
            <Link href="/about" className="hover:text-[#2E7770]">About</Link>
          </div>

          <p className="mt-6 border-t border-[#E7EDE9] pt-5 text-xs text-gray-400">
            © 2026 ErgoSpace. All rights reserved.
          </p>
        </div>
      </footer>
    </main>
  );
}
