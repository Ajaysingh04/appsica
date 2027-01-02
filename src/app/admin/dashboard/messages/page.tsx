"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@iconify/react";

interface IMessage {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  message: string;
  source?: string;
  projectName?: string;
  project?: string;
  createdAt: string;
  jobApplicationId?: string;
  resumeFilename?: string;
  resumeUrl?: string;
}

const cardThemes = [
  {
    bar: "from-emerald-500 to-teal-500",
    card: "border-emerald-200 bg-gradient-to-br from-emerald-50/80 via-white to-white hover:border-emerald-300",
    badge: "bg-emerald-100 text-emerald-800 border-emerald-200",
    avatar: "bg-emerald-600 ring-emerald-400/30",
    accent: "text-emerald-700",
  },
  {
    bar: "from-rose-500 to-pink-500",
    card: "border-rose-200 bg-gradient-to-br from-rose-50/80 via-white to-white hover:border-rose-300",
    badge: "bg-rose-100 text-rose-800 border-rose-200",
    avatar: "bg-rose-600 ring-rose-400/30",
    accent: "text-rose-700",
  },
  {
    bar: "from-blue-600 to-sky-500",
    card: "border-blue-200 bg-gradient-to-br from-blue-50/80 via-white to-white hover:border-blue-300",
    badge: "bg-blue-100 text-blue-800 border-blue-200",
    avatar: "bg-blue-600 ring-blue-400/30",
    accent: "text-blue-700",
  },
  {
    bar: "from-amber-500 to-orange-500",
    card: "border-amber-200 bg-gradient-to-br from-amber-50/80 via-white to-white hover:border-amber-300",
    badge: "bg-amber-100 text-amber-800 border-amber-200",
    avatar: "bg-amber-600 ring-amber-400/30",
    accent: "text-amber-700",
  },
  {
    bar: "from-violet-600 to-indigo-500",
    card: "border-violet-200 bg-gradient-to-br from-violet-50/80 via-white to-white hover:border-violet-300",
    badge: "bg-violet-100 text-violet-800 border-violet-200",
    avatar: "bg-violet-600 ring-violet-400/30",
    accent: "text-violet-700",
  },
];

function parseMessageMeta(item: IMessage) {
  const isCareer =
    item.source === "career-application" ||
    Boolean(item.projectName && /Role:/i.test(item.projectName)) ||
    Boolean(item.project && /Resume:/i.test(item.project)) ||
    Boolean(item.message && /\[Resume:/i.test(item.message));

  let roleName = "";
  if (isCareer && item.projectName) {
    const m = item.projectName.match(/Role:\s*([^|]+)/i);
    roleName = m ? m[1].trim() : item.projectName.trim();
  }

  let resumeLink = "";
  const resumeMatch = item.message?.match(/\[Resume:\s*(https?:\/\/[^\]]+)\]/i);
  if (resumeMatch) {
    resumeLink = resumeMatch[1].trim();
  }

  return { isCareer, roleName, resumeLink };
}

