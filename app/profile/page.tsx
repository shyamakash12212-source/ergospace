"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Customer = {
  id?: string;
  name?: string;
  phone?: string;
};

export default function ProfilePage() {
  const router = useRouter();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("ergospace-customer-token");
    const saved = localStorage.getItem("ergospace-customer");

    if (!token || !saved) {
      router.replace("/login?returnTo=/profile");
      return;
    }

    try {
      const parsed = JSON.parse(saved) as Customer;
      if (!parsed.name || !parsed.phone) {
        router.replace("/login?returnTo=/profile");
        return;
      }
      setCustomer(parsed);
    } catch {
      router.replace("/login?returnTo=/profile");
      return;
    }

    setLoaded(true);
  }, [router]);

  if (!loaded || !customer) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F5FAF9] text-sm text-[#60736D]">
        Loading your profile...
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F5FAF9] px-4 py-10 text-[#123C3A] sm:px-6">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="text-sm font-semibold text-[#2E7770] hover:underline">
          ← Back to Home
        </Link>

        <section className="mt-7 overflow-hidden rounded-3xl border border-[#E7EDE9] bg-white shadow-sm">
          <div className="bg-[#123C3A] px-6 py-8 text-white sm:px-8">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-white/15 text-2xl">
              👤
            </div>
            <h1 className="mt-4 text-2xl font-bold">My Profile</h1>
            <p className="mt-2 text-sm text-white/75">
              Your registered ErgoSpace account details.
            </p>
          </div>

          <div className="space-y-5 p-6 sm:p-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#71817B]">
                Full Name
              </p>
              <p className="mt-2 rounded-xl bg-[#F5FAF9] px-4 py-3 font-semibold">
                {customer.name}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#71817B]">
                Phone Number
              </p>
              <p className="mt-2 rounded-xl bg-[#F5FAF9] px-4 py-3 font-semibold">
                +91 {customer.phone}
              </p>
            </div>

            <p className="text-xs leading-6 text-[#71817B]">
              These are the details currently registered with your account.
              Profile editing is not available yet.
            </p>

            <div className="flex flex-wrap gap-3 border-t border-[#E7EDE9] pt-5">
              <Link
                href="/my-orders"
                className="rounded-xl bg-[#123C3A] px-5 py-3 text-sm font-semibold text-white hover:bg-[#2E7770]"
              >
                View My Orders
              </Link>
              <Link
                href="/contact"
                className="rounded-xl border border-[#DCE9E4] px-5 py-3 text-sm font-semibold text-[#123C3A] hover:bg-[#F5FAF9]"
              >
                Contact Support
              </Link>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
