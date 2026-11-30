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

interface Product {
  _id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  image?: string;
  features?: string[];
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
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [preview, setPreview] = useState("");

  useEffect(() => {
    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      window.location.replace("/admin/login");
      return;
    }

    fetchProducts();
  }, []);

  useEffect(() => {
    if (selectedImage) {
      const objectUrl = URL.createObjectURL(selectedImage);
      setPreview(objectUrl);

      return () => URL.revokeObjectURL(objectUrl);
    }

    setPreview(form.image.trim());
  }, [selectedImage, form.image]);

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

  function handleImageChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];

    if (!file) {
      setSelectedImage(null);
      return;
    }

    if (!file.type.startsWith("image/")) {
      setError("Please choose a valid image file.");
      e.target.value = "";
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Image must be 5 MB or less.");
      e.target.value = "";
      return;
    }

    setError("");
    setSelectedImage(file);
  }

  async function uploadImage(token: string): Promise<string> {
    if (!selectedImage) return form.image.trim();

    const imageData = new FormData();
    imageData.append("image", selectedImage);

    setUploading(true);

    try {
      const response = await fetch(`${API_BASE}/api/upload`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: imageData,
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Image upload failed.");
      }

      return data.imageUrl;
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
      const imageUrl = await uploadImage(token);

      const productData = {
        name: form.name.trim(),
        category: form.category.trim(),
        price,
        description: form.description.trim(),
        image: imageUrl,
        features: form.features
          .split("\n")
          .map((feature) => feature.trim())
          .filter(Boolean),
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
    setSelectedImage(null);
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
    setSelectedImage(null);
    setPreview("");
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
                Upload Image (maximum 5 MB)
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="w-full rounded-xl border border-[#DCE5E1] bg-[#FBFDFC] p-3 text-sm text-gray-700 file:mr-3 file:rounded-lg file:border-0 file:bg-[#EAF4F1] file:px-4 file:py-2 file:font-semibold file:text-[#205B55]"
              />

              {selectedImage && (
                <p className="mt-2 text-xs text-[#2E7770]">
                  Selected: {selectedImage.name}
                </p>
              )}

              {preview && (
                <div className="mt-4 inline-block rounded-xl border border-[#E3ECE7] bg-[#F5FAF9] p-2">
                  <p className="mb-2 text-xs font-semibold text-[#72817B]">Image Preview</p>
                  <img
                    src={preview}
                    alt="Product preview"
                    className="h-40 w-40 rounded-lg object-cover"
                  />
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
