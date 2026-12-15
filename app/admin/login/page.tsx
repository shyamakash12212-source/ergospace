"use client";

import { useState, type FormEvent } from "react";

export default function AdminLogin() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");

    const trimmedUsername = username.trim();

    if (!trimmedUsername || !password) {
      setError("Please enter your username and password.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${
          process.env.NODE_ENV === "development"
            ? "http://localhost:5001"
            : "https://ergospace-backend.onrender.com"
        }/api/admin/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            username: trimmedUsername,
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed. Please try again.");
      }

      if (!data.token) {
        throw new Error("Authentication token was not received.");
      }

      sessionStorage.setItem("adminToken", data.token);

      const params = new URLSearchParams(window.location.search);
      const requestedNext = params.get("next");

      const allowedDestinations = [
  "/admin/orders",
  "/admin/contacts",
  "/admin/offers",
];

const destination = allowedDestinations.includes(requestedNext || "")
  ? requestedNext!
  : "/admin/dashboard";
      window.location.replace(destination);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to connect. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    "w-full rounded-xl border border-[#DCE5E1] bg-[#FBFDFC] px-4 py-3.5 text-sm text-[#183C38] placeholder:text-gray-400 outline-none transition focus:border-[#2E7770] focus:ring-4 focus:ring-[#2E7770]/10";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5FAF9] px-4 py-8 sm:px-6">
      <div className="w-full max-w-[440px] rounded-[28px] border border-[#E7EDE9] bg-white p-6 shadow-[0_15px_50px_rgba(18,60,58,0.08)] sm:p-9">
        <div className="text-center">
          <a
            href="/"
            className="inline-block text-3xl font-extrabold tracking-tight text-[#123C3A] sm:text-4xl"
          >
            ErgoSpace
          </a>

          <div className="mx-auto mt-3 h-1 w-20 rounded-full bg-[#2E7770]" />

          <h1 className="mt-6 text-2xl font-bold text-[#123C3A]">
            Admin Login
          </h1>

          <p className="mt-2 text-sm text-[#72817B]">
            Sign in to manage your ErgoSpace store
          </p>
        </div>

        <form onSubmit={handleLogin} className="mt-8 space-y-5">
          <div>
            <label
              htmlFor="admin-username"
              className="mb-2 block text-sm font-semibold text-[#294641]"
            >
              Username
            </label>

            <input
              id="admin-username"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter admin username"
              required
              autoComplete="username"
              autoFocus
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-2 block text-sm font-semibold text-[#294641]"
            >
              Password
            </label>

            <div className="relative">
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                required
                autoComplete="current-password"
                className={`${inputClass} pr-16`}
              />

              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute inset-y-0 right-3 flex items-center px-2 text-xs font-semibold text-[#2E7770] hover:text-[#123C3A]"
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
            className="w-full rounded-xl bg-[#123C3A] py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#205B55] focus:outline-none focus:ring-4 focus:ring-[#2E7770]/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Login to Admin"}
          </button>
        </form>

        <div className="mt-7 border-t border-[#E7EDE9] pt-5 text-center">
          <p className="text-sm text-[#72817B]">ErgoSpace Admin Portal</p>
          <p className="mt-2 text-xs text-gray-400">
            Work Better. Live Smarter.
          </p>
        </div>
      </div>
    </main>
  );
}
