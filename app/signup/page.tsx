"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function SignupPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const handleSignup = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    const trimmedName = name.trim();

    if (trimmedName.length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (!/^\d{10}$/.test(phone)) {
      setError("Enter a valid 10-digit phone number.");
      return;
    }

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        "https://ergospace-backend.onrender.com/api/customer/signup",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: trimmedName,
            phone,
            password,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to create your account.");
      }

      localStorage.setItem("ergospace-customer-token", data.token);
      localStorage.setItem(
        "ergospace-customer",
        JSON.stringify(data.customer)
      );

      setSuccess("Your account has been created successfully!");

      setTimeout(() => {
        router.push("/");
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-[#DCE5E1] bg-[#FBFDFC] px-4 py-3.5 text-sm text-[#183C38] placeholder:text-gray-400 outline-none transition focus:border-[#2E7770] focus:ring-4 focus:ring-[#2E7770]/10";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5FAF9] px-4 py-8 sm:px-6 sm:py-12">
      <div className="w-full max-w-[460px] overflow-hidden rounded-[28px] border border-[#E7EDE9] bg-white shadow-[0_15px_50px_rgba(18,60,58,0.08)]">
        <div className="px-6 py-7 sm:px-9 sm:py-9">
          <a
            href="/"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#6B7C76] transition hover:text-[#2E7770]"
          >
            <span aria-hidden="true">←</span>
            Back to Home
          </a>

          <div className="mt-7 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#EAF4F1] text-2xl">
              🌿
            </div>

            <h1 className="mt-5 text-2xl font-bold tracking-tight text-[#123C3A] sm:text-3xl">
              Create Your Account
            </h1>

            <p className="mt-2 text-sm leading-relaxed text-[#72817B]">
              Join ErgoSpace and create a better workspace.
            </p>
          </div>

          <form onSubmit={handleSignup} className="mt-8 space-y-5">
            <div>
              <label
                htmlFor="signup-name"
                className="mb-2 block text-sm font-semibold text-[#294641]"
              >
                Full Name
              </label>

              <input
                id="signup-name"
                type="text"
                autoComplete="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Enter your full name"
                minLength={2}
                maxLength={80}
                className={inputClass}
                required
              />
            </div>

            <div>
              <label
                htmlFor="signup-phone"
                className="mb-2 block text-sm font-semibold text-[#294641]"
              >
                Phone Number
              </label>

              <div className="flex overflow-hidden rounded-xl border border-[#DCE5E1] bg-[#FBFDFC] focus-within:border-[#2E7770] focus-within:ring-4 focus-within:ring-[#2E7770]/10">
                <span className="flex items-center border-r border-[#DCE5E1] px-3 text-sm font-medium text-[#60736D]">
                  +91
                </span>

                <input
                  id="signup-phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  value={phone}
                  onChange={(e) =>
                    setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
                  }
                  placeholder="10-digit mobile number"
                  className="w-full bg-transparent px-3 py-3.5 text-sm text-[#183C38] outline-none placeholder:text-gray-400"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="signup-password"
                className="mb-2 block text-sm font-semibold text-[#294641]"
              >
                Password
              </label>

              <div className="relative">
                <input
                  id="signup-password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a password (8+ characters)"
                  minLength={8}
                  className={`${inputClass} pr-16`}
                  required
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

              <p className="mt-1.5 text-xs text-gray-400">
                Use at least 8 characters.
              </p>
            </div>

            <div>
              <label
                htmlFor="signup-confirm-password"
                className="mb-2 block text-sm font-semibold text-[#294641]"
              >
                Confirm Password
              </label>

              <div className="relative">
                <input
                  id="signup-confirm-password"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter your password"
                  className={`${inputClass} pr-16`}
                  required
                />

                <button
                  type="button"
                  onClick={() =>
                    setShowConfirmPassword((prev) => !prev)
                  }
                  aria-label={
                    showConfirmPassword
                      ? "Hide confirm password"
                      : "Show confirm password"
                  }
                  className="absolute inset-y-0 right-3 flex items-center px-2 text-xs font-semibold text-[#2E7770] hover:text-[#123C3A]"
                >
                  {showConfirmPassword ? "Hide" : "Show"}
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

            {success && (
              <div
                role="status"
                className="rounded-xl border border-green-100 bg-green-50 px-4 py-3 text-sm text-green-700"
              >
                {success}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-[#123C3A] py-3.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#205B55] focus:outline-none focus:ring-4 focus:ring-[#2E7770]/20 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Creating your account..." : "Create Account"}
            </button>
          </form>

          <div className="mt-6 text-center">
            <p className="text-sm text-[#72817B]">
              Already have an account?{" "}
              <a
                href="/login"
                className="font-semibold text-[#2E7770] hover:underline"
              >
                Login
              </a>
            </p>
          </div>

          <p className="mt-7 text-center text-xs leading-relaxed text-gray-400">
            Work Better. Live Smarter.
          </p>
        </div>
      </div>
    </main>
  );
}
