"use client";
import React, { useEffect, useRef, useState } from "react";
import { Icon } from "@iconify/react";
import { motion, AnimatePresence, useInView } from "framer-motion";

interface TestimonialItem {
  _id?: string;
  name: string;
  position: string;
  city?: string;
  review: string;
  rating: number;
  avatarUrl?: string;
  projectUrl?: string;
  playStoreUrl?: string;
  appStoreUrl?: string;
}

const defaultClientFeedback: TestimonialItem[] = [
  {
    name: "Michael Harrison",
    position: "E-Commerce Platform",
    review:
      "Appsica delivered our project flawlessly and ahead of schedule. Their technical expertise is truly unmatched.",
    rating: 5,
    avatarUrl:
      "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=150&q=80",
  },
  {
    name: "Sarah Jenkins",
    position: "Fintech Mobile App",
    review:
      "Incredible communication and a top-notch end product. Our app's performance skyrocketed after their work.",
    rating: 5,
    avatarUrl:
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80",
  },
  {
    name: "David Cooper",
    position: "Healthcare Dashboard",
    review:
      "They built a highly scalable infrastructure for us. Fast, reliable, and exactly what our team needed.",
    rating: 5,
    avatarUrl:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=150&q=80",
  },
];

const Testimonials = () => {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const [feedbackList, setFeedbackList] = useState<TestimonialItem[]>(defaultClientFeedback);
  const [selectedItem, setSelectedItem] = useState<TestimonialItem | null>(null);

  useEffect(() => {
    let active = true;
    const loadTestimonials = async () => {
      try {
        const res = await fetch("/api/testimonials", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        if (Array.isArray(data.testimonials)) {
          setFeedbackList(data.testimonials);
        }
      } catch (err) {
        console.error("Failed to fetch testimonials:", err);
      }
    };
    loadTestimonials();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedItem(null);
    };
    if (selectedItem) {
      window.addEventListener("keydown", onKeyDown);
    }
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedItem]);

  if (feedbackList.length === 0) {
    return null;
  }

  return (
    <section className="bg-slate-950 py-24 overflow-hidden border-t border-white/5 relative">
      {/* Background ambient glows */}
      <div className="absolute top-1/3 left-1/3 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute inset-0 tech-grid-pattern opacity-25 pointer-events-none" />

      <div ref={ref} className="container mx-auto lg:max-w-7xl px-4 relative z-10">
        <motion.div
          initial={{ y: 30, opacity: 0 }}
          animate={inView ? { y: 0, opacity: 1 } : { y: 30, opacity: 0 }}
          transition={{ duration: 0.7 }}
          className="text-center mb-16"
        >
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900/90 border border-blue-500/30 text-sky-300 mb-4 shadow-[0_0_15px_rgba(0,82,204,0.25)]">
            <Icon icon="solar:star-bold" width="18" height="18" className="text-amber-400" />
            <span className="text-xs font-bold tracking-widest uppercase">
              Client Validation
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white tracking-tight leading-tight">
            Trusted by Leaders in{" "}
            <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-indigo-300 bg-clip-text text-transparent">
              Modern Tech
            </span>
          </h2>
          <p className="text-base sm:text-lg text-slate-400 mt-4 mx-auto max-w-2xl leading-relaxed">
            Discover how our engineering partnerships drive performance, reliability, and business acceleration.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {feedbackList.map((item, idx) => (
            <motion.div
              key={item._id || idx}
              initial={{ y: 30, opacity: 0 }}
              animate={inView ? { y: 0, opacity: 1 } : { y: 30, opacity: 0 }}
              transition={{ duration: 0.5, delay: Math.min(idx * 0.12, 0.5) }}
              onClick={() => setSelectedItem(item)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedItem(item);
                }
              }}
              className="relative p-8 rounded-3xl bg-slate-900/70 border border-white/10 shadow-2xl hover:shadow-[0_0_35px_rgba(56,189,248,0.22)] hover:-translate-y-1.5 hover:border-sky-500/40 transition-all duration-300 flex flex-col group backdrop-blur-xl cursor-pointer text-left"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex gap-1">
                  {[...Array(Math.min(5, Math.max(1, item.rating || 5)))].map((_, i) => (
                    <Icon
                      key={i}
                      icon="mdi:star"
                      width="20"
                      height="20"
                      className="text-amber-400"
                    />
                  ))}
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                  <Icon icon="solar:check-circle-bold" width="12" height="12" />
                  Verified
                </span>
              </div>

              <p className="text-slate-300 text-base leading-relaxed mb-8 flex-grow font-normal relative z-10">
                &ldquo;{item.review}&rdquo;
              </p>

              <div className="flex items-center gap-4 mt-auto border-t border-white/5 pt-6">
                <div className="w-12 h-12 shrink-0 rounded-full overflow-hidden border border-white/10 ring-2 ring-blue-500/20 bg-slate-800 flex items-center justify-center">
                  {item.avatarUrl ? (
                    <img
                      src={item.avatarUrl}
                      alt={item.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-sm font-bold text-sky-300">
                      {item.name.slice(0, 2).toUpperCase()}
                    </span>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <h4 className="font-bold text-white text-base truncate group-hover:text-sky-300 transition-colors">
                    {item.name}
                  </h4>
                  <p className="text-xs font-semibold text-sky-400 truncate">
                    {item.position}
                    {item.city ? ` • ${item.city}` : ""}
                  </p>
                </div>
                <Icon
                  icon="solar:arrow-right-up-linear"
                  width="18"
                  height="18"
                  className="text-slate-500 group-hover:text-sky-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0"
                />
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      {/* Client Project & Review Details Modal */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedItem(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-xl overflow-hidden rounded-3xl border border-white/15 bg-gradient-to-b from-slate-900 via-slate-900 to-slate-950 shadow-[0_30px_90px_rgba(0,0,0,0.75)] text-left"
            >
              {/* Top Accent Bar & Ambient Glow */}
              <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 via-sky-400 to-indigo-500" />
              <div className="pointer-events-none absolute -top-20 right-10 h-44 w-44 rounded-full bg-sky-500/15 blur-3xl" />

              <div className="relative p-6 sm:p-8">
                {/* Close Button */}
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  aria-label="Close modal"
                  className="absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/5 text-slate-400 hover:bg-white/15 hover:text-white transition cursor-pointer"
                >
                  <Icon icon="solar:close-circle-linear" width={20} height={20} />
                </button>

                {/* Client Profile Header */}
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 pr-10">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0 rounded-2xl overflow-hidden border border-white/15 ring-2 ring-sky-500/30 bg-slate-800 flex items-center justify-center shadow-lg">
                    {selectedItem.avatarUrl ? (
                      <img
                        src={selectedItem.avatarUrl}
                        alt={selectedItem.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xl font-bold text-sky-300">
                        {selectedItem.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight">
                        {selectedItem.name}
                      </h3>
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-0.5 rounded-full">
                        <Icon icon="solar:shield-check-bold" width="13" height="13" />
                        Verified Client
                      </span>
                    </div>

                    <p className="text-sm font-semibold text-sky-400 mt-1">
                      {selectedItem.position}
                    </p>
                    {selectedItem.city && (
                      <p className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-300 mt-1">
                        <Icon icon="solar:map-point-bold" width={14} height={14} className="text-sky-400" />
                        <span>{selectedItem.city}</span>
                      </p>
                    )}

                    <div className="flex items-center gap-2 mt-2">
                      <div className="flex gap-0.5">
                        {[...Array(Math.min(5, Math.max(1, selectedItem.rating || 5)))].map(
                          (_, i) => (
                            <Icon
                              key={i}
                              icon="mdi:star"
                              width="17"
                              height="17"
                              className="text-amber-400"
                            />
                          )
                        )}
                      </div>
                      <span className="text-xs font-bold text-slate-400">
                        {(selectedItem.rating || 5).toFixed(1)} / 5.0
                      </span>
                    </div>
                  </div>
                </div>

                {/* Full Feedback Card */}
                <div className="relative mt-6 rounded-2xl border border-white/10 bg-slate-950/70 p-5 sm:p-6 border-l-2 border-l-sky-400">
                  <Icon
                    icon="solar:quote-up-square-bold-duotone"
                    width={32}
                    height={32}
                    className="absolute top-4 right-4 text-sky-500/20 pointer-events-none"
                  />
                  <p className="text-[11px] font-bold uppercase tracking-widest text-sky-400/90 mb-2">
                    Client Feedback
                  </p>
                  <p className="text-slate-100 text-sm sm:text-base leading-relaxed font-normal pr-6">
                    &ldquo;{selectedItem.review}&rdquo;
                  </p>
                </div>

                {/* Live Verification Links */}
                {(selectedItem.projectUrl ||
                  selectedItem.playStoreUrl ||
                  selectedItem.appStoreUrl) && (
                  <div className="mt-6">
                    <div className="flex items-center justify-between mb-3">
                      <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                        Verify Delivered Project
                      </p>
                      <span className="text-[11px] font-medium text-slate-500">
                        Click to inspect live product
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {selectedItem.projectUrl && (
                        <a
                          href={selectedItem.projectUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group flex items-center justify-between gap-3 rounded-2xl border border-blue-500/30 bg-blue-600/15 hover:bg-blue-600/25 hover:border-blue-400/60 px-4 py-3 transition-all"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/20 text-blue-300">
                              <Icon icon="solar:globe-bold" width={20} height={20} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">
                                Live Website
                              </p>
                              <p className="text-[11px] text-blue-300/80 truncate">
                                Open Web Platform
                              </p>
                            </div>
                          </div>
                          <Icon
                            icon="solar:arrow-right-up-linear"
                            width={18}
                            height={18}
                            className="text-blue-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0"
                          />
                        </a>
                      )}

                      {selectedItem.playStoreUrl && (
                        <a
                          href={selectedItem.playStoreUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group flex items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-600/15 hover:bg-emerald-600/25 hover:border-emerald-400/60 px-4 py-3 transition-all"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20">
                              <Icon icon="logos:google-play-icon" width={19} height={19} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">
                                Google Play Store
                              </p>
                              <p className="text-[11px] text-emerald-300/80 truncate">
                                Android Application
                              </p>
                            </div>
                          </div>
                          <Icon
                            icon="solar:arrow-right-up-linear"
                            width={18}
                            height={18}
                            className="text-emerald-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0"
                          />
                        </a>
                      )}

                      {selectedItem.appStoreUrl && (
                        <a
                          href={selectedItem.appStoreUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="group flex items-center justify-between gap-3 rounded-2xl border border-white/20 bg-white/10 hover:bg-white/20 hover:border-white/40 px-4 py-3 transition-all"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-slate-900">
                              <Icon icon="ic:baseline-apple" width={22} height={22} />
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-white truncate">
                                Apple App Store
                              </p>
                              <p className="text-[11px] text-slate-300 truncate">
                                iOS Application
                              </p>
                            </div>
                          </div>
                          <Icon
                            icon="solar:arrow-right-up-linear"
                            width={18}
                            height={18}
                            className="text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0"
                          />
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

export default Testimonials;
