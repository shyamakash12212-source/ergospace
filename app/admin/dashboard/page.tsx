"use client";

import {
  useEffect,
  useMemo,
  useState,
  type FormEvent,
  type ChangeEvent,
} from "react";

const API_BASE = "https://ergospace-backend.onrender.com";
const API_URL = `${API_BASE}/api/products`;

interface WellbeingBenefit {
  text: string;
  sourceTitle?: string;
  sourceUrl?: string;
  generatedBy: "rule" | "ai" | "admin";
  approved: boolean;
}

interface Product {
  _id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  image?: string;
  images?: string[];
  features?: string[];
  wellbeingBenefits?: WellbeingBenefit[];
}

const emptyForm = {
  name: "",
  category: "",
  price: "",
  description: "",
  image: "",
  features: "",
};

const inputClass =
  "w-full rounded-xl border border-[#DCE5E1] bg-white px-4 py-3 text-sm text-[#183C38] outline-none transition placeholder:text-gray-400 focus:border-[#2E7770] focus:ring-4 focus:ring-[#2E7770]/10";

export default function AdminDashboard() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [form, setForm] = useState(emptyForm);
  const [selectedImages, setSelectedImages] = useState<File[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [wellbeingBenefits, setWellbeingBenefits] = useState<WellbeingBenefit[]>([]);
  const [generatingBenefits, setGeneratingBenefits] = useState(false);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [previews, setPreviews] = useState<string[]>([]);

  useEffect(() => {
    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      window.location.replace("/admin/login");
      return;
    }

    fetchProducts();
  }, []);

  useEffect(() => {
    const objectUrls = selectedImages.map((file) =>
      URL.createObjectURL(file)
    );

    setPreviews(objectUrls);

    return () => {
      objectUrls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [selectedImages]);

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category).filter(Boolean))),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return products;

    return products.filter((product) =>
      [product.name, product.category, product.description]
        .join(" ")
        .toLowerCase()
        .includes(query)
    );
  }, [products, search]);

  async function fetchProducts() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(API_URL, { cache: "no-store" });

      if (!response.ok) throw new Error("Unable to load products.");

      const data = await response.json();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load products.");
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    sessionStorage.removeItem("adminToken");
    window.location.replace("/admin/login");
  }

  function handleChange(
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }
  function generateWellbeingBenefits() {
  setGeneratingBenefits(true);
  setError("");

  const text = [
    form.name,
    form.category,
    form.description,
    form.features,
  ]
    .join(" ")
    .toLowerCase();

  const suggestions: WellbeingBenefit[] = [];

    if (
    (text.includes("laptop") &&
      (text.includes("stand") ||
        text.includes("riser") ||
        text.includes("holder"))) ||
    text.includes("adjustable height") ||
    text.includes("height adjustable") ||
    text.includes("screen riser")
  ) {
    suggestions.push({
      text: "An adjustable laptop stand can help position the screen closer to eye level, supporting a more comfortable viewing posture.",
      generatedBy: "rule",
      approved: false,
    });
  }

  if (
    text.includes("wrist") ||
    text.includes("mouse pad") ||
    text.includes("wrist support")
  ) {
    suggestions.push({
      text: "A wrist-support surface may provide cushioning during computer use. Keep your wrists relaxed and avoid prolonged pressure.",
      generatedBy: "rule",
      approved: false,
    });
  }

  if (
    text.includes("ergonomic chair") ||
    text.includes("office chair") ||
    text.includes("lumbar")
  ) {
    suggestions.push({
      text: "A chair with suitable back support can help users maintain a more supported sitting posture.",
      generatedBy: "rule",
      approved: false,
    });
  }

  if (
    text.includes("footrest") ||
    text.includes("foot rest")
  ) {
    suggestions.push({
      text: "A footrest can help support the feet when the chair height makes it difficult to rest them comfortably on the floor.",
      generatedBy: "rule",
      approved: false,
    });
  }

  if (suggestions.length === 0) {
    setError(
      "No matching suggestions found. Add relevant product features or ergonomic keywords and try again."
    );
  } else {
    setWellbeingBenefits(suggestions);
    setMessage(`${suggestions.length} suggestions generated. Review them before approval.`);
  }

  setGeneratingBenefits(false);
}

  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);

    if (files.length === 0) return;

    if (existingImages.length + selectedImages.length + files.length > 5) {
      setError("A product can have a maximum of 5 gallery images.");
      e.target.value = "";
      return;
    }

    if (files.some((file) => !file.type.startsWith("image/"))) {
      setError("Please choose valid image files.");
      e.target.value = "";
      return;
    }

    if (files.some((file) => file.size > 5 * 1024 * 1024)) {
      setError("Each image must be 5 MB or less.");
      e.target.value = "";
      return;
    }

    setError("");
    setSelectedImages((previous) => [...previous, ...files]);
    e.target.value = "";
  }

  async function uploadImages(token: string): Promise<string[]> {
    const imageData = new FormData();

    selectedImages.forEach((file) => {
      imageData.append("images", file);
    });

    setUploading(true);

    try {
      let uploadedUrls: string[] = [];

      if (selectedImages.length > 0) {
        const response = await fetch(`${API_BASE}/api/upload-multiple`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` },
          body: imageData,
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Gallery image upload failed.");
        }

        uploadedUrls = Array.isArray(data.imageUrls) ? data.imageUrls : [];
      }

      const mainImage =
  existingImages[0] || uploadedUrls[0] || form.image.trim() || "";

      const combinedImages = [
        ...(mainImage ? [mainImage] : []),
        ...existingImages.filter((url) => url !== mainImage),
        ...uploadedUrls,
      ];

      return Array.from(new Set(combinedImages)).slice(0, 5);
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setError("");

    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      window.location.replace("/admin/login");
      return;
    }

    const price = Number(form.price);

    if (
      !form.name.trim() ||
      !form.category.trim() ||
      !form.description.trim() ||
      form.price.trim() === "" ||
      !Number.isFinite(price) ||
      price < 0
    ) {
      setError("Please complete all required fields with valid details.");
      return;
    }

    setSaving(true);

    try {
      const galleryImages = await uploadImages(token);

     const productData = {
  name: form.name.trim(),
  category: form.category.trim(),
  price,
  description: form.description.trim(),
  image: galleryImages[0] || "",
  images: galleryImages,
  features: form.features
    .split("\n")
    .map((feature) => feature.trim())
    .filter(Boolean),
  wellbeingBenefits: wellbeingBenefits
    .filter((benefit) => benefit.text.trim())
    .map((benefit) => ({
      text: benefit.text.trim(),
      sourceTitle: benefit.sourceTitle || "",
      sourceUrl: benefit.sourceUrl || "",
      generatedBy: benefit.generatedBy,
      approved: benefit.approved,
    })),
};

      const response = await fetch(
        editingId ? `${API_URL}/${editingId}` : API_URL,
        {
          method: editingId ? "PUT" : "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(productData),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to save product.");
      }

      setMessage(editingId ? "Product updated successfully!" : "Product added successfully!");
      cancelEdit();
      await fetchProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setSaving(false);
    }
  }

  function handleEdit(product: Product) {
    setEditingId(product._id);
    setForm({
      name: product.name,
      category: product.category,
      price: String(product.price),
      description: product.description,
      image: product.image || "",
      features: product.features?.join("\n") || "",
    });
    setWellbeingBenefits(product.wellbeingBenefits || []);
    setSelectedImages([]);
    setExistingImages(
      product.images?.length
        ? product.images
        : product.image
          ? [product.image]
          : []
    );
    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleDelete(id: string) {
    if (!window.confirm("Delete this product? This action cannot be undone.")) {
      return;
    }

    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      window.location.replace("/admin/login");
      return;
    }

    setMessage("");
    setError("");

    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });

      const data = await response.json();

      if (!response.ok) throw new Error(data.message || "Delete failed.");

      setMessage("Product deleted successfully!");
      await fetchProducts();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete product.");
    }
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(emptyForm);
    setWellbeingBenefits([]);
    setSelectedImages([]);
    setExistingImages([]);
    setPreviews([]);
  }

  return (
    <main className="min-h-screen bg-[#F5FAF9] px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 flex flex-col gap-4 rounded-2xl bg-[#123C3A] p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-7">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#A9D3CA]">
              ErgoSpace · Administration
            </p>
            <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
              Product Dashboard
            </h1>
            <p className="mt-1 text-sm text-white/70">
              Manage your store products and catalog.
            </p>
          </div>

         <div className="flex flex-wrap gap-2">
  <a
    href="/admin/orders"
    className="rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
  >
    Manage Orders
  </a>

  <a
    href="/admin/contacts"
    className="rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10"
  >
    Contact Enquiries
  </a>

  <button
    type="button"
    onClick={logout}
    className="rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-[#123C3A] transition hover:bg-[#EAF4F1]"
  >
    Logout
  </button>
</div>
        </header>

        <section className="mb-7 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-2xl border border-[#E3ECE7] bg-white p-5 shadow-sm">
            <p className="text-sm text-[#72817B]">Total Products</p>
            <p className="mt-2 text-3xl font-bold text-[#123C3A]">
              {products.length}
            </p>
            <p className="mt-1 text-xs text-gray-400">Catalog items</p>
          </div>

          <div className="rounded-2xl border border-[#E3ECE7] bg-white p-5 shadow-sm">
            <p className="text-sm text-[#72817B]">Categories</p>
            <p className="mt-2 text-3xl font-bold text-[#2E7770]">
              {categories.length}
            </p>
            <p className="mt-1 text-xs text-gray-400">Product categories</p>
          </div>

          <div className="rounded-2xl border border-[#E3ECE7] bg-white p-5 shadow-sm sm:col-span-2 lg:col-span-1">
            <p className="text-sm text-[#72817B]">Admin Session</p>
            <p className="mt-2 text-xl font-bold text-emerald-700">
              ● Active
            </p>
            <p className="mt-1 text-xs text-gray-400">Dashboard access</p>
          </div>
        </section>

        {message && (
          <div
            role="status"
            className="mb-5 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-800"
          >
            {message}
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700"
          >
            {error}
          </div>
        )}

        <section className="mb-8 rounded-2xl border border-[#E3ECE7] bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7770]">
              Catalog Management
            </p>
            <h2 className="mt-1 text-xl font-bold text-[#123C3A] sm:text-2xl">
              {editingId ? "Edit Product" : "Add New Product"}
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              Enter product details below.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label htmlFor="product-name" className="mb-2 block text-sm font-semibold text-[#294641]">
                Product Name *
              </label>
              <input
                id="product-name"
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter product name"
                maxLength={120}
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="product-category" className="mb-2 block text-sm font-semibold text-[#294641]">
                Category *
              </label>
              <input
                id="product-category"
                name="category"
                value={form.category}
                onChange={handleChange}
                placeholder="e.g. Laptop Stands"
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="product-price" className="mb-2 block text-sm font-semibold text-[#294641]">
                Price (₹) *
              </label>
              <input
                id="product-price"
                name="price"
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={handleChange}
                placeholder="Enter price"
                required
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="product-image-url" className="mb-2 block text-sm font-semibold text-[#294641]">
                Image URL (optional)
              </label>
              <input
                id="product-image-url"
                name="image"
                type="url"
                value={form.image}
                onChange={handleChange}
                placeholder="https://..."
                className={inputClass}
              />
            </div>

            <div className="md:col-span-2">
              <label className="mb-2 block text-sm font-semibold text-[#294641]">
                Product Gallery (up to 5 images, maximum 5 MB each)
              </label>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageChange}
                className="w-full rounded-xl border border-[#DCE5E1] bg-[#FBFDFC] p-3 text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#EAF4F1] file:px-4 file:py-2 file:font-semibold file:text-[#205B55]"
              />
              <p className="mt-2 text-xs text-[#72817B]">
                Select multiple product photos. The first image will be the main product image.
              </p>
              {(existingImages.length > 0 || previews.length > 0) && (
                <div className="mt-4">
                  <p className="mb-3 text-xs font-semibold text-[#72817B]">
                    Gallery Preview ({existingImages.length + previews.length}/5)
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {existingImages.map((url, index) => (
                      <div key={`saved-${index}`} className="rounded-xl border border-[#E3ECE7] bg-[#F5FAF9] p-2">
                        <img src={url} alt={`Saved product image ${index + 1}`} className="h-24 w-24 rounded-lg object-cover" />
                        <button type="button" onClick={() => {
                            const remaining = existingImages.filter((_, i) => i !== index);
                            setExistingImages(remaining);

                            if (form.image === url) {
                              setForm((previous) => ({
                                ...previous,
                                image: remaining[0] || "",
                              }));
                            }
                          }} className="mt-1 w-full text-xs font-semibold text-red-600">
                          Remove
                        </button>
                      </div>
                    ))}
                    {previews.map((url, index) => (
                      <div key={`new-${index}`} className="rounded-xl border border-[#E3ECE7] bg-[#F5FAF9] p-2">
                        <img src={url} alt={`New product image ${index + 1}`} className="h-24 w-24 rounded-lg object-cover" />
                        <button type="button" onClick={() => setSelectedImages((previous) => previous.filter((_, i) => i !== index))} className="mt-1 w-full text-xs font-semibold text-red-600">
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="md:col-span-2">
              <label htmlFor="product-description" className="mb-2 block text-sm font-semibold text-[#294641]">
                Product Description *
              </label>
              <textarea
                id="product-description"
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Describe the product..."
                rows={4}
                required
                className={inputClass}
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="product-features" className="mb-2 block text-sm font-semibold text-[#294641]">
                Product Features
              </label>
              <textarea
                id="product-features"
                name="features"
                value={form.features}
                onChange={handleChange}
                placeholder={"One feature per line\nAdjustable height\nFoldable design\nAnti-slip support"}
                rows={4}
                className={inputClass}
              />
              <p className="mt-1.5 text-xs text-gray-400">
                Enter each feature on a separate line.
              </p>
            </div>
            <div className="md:col-span-2 rounded-2xl border border-[#DCE5E1] bg-[#F5FAF9] p-5">
  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
    <div>
      <h3 className="font-bold text-[#123C3A]">
        Ergonomic Insight Generator
      </h3>
      <p className="mt-1 text-xs text-gray-500">
        Rule-based suggestions. Review and approve before publishing.
      </p>
    </div>

    <button
      type="button"
      onClick={generateWellbeingBenefits}
      disabled={generatingBenefits || !form.name.trim() || !form.category.trim()}
      className="rounded-xl bg-[#2E7770] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#205B55] disabled:opacity-50"
    >
      {generatingBenefits ? "Generating..." : "Generate Suggestions"}
    </button>
  </div>

  {wellbeingBenefits.length > 0 && (
    <div className="mt-5 space-y-4">
      {wellbeingBenefits.map((benefit, index) => (
        <div
          key={index}
          className="rounded-xl border border-[#DCE5E1] bg-white p-4"
        >
          <label className="mb-2 block text-sm font-semibold text-[#294641]">
            Suggestion {index + 1}
          </label>

          <textarea
            value={benefit.text}
            onChange={(e) =>
              setWellbeingBenefits((previous) =>
                previous.map((item, i) =>
                  i === index ? { ...item, text: e.target.value } : item
                )
              )
            }
            rows={3}
            className={inputClass}
          />

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-sm font-medium text-[#294641]">
              <input
                type="checkbox"
                checked={benefit.approved}
                onChange={(e) =>
                  setWellbeingBenefits((previous) =>
                    previous.map((item, i) =>
                      i === index
                        ? { ...item, approved: e.target.checked }
                        : item
                    )
                  )
                }
                className="h-4 w-4 accent-[#2E7770]"
              />
              Approve for customer display
            </label>

            <button
              type="button"
              onClick={() =>
                setWellbeingBenefits((previous) =>
                  previous.filter((_, i) => i !== index)
                )
              }
              className="text-sm font-semibold text-red-600 hover:text-red-700"
            >
              Remove
            </button>
          </div>
        </div>
      ))}
    </div>
  )}
</div>

            <div className="flex flex-wrap gap-3 md:col-span-2">
              <button
                type="submit"
                disabled={saving || uploading}
                className="flex-1 rounded-xl bg-[#123C3A] px-5 py-3 font-semibold text-white transition hover:bg-[#205B55] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
              >
                {uploading
                  ? "Uploading Image..."
                  : saving
                    ? "Saving..."
                    : editingId
                      ? "Update Product"
                      : "Add Product"}
              </button>

              {editingId && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="rounded-xl border border-gray-200 px-5 py-3 font-semibold text-gray-600 transition hover:bg-gray-50"
                >
                  Cancel Edit
                </button>
              )}
            </div>
          </form>
        </section>

        <section className="rounded-2xl border border-[#E3ECE7] bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[#2E7770]">
                Inventory
              </p>
              <h2 className="mt-1 text-xl font-bold text-[#123C3A] sm:text-2xl">
                Product List
              </h2>
            </div>

            <button
              type="button"
              onClick={fetchProducts}
              disabled={loading}
              className="rounded-xl border border-[#DCE5E1] px-4 py-2.5 text-sm font-semibold text-[#205B55] transition hover:bg-[#F5FAF9] disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "↻ Refresh"}
            </button>
          </div>

          <div className="mb-5">
            <label htmlFor="product-search" className="sr-only">
              Search products
            </label>
            <input
              id="product-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by product name, category or description..."
              className={inputClass}
            />
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-gray-500">
              Loading products...
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="rounded-xl bg-[#F5FAF9] py-12 text-center">
              <p className="font-semibold text-[#123C3A]">No products found</p>
              <p className="mt-1 text-sm text-gray-500">
                {search ? "Try a different search term." : "Add your first product using the form above."}
              </p>
            </div>
          ) : (
            <>
              <p className="mb-3 text-xs text-gray-500">
                Showing {filteredProducts.length} of {products.length} products
              </p>

              <div className="overflow-x-auto rounded-xl border border-[#E3ECE7]">
                <table className="w-full min-w-[850px] text-left">
                  <thead className="bg-[#F5FAF9]">
                    <tr className="text-xs font-semibold uppercase tracking-wide text-[#62766F]">
                      <th className="p-3">Image</th>
                      <th className="p-3">Product</th>
                      <th className="p-3">Category</th>
                      <th className="p-3">Price</th>
                      <th className="p-3">Features</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredProducts.map((product) => (
                      <tr key={product._id} className="border-t border-[#E7EDE9] hover:bg-[#FBFDFC]">
                        <td className="p-3">
                          {product.image ? (
                            <img
                              src={product.image}
                              alt={product.name}
                              className="h-14 w-14 rounded-lg border border-gray-100 object-cover"
                            />
                          ) : (
                            <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-[#F5FAF9] text-xs text-gray-400">
                              No image
                            </div>
                          )}
                        </td>

                        <td className="max-w-[220px] p-3">
                          <p className="font-semibold text-[#183C38]">{product.name}</p>
                          <p className="mt-1 line-clamp-2 text-xs text-gray-500">{product.description}</p>
                        </td>

                        <td className="p-3">
                          <span className="rounded-full bg-[#EAF4F1] px-3 py-1 text-xs font-medium text-[#205B55]">
                            {product.category}
                          </span>
                        </td>

                        <td className="p-3 font-semibold text-[#123C3A]">
                          ₹{Number(product.price).toLocaleString("en-IN")}
                        </td>

                        <td className="max-w-[200px] p-3 text-xs text-gray-600">
                          {product.features?.length
                            ? product.features.join(", ")
                            : "No features"}
                        </td>

                        <td className="p-3">
                          <div className="flex gap-2">
                            <button
                              type="button"
                              onClick={() => handleEdit(product)}
                              className="rounded-lg bg-[#EAF4F1] px-3 py-2 text-xs font-semibold text-[#205B55] transition hover:bg-[#D9EBE5]"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(product._id)}
                              className="rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>

        <footer className="py-6 text-center text-xs text-gray-400">
          ErgoSpace Admin · Work Better. Live Smarter.
        </footer>
      </div>
    </main>
  );
}
