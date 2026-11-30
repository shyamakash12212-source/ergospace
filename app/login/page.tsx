"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    if (!/^\d{10}$/.test(phone)) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }

    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "https://ergospace-backend.onrender.com/api/customer/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ phone, password }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed. Please try again.");
      }

      if (!data.token || !data.customer) {
        throw new Error("Invalid login response. Please try again.");
      }

      localStorage.setItem("ergospace-customer-token", data.token);
      localStorage.setItem(
        "ergospace-customer",
        JSON.stringify(data.customer)
      );

      const requestedReturn = new URLSearchParams(window.location.search).get(
        "returnTo"
      );
      const returnTo =
        requestedReturn &&
        requestedReturn.startsWith("/") &&
        !requestedReturn.startsWith("//")
          ? requestedReturn
          : "/";

      router.push(returnTo);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-[#F5FAF9] flex items-center justify-center px-4 py-8 sm:px-6">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl shadow-[#123C3A]/5 sm:p-9">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#52716D] transition hover:text-[#123C3A]"
        >
          <span aria-hidden="true">←</span> Back to Home
        </Link>

        <div className="mb-8 mt-7 text-center">
          <Link href="/" className="inline-block">
            <span className="text-2xl font-extrabold tracking-tight text-[#123C3A]">
              Ergo<span className="text-[#D99A55]">Space</span>
            </span>
          </Link>

          <h1 className="mt-5 text-3xl font-bold tracking-tight text-[#123C3A] sm:text-4xl">
            Welcome Back
          </h1>

          <p className="mt-2 text-sm text-gray-500 sm:text-base">
            Login to your ErgoSpace account
          </p>
        </div>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label
              htmlFor="phone"
              className="mb-2 block text-sm font-semibold text-[#244744]"
            >
              Phone Number
            </label>

            <input
              id="phone"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              maxLength={10}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value.replace(/\D/g, ""));
                setError("");
              }}
              placeholder="Enter 10-digit phone number"
              className="w-full rounded-xl border border-[#DCE7E3] bg-white px-4 py-3.5 text-base text-[#123C3A] outline-none transition placeholder:text-gray-400 focus:border-[#2E7770] focus:ring-4 focus:ring-[#2E7770]/10"
              required
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-2 block text-sm font-semibold text-[#244744]"
            >
              Password
            </label>

            <div className="relative">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError("");
                }}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-[#DCE7E3] bg-white px-4 py-3.5 pr-16 text-base text-[#123C3A] outline-none transition placeholder:text-gray-400 focus:border-[#2E7770] focus:ring-4 focus:ring-[#2E7770]/10"
                required
              />

              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-3 flex items-center px-2 text-sm font-semibold text-[#2E7770] hover:text-[#123C3A]"
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center rounded-xl bg-[#123C3A] px-4 py-3.5 font-semibold text-white transition hover:bg-[#205B56] focus:outline-none focus:ring-4 focus:ring-[#2E7770]/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Login to Your Account"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-gray-500">
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="font-semibold text-[#2E7770] hover:underline"
          >
            Sign Up
          </Link>
        </p>

        <p className="mt-7 text-center text-xs leading-relaxed text-gray-400">
          Work Better. Live Smarter.
        </p>
      </div>
    </main>
  );
}
