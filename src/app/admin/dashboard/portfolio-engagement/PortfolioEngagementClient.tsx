"use client";

import React, { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import { Icon } from "@iconify/react";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { getDefaultThankYouMessage } from "@/lib/thankYouEmailTemplate";

interface OverviewData {
  totalPortfolioLikes: number;
  totalProjectsLiked: number;
  totalUniqueUsers: number;
  mostPopularProject: {
    title: string;
    slug: string;
    likesCount: number;
  } | null;
  likesToday: number;
  likesThisMonth: number;
}

interface ProjectAnalyticsRow {
  projectId: string;
  title: string;
  slug: string;
  category: string;
  totalLikes: number;
  uniqueUsers: number;
  recentLikes7d: number;
  rank: number;
  popularityLevel: "High" | "Medium" | "Low";
  isMostLiked: boolean;
  isTrending: boolean;
}

interface ActivityRow {
  _id: string;
  userId: string | null;
  visitorId?: string | null;
  isAuthenticated?: boolean;
  projectId: string;
  userName: string;
  userEmail: string;
  projectTitle: string;
  projectSlug: string;
  action: "liked" | "unliked";
  currentlyLiked?: boolean;
  thankedAt?: string | null;
  createdAt: string;
}

interface ChartPoint {
  label: string;
  likes: number;
  unlikes?: number;
}

interface AnalyticsResponse {
  overview: OverviewData;
  projectAnalytics: ProjectAnalyticsRow[];
  charts: {
    projectComparison: { projectId: string; label: string; likes: number; uniqueUsers: number }[];
    dailyLikes: ChartPoint[];
    weeklyEngagement: ChartPoint[];
    monthlyEngagement: ChartPoint[];
  };
}

export default function PortfolioEngagementClient() {
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [activities, setActivities] = useState<ActivityRow[]>([]);
  const [latestFeed, setLatestFeed] = useState<ActivityRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Live polling & Notification Bell state
  const [livePolling, setLivePolling] = useState(true);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>("");
  const [notifications, setNotifications] = useState<ActivityRow[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const seenActivityIdsRef = useRef<Set<string>>(new Set());
  const isInitialLoadRef = useRef(true);

  // Filters & Pagination
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [projectFilter, setProjectFilter] = useState("all");
  const [actionFilter, setActionFilter] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [sortBy, setSortBy] = useState<"latest" | "active_users">("latest");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Active chart tab
  const [chartTab, setChartTab] = useState<"daily" | "weekly" | "monthly">("daily");

  // Thank-You Email Modal state
  const [thankModalOpen, setThankModalOpen] = useState(false);
  const [thankTarget, setThankTarget] = useState<ActivityRow | null>(null);
  const [thankSubject, setThankSubject] = useState("");
  const [thankMessage, setThankMessage] = useState("");
  const [sendingThank, setSendingThank] = useState(false);
  const [thankError, setThankError] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const openThankModal = (act: ActivityRow) => {
    setThankError("");
    setThankTarget(act);
    setThankSubject(`Thank You from Appsica for liking ${act.projectTitle}!`);
    setThankMessage(getDefaultThankYouMessage(act.projectTitle));
    setThankModalOpen(true);
  };

  const handleSendThankYou = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!thankTarget) return;
    setSendingThank(true);
    setThankError("");
    try {
      const res = await fetch("/api/admin/portfolio/thank-you", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: thankTarget.userEmail,
          name: thankTarget.userName,
          projectId: thankTarget.projectId,
          projectTitle: thankTarget.projectTitle,
          subject: thankSubject,
          customMessage: thankMessage,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        const errMsg = data?.error || "Failed to send thank-you email.";
        setThankError(errMsg);
        toast.error(errMsg, { id: "thank-error" });
        return;
      }
      toast.success(`Thank-you email sent to ${thankTarget.userEmail}!`, { id: "thank-success" });
      setThankModalOpen(false);
      setThankTarget(null);
      fetchActivities();
    } catch {
      setThankError("Network error while sending email.");
      toast.error("Network error while sending email.", { id: "thank-error" });
    } finally {
      setSendingThank(false);
    }
  };

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const fetchAnalytics = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/portfolio/project-analytics", {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || "Failed to load analytics");
      }
      setAnalytics({
        overview: data.overview,
        projectAnalytics: data.projectAnalytics || [],
        charts: data.charts,
      });
    } catch (err: any) {
      setError(err?.message || "Could not load analytics");
    }
  }, []);

  const fetchActivities = useCallback(async () => {
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "12",
        sort: sortBy,
      });
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (projectFilter !== "all") params.set("projectId", projectFilter);
      if (actionFilter !== "all") params.set("action", actionFilter);
      if (dateFrom) params.set("dateFrom", dateFrom);
      if (dateTo) params.set("dateTo", dateTo);

      const res = await fetch(`/api/admin/portfolio/activities?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || "Failed to load activities");
      }

      setActivities(data.activities || []);
      const feed: ActivityRow[] = data.latestFeed || [];
      setLatestFeed(feed);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalCount(data.pagination?.totalCount || 0);
      setLastSyncedAt(
        new Date().toLocaleTimeString("en-IN", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      );

      // Real-time admin notifications without toast spam
      if (isInitialLoadRef.current) {
        for (const item of feed) {
          seenActivityIdsRef.current.add(item._id);
        }
        isInitialLoadRef.current = false;
      } else {
        const newItems = feed.filter((item) => !seenActivityIdsRef.current.has(item._id));
        if (newItems.length > 0) {
          const newLikes: ActivityRow[] = [];
          for (const item of newItems.reverse()) {
            seenActivityIdsRef.current.add(item._id);
            if (item.action === "liked") {
              newLikes.push(item);
            }
          }
          if (newLikes.length > 0) {
            setNotifications((prev) => [...newLikes.reverse(), ...prev].slice(0, 20));
            const latest = newLikes[newLikes.length - 1];
            const msg =
              newLikes.length === 1
                ? `${latest.userName} liked ${latest.projectTitle}`
                : `${latest.userName} & ${newLikes.length - 1} more new project likes`;
            toast.success(msg, {
              id: "live-like-alert",
              icon: "❤️",
              duration: 3500,
            });
            fetchAnalytics();
          }
        }
      }
    } catch (err: any) {
      setError(err?.message || "Could not load activities");
    }
  }, [page, sortBy, debouncedSearch, projectFilter, actionFilter, dateFrom, dateTo, fetchAnalytics]);

  const loadAll = useCallback(async () => {
    setError("");
    await Promise.all([fetchAnalytics(), fetchActivities()]);
    setLoading(false);
  }, [fetchAnalytics, fetchActivities]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  // Live polling every 5 seconds
  useEffect(() => {
    if (!livePolling) return;
    const interval = setInterval(() => {
      fetchActivities();
    }, 5000);
    return () => clearInterval(interval);
  }, [livePolling, fetchActivities]);

  const formatDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

  const formatTime = (iso: string) =>
    new Date(iso).toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-28 rounded-2xl bg-white border border-slate-200 p-5" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-80 rounded-2xl bg-white border border-slate-200" />
          <div className="h-80 rounded-2xl bg-white border border-slate-200" />
        </div>
        <div className="h-96 rounded-2xl bg-white border border-slate-200" />
      </div>
    );
  }

  const overview = analytics?.overview;
  const projectAnalytics = analytics?.projectAnalytics || [];
  const projectComparison = analytics?.charts?.projectComparison || [];
  const activeTimeSeries =
    chartTab === "daily"
      ? analytics?.charts?.dailyLikes || []
      : chartTab === "weekly"
      ? analytics?.charts?.weeklyEngagement || []
      : analytics?.charts?.monthlyEngagement || [];

  const maxBarLikes = Math.max(1, ...projectComparison.map((p) => p.likes));
  const maxSeriesLikes = Math.max(1, ...activeTimeSeries.map((d) => d.likes));

  return (
    <div className="space-y-6 p-1 sm:p-2">
      {/* Top Status & Controls Bar (Appsica Black, Orange & White Theme) */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-slate-950 border border-orange-500/30 px-6 py-5 shadow-lg">
        <div>
          <h2 className="text-lg sm:text-xl font-extrabold text-white flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-orange-500/20 border border-orange-500/40 flex items-center justify-center text-orange-400">
              <Icon icon="solar:heart-pulse-bold-duotone" width={20} height={20} />
            </span>
            <span>
              Portfolio Engagement &amp; <span className="text-orange-400">Live Monitor</span>
            </span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Real-time user likes, popularity rankings, and direct Thank-You outreach
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Professional Notification Bell */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setNotifOpen((prev) => !prev)}
              className="relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white border border-white/15 text-xs font-bold transition-all cursor-pointer"
              aria-label="Live Notifications"
            >
              <Icon icon="solar:bell-bing-bold-duotone" width={16} height={16} className="text-orange-400" />
              <span>Alerts</span>
              {notifications.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-orange-500 text-white text-[10px] font-extrabold">
                  {notifications.length}
                </span>
              )}
            </button>

            {notifOpen && (
              <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white border border-orange-200 shadow-2xl z-40 overflow-hidden">
                <div className="px-4 py-3 border-b border-orange-100 flex items-center justify-between bg-slate-950 text-white">
                  <span className="text-xs font-extrabold">
                    New Like Notifications
                  </span>
                  {notifications.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setNotifications([])}
                      className="text-[11px] font-semibold text-orange-400 hover:text-orange-300 cursor-pointer"
                    >
                      Clear all
                    </button>
                  )}
                </div>
                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-slate-400">
                      No unread like alerts right now.
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div key={n._id} className="p-3.5 hover:bg-orange-50/50 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {n.userName} liked {n.projectTitle}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate mt-0.5">
                            {n.isAuthenticated ? n.userEmail : "Guest Visitor"} • {formatTime(n.createdAt)}
                          </p>
                        </div>
                        {n.isAuthenticated && !n.userEmail.endsWith("@visitor.local") && (
                          <button
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              openThankModal(n);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-orange-500 text-white hover:bg-orange-600 text-[10px] font-bold shrink-0 cursor-pointer"
                          >
                            Thank
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setLivePolling((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
              livePolling
                ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                : "bg-white/5 text-slate-300 border-white/15"
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                livePolling ? "bg-emerald-400 animate-ping" : "bg-slate-400"
              }`}
            />
            <span>{livePolling ? "Live (5s)" : "Paused"}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              fetchAnalytics();
              fetchActivities();
              toast.success("Analytics refreshed", { id: "refresh-toast", duration: 2000 });
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-500 hover:to-orange-400 text-white text-xs font-bold shadow-md transition-all cursor-pointer"
          >
            <Icon icon="solar:refresh-bold" width={14} height={14} />
            <span>Refresh</span>
          </button>

          {lastSyncedAt && (
            <span className="text-[11px] text-slate-400 font-mono hidden sm:inline">
              Synced {lastSyncedAt}
            </span>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 flex items-center gap-2">
          <Icon icon="solar:danger-triangle-bold" width={16} height={16} />
          <span>{error}</span>
        </div>
      )}

      {/* A. Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {[
          {
            label: "Total Portfolio Likes",
            value: overview?.totalPortfolioLikes ?? 0,
            icon: "solar:heart-bold-duotone",
            color: "text-orange-600 bg-orange-50 border-orange-200",
          },
          {
            label: "Total Projects Liked",
            value: overview?.totalProjectsLiked ?? 0,
            icon: "solar:folder-check-bold-duotone",
            color: "text-slate-900 bg-slate-100 border-slate-200",
          },
          {
            label: "Total Unique Users",
            value: overview?.totalUniqueUsers ?? 0,
            icon: "solar:users-group-rounded-bold-duotone",
            color: "text-orange-600 bg-orange-50 border-orange-200",
          },
          {
            label: "Most Popular Project",
            value: overview?.mostPopularProject
              ? overview.mostPopularProject.title
              : "No likes yet",
            sub: overview?.mostPopularProject
              ? `${overview.mostPopularProject.likesCount} likes`
              : undefined,
            icon: "solar:crown-bold-duotone",
            color: "text-amber-600 bg-amber-50 border-amber-200",
            isText: true,
          },
          {
            label: "Likes Today",
            value: overview?.likesToday ?? 0,
            icon: "solar:bolt-circle-bold-duotone",
            color: "text-slate-900 bg-slate-100 border-slate-200",
          },
          {
            label: "Likes This Month",
            value: overview?.likesThisMonth ?? 0,
            icon: "solar:calendar-bold-duotone",
            color: "text-orange-600 bg-orange-50 border-orange-200",
          },
        ].map((card, i) => (
          <div
            key={i}
            className="rounded-2xl bg-white border border-slate-200/90 border-t-2 border-t-orange-500 p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {card.label}
              </span>
              <div className={`p-2 rounded-xl border ${card.color}`}>
                <Icon icon={card.icon} width={18} height={18} />
              </div>
            </div>
            <div>
              <div
                className={`font-extrabold text-slate-900 ${
                  card.isText ? "text-sm line-clamp-1" : "text-2xl"
                }`}
                title={String(card.value)}
              >
                {card.value}
              </div>
              {card.sub && (
                <p className="text-[11px] font-semibold text-amber-600 mt-0.5">
                  {card.sub}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* E. Analytics & Charts + B. Live Activity Feed */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Charts Column (2/3 width) */}
        <div className="xl:col-span-2 space-y-6">
          {/* Time-series Engagement Graph */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Engagement Trend
                </h3>
                <p className="text-xs text-slate-500">
                  Likes activity over time
                </p>
              </div>
              <div className="flex items-center gap-1 rounded-xl bg-slate-100 p-1">
                {(["daily", "weekly", "monthly"] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setChartTab(tab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all cursor-pointer ${
                      chartTab === tab
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-500 hover:text-slate-900"
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {activeTimeSeries.length === 0 ? (
              <div className="h-52 flex items-center justify-center text-xs text-slate-400">
                No activity data recorded yet.
              </div>
            ) : (
              <div className="h-52 flex items-end gap-2 pt-4 pb-2 overflow-x-auto">
                {activeTimeSeries.map((point, idx) => {
                  const pct = Math.round((point.likes / maxSeriesLikes) * 100);
                  return (
                    <div
                      key={idx}
                      className="flex-1 min-w-[36px] flex flex-col items-center gap-1.5 group"
                    >
                      <span className="text-[10px] font-bold text-slate-500 opacity-0 group-hover:opacity-100 transition-opacity">
                        {point.likes}
                      </span>
                      <div className="w-full h-36 bg-slate-100 rounded-lg flex items-end overflow-hidden p-0.5">
                        <div
                          style={{ height: `${Math.max(point.likes > 0 ? 10 : 2, pct)}%` }}
                          className="w-full rounded-md bg-gradient-to-t from-slate-900 via-orange-600 to-amber-400 transition-all duration-500 group-hover:from-orange-600 group-hover:to-amber-300"
                          title={`${point.label}: ${point.likes} likes`}
                        />
                      </div>
                      <span className="text-[10px] font-medium text-slate-500 truncate max-w-full">
                        {point.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Project-wise Likes Comparison */}
          <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Project-wise Likes Comparison
                </h3>
                <p className="text-xs text-slate-500">
                  Most liked projects ranking
                </p>
              </div>
            </div>

            {projectComparison.length === 0 ? (
              <div className="py-10 text-center text-xs text-slate-400">
                No projects found.
              </div>
            ) : (
              <div className="space-y-3">
                {projectComparison.map((item, idx) => {
                  const widthPct = Math.round((item.likes / maxBarLikes) * 100);
                  return (
                    <div key={item.projectId} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800 truncate pr-3">
                          #{idx + 1} {item.label}
                        </span>
                        <span className="font-mono font-bold text-slate-600 shrink-0">
                          {item.likes} {item.likes === 1 ? "like" : "likes"}
                        </span>
                      </div>
                      <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          style={{ width: `${item.likes > 0 ? Math.max(4, widthPct) : 0}%` }}
                          className="h-full rounded-full bg-gradient-to-r from-slate-900 via-orange-600 to-amber-500 transition-all duration-500"
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* B. Live Activity Feed (1/3 width) */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                <span>Live Activity Feed</span>
                <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200 text-[10px] font-bold">
                  Real-time
                </span>
              </h3>
              <p className="text-xs text-slate-500">Latest user likes & unlikes</p>
            </div>
          </div>

          {latestFeed.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-12 text-center">
              <Icon icon="solar:heart-broken-linear" width={36} height={36} className="text-slate-300 mb-2" />
              <p className="text-xs font-semibold text-slate-500">No like activity yet</p>
              <p className="text-[11px] text-slate-400 mt-1">
                New likes from visitors will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="space-y-3 overflow-y-auto max-h-[500px] pr-1">
              {latestFeed.map((act) => (
                <div
                  key={act._id}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 hover:border-blue-200 hover:bg-white transition-all shadow-2xs"
                >
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                        <p className="text-xs font-extrabold text-slate-900 truncate">
                          {act.userName}
                        </p>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                            act.isAuthenticated
                              ? "bg-blue-100 text-blue-700"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {act.isAuthenticated ? "Logged In" : "Guest"}
                        </span>
                      </div>
                      {act.isAuthenticated ? (
                        <button
                          type="button"
                          onClick={() => openThankModal(act)}
                          className="text-[11px] text-orange-600 hover:text-orange-800 hover:underline truncate block max-w-full text-left cursor-pointer font-medium"
                          title="Click to send Thank You email"
                        >
                          {act.userEmail}
                        </button>
                      ) : (
                        <p className="text-[11px] text-slate-500 truncate">
                          Not logged in (Browser Guest)
                        </p>
                      )}
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase shrink-0 ${
                        act.action === "liked"
                          ? "bg-rose-100 text-rose-700 border border-rose-200"
                          : "bg-slate-200 text-slate-600"
                      }`}
                    >
                      {act.action === "liked" ? "❤️ Liked" : "Unliked"}
                    </span>
                  </div>

                  <p className="text-xs font-bold text-slate-900 truncate mb-2.5">
                    {act.projectTitle}
                  </p>

                  <div className="pt-2.5 border-t border-slate-200/70 flex items-center justify-between gap-2 text-[10px] text-slate-500 font-medium">
                    <span>
                      {formatDate(act.createdAt)} • {formatTime(act.createdAt)}
                    </span>
                    {act.isAuthenticated && !act.userEmail.endsWith("@visitor.local") && (
                      <button
                        type="button"
                        onClick={() => openThankModal(act)}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer shrink-0 ${
                          act.thankedAt
                            ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                            : "bg-gradient-to-r from-orange-600 to-orange-500 text-white hover:from-orange-500 hover:to-orange-400 shadow-xs"
                        }`}
                      >
                        <Icon icon={act.thankedAt ? "solar:check-circle-bold" : "solar:letter-bold"} width={11} height={11} />
                        <span>{act.thankedAt ? "Thanked" : "Say Thank You"}</span>
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* C. Project-wise Analytics Table */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">
              Project-wise Analytics
            </h3>
            <p className="text-xs text-slate-500">
              Live popularity breakdown across all published portfolio projects
            </p>
          </div>
          <span className="text-xs font-bold text-slate-500">
            {projectAnalytics.length} Projects
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950 text-[11px] font-bold uppercase tracking-wider text-orange-300">
                <th className="px-5 py-3.5">Rank</th>
                <th className="px-5 py-3.5">Project</th>
                <th className="px-5 py-3.5">Total Likes</th>
                <th className="px-5 py-3.5">Unique Users</th>
                <th className="px-5 py-3.5">Popularity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {projectAnalytics.map((row) => (
                <tr key={row.projectId} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-5 py-3.5 font-mono font-bold text-slate-500">
                    #{row.rank}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-slate-900">{row.title}</span>
                      {row.isMostLiked && (
                        <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                          👑 Most Liked
                        </span>
                      )}
                      {!row.isMostLiked && row.isTrending && (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                          🔥 Trending
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-3.5 font-bold text-slate-800">
                    {row.totalLikes}
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-slate-600">
                    {row.uniqueUsers}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                        row.popularityLevel === "High"
                          ? "bg-emerald-100 text-emerald-800"
                          : row.popularityLevel === "Medium"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {row.popularityLevel}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* D. User Activity Table with Search, Filters & Pagination */}
      <div className="rounded-2xl bg-white border border-slate-200 shadow-xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-extrabold text-slate-900">
                User Activity Log
              </h3>
              <p className="text-xs text-slate-500">
                Detailed history of registered users who liked or unliked projects
              </p>
            </div>
            <span className="text-xs font-bold text-slate-500">
              {totalCount} {totalCount === 1 ? "record" : "records"}
            </span>
          </div>

          {/* Search & Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div className="lg:col-span-2 relative">
              <Icon
                icon="solar:magnifer-linear"
                width={16}
                height={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search user name or email..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>

            <select
              value={projectFilter}
              onChange={(e) => {
                setProjectFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-blue-500"
            >
              <option value="all">All Projects</option>
              {projectAnalytics.map((p) => (
                <option key={p.projectId} value={p.projectId}>
                  {p.title}
                </option>
              ))}
            </select>

            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-blue-500"
            >
              <option value="all">All Actions</option>
              <option value="liked">Liked Only</option>
              <option value="unliked">Unliked Only</option>
            </select>

            <input
              type="date"
              value={dateFrom}
              onChange={(e) => {
                setDateFrom(e.target.value);
                setPage(1);
              }}
              aria-label="Filter from date"
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-blue-500"
            />

            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as "latest" | "active_users");
                setPage(1);
              }}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white focus:outline-none focus:border-blue-500"
            >
              <option value="latest">Sort: Latest Likes</option>
              <option value="active_users">Sort: Most Active Users</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950 text-[11px] font-bold uppercase tracking-wider text-orange-300">
                <th className="px-4 py-3.5">User Name</th>
                <th className="px-4 py-3.5">User Email</th>
                <th className="px-4 py-3.5">Project Liked</th>
                <th className="px-4 py-3.5">Action</th>
                <th className="px-4 py-3.5">Date &amp; Time</th>
                <th className="px-4 py-3.5">Status</th>
                <th className="px-4 py-3.5 text-right">Say Thank You</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
              {activities.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-slate-400 text-xs">
                    No matching activity records found.
                  </td>
                </tr>
              ) : (
                activities.map((act) => {
                  const canEmail =
                    Boolean(act.isAuthenticated) &&
                    Boolean(act.userEmail) &&
                    !act.userEmail.endsWith("@visitor.local");

                  return (
                  <tr key={act._id} className="hover:bg-orange-50/40 transition-colors">
                    <td className="px-4 py-3.5 font-bold text-slate-900">
                      <div className="flex items-center gap-1.5">
                        <span className="truncate max-w-[130px]">{act.userName}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                            act.isAuthenticated
                              ? "bg-orange-100 text-orange-700"
                              : "bg-slate-200 text-slate-600"
                          }`}
                        >
                          {act.isAuthenticated ? "Account" : "Guest"}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700 text-xs">
                      {canEmail ? (
                        <button
                          type="button"
                          onClick={() => openThankModal(act)}
                          className="text-orange-600 hover:text-orange-800 hover:underline font-semibold cursor-pointer text-left"
                          title="Click to send Thank You email"
                        >
                          {act.userEmail}
                        </button>
                      ) : (
                        <span className="text-slate-400">Not logged in</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-slate-900 text-xs sm:text-sm">
                      {act.projectTitle}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold capitalize ${
                          act.action === "liked"
                            ? "bg-rose-100 text-rose-700"
                            : "bg-slate-200 text-slate-700"
                        }`}
                      >
                        {act.action}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 text-xs">
                      <div className="font-medium text-slate-800">{formatDate(act.createdAt)}</div>
                      <div className="font-mono text-[11px] text-slate-500">{formatTime(act.createdAt)}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold whitespace-nowrap ${
                          act.currentlyLiked
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            act.currentlyLiked ? "bg-emerald-500" : "bg-slate-400"
                          }`}
                        />
                        {act.currentlyLiked ? "Active Like" : "Unliked"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      {canEmail ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            openThankModal(act);
                          }}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                            act.thankedAt
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                              : "bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-500 hover:to-orange-400 text-white shadow-xs"
                          }`}
                        >
                          <Icon
                            icon={
                              act.thankedAt
                                ? "solar:check-circle-bold"
                                : "solar:letter-bold"
                            }
                            width={14}
                            height={14}
                          />
                          <span>{act.thankedAt ? "Thanked" : "Say Thank You"}</span>
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400 italic">No email</span>
                      )}
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500 font-medium">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Thank-You Email Composer & Animated Logo-Themed Live Card Preview Modal (Portal) */}
      {mounted &&
        thankModalOpen &&
        thankTarget &&
        createPortal(
          <div
            onClick={() => setThankModalOpen(false)}
            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-orange-200"
            >
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 bg-slate-950 text-white border-b border-orange-500/30">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-600 to-orange-500 text-white flex items-center justify-center shadow-md">
                  <Icon icon="solar:letter-bold-duotone" width={20} height={20} />
                </div>
                <div>
                  <h3 className="text-base font-extrabold text-white">
                    Send Thank You Email
                  </h3>
                  <p className="text-xs text-slate-300">
                    To: <span className="font-bold text-orange-400">{thankTarget.userName}</span> ({thankTarget.userEmail})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setThankModalOpen(false)}
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 cursor-pointer transition-colors"
                aria-label="Close"
              >
                <Icon icon="solar:close-circle-linear" width={20} height={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-6">
              {/* Left: Email Form */}
              <form onSubmit={handleSendThankYou} className="lg:col-span-5 space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Email Subject
                  </label>
                  <input
                    type="text"
                    required
                    value={thankSubject}
                    onChange={(e) => setThankSubject(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:border-orange-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Personal Message
                  </label>
                  <textarea
                    rows={10}
                    required
                    value={thankMessage}
                    onChange={(e) => setThankMessage(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200 text-xs sm:text-sm leading-relaxed focus:outline-none focus:border-orange-500 transition-colors"
                  />
                </div>

                {thankError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 flex items-center gap-2">
                    <Icon icon="solar:danger-triangle-bold" width={16} height={16} className="shrink-0" />
                    <span>{thankError}</span>
                  </div>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={sendingThank}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-gradient-to-r from-orange-600 via-orange-500 to-slate-900 hover:from-orange-500 hover:to-slate-800 text-white text-sm font-extrabold shadow-[0_8px_25px_rgba(234,88,12,0.35)] disabled:opacity-60 cursor-pointer transition-all active:scale-[0.99]"
                  >
                    <Icon
                      icon={sendingThank ? "svg-spinners:ring-resize" : "solar:plain-bold"}
                      width={18}
                      height={18}
                    />
                    <span>{sendingThank ? "Sending Email..." : "Send Thank You Email"}</span>
                  </button>
                </div>
              </form>

                {/* Right: Logo-Matched Orange & Black Live Greeting Card Preview */}
                <div className="lg:col-span-7 rounded-2xl bg-slate-950 p-5 border border-orange-500/25">
                  <div className="flex items-center justify-between mb-3.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-orange-300 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-orange-400 animate-pulse" />
                      Live Email Card Preview
                    </span>
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-orange-500/15 border border-orange-400/30 text-orange-300">
                      Appsica Logo Theme
                    </span>
                  </div>

                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.35 }}
                    className="rounded-2xl bg-white overflow-hidden shadow-2xl border border-orange-200 text-slate-900"
                  >
                    {/* Top Orange & Black Accent Bar */}
                    <div className="h-1.5 w-full bg-gradient-to-r from-orange-600 via-orange-500 to-slate-900" />

                    {/* Logo + Thank You Header */}
                    <div className="px-6 pt-7 pb-5 text-center bg-white border-b border-orange-100">
                      <img
                        src="/images/logo/logo.png"
                        alt="Appsica Technology"
                        className="h-11 w-auto mx-auto mb-4 object-contain"
                      />
                      <motion.h4
                        animate={{ y: [0, -2, 0] }}
                        transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                        className="text-4xl font-black text-slate-900 font-serif tracking-tight"
                      >
                        Thank You!
                      </motion.h4>
                      <div className="w-14 h-1 bg-orange-500 rounded-full mx-auto my-2.5" />
                      <p className="text-xs font-extrabold tracking-[0.22em] uppercase text-orange-600">
                        THANK YOU BY APPSICA
                      </p>
                    </div>

                    <div className="p-6 space-y-4 text-xs sm:text-sm">
                      <p className="font-extrabold text-slate-900 text-lg">
                        Dear <span className="text-orange-600">{thankTarget.userName}</span>,
                      </p>
                      <div className="px-4 py-3 rounded-xl bg-orange-50 border border-orange-200 border-l-4 border-l-orange-500">
                        <span className="text-[10px] font-extrabold uppercase tracking-wider text-orange-600 block mb-0.5">
                          Project Appreciated
                        </span>
                        <span className="font-extrabold text-slate-900">
                          {thankTarget.projectTitle}
                        </span>
                      </div>
                      <div className="space-y-2.5 text-slate-800 leading-relaxed whitespace-pre-line">
                        {thankMessage}
                      </div>
                      <div className="pt-2 text-center">
                        <span className="inline-block px-6 py-2.5 rounded-xl bg-gradient-to-r from-orange-600 to-orange-500 text-white text-xs font-extrabold shadow-md">
                          Explore More Projects →
                        </span>
                      </div>
                    </div>

                    <div className="px-6 py-4 bg-orange-50/50 border-t border-orange-100">
                      <p className="text-xs font-semibold text-slate-600">Best Regards,</p>
                      <p className="text-lg font-black tracking-wide mt-0.5 text-slate-900">
                        APPSICA <span className="text-orange-600">TECHNOLOGY</span>
                      </p>
                      <p className="text-[11px] font-semibold text-slate-600 mt-1">
                        <span className="text-orange-600">appsica.com</span> •{" "}
                        <span className="text-slate-900">contact@appsica.com</span>
                      </p>
                    </div>
                  </motion.div>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