export default function AdminMessagesPage() {
  const [messages, setMessages] = useState<IMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<"all" | "leads" | "roles">("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");
  const [selectedMessage, setSelectedMessage] = useState<IMessage | null>(null);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/messages");
      if (!res.ok) return;
      const data = await res.json();
      setMessages(data.messages || []);
    } catch (err) {
      console.error("Failed to load messages:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
  }, []);

  const enrichedMessages = useMemo(() => {
    return messages.map((m) => ({
      ...m,
      meta: parseMessageMeta(m),
    }));
  }, [messages]);

  const stats = useMemo(() => {
    const total = enrichedMessages.length;
    const rolesCount = enrichedMessages.filter((m) => m.meta.isCareer).length;
    const leadsCount = total - rolesCount;
    const todayStr = new Date().toDateString();
    const todayCount = enrichedMessages.filter(
      (m) => new Date(m.createdAt).toDateString() === todayStr
    ).length;
    return { total, leadsCount, rolesCount, todayCount };
  }, [enrichedMessages]);

  const uniqueRoles = useMemo(() => {
    const set = new Set<string>();
    for (const m of enrichedMessages) {
      if (m.meta.isCareer && m.meta.roleName) {
        set.add(m.meta.roleName);
      }
    }
    return Array.from(set).sort();
  }, [enrichedMessages]);

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = enrichedMessages.filter((m) => {
      if (categoryFilter === "leads" && m.meta.isCareer) return false;
      if (categoryFilter === "roles" && !m.meta.isCareer) return false;
      if (roleFilter !== "all" && m.meta.roleName !== roleFilter) return false;

      if (q) {
        const hay = `${m.name} ${m.email} ${m.phone || ""} ${m.projectName || ""} ${
          m.message
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      const ta = new Date(a.createdAt).getTime();
      const tb = new Date(b.createdAt).getTime();
      return sortOrder === "newest" ? tb - ta : ta - tb;
    });
  }, [enrichedMessages, categoryFilter, roleFilter, searchQuery, sortOrder]);

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this message?")) return;
    try {
      setDeletingId(id);
      const res = await fetch(`/api/admin/messages?id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setMessages((prev) => prev.filter((m) => m._id !== id));
        if (selectedMessage?._id === id) setSelectedMessage(null);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-slate-50">
      {/* Header + Stats + Filters */}
      <div className="shrink-0 border-b border-slate-200 bg-white px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Client Inquiries &amp; Leads
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
              Filter client project inquiries separately from job role applicants.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchMessages}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
          >
            <Icon icon="solar:restart-bold" width={15} height={15} />
            Refresh
          </button>
        </div>

        {/* Summary Stats */}
        <div className="mt-4 grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          <div className="rounded-xl border border-blue-200 bg-gradient-to-br from-blue-50 to-white px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                Total Messages
              </p>
              <p className="mt-0.5 text-xl font-extrabold text-slate-900">{stats.total}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600/10 text-blue-600">
              <Icon icon="solar:inbox-bold" width={20} height={20} />
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-gradient-to-br from-emerald-50 to-white px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                Client Leads
              </p>
              <p className="mt-0.5 text-xl font-extrabold text-emerald-700">{stats.leadsCount}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-600/10 text-emerald-600">
              <Icon icon="solar:user-speak-bold" width={20} height={20} />
            </div>
          </div>

          <div className="rounded-xl border border-violet-200 bg-gradient-to-br from-violet-50 to-white px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-violet-700">
                Job / Role Applicants
              </p>
              <p className="mt-0.5 text-xl font-extrabold text-violet-700">{stats.rolesCount}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-violet-600/10 text-violet-600">
              <Icon icon="solar:case-round-bold" width={20} height={20} />
            </div>
          </div>

          <div className="rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white px-3.5 py-2.5 flex items-center justify-between">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-amber-700">
                Received Today
              </p>
              <p className="mt-0.5 text-xl font-extrabold text-amber-700">{stats.todayCount}</p>
            </div>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-600/10 text-amber-600">
              <Icon icon="solar:calendar-bold" width={20} height={20} />
            </div>
          </div>
        </div>

        {/* Category Tabs + Search + Role & Sort Filters */}
        <div className="mt-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setCategoryFilter("all");
                setRoleFilter("all");
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                categoryFilter === "all"
                  ? "bg-slate-900 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              All ({stats.total})
            </button>
            <button
              type="button"
              onClick={() => {
                setCategoryFilter("leads");
                setRoleFilter("all");
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                categoryFilter === "leads"
                  ? "bg-emerald-600 text-white shadow-xs"
                  : "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
              }`}
            >
              <Icon icon="solar:user-speak-bold" width={14} height={14} />
              Client Leads ({stats.leadsCount})
            </button>
            <button
              type="button"
              onClick={() => setCategoryFilter("roles")}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer flex items-center gap-1.5 ${
                categoryFilter === "roles"
                  ? "bg-violet-600 text-white shadow-xs"
                  : "bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100"
              }`}
            >
              <Icon icon="solar:case-round-bold" width={14} height={14} />
              Job Roles ({stats.rolesCount})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative flex-1 sm:flex-initial min-w-[200px]">
              <Icon
                icon="solar:magnifer-linear"
                width={15}
                height={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                placeholder="Search name, email, skills..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
            </div>

            {/* Role Dropdown (shown when All or Job Roles selected) */}
            {categoryFilter !== "leads" && uniqueRoles.length > 0 && (
              <select
                value={roleFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  setRoleFilter(val);
                  if (val !== "all") setCategoryFilter("roles");
                }}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none cursor-pointer"
              >
                <option value="all">All Job Roles</option>
                {uniqueRoles.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            )}

            {/* Sort */}
            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value as "newest" | "oldest")}
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none cursor-pointer"
            >
              <option value="newest">Latest First</option>
              <option value="oldest">Oldest First</option>
            </select>
          </div>
        </div>
      </div>

      {/* Cards Grid */}
      <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex h-48 items-center justify-center text-slate-500">
            <Icon icon="eos-icons:loading" width={28} height={28} className="animate-spin" />
          </div>
        ) : filteredMessages.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <Icon
              icon="solar:letter-unread-linear"
              width={44}
              height={44}
              className="mx-auto text-slate-400 mb-3"
            />
            <p className="text-base font-bold text-slate-800">No Matching Inquiries Found</p>
            <p className="text-sm text-slate-500 mt-1">
              Try clearing your search or switching category tabs.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 pb-10">
            {filteredMessages.map((item, idx) => {
              const theme = cardThemes[idx % cardThemes.length];
              return (
                <div
                  key={item._id}
                  className={`relative overflow-hidden rounded-2xl border shadow-sm transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 flex flex-col justify-between ${theme.card}`}
                >
                  {/* Top Colorful Accent Strip */}
                  <div className={`h-1.5 w-full bg-gradient-to-r ${theme.bar}`} />

                  <div className="p-4 flex flex-col flex-1 justify-between">
                    <div>
                      {/* Top Row: Category Badge + Date */}
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                            item.meta.isCareer
                              ? "bg-violet-100 text-violet-800 border-violet-200"
                              : "bg-emerald-100 text-emerald-800 border-emerald-200"
                          }`}
                        >
                          <Icon
                            icon={
                              item.meta.isCareer
                                ? "solar:case-round-bold"
                                : "solar:user-speak-bold"
                            }
                            width={11}
                            height={11}
                          />
                          {item.meta.isCareer ? "Job Role" : "Client Lead"}
                        </span>
                        <span className="text-[11px] font-medium text-slate-400">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      {/* Sender Info */}
                      <div className="flex items-center gap-2.5 mb-2.5">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ring-2 ${theme.avatar}`}
                        >
                          {item.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-bold text-slate-900 truncate">
                            {item.name}
                          </h3>
                          {item.meta.roleName ? (
                            <p className={`text-[11px] font-semibold truncate ${theme.accent}`}>
                              {item.meta.roleName}
                            </p>
                          ) : item.projectName ? (
                            <p className={`text-[11px] font-semibold truncate ${theme.accent}`}>
                              {item.projectName}
                            </p>
                          ) : (
                            <p className="text-[11px] text-slate-500 truncate">{item.email}</p>
                          )}
                        </div>
                      </div>

                      {/* Contact Quick Links */}
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600 mb-3">
                        <a
                          href={`mailto:${item.email}`}
                          className="inline-flex items-center gap-1 text-blue-600 hover:underline font-medium truncate max-w-full"
                        >
                          <Icon icon="solar:letter-bold" width={13} height={13} />
                          <span className="truncate">{item.email}</span>
                        </a>
                        {item.phone && (
                          <a
                            href={`tel:${item.phone.replace(/\s+/g, "")}`}
                            className="inline-flex items-center gap-1 text-slate-700 hover:text-blue-600 font-medium"
                          >
                            <Icon icon="solar:phone-bold" width={12} height={12} />
                            {item.phone}
                          </a>
                        )}
                      </div>

                      {/* Compact Message Preview */}
                      <p className="text-xs text-slate-700 leading-relaxed line-clamp-3 rounded-xl bg-white/80 border border-slate-200/70 p-2.5 mb-3">
                        {item.message}
                      </p>
                    </div>

                    {/* Footer Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-slate-200/70 pt-2.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedMessage(item)}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50 transition flex items-center gap-1 cursor-pointer"
                        >
                          <Icon icon="solar:eye-bold" width={12} height={12} />
                          View
                        </button>
                        {item.jobApplicationId ? (
                          <a
                            href={`/api/admin/messages/resume?applicationId=${item.jobApplicationId}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title={item.resumeFilename || "View Attached Resume"}
                            className="rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100 transition flex items-center gap-1"
                          >
                            <Icon icon="solar:document-text-bold" width={12} height={12} />
                            Resume
                          </a>
                        ) : (item.resumeUrl || item.meta.resumeLink) ? (
                          <a
                            href={item.resumeUrl || item.meta.resumeLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-bold text-blue-700 hover:bg-blue-100 transition flex items-center gap-1"
                          >
                            <Icon icon="solar:document-text-bold" width={12} height={12} />
                            Resume
                          </a>
                        ) : null}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {item.phone && (
                          <a
                            href={`https://wa.me/${item.phone.replace(/[^\d]/g, "")}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="WhatsApp"
                            className="rounded-lg border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100 transition"
                          >
                            <Icon icon="ic:baseline-whatsapp" width={14} height={14} />
                          </a>
                        )}
                        <a
                          href={`mailto:${item.email}?subject=Re:%20Inquiry%20from%20Appsica%20Technologies`}
                          className="rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-700 transition flex items-center gap-1"
                        >
                          <Icon icon="solar:reply-bold" width={12} height={12} />
                          Reply
                        </a>
                        <button
                          type="button"
                          disabled={deletingId === item._id}
                          onClick={() => handleDelete(item._id)}
                          className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-bold text-rose-700 hover:bg-rose-100 transition cursor-pointer disabled:opacity-50"
                        >
                          {deletingId === item._id ? "…" : "Delete"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Full Message Details Modal via Portal */}
      {selectedMessage &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setSelectedMessage(null)}
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-950/65 p-3 sm:p-4 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl max-h-[88vh] overflow-y-auto rounded-2xl bg-white p-5 sm:p-6 shadow-2xl border border-slate-200"
            >
              <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    {selectedMessage.name}
                  </h2>
                  {selectedMessage.projectName && (
                    <p className="mt-1 text-xs font-bold text-blue-600">
                      {selectedMessage.projectName}
                    </p>
                  )}
                  <p className="mt-1 text-xs text-slate-400">
                    {new Date(selectedMessage.createdAt).toLocaleString()}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedMessage(null)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <Icon icon="solar:close-circle-bold" width={22} height={22} />
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3 text-xs sm:text-sm">
                <a
                  href={`mailto:${selectedMessage.email}`}
                  className="inline-flex items-center gap-1.5 font-semibold text-blue-600 hover:underline"
                >
                  <Icon icon="solar:letter-bold" width={16} height={16} />
                  {selectedMessage.email}
                </a>
                {selectedMessage.phone && (
                  <a
                    href={`tel:${selectedMessage.phone.replace(/\s+/g, "")}`}
                    className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-blue-600"
                  >
                    <Icon icon="solar:phone-bold" width={15} height={15} />
                    {selectedMessage.phone}
                  </a>
                )}
              </div>

              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Full Message
                </p>
                <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed break-words">
                  {selectedMessage.message}
                </p>
              </div>

              {(selectedMessage.jobApplicationId ||
                selectedMessage.resumeUrl ||
                parseMessageMeta(selectedMessage).resumeLink) && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600 text-white">
                      <Icon icon="solar:document-text-bold" width={18} height={18} />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
                        Attached Resume
                      </p>
                      <p className="text-xs font-semibold text-slate-800 truncate">
                        {selectedMessage.resumeFilename ||
                          selectedMessage.resumeUrl ||
                          parseMessageMeta(selectedMessage).resumeLink}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {selectedMessage.jobApplicationId ? (
                      <>
                        <a
                          href={`/api/admin/messages/resume?applicationId=${selectedMessage.jobApplicationId}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 transition flex items-center gap-1.5"
                        >
                          <Icon icon="solar:eye-bold" width={14} height={14} />
                          View PDF
                        </a>
                        <a
                          href={`/api/admin/messages/resume?applicationId=${selectedMessage.jobApplicationId}&download=1`}
                          className="rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-xs font-bold text-blue-700 hover:bg-blue-50 transition flex items-center gap-1.5"
                        >
                          <Icon icon="solar:download-bold" width={14} height={14} />
                          Download
                        </a>
                      </>
                    ) : (
                      <a
                        href={
                          selectedMessage.resumeUrl ||
                          parseMessageMeta(selectedMessage).resumeLink
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 transition flex items-center gap-1.5"
                      >
                        <Icon icon="solar:link-circle-bold" width={14} height={14} />
                        Open Resume
                      </a>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
                {selectedMessage.phone && (
                  <a
                    href={`https://wa.me/${selectedMessage.phone.replace(/[^\d]/g, "")}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition flex items-center gap-1.5"
                  >
                    <Icon icon="ic:baseline-whatsapp" width={16} height={16} />
                    WhatsApp
                  </a>
                )}
                <a
                  href={`mailto:${selectedMessage.email}?subject=Re:%20Inquiry%20from%20Appsica%20Technologies`}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700 transition flex items-center gap-1.5"
                >
                  <Icon icon="solar:reply-bold" width={15} height={15} />
                  Reply via Email
                </a>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
