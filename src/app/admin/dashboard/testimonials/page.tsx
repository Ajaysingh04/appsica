"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Icon } from "@iconify/react";

interface ITestimonial {
  _id: string;
  name: string;
  position: string;
  review: string;
  rating: number;
  avatarUrl?: string;
  projectUrl?: string;
  playStoreUrl?: string;
  appStoreUrl?: string;
  isActive: boolean;
  order: number;
  createdAt: string;
}

interface FormState {
  name: string;
  position: string;
  review: string;
  rating: number;
  avatarUrl: string;
  projectUrl: string;
  playStoreUrl: string;
  appStoreUrl: string;
  isActive: boolean;
  order: number;
}

const emptyForm: FormState = {
  name: "",
  position: "",
  review: "",
  rating: 5,
  avatarUrl: "",
  projectUrl: "",
  playStoreUrl: "",
  appStoreUrl: "",
  isActive: true,
  order: 0,
};

export default function AdminTestimonialsPage() {
  const [items, setItems] = useState<ITestimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const showToast = (type: "success" | "error", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchTestimonials = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/testimonials");
      if (!res.ok) throw new Error("Failed to load");
      const data = await res.json();
      setItems(data.testimonials || []);
    } catch {
      showToast("error", "Failed to load client feedbacks.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTestimonials();
  }, []);

  const stats = useMemo(() => {
    const active = items.filter((i) => i.isActive).length;
    const inactive = items.length - active;
    const withProjectLink = items.filter((i) =>
      Boolean(i.projectUrl || i.playStoreUrl || i.appStoreUrl)
    ).length;
    return { total: items.length, active, inactive, withProjectLink };
  }, [items]);

  const filteredItems = useMemo(() => {
    if (filter === "active") return items.filter((i) => i.isActive);
    if (filter === "inactive") return items.filter((i) => !i.isActive);
    return items;
  }, [items, filter]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEditModal = (item: ITestimonial) => {
    setEditingId(item._id);
    setForm({
      name: item.name,
      position: item.position,
      review: item.review,
      rating: item.rating || 5,
      avatarUrl: item.avatarUrl || "",
      projectUrl: item.projectUrl || "",
      playStoreUrl: item.playStoreUrl || "",
      appStoreUrl: item.appStoreUrl || "",
      isActive: item.isActive,
      order: item.order || 0,
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok || !data.url) {
        throw new Error(data.error || "Image upload failed");
      }
      setForm((prev) => ({ ...prev, avatarUrl: data.url }));
      showToast("success", "Client photo uploaded successfully.");
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Image upload failed";
      showToast("error", message);
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.position.trim() || !form.review.trim()) {
      showToast("error", "Please fill client name, project/role, and feedback.");
      return;
    }

    try {
      setSaving(true);
      const url = editingId
        ? `/api/admin/testimonials/${editingId}`
        : "/api/admin/testimonials";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to save feedback");
      }

      if (editingId) {
        setItems((prev) =>
          prev.map((item) => (item._id === editingId ? data.testimonial : item))
        );
        showToast("success", "Client feedback updated.");
      } else {
        setItems((prev) => [data.testimonial, ...prev]);
        showToast("success", "New client feedback added.");
      }
      setModalOpen(false);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to save feedback";
      showToast("error", message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (item: ITestimonial) => {
    try {
      setTogglingId(item._id);
      const nextActive = !item.isActive;
      const res = await fetch(`/api/admin/testimonials/${item._id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: nextActive }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update status");

      setItems((prev) =>
        prev.map((t) => (t._id === item._id ? data.testimonial : t))
      );
      showToast(
        "success",
        nextActive
          ? `"${item.name}" review is now Active on the website.`
          : `"${item.name}" review has been Deactivated.`
      );
    } catch {
      showToast("error", "Could not update review status.");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (item: ITestimonial) => {
    if (!confirm(`Delete feedback from "${item.name}"? This cannot be undone.`)) return;
    try {
      setDeletingId(item._id);
      const res = await fetch(`/api/admin/testimonials/${item._id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Delete failed");
      setItems((prev) => prev.filter((t) => t._id !== item._id));
      showToast("success", "Feedback deleted.");
    } catch {
      showToast("error", "Failed to delete feedback.");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-slate-50">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed top-5 right-5 z-50 flex items-center gap-2.5 rounded-xl px-4 py-3 text-sm font-semibold shadow-xl border transition-all ${
            toast.type === "success"
              ? "bg-emerald-950 text-emerald-100 border-emerald-500/40"
              : "bg-rose-950 text-rose-100 border-rose-500/40"
          }`}
        >
          <Icon
            icon={toast.type === "success" ? "solar:check-circle-bold" : "solar:danger-circle-bold"}
            width={18}
            height={18}
          />
          <span>{toast.text}</span>
        </div>
      )}

      {/* Header */}
      <div className="shrink-0 border-b border-slate-200 bg-white px-6 py-5 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              Client Feedbacks & Reviews
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Add real client testimonials, upload client photos, attach live project verification links, or deactivate older reviews.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={fetchTestimonials}
              className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
            >
              <Icon icon="solar:restart-bold" width={16} height={16} />
              Refresh
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-blue-700 flex items-center gap-2 cursor-pointer"
            >
              <Icon icon="solar:add-circle-bold" width={18} height={18} />
              Add Client Feedback
            </button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Total Reviews
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{stats.total}</p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 px-4 py-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              Active on Site
            </p>
            <p className="mt-1 text-2xl font-extrabold text-emerald-700">{stats.active}</p>
          </div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
              Deactivated
            </p>
            <p className="mt-1 text-2xl font-extrabold text-amber-700">{stats.inactive}</p>
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50/60 px-4 py-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
              With Live Link
            </p>
            <p className="mt-1 text-2xl font-extrabold text-blue-700">{stats.withProjectLink}</p>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="mt-4 flex items-center gap-2">
          {(["all", "active", "inactive"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-bold capitalize transition cursor-pointer ${
                filter === tab
                  ? "bg-slate-900 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Content List */}
      <div className="min-h-0 flex-1 overflow-y-auto px-6 py-6 sm:px-8">
        {loading ? (
          <div className="flex h-48 items-center justify-center text-slate-500">
            <Icon icon="eos-icons:loading" width={28} height={28} className="animate-spin" />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Icon
              icon="solar:star-circle-bold-duotone"
              width={48}
              height={48}
              className="mx-auto text-slate-400 mb-3"
            />
            <p className="text-base font-bold text-slate-800">
              {items.length === 0 ? "No Real Client Feedbacks Added Yet" : "No Matching Reviews"}
            </p>
            <p className="text-sm text-slate-500 mt-1 max-w-md mx-auto">
              Add your real client reviews with their photo and live project URL so visitors can verify real work.
            </p>
            {items.length === 0 && (
              <button
                type="button"
                onClick={openAddModal}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-blue-700 cursor-pointer"
              >
                <Icon icon="solar:add-circle-bold" width={18} height={18} />
                Add First Client Feedback
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pb-12">
            {filteredItems.map((item) => (
              <div
                key={item._id}
                className={`rounded-2xl border bg-white p-6 shadow-sm transition flex flex-col justify-between ${
                  item.isActive
                    ? "border-slate-200 hover:shadow-md"
                    : "border-slate-200/80 bg-slate-50/70 opacity-80"
                }`}
              >
                <div>
                  {/* Top Row: Stars + Status Badge */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div className="flex items-center gap-1">
                      {[...Array(5)].map((_, idx) => (
                        <Icon
                          key={idx}
                          icon="mdi:star"
                          width={18}
                          height={18}
                          className={
                            idx < (item.rating || 5)
                              ? "text-amber-400"
                              : "text-slate-200"
                          }
                        />
                      ))}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        item.isActive
                          ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                          : "bg-slate-200 text-slate-600 border border-slate-300"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          item.isActive ? "bg-emerald-500" : "bg-slate-500"
                        }`}
                      />
                      {item.isActive ? "Active on Site" : "Deactivated"}
                    </span>
                  </div>

                  {/* Review Quote */}
                  <p className="text-sm text-slate-700 leading-relaxed mb-5">
                    &ldquo;{item.review}&rdquo;
                  </p>
                </div>

                <div>
                  {/* Client Info + Live Project Link */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <div className="flex items-center gap-3">
                      {item.avatarUrl ? (
                        <img
                          src={item.avatarUrl}
                          alt={item.name}
                          className="h-11 w-11 rounded-full object-cover border border-slate-200"
                        />
                      ) : (
                        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-600 text-sm font-bold text-white">
                          {item.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <h3 className="text-sm font-bold text-slate-900">{item.name}</h3>
                        <p className="text-xs font-semibold text-blue-600">{item.position}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {item.projectUrl && (
                        <a
                          href={item.projectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-bold text-blue-700 border border-blue-200 hover:bg-blue-100 transition"
                        >
                          <Icon icon="solar:globe-bold" width={14} height={14} />
                          Website
                        </a>
                      )}
                      {item.playStoreUrl && (
                        <a
                          href={item.playStoreUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-xs font-bold text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition"
                        >
                          <Icon icon="logos:google-play-icon" width={13} height={13} />
                          Play Store
                        </a>
                      )}
                      {item.appStoreUrl && (
                        <a
                          href={item.appStoreUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-bold text-slate-800 border border-slate-300 hover:bg-slate-200 transition"
                        >
                          <Icon icon="ic:baseline-apple" width={15} height={15} />
                          App Store
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
                    <button
                      type="button"
                      disabled={togglingId === item._id}
                      onClick={() => handleToggleActive(item)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50 ${
                        item.isActive
                          ? "border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                          : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      }`}
                    >
                      <Icon
                        icon={item.isActive ? "solar:eye-closed-bold" : "solar:eye-bold"}
                        width={14}
                        height={14}
                      />
                      {item.isActive ? "Deactivate" : "Activate"}
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition flex items-center gap-1.5 cursor-pointer"
                    >
                      <Icon icon="solar:pen-bold" width={14} height={14} />
                      Edit
                    </button>

                    <button
                      type="button"
                      disabled={deletingId === item._id}
                      onClick={() => handleDelete(item)}
                      className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Icon icon="solar:trash-bin-trash-bold" width={14} height={14} />
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4 mb-5">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? "Edit Client Feedback" : "Add Real Client Feedback"}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  This review will appear in the &ldquo;Client Validation&rdquo; section on the Home page when active.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <Icon icon="solar:close-circle-bold" width={22} height={22} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Client Photo Upload */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">
                  Client Photo
                </label>
                <div className="flex flex-wrap items-center gap-4">
                  {form.avatarUrl ? (
                    <img
                      src={form.avatarUrl}
                      alt="Client preview"
                      className="h-14 w-14 rounded-full object-cover border border-slate-200"
                    />
                  ) : (
                    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400 border border-slate-200">
                      <Icon icon="solar:user-bold" width={24} height={24} />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 cursor-pointer transition">
                      <Icon
                        icon={uploadingImage ? "eos-icons:loading" : "solar:upload-bold"}
                        width={16}
                        height={16}
                        className={uploadingImage ? "animate-spin" : ""}
                      />
                      {uploadingImage ? "Uploading..." : "Upload Photo"}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleImageUpload}
                        disabled={uploadingImage}
                        className="hidden"
                      />
                    </label>
                    {form.avatarUrl && (
                      <button
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, avatarUrl: "" }))}
                        className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
                <input
                  type="url"
                  placeholder="Or paste image URL (optional)"
                  value={form.avatarUrl}
                  onChange={(e) => setForm((prev) => ({ ...prev, avatarUrl: e.target.value }))}
                  className="mt-2.5 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-700 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Client Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={form.name}
                    onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Project / Role *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. RoshDash Quick-Commerce"
                    value={form.position}
                    onChange={(e) => setForm((prev) => ({ ...prev, position: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Live Verification Links (Optional)
                </p>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Live Website URL
                  </label>
                  <input
                    type="text"
                    placeholder="https://client-website.com"
                    value={form.projectUrl}
                    onChange={(e) => setForm((prev) => ({ ...prev, projectUrl: e.target.value }))}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Google Play Store Link
                    </label>
                    <input
                      type="text"
                      placeholder="https://play.google.com/store/apps/..."
                      value={form.playStoreUrl}
                      onChange={(e) => setForm((prev) => ({ ...prev, playStoreUrl: e.target.value }))}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                      Apple App Store Link
                    </label>
                    <input
                      type="text"
                      placeholder="https://apps.apple.com/app/..."
                      value={form.appStoreUrl}
                      onChange={(e) => setForm((prev) => ({ ...prev, appStoreUrl: e.target.value }))}
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  When a visitor clicks the review card, they will see these links to verify the real website or mobile app.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Client Feedback Text *
                </label>
                <textarea
                  required
                  rows={4}
                  placeholder="Write what the client said about your work..."
                  value={form.review}
                  onChange={(e) => setForm((prev) => ({ ...prev, review: e.target.value }))}
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                    Star Rating
                  </label>
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, rating: star }))}
                        className="p-1 cursor-pointer transition hover:scale-110"
                      >
                        <Icon
                          icon="mdi:star"
                          width={24}
                          height={24}
                          className={
                            star <= form.rating ? "text-amber-400" : "text-slate-200"
                          }
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <div>
                    <p className="text-xs font-bold text-slate-800">Active on Website</p>
                    <p className="text-[11px] text-slate-500">Uncheck to hide old review</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, isActive: e.target.checked }))
                    }
                    className="h-4 w-4 accent-blue-600 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImage}
                  className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-bold text-white shadow-sm hover:bg-blue-700 disabled:opacity-60 cursor-pointer flex items-center gap-2"
                >
                  {saving && <Icon icon="eos-icons:loading" width={16} height={16} className="animate-spin" />}
                  {editingId ? "Save Changes" : "Publish Feedback"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

