"use client";

import React, { useState, useMemo, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "@iconify/react";
import { motion, AnimatePresence } from "framer-motion";
import { useSession, signOut } from "next-auth/react";
import toast from "react-hot-toast";
import AuthModal from "./AuthModal";

export interface ProjectCardData {
  _id?: string;
  title: string;
  slug: string;
  summary?: string;
  coverImage: string;
  images?: string[];
  liveLink?: string;
  playStoreUrl?: string;
  appStoreUrl?: string;
  tag?: string;
  techStack?: string[];
  category?: string;
  likesCount?: number;
  apps?: {
    role?: "customer" | "vendor" | "delivery" | "custom" | string;
    title: string;
    summary?: string;
    playStoreUrl?: string;
    appStoreUrl?: string;
    liveLink?: string;
    icon?: string;
    images?: string[];
  }[];
}

interface EngagementItem {
  projectId: string;
  slug: string;
  rating: number;
  rank: number;
  isMostLiked: boolean;
  isTrending: boolean;
  likedByMe: boolean;
}

interface PortfolioGridClientProps {
  projects: ProjectCardData[];
}

export default function PortfolioGridClient({ projects }: PortfolioGridClientProps) {
  const { data: session, status: sessionStatus } = useSession();
  const [activeFilter, setActiveFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [openAppDropdown, setOpenAppDropdown] = useState<string | null>(null);

  const [engagementMap, setEngagementMap] = useState<Record<string, EngagementItem>>({});
  const [likingSlug, setLikingSlug] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingProject, setPendingProject] = useState<ProjectCardData | null>(null);

  const fetchEngagement = useCallback(async () => {
    try {
      const res = await fetch("/api/portfolio/engagement", { cache: "no-store" });
      if (!res.ok) return;
      const data = await res.json();
      if (data?.success && Array.isArray(data.engagement)) {
        const nextMap: Record<string, EngagementItem> = {};
        for (const item of data.engagement as EngagementItem[]) {
          nextMap[item.slug] = item;
        }
        setEngagementMap(nextMap);
      }
    } catch {
      // ignore transient errors
    }
  }, []);

  useEffect(() => {
    fetchEngagement();
  }, [fetchEngagement, session?.user?.id]);

  const executeLikeToggle = useCallback(
    async (project: ProjectCardData, forceLike = false) => {
      const identifier = project._id || project.slug;
      const current = engagementMap[project.slug];
      const currentlyLiked = current?.likedByMe ?? false;
      const shouldLike = forceLike ? true : !currentlyLiked;

      setLikingSlug(project.slug);
      try {
        const res = await fetch(`/api/portfolio/${encodeURIComponent(identifier)}/like`, {
          method: shouldLike ? "POST" : "DELETE",
        });
        const data = await res.json();
        if (!res.ok || !data?.success) {
          toast.error(data?.error || "Could not update like.");
          return;
        }

        toast.success(
          shouldLike
            ? `Liked ${project.title}!`
            : `Removed like from ${project.title}`
        );
        await fetchEngagement();
      } catch {
        toast.error("Network error while updating like.");
      } finally {
        setLikingSlug(null);
      }
    },
    [engagementMap, fetchEngagement]
  );

  // Auto-complete pending like after Google OAuth redirect
  useEffect(() => {
    if (sessionStatus !== "authenticated" || !session?.user?.id) return;
    if (typeof window === "undefined") return;
    const pendingSlug = sessionStorage.getItem("appsica_pending_like");
    if (!pendingSlug) return;
    sessionStorage.removeItem("appsica_pending_like");
    const targetProject = projects.find((p) => p.slug === pendingSlug);
    if (targetProject) {
      executeLikeToggle(targetProject, true);
    }
  }, [sessionStatus, session?.user?.id, projects, executeLikeToggle]);

  const handleLikeClick = (e: React.MouseEvent, project: ProjectCardData) => {
    e.preventDefault();
    e.stopPropagation();

    if (sessionStatus !== "authenticated" || !session?.user?.id) {
      setPendingProject(project);
      setAuthModalOpen(true);
      return;
    }

    executeLikeToggle(project, false);
  };

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest(".app-dropdown-container")) {
        setOpenAppDropdown(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Determine category dynamically with explicit category support
  const getProjectCategory = (p: ProjectCardData) => {
    if (p.category) {
      const c = p.category.toLowerCase().trim();
      if (c === "mobile" || c === "enterprise" || c === "ecommerce" || c === "web") {
        return c;
      }
    }
    if ((p.apps && p.apps.length > 0) || p.playStoreUrl || p.appStoreUrl) {
      return "mobile";
    }
    const text = (p.title + " " + (p.summary || "") + " " + (p.techStack || []).join(" ")).toLowerCase();
    if (text.includes("mobile") || text.includes("app") || text.includes("flutter") || text.includes("react native") || text.includes("ios") || text.includes("android")) {
      return "mobile";
    }
    if (text.includes("commerce") || text.includes("shop") || text.includes("store") || text.includes("cart") || text.includes("retail")) {
      return "ecommerce";
    }
    if (text.includes("management") || text.includes("dashboard") || text.includes("enterprise") || text.includes("crm") || text.includes("admin") || text.includes("cloud") || text.includes("saas")) {
      return "enterprise";
    }
    return "web";
  };

  const categories = [
    { id: "all", label: "All Projects" },
    { id: "enterprise", label: "Enterprise & SaaS" },
    { id: "ecommerce", label: "E-Commerce" },
    { id: "mobile", label: "Mobile Apps" },
    { id: "web", label: "Web Platforms" },
  ];

  const filteredProjects = useMemo(() => {
    return projects.filter((project) => {
      const matchesFilter =
        activeFilter === "all" || getProjectCategory(project) === activeFilter;

      const q = searchQuery.toLowerCase().trim();
      const matchesSearch =
        !q ||
        project.title.toLowerCase().includes(q) ||
        (project.summary && project.summary.toLowerCase().includes(q)) ||
        (project.techStack && project.techStack.some((t) => t.toLowerCase().includes(q)));

      return matchesFilter && matchesSearch;
    });
  }, [projects, activeFilter, searchQuery]);

  return (
    <div className="w-full">
      {/* Controls Bar: Filter Pills & Search Input */}
      <div className="mb-10 flex flex-col md:flex-row items-center justify-between gap-5 bg-slate-900/60 p-4 rounded-2xl border border-white/10 backdrop-blur-xl">
        {/* Category Pills */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {categories.map((cat) => {
            const count =
              cat.id === "all"
                ? projects.length
                : projects.filter((p) => getProjectCategory(p) === cat.id).length;

            const isActive = activeFilter === cat.id;

            return (
              <button
                key={cat.id}
                onClick={() => setActiveFilter(cat.id)}
                className={`relative px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors duration-200 flex items-center gap-1.5 cursor-pointer ${
                  isActive
                    ? "text-white"
                    : "bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white border border-white/5"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="activePortfolioCat"
                    transition={{ type: "spring", stiffness: 380, damping: 30 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 shadow-[0_0_18px_rgba(0,82,204,0.45)] -z-0"
                  />
                )}
                <span className="relative z-10">{cat.label}</span>
                <span
                  className={`relative z-10 text-[10px] px-1.5 py-0.5 rounded-full ${
                    isActive ? "bg-white/20 text-white" : "bg-white/10 text-slate-400"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-72">
          <Icon
            icon="solar:magnifer-linear"
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            width="18"
            height="18"
          />
          <input
            type="text"
            placeholder="Search projects or tech..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-950/80 border border-white/10 rounded-xl text-xs sm:text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-500/50 transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
            >
              <Icon icon="solar:close-circle-bold" width="16" height="16" />
            </button>
          )}
        </div>
      </div>

      {/* Projects Count Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-8 pb-3 border-b border-white/5">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-white uppercase tracking-wider">
            Featured Case Studies
          </span>
          <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-500/10 text-sky-400 border border-blue-500/20">
            {filteredProjects.length} {filteredProjects.length === 1 ? "project" : "projects"}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {session?.user && (
            <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/90 border border-white/10 text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400" />
              <span className="text-slate-300 font-medium truncate max-w-[140px]">
                {session.user.name || session.user.email}
              </span>
              <button
                type="button"
                onClick={() => signOut({ redirect: false })}
                className="text-slate-400 hover:text-rose-400 font-semibold ml-1 cursor-pointer transition-colors"
              >
                Sign out
              </button>
            </div>
          )}
          <p className="text-xs text-slate-400 hidden sm:block">
            Click to inspect architecture & live demo
          </p>
        </div>
      </div>

      {/* Responsive 3-Column Grid with Reduced Card Scale */}
      {filteredProjects.length > 0 ? (
        <motion.div
          layout
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7"
        >
          <AnimatePresence>
            {filteredProjects.map((project, idx) => {
              const targetUrl = project.liveLink || `/portfolio/${project.slug}`;
              const isExternal = Boolean(project.liveLink);
              const fallbackTech = ["Cloud Native", "React", "Node.js"];
              const techList =
                project.techStack && project.techStack.length > 0
                  ? project.techStack
                  : fallbackTech;

              // Application status & links
              const appsWithLink = (project.apps || []).filter((a) => Boolean(a.playStoreUrl));
              const hasAppLinks = appsWithLink.length > 0 || Boolean(project.playStoreUrl);
              const singleAppUrl = appsWithLink[0]?.playStoreUrl || project.playStoreUrl;
              const singleAppRole = appsWithLink[0]?.role;
              const singleAppLabel =
                singleAppRole === "vendor"
                  ? "Vendor App"
                  : singleAppRole === "customer"
                  ? "Customer App"
                  : singleAppRole === "delivery"
                  ? "Delivery App"
                  : appsWithLink[0]?.title && appsWithLink[0].title !== "App"
                  ? appsWithLink[0].title
                  : "Google Play";

              return (
                <motion.div
                  layout
                  initial={{ opacity: 0, y: 20, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.35, delay: Math.min(idx * 0.04, 0.24) }}
                  key={project.slug}
                  className="group relative flex flex-col rounded-3xl bg-slate-900/75 border border-white/10 ring-1 ring-inset ring-white/[0.04] hover:border-sky-500/45 hover:-translate-y-1.5 hover:shadow-[0_22px_45px_-12px_rgba(0,82,204,0.35)] transition-all duration-300 overflow-hidden backdrop-blur-xl"
                >
                  {/* Top Shimmer Line on Hover */}
                  <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-sky-400/70 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-20" />
                  {/* Image Container - Clickable to Case Study */}
                  <Link
                    href={`/portfolio/${project.slug}`}
                    className="relative h-52 sm:h-56 w-full block overflow-hidden bg-slate-950 cursor-pointer"
                  >
                    <Image
                      src={project.coverImage}
                      alt={project.title}
                      fill
                      className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    />

                    {/* Gradient shade (top + bottom vignette for crisp badge readability on bright images) */}
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/20 to-slate-950/45 opacity-85 group-hover:opacity-70 transition-opacity" />

                    {/* Top Status Badge */}
                    <div className="absolute top-3.5 left-3.5 z-10">
                      <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-slate-950/90 backdrop-blur-md border border-white/20 text-slate-100 shadow-[0_4px_14px_rgba(0,0,0,0.5)] flex items-center gap-1.5">
                        {project.apps && project.apps.length > 1 && hasAppLinks ? (
                          <>
                            <span className="w-2 h-2 rounded-full bg-violet-400 animate-pulse"></span>
                            <Icon icon="solar:box-minimalistic-bold" width={11} height={11} className="text-violet-400" />
                            <span className="text-violet-300 font-extrabold">{project.apps.length}-in-1 Apps Suite</span>
                          </>
                        ) : hasAppLinks ? (
                          <>
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                            <Icon icon="solar:play-bold" width={10} height={10} className="text-emerald-400" />
                            <span className="text-emerald-400 font-bold">Google Play App</span>
                          </>
                        ) : isExternal ? (
                          <>
                            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                            <span className="text-emerald-400 font-bold">Live App</span>
                          </>
                        ) : (
                          <>
                            <Icon icon="solar:document-text-bold" width="12" height="12" className="text-sky-400" />
                            <span>Case Study</span>
                          </>
                        )}
                      </span>
                    </div>

                    {/* Quick Link Action Indicator & High-Contrast Dark Popularity Badge */}
                    <div className="absolute top-3.5 right-3.5 z-10 flex items-center gap-1.5">
                      {engagementMap[project.slug]?.isMostLiked ? (
                        <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-slate-950/95 backdrop-blur-md border border-amber-400/60 text-amber-300 shadow-[0_4px_16px_rgba(245,158,11,0.35)] flex items-center gap-1.5">
                          <Icon icon="solar:crown-bold" width={12} height={12} className="text-amber-400" />
                          <span>Most Liked</span>
                        </span>
                      ) : engagementMap[project.slug]?.isTrending ? (
                        <span className="px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-slate-950/95 backdrop-blur-md border border-rose-500/60 text-white shadow-[0_4px_16px_rgba(244,63,94,0.4)] flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                          <Icon icon="solar:fire-bold" width={12} height={12} className="text-rose-400" />
                          <span>Trending</span>
                        </span>
                      ) : null}
                      <div className="p-1.5 rounded-full bg-slate-950/95 text-sky-400 border border-sky-500/40 shadow-lg opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                        <Icon icon="solar:arrow-right-up-linear" width="14" height="14" />
                      </div>
                    </div>
                  </Link>

                  {/* Card Content */}
                  <div className="p-6 flex flex-col flex-grow justify-between border-t border-white/10 bg-gradient-to-b from-slate-900/75 to-slate-950/95">
                    <div>
                      {/* Title */}
                      <h3 className="text-lg font-bold text-white group-hover:text-sky-300 transition-colors capitalize tracking-tight line-clamp-1 mb-2">
                        <Link href={`/portfolio/${project.slug}`}>
                          {project.title}
                        </Link>
                      </h3>

                      {/* Description */}
                      {project.summary ? (
                        <p className="line-clamp-2 text-xs sm:text-sm text-slate-400 leading-relaxed mb-3">
                          {project.summary}
                        </p>
                      ) : (
                        <p className="text-xs text-slate-500 italic mb-3">
                          Enterprise architectural solution engineered for scale and speed.
                        </p>
                      )}

                      {/* Multi-App Ecosystem Chips (if 3-in-1 suite with active apps) */}
                      {project.apps && project.apps.length > 1 && hasAppLinks && (
                        <div className="mb-3 flex flex-wrap gap-1.5">
                          {project.apps.map((app, aIdx) => (
                            <span
                              key={aIdx}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-500/10 border border-violet-500/20 text-violet-300 text-[10px] font-semibold capitalize"
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-violet-400" />
                              <span>{app.role ? `${app.role} App` : app.title}</span>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Tech Stack Pills */}
                    <div className="mt-auto">
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {techList.slice(0, 3).map((tech, i) => (
                          <span
                            key={i}
                            className="px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/10 text-[10px] font-mono text-slate-300"
                          >
                            {tech}
                          </span>
                        ))}
                        {techList.length > 3 && (
                          <span className="px-1.5 py-0.5 rounded-md bg-white/[0.04] border border-white/10 text-[10px] font-mono text-slate-400">
                            +{techList.length - 3}
                          </span>
                        )}
                      </div>

                      {/* Rating & Like Bar (User sees rating & like action; raw like count is admin-only) */}
                      {(() => {
                        const eng = engagementMap[project.slug];
                        const rating = eng?.rating ?? 4.0;
                        const likedByMe = eng?.likedByMe ?? false;
                        const isBusy = likingSlug === project.slug;

                        return (
                          <div className="mb-4 flex items-center justify-between gap-2.5 rounded-xl bg-white/[0.03] border border-white/[0.08] px-3.5 py-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-500/10 border border-amber-400/20 text-xs font-bold text-amber-300 shrink-0">
                                <Icon icon="solar:star-bold" width={13} height={13} className="text-amber-400" />
                                <span>{rating.toFixed(1)}</span>
                              </span>
                              <span className="text-[11px] font-medium text-slate-400 truncate">
                                {eng?.isMostLiked
                                  ? "Top Rated"
                                  : eng?.isTrending
                                  ? "Popular Project"
                                  : "Verified Build"}
                              </span>
                            </div>

                            <motion.button
                              type="button"
                              whileTap={{ scale: 0.9 }}
                              whileHover={{ scale: 1.04 }}
                              disabled={isBusy}
                              onClick={(e) => handleLikeClick(e, project)}
                              aria-label={likedByMe ? `Unlike ${project.title}` : `Like ${project.title}`}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer shrink-0 ${
                                likedByMe
                                  ? "bg-rose-500/20 text-rose-300 border border-rose-500/40 shadow-[0_0_14px_rgba(244,63,94,0.28)] hover:bg-rose-500/30"
                                  : "bg-slate-900/80 text-slate-200 border border-white/10 hover:bg-rose-500/15 hover:text-rose-300 hover:border-rose-500/35"
                              } disabled:opacity-60`}
                            >
                              <Icon
                                icon={
                                  isBusy
                                    ? "svg-spinners:ring-resize"
                                    : likedByMe
                                    ? "solar:heart-bold"
                                    : "solar:heart-linear"
                                }
                                width={14}
                                height={14}
                                className="text-rose-400"
                              />
                              <span>{likedByMe ? "Liked" : "Like"}</span>
                            </motion.button>
                          </div>
                        );
                      })()}

                      {/* Bottom Action Row */}
                      <div className="pt-3.5 border-t border-white/5 flex items-center justify-between gap-2.5 text-xs">
                        {hasAppLinks ? (
                          /* JINME APPLICATION KI LINK HAI: Ek side Live Site aur ek side Application */
                          <>
                            {/* Side 1 (Left): Live Site */}
                            {project.liveLink ? (
                              <Link
                                href={project.liveLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 border border-blue-400/25 text-white font-bold text-xs shadow-[0_4px_18px_rgba(0,82,204,0.35)] transition-all hover:-translate-y-0.5"
                              >
                                <Icon icon="solar:globe-linear" width={14} height={14} />
                                <span>Live Site</span>
                                <Icon icon="solar:arrow-right-up-linear" width={12} height={12} />
                              </Link>
                            ) : (
                              <Link
                                href={`/portfolio/${project.slug}`}
                                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 hover:text-white font-bold text-xs transition-all"
                              >
                                <span>Case Study</span>
                                <Icon icon="solar:arrow-right-linear" width={14} height={14} />
                              </Link>
                            )}

                            {/* Side 2 (Right): Application Option */}
                            <div className="relative app-dropdown-container">
                              {appsWithLink.length > 1 ? (
                                <>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.preventDefault();
                                      e.stopPropagation();
                                      setOpenAppDropdown(
                                        openAppDropdown === project.slug ? null : project.slug
                                      );
                                    }}
                                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 border border-emerald-400/25 text-white font-bold text-xs shadow-[0_4px_18px_rgba(16,185,129,0.35)] transition-all hover:-translate-y-0.5 cursor-pointer"
                                  >
                                    <Icon icon="solar:play-bold" width={11} height={11} />
                                    <span>Application</span>
                                    <span className="px-1.5 py-0.2 rounded-full bg-black/30 text-[10px] font-mono">
                                      {appsWithLink.length}
                                    </span>
                                    <Icon
                                      icon="solar:alt-arrow-down-linear"
                                      width={12}
                                      height={12}
                                      className={`transition-transform duration-200 ${
                                        openAppDropdown === project.slug ? "rotate-180" : ""
                                      }`}
                                    />
                                  </button>

                                  {openAppDropdown === project.slug && (
                                    <div
                                      onClick={(e) => e.stopPropagation()}
                                      className="absolute bottom-full right-0 mb-2 w-60 rounded-xl bg-slate-900/95 border border-emerald-500/30 shadow-[0_15px_35px_rgba(0,0,0,0.8)] backdrop-blur-2xl p-2 z-50 animate-in fade-in zoom-in-95 duration-150"
                                    >
                                      <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-white/10 mb-1.5 flex items-center justify-between">
                                        <span>Select Application</span>
                                        <span className="text-emerald-400 font-mono text-[9px]">
                                          Google Play
                                        </span>
                                      </div>
                                      <div className="flex flex-col gap-1">
                                        {appsWithLink.map((app, aIdx) => (
                                          <a
                                            key={aIdx}
                                            href={app.playStoreUrl}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-white/[0.04] hover:bg-emerald-500/20 border border-transparent hover:border-emerald-500/30 text-white text-xs font-semibold transition-all group/item"
                                          >
                                            <div className="flex items-center gap-2">
                                              <span className="w-2 h-2 rounded-full bg-emerald-400 group-hover/item:scale-125 transition-transform" />
                                              <span className="capitalize">
                                                {app.role === "vendor"
                                                  ? "Vendor App"
                                                  : app.role === "customer"
                                                  ? "Customer App"
                                                  : app.role === "delivery"
                                                  ? "Delivery App"
                                                  : app.title || `App ${aIdx + 1}`}
                                              </span>
                                            </div>
                                            <span className="text-[10px] font-bold text-emerald-400 flex items-center gap-0.5">
                                              Play Store
                                              <Icon icon="solar:arrow-right-up-linear" width={11} height={11} />
                                            </span>
                                          </a>
                                        ))}
                                      </div>
                                    </div>
                                  )}
                                </>
                              ) : singleAppUrl ? (
                                <Link
                                  href={singleAppUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 border border-emerald-400/25 text-white font-bold text-xs shadow-[0_4px_18px_rgba(16,185,129,0.35)] transition-all hover:-translate-y-0.5"
                                >
                                  <Icon icon="solar:play-bold" width={11} height={11} />
                                  <span>{singleAppLabel}</span>
                                  <Icon icon="solar:arrow-right-up-linear" width={11} height={11} />
                                </Link>
                              ) : null}
                            </div>
                          </>
                        ) : (
                          /* JINME APPLICATION KI LINK NAHI HAI: Pehle jaisa (Case Study left, Live Site right) */
                          <>
                            <Link
                              href={`/portfolio/${project.slug}`}
                              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 hover:text-white font-bold text-xs transition-all group/cs"
                            >
                              <span>Case Study</span>
                              <Icon icon="solar:arrow-right-linear" width={14} height={14} className="group-hover/cs:translate-x-0.5 transition-transform" />
                            </Link>

                            {project.liveLink ? (
                              <Link
                                href={project.liveLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 border border-blue-400/25 text-white font-bold text-xs shadow-[0_4px_18px_rgba(0,82,204,0.35)] transition-all hover:-translate-y-0.5"
                              >
                                <span>Live Site</span>
                                <Icon icon="solar:arrow-right-up-linear" width={13} height={13} />
                              </Link>
                            ) : null}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {/* Dynamic Trailing Showcase Card to fill remaining grid columns cleanly */}
          {(() => {
            const rem2 = filteredProjects.length % 2;
            const rem3 = filteredProjects.length % 3;
            if (rem2 === 0 && rem3 === 0) return null;

            const smClass = rem2 === 1 ? "sm:flex sm:col-span-1" : "sm:hidden";
            const lgClass =
              rem3 === 1
                ? "lg:flex lg:col-span-2"
                : rem3 === 2
                ? "lg:flex lg:col-span-1"
                : "lg:hidden";

            return (
              <div
                className={`hidden ${smClass} ${lgClass} group relative rounded-3xl bg-slate-900/80 border border-white/10 ring-1 ring-inset ring-white/[0.04] hover:border-sky-500/45 overflow-hidden backdrop-blur-xl shadow-xl hover:shadow-[0_22px_45px_-12px_rgba(0,82,204,0.35)] transition-all duration-500 flex-col justify-between`}
              >
                <div className="absolute inset-0">
                  <Image
                    src="/images/services/enterprise-showcase.jpg"
                    alt="Appsica Custom Product Engineering"
                    fill
                    className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105 opacity-75 group-hover:opacity-90"
                    sizes="(max-width: 1024px) 50vw, 66vw"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/75 to-slate-950/35" />
                  <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/45 to-transparent" />
                </div>

                <div className="relative z-10 p-6 sm:p-7 flex items-center justify-between gap-3">
                  <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-950/80 border border-sky-500/30 text-sky-300 text-[11px] font-bold uppercase tracking-wider backdrop-blur-md">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                    <span>Next Flagship Launch</span>
                  </div>
                  <div className="w-10 h-10 rounded-xl bg-blue-600/20 border border-blue-400/30 flex items-center justify-center text-sky-400 backdrop-blur-md">
                    <Icon icon="solar:rocket-2-bold-duotone" width={22} height={22} />
                  </div>
                </div>

                <div className="relative z-10 p-6 sm:p-7 pt-10 mt-auto">
                  <h3 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight mb-2">
                    Have a Product Idea Like These?
                  </h3>
                  <p className="text-sm text-slate-300 leading-relaxed max-w-xl mb-5">
                    From rapid MVPs to multi-app ecosystems, Appsica engineers high-speed web & mobile products built to scale.
                  </p>

                  <div className="flex flex-wrap items-center gap-2 mb-6">
                    {["Full-Stack Web", "iOS & Android", "Cloud Ready"].map((pill) => (
                      <span
                        key={pill}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-xs font-semibold text-slate-200 backdrop-blur-md"
                      >
                        <Icon icon="solar:check-circle-bold" width={14} height={14} className="text-sky-400" />
                        <span>{pill}</span>
                      </span>
                    ))}
                  </div>

                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-2.5 h-10 px-6 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 border border-blue-400/25 text-white text-sm font-bold shadow-[0_6px_25px_rgba(0,82,204,0.45)] hover:-translate-y-0.5 transition-all duration-300"
                  >
                    <span>Build With Appsica</span>
                    <Icon icon="solar:arrow-right-linear" width={18} height={18} />
                  </Link>
                </div>
              </div>
            );
          })()}
        </motion.div>
      ) : (
        /* Empty State */
        <div className="rounded-2xl border border-white/10 bg-slate-900/50 p-12 text-center backdrop-blur-xl">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-500/10 text-sky-400 mb-4 border border-blue-500/20">
            <Icon icon="solar:magnifer-bold" width="28" height="28" />
          </div>
          <h3 className="text-xl font-bold text-white mb-2">No Matching Projects</h3>
          <p className="text-slate-400 text-sm max-w-md mx-auto mb-6">
            We couldn't find any projects matching "{searchQuery}". Try selecting a different category or clear the search query.
          </p>
          <button
            onClick={() => {
              setSearchQuery("");
              setActiveFilter("all");
            }}
            className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all"
          >
            Reset Filters
          </button>
        </div>
      )}

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingProject(null);
        }}
        pendingProjectTitle={pendingProject?.title}
        pendingProjectSlug={pendingProject?.slug}
        onAuthSuccess={() => {
          if (pendingProject) {
            const proj = pendingProject;
            setPendingProject(null);
            executeLikeToggle(proj, true);
          } else {
            fetchEngagement();
          }
        }}
      />
    </div>
  );
}
