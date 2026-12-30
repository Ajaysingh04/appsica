"use client";

import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@iconify/react";

interface ITestimonial {
  _id: string;
  name: string;
  position: string;
  city?: string;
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
  city: string;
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
  city: "",
  review: "",
  rating: 5,
  avatarUrl: "",
  projectUrl: "",
  playStoreUrl: "",
  appStoreUrl: "",
  isActive: true,
  order: 0,
};

const cardColorThemes = [
  {
    name: "green",
    bar: "from-emerald-500 to-teal-500",
    card: "border-emerald-200 bg-gradient-to-br from-emerald-50/80 via-white to-white hover:border-emerald-300",
    avatarRing: "ring-emerald-400/40 bg-emerald-600",
    roleText: "text-emerald-700",
  },
  {
    name: "red",
    bar: "from-rose-500 to-pink-500",
    card: "border-rose-200 bg-gradient-to-br from-rose-50/80 via-white to-white hover:border-rose-300",
    avatarRing: "ring-rose-400/40 bg-rose-600",
    roleText: "text-rose-700",
  },
  {
    name: "blue",
    bar: "from-blue-600 to-sky-500",
    card: "border-blue-200 bg-gradient-to-br from-blue-50/80 via-white to-white hover:border-blue-300",
    avatarRing: "ring-blue-400/40 bg-blue-600",
    roleText: "text-blue-700",
  },
  {
    name: "orange",
    bar: "from-amber-500 to-orange-500",
    card: "border-amber-200 bg-gradient-to-br from-amber-50/80 via-white to-white hover:border-amber-300",
    avatarRing: "ring-amber-400/40 bg-amber-600",
    roleText: "text-amber-700",
  },
  {
    name: "violet",
    bar: "from-violet-600 to-indigo-500",
    card: "border-violet-200 bg-gradient-to-br from-violet-50/80 via-white to-white hover:border-violet-300",
    avatarRing: "ring-violet-400/40 bg-violet-600",
    roleText: "text-violet-700",
  },
];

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
  const [citySuggestions, setCitySuggestions] = useState<{ label: string; full: string }[]>([]);
  const [citySearching, setCitySearching] = useState(false);
  const [showCityDropdown, setShowCityDropdown] = useState(false);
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

  useEffect(() => {
    if (!modalOpen || !showCityDropdown) return;
    const q = form.city.trim();
    if (q.length < 2) {
      setCitySuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        setCitySearching(true);
        const res = await fetch(`/api/admin/geocode?q=${encodeURIComponent(q)}`);
        if (!res.ok) return;
        const data = await res.json();
        setCitySuggestions(data.suggestions || []);
      } catch {
        setCitySuggestions([]);
      } finally {
        setCitySearching(false);
      }
    }, 320);

    return () => clearTimeout(timer);
  }, [form.city, modalOpen, showCityDropdown]);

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
      city: item.city || "",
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
      <div className="shrink-0 border-b border-slate-200 bg-white px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Client Feedbacks & Reviews
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
              Manage verified client reviews, photos, city, and live website/app links.
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={fetchTestimonials}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
            >
              <Icon icon="solar:restart-bold" width={15} height={15} />
              Refresh
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-3.5 py-2 text-xs sm:text-sm font-bold text-white shadow-md shadow-blue-600/20 transition hover:from-blue-700 hover:to-indigo-700 flex items-center gap-1.5 cursor-pointer"
            >
              <Icon icon="solar:add-circle-bold" width={17} height={17} />
              Add Feedback
            </button>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50 to-white px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                Total Reviews
              </p>
              <p className="mt-0.5 text-xl font-extrabold text-slate-900">{stats.total}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600/10 text-blue-600">
              <Icon icon="solar:star-circle-bold" width={20} height={20} />
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                Active on Site
              </p>
              <p className="mt-0.5 text-xl font-extrabold text-emerald-700">{stats.active}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600/10 text-emerald-600">
              <Icon icon="solar:check-circle-bold" width={20} height={20} />
            </div>
          </div>

          <div className="rounded-xl border border-rose-200 bg-gradient-to-br from-rose-50 to-white px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
                Deactivated
              </p>
              <p className="mt-0.5 text-xl font-extrabold text-rose-700">{stats.inactive}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-rose-600/10 text-rose-600">
              <Icon icon="solar:eye-closed-bold" width={20} height={20} />
            </div>
          </div>

          <div className="rounded-xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-violet-700">
                With Live Link
              </p>
              <p className="mt-0.5 text-xl font-extrabold text-violet-700">{stats.withProjectLink}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-600/10 text-violet-600">
              <Icon icon="solar:link-circle-bold" width={20} height={20} />
            </div>
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          {(["all", "active", "inactive"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold capitalize transition cursor-pointer ${
                filter === tab
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Content List */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex h-48 items-center justify-center text-slate-500">
            <Icon icon="eos-icons:loading" width={28} height={28} className="animate-spin" />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Icon
              icon="solar:star-circle-bold-duotone"
              width={44}
              height={44}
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
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-bold text-white hover:bg-blue-700 cursor-pointer"
              >
                <Icon icon="solar:add-circle-bold" width={18} height={18} />
                Add First Client Feedback
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 pb-10">
            {filteredItems.map((item, idx) => {
              const theme = cardColorThemes[idx % cardColorThemes.length];
              return (
                <div
                  key={item._id}
                  className={`relative overflow-hidden rounded-2xl border shadow-sm transition-all duration-200 flex flex-col justify-between ${
                    item.isActive
                      ? `${theme.card} hover:shadow-md hover:-translate-y-0.5`
                      : "border-slate-200 bg-slate-100/80 opacity-75"
                  }`}
                >
                  {/* Top Colorful Accent Strip */}
                  <div className={`h-1.5 w-full bg-gradient-to-r ${theme.bar}`} />

                  <div className="p-4 flex flex-col flex-1 justify-between">
                    <div>
                      {/* Top Row: Stars + Status Badge */}
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-0.5">
                          {[...Array(5)].map((_, starIdx) => (
                            <Icon
                              key={starIdx}
                              icon="mdi:star"
                              width={15}
                              height={15}
                              className={
                                starIdx < (item.rating || 5)
                                  ? "text-amber-400"
                                  : "text-slate-200"
                              }
                            />
                          ))}
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            item.isActive
                              ? "bg-emerald-100/80 text-emerald-800 border border-emerald-200"
                              : "bg-slate-200 text-slate-600 border border-slate-300"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              item.isActive ? "bg-emerald-500" : "bg-slate-500"
                            }`}
                          />
                          {item.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>

                      {/* Compact Review Quote */}
                      <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed line-clamp-3 mb-3">
                        &ldquo;{item.review}&rdquo;
                      </p>
                    </div>

                    <div>
                      {/* Client Info */}
                      <div className="flex items-center gap-2.5 border-t border-slate-200/70 pt-3">
                        {item.avatarUrl ? (
                          <img
                            src={item.avatarUrl}
                            alt={item.name}
                            className={`h-9 w-9 shrink-0 rounded-full object-cover ring-2 ${theme.avatarRing}`}
                          />
                        ) : (
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ring-2 ${theme.avatarRing}`}
                          >
                            {item.name.slice(0, 2).toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                            {item.name}
                          </h3>
                          <p className={`text-[11px] font-semibold truncate ${theme.roleText}`}>
                            {item.position}
                            {item.city ? ` • ${item.city}` : ""}
                          </p>
                        </div>
                      </div>

                      {/* Verification Links */}
                      {(item.projectUrl || item.playStoreUrl || item.appStoreUrl) && (
                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                          {item.projectUrl && (
                            <a
                              href={item.projectUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-2 py-1 text-[11px] font-bold text-blue-700 border border-blue-200 hover:bg-blue-100 transition"
                            >
                              <Icon icon="solar:globe-bold" width={12} height={12} />
                              Web
                            </a>
                          )}
                          {item.playStoreUrl && (
                            <a
                              href={item.playStoreUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-1 text-[11px] font-bold text-emerald-700 border border-emerald-200 hover:bg-emerald-100 transition"
                            >
                              <Icon icon="logos:google-play-icon" width={11} height={11} />
                              Play Store
                            </a>
                          )}
                          {item.appStoreUrl && (
                            <a
                              href={item.appStoreUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2 py-1 text-[11px] font-bold text-slate-800 border border-slate-300 hover:bg-slate-200 transition"
                            >
                              <Icon icon="ic:baseline-apple" width={13} height={13} />
                              App Store
                            </a>
                          )}
                        </div>
                      )}

                      {/* Compact Actions */}
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-200/70 pt-2.5">
                        <button
                          type="button"
                          disabled={togglingId === item._id}
                          onClick={() => handleToggleActive(item)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition flex items-center gap-1 cursor-pointer disabled:opacity-50 ${
                            item.isActive
                              ? "border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                              : "border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          }`}
                        >
                          <Icon
                            icon={item.isActive ? "solar:eye-closed-bold" : "solar:eye-bold"}
                            width={13}
                            height={13}
                          />
                          {item.isActive ? "Deactivate" : "Activate"}
                        </button>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition flex items-center gap-1 cursor-pointer"
                          >
                            <Icon icon="solar:pen-bold" width={12} height={12} />
                            Edit
                          </button>

                          <button
                            type="button"
                            disabled={deletingId === item._id}
                            onClick={() => handleDelete(item)}
                            className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 transition flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            <Icon icon="solar:trash-bin-trash-bold" width={12} height={12} />
                            Delete
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Modal (rendered via Portal so it is never clipped by sidebar) */}
      {modalOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/65 p-3 sm:p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-2xl border border-slate-200"
            >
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

              <div className="relative">
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                  Client City / Location (Optional)
                </label>
                <div className="relative">
                  <Icon
                    icon="solar:map-point-bold"
                    width={17}
                    height={17}
                    className="absolute left-3.5 top-1/2 -translate-y-1/2 text-blue-600 pointer-events-none"
                  />
                  <input
                    type="text"
                    placeholder="Type city name (e.g. Delhi, Indore, Dubai)..."
                    value={form.city}
                    onFocus={() => setShowCityDropdown(true)}
                    onBlur={() => setTimeout(() => setShowCityDropdown(false), 180)}
                    onChange={(e) => {
                      setForm((prev) => ({ ...prev, city: e.target.value }));
                      setShowCityDropdown(true);
                    }}
                    className="w-full rounded-xl border border-slate-200 pl-10 pr-9 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                  />
                  {citySearching && (
                    <Icon
                      icon="eos-icons:loading"
                      width={16}
                      height={16}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 animate-spin"
                    />
                  )}
                </div>

                {showCityDropdown && citySuggestions.length > 0 && (
                  <div className="absolute z-20 mt-1.5 w-full rounded-xl border border-slate-200 bg-white shadow-xl max-h-52 overflow-y-auto py-1">
                    {citySuggestions.map((item, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setForm((prev) => ({ ...prev, city: item.label }));
                          setShowCityDropdown(false);
                          setCitySuggestions([]);
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-blue-50 flex items-center gap-2.5 transition cursor-pointer"
                      >
                        <Icon
                          icon="solar:map-point-bold"
                          width={16}
                          height={16}
                          className="text-blue-600 shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-800 truncate">
                            {item.label}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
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
        </div>,
        document.body
      )}
    </div>
  );
}

