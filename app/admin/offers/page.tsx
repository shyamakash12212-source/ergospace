"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";

const API =
  process.env.NODE_ENV === "development"
    ? "http://localhost:5001"
    : "https://ergospace-backend.onrender.com";

type Offer = {
  _id: string;
  title: string;
  description: string;
  imageUrl?: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  category: string;
  ctaText: string;
  isActive: boolean;
  startDate: string;
  endDate: string;
  displayOrder: number;
};

type OfferForm = {
  title: string;
  description: string;
  imageUrl: string;
  discountType: "percentage" | "fixed";
  discountValue: string;
  category: string;
  ctaText: string;
  isActive: boolean;
  startDate: string;
  endDate: string;
  displayOrder: string;
};

function localDateTime(date: Date) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

function emptyForm(): OfferForm {
  return {
    title: "",
    description: "",
    imageUrl: "",
    discountType: "percentage",
    discountValue: "10",
    category: "All Products",
    ctaText: "Shop Now",
    isActive: true,
    startDate: "",
    endDate: "",
    displayOrder: "0",
  };
}

function formWithDates(): OfferForm {
  const now = new Date();
  const later = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  return {
    ...emptyForm(),
    startDate: localDateTime(now),
    endDate: localDateTime(later),
  };
}

export default function AdminOffersPage() {
  const [offers, setOffers] = useState<Offer[]>([]);
  const [form, setForm] = useState<OfferForm>(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const token =
    typeof window !== "undefined" ? sessionStorage.getItem("adminToken") : null;

  const authHeaders = useCallback(() => ({
    Authorization: `Bearer ${sessionStorage.getItem("adminToken") || ""}`,
  }), []);

  const handleAuthError = useCallback(() => {
    sessionStorage.removeItem("adminToken");
    window.location.replace("/admin/login?next=%2Fadmin%2Foffers");
  }, []);

  const fetchOffers = useCallback(async () => {
    const currentToken = sessionStorage.getItem("adminToken");
    if (!currentToken) {
      handleAuthError();
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${API}/api/admin/offers`, {
        headers: { Authorization: `Bearer ${currentToken}` },
        cache: "no-store",
      });
      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        handleAuthError();
        return;
      }
      if (!response.ok) throw new Error(data.message || "Unable to load offers.");

      setOffers(Array.isArray(data.offers) ? data.offers : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load offers.");
    } finally {
      setLoading(false);
    }
  }, [handleAuthError]);

  useEffect(() => {
    setForm((current) =>
      current.startDate && current.endDate ? current : formWithDates()
    );

    if (!token) {
      handleAuthError();
      return;
    }
    void fetchOffers();
  }, [token, fetchOffers, handleAuthError]);

  function updateField<K extends keyof OfferForm>(key: K, value: OfferForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function resetForm() {
    setForm(formWithDates());
    setEditingId(null);
  }

  function startEdit(offer: Offer) {
    setEditingId(offer._id);
    setForm({
      title: offer.title,
      description: offer.description,
      imageUrl: offer.imageUrl || "",
      discountType: offer.discountType,
      discountValue: String(offer.discountValue),
      category: offer.category,
      ctaText: offer.ctaText || "Shop Now",
      isActive: offer.isActive,
      startDate: localDateTime(new Date(offer.startDate)),
      endDate: localDateTime(new Date(offer.endDate)),
      displayOrder: String(offer.displayOrder ?? 0),
    });
    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function uploadImage(file?: File) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Image size must be 5 MB or less.");
      return;
    }

    setUploading(true);
    setError("");
    setMessage("");

    try {
      const body = new FormData();
      body.append("image", file);

      const response = await fetch(`${API}/api/upload`, {
        method: "POST",
        headers: authHeaders(),
        body,
      });
      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        handleAuthError();
        return;
      }
      if (!response.ok || !data.imageUrl) {
        throw new Error(data.message || "Image upload failed.");
      }

      updateField("imageUrl", data.imageUrl);
      setMessage("Banner image uploaded successfully.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setUploading(false);
    }
  }

  async function saveOffer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");

    const discountValue = Number(form.discountValue);
    const start = new Date(form.startDate);
    const end = new Date(form.endDate);

    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      setError("Enter a valid discount value.");
      setSaving(false);
      return;
    }
    if (form.discountType === "percentage" && discountValue > 100) {
      setError("Percentage discount cannot exceed 100.");
      setSaving(false);
      return;
    }
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) {
      setError("End date must be after the start date.");
      setSaving(false);
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      imageUrl: form.imageUrl,
      discountType: form.discountType,
      discountValue,
      category: form.category.trim(),
      ctaText: form.ctaText.trim() || "Shop Now",
      isActive: form.isActive,
      startDate: start.toISOString(),
      endDate: end.toISOString(),
      displayOrder: Math.max(0, Number(form.displayOrder) || 0),
    };

    try {
      const response = await fetch(
        `${API}/api/admin/offers${editingId ? `/${editingId}` : ""}`,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            ...authHeaders(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        }
      );
      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        handleAuthError();
        return;
      }
      if (!response.ok) throw new Error(data.message || "Unable to save offer.");

      setMessage(editingId ? "Offer updated successfully." : "Offer created successfully.");
      resetForm();
      await fetchOffers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save offer.");
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(offer: Offer) {
    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API}/api/admin/offers/${offer._id}/status`, {
        method: "PATCH",
        headers: {
          ...authHeaders(),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ isActive: !offer.isActive }),
      });
      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        handleAuthError();
        return;
      }
      if (!response.ok) throw new Error(data.message || "Unable to change status.");

      setMessage("Offer status updated.");
      await fetchOffers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to change status.");
    }
  }

  async function deleteOffer(offer: Offer) {
    if (!window.confirm(`Delete "${offer.title}"? This cannot be undone.`)) return;

    setError("");
    setMessage("");

    try {
      const response = await fetch(`${API}/api/admin/offers/${offer._id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });
      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        handleAuthError();
        return;
      }
      if (!response.ok) throw new Error(data.message || "Unable to delete offer.");

      if (editingId === offer._id) resetForm();
      setMessage("Offer deleted.");
      await fetchOffers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete offer.");
    }
  }

  const inputClass =
    "mt-2 w-full rounded-xl border border-[#DCE8E3] bg-white px-4 py-3 text-sm text-[#123C3A] outline-none focus:border-[#2E7770] focus:ring-2 focus:ring-[#2E7770]/10";

  return (
    <main className="min-h-screen bg-[#F5FAF9] px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#123C3A] p-6 text-white">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A9D3CA]">
              ErgoSpace · Administration
            </p>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">Offers Management</h1>
            <p className="mt-1 text-sm text-white/70">
              Create and manage the promotional banners shown to customers.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a href="/admin/dashboard" className="rounded-xl border border-white/25 px-4 py-2.5 text-sm font-semibold hover:bg-white/10">
              Product Dashboard
            </a>
            <a href="/" className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#123C3A] hover:bg-[#EAF4F1]">
              View Store
            </a>
          </div>
        </header>

        {error && <p role="alert" className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
        {message && <p role="status" className="mb-4 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{message}</p>}

        <section className="mb-8 rounded-2xl border border-[#E3ECE7] bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#123C3A]">{editingId ? "Edit Offer" : "Create New Offer"}</h2>
              <p className="mt-1 text-sm text-[#72817B]">Set the promotion details and schedule.</p>
            </div>
            {editingId && <button type="button" onClick={resetForm} className="rounded-lg border border-[#DCE8E3] px-3 py-2 text-sm font-semibold text-[#2E7770]">Cancel edit</button>}
          </div>

          <form onSubmit={saveOffer} className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <label className="text-sm font-semibold text-[#294641]">
              Offer title *
              <input className={inputClass} value={form.title} onChange={(e) => updateField("title", e.target.value)} maxLength={100} required placeholder="Example: Workspace Upgrade Sale" />
            </label>
            <label className="text-sm font-semibold text-[#294641]">
              Category *
              <input className={inputClass} value={form.category} onChange={(e) => updateField("category", e.target.value)} required placeholder="All Products or exact product category" />
              <span className="mt-1 block text-xs font-normal text-[#82918B]">Use “All Products” or the exact category name.</span>
            </label>

            <label className="text-sm font-semibold text-[#294641] md:col-span-2">
              Description *
              <textarea className={inputClass} value={form.description} onChange={(e) => updateField("description", e.target.value)} maxLength={300} required rows={3} placeholder="Describe this offer for customers." />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-semibold text-[#294641]">
                Discount type
                <select className={inputClass} value={form.discountType} onChange={(e) => updateField("discountType", e.target.value as OfferForm["discountType"])}>
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed amount (₹)</option>
                </select>
              </label>
              <label className="text-sm font-semibold text-[#294641]">
                Discount value *
                <input className={inputClass} type="number" min="1" max={form.discountType === "percentage" ? 100 : undefined} value={form.discountValue} onChange={(e) => updateField("discountValue", e.target.value)} required />
              </label>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="text-sm font-semibold text-[#294641]">
                Button text
                <input className={inputClass} value={form.ctaText} onChange={(e) => updateField("ctaText", e.target.value)} maxLength={30} placeholder="Shop Now" />
              </label>
              <label className="text-sm font-semibold text-[#294641]">
                Display order
                <input className={inputClass} type="number" min="0" value={form.displayOrder} onChange={(e) => updateField("displayOrder", e.target.value)} />
              </label>
            </div>

            <label className="text-sm font-semibold text-[#294641]">
              Start date & time *
              <input className={inputClass} type="datetime-local" value={form.startDate} onChange={(e) => updateField("startDate", e.target.value)} required />
            </label>
            <label className="text-sm font-semibold text-[#294641]">
              End date & time *
              <input className={inputClass} type="datetime-local" value={form.endDate} onChange={(e) => updateField("endDate", e.target.value)} required />
            </label>

            <div className="md:col-span-2">
              <label className="text-sm font-semibold text-[#294641]">Offer banner image</label>
              <div className="mt-2 flex flex-wrap items-center gap-4 rounded-xl border border-dashed border-[#B9D3C9] bg-[#F8FCFA] p-4">
                {form.imageUrl ? (
                  <img src={form.imageUrl} alt="Offer banner preview" className="h-24 w-40 rounded-lg object-cover" />
                ) : (
                  <div className="flex h-24 w-40 items-center justify-center rounded-lg bg-[#E7EDE9] text-xs text-[#72817B]">Image preview</div>
                )}
                <div>
                  <input type="file" accept="image/*" disabled={uploading} onChange={(e) => { void uploadImage(e.target.files?.[0]); e.currentTarget.value = ""; }} className="block max-w-full text-sm text-[#526B63] file:mr-3 file:rounded-lg file:border-0 file:bg-[#123C3A] file:px-4 file:py-2 file:font-semibold file:text-white" />
                  <p className="mt-2 text-xs text-[#82918B]">Image file only · maximum 5 MB · upload uses admin access.</p>
                  {uploading && <p className="mt-1 text-xs font-semibold text-[#2E7770]">Uploading image...</p>}
                </div>
              </div>
            </div>

            <label className="flex items-center gap-3 text-sm font-semibold text-[#294641] md:col-span-2">
              <input type="checkbox" checked={form.isActive} onChange={(e) => updateField("isActive", e.target.checked)} className="h-4 w-4 accent-[#2E7770]" />
              Activate this offer (it will display only during its scheduled dates).
            </label>

            <div className="flex flex-wrap gap-3 md:col-span-2">
              <button type="submit" disabled={saving || uploading} className="rounded-xl bg-[#123C3A] px-6 py-3 text-sm font-bold text-white transition hover:bg-[#205B55] disabled:opacity-60">
                {saving ? "Saving..." : editingId ? "Save Changes" : "Create Offer"}
              </button>
              {!editingId && <button type="button" onClick={resetForm} className="rounded-xl border border-[#DCE8E3] px-6 py-3 text-sm font-semibold text-[#526B63] hover:bg-[#F5FAF9]">Clear Form</button>}
            </div>
          </form>
        </section>

        <section>
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-[#123C3A]">All Offers</h2>
              <p className="mt-1 text-sm text-[#72817B]">{offers.length} offer{offers.length === 1 ? "" : "s"} in your store.</p>
            </div>
            <button type="button" onClick={() => void fetchOffers()} className="rounded-lg border border-[#DCE8E3] bg-white px-4 py-2 text-sm font-semibold text-[#2E7770]">Refresh</button>
          </div>

          {loading ? (
            <div className="rounded-2xl bg-white p-10 text-center text-sm text-[#72817B]">Loading offers...</div>
          ) : offers.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#B9D3C9] bg-white p-10 text-center">
              <h3 className="font-bold text-[#123C3A]">No offers created yet</h3>
              <p className="mt-2 text-sm text-[#72817B]">Create your first offer using the form above.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {offers.map((offer) => (
                <article key={offer._id} className="overflow-hidden rounded-2xl border border-[#E3ECE7] bg-white shadow-sm">
                  {offer.imageUrl && <img src={offer.imageUrl} alt={offer.title} className="h-40 w-full object-cover" />}
                  <div className="p-5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <h3 className="text-lg font-bold text-[#123C3A]">{offer.title}</h3>
                        <p className="mt-1 text-sm text-[#72817B]">{offer.description}</p>
                      </div>
                      <span className={`rounded-full px-3 py-1 text-xs font-bold ${offer.isActive ? "bg-[#E5F4ED] text-[#24704D]" : "bg-gray-100 text-gray-600"}`}>
                        {offer.isActive ? "Active switch ON" : "Inactive"}
                      </span>
                    </div>
                    <p className="mt-4 text-2xl font-extrabold text-[#2E7770]">
                      {offer.discountType === "percentage" ? `${offer.discountValue}% OFF` : `₹${offer.discountValue} OFF`}
                    </p>
                    <div className="mt-3 space-y-1 text-xs text-[#72817B]">
                      <p>Category: {offer.category}</p>
                      <p>Starts: {new Date(offer.startDate).toLocaleString()}</p>
                      <p>Ends: {new Date(offer.endDate).toLocaleString()}</p>
                    </div>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <button type="button" onClick={() => startEdit(offer)} className="rounded-lg bg-[#EAF4F1] px-4 py-2 text-sm font-semibold text-[#123C3A] hover:bg-[#DCECE6]">Edit</button>
                      <button type="button" onClick={() => void toggleStatus(offer)} className="rounded-lg border border-[#DCE8E3] px-4 py-2 text-sm font-semibold text-[#2E7770] hover:bg-[#F5FAF9]">{offer.isActive ? "Deactivate" : "Activate"}</button>
                      <button type="button" onClick={() => void deleteOffer(offer)} className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Delete</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
