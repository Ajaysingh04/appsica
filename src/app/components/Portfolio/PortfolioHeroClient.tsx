"use client";

import React from "react";
import { Icon } from "@iconify/react";
import { motion } from "framer-motion";

export default function PortfolioHeroClient() {
  return (
    <section className="bg-slate-950 relative overflow-hidden border-b border-white/5 pt-36 pb-20 flex items-center">
      {/* Background Ambient Glows & Cyber Grid */}
      <motion.div
        animate={{
          scale: [1, 1.08, 1],
          opacity: [0.15, 0.24, 0.15],
        }}
        transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
        className="absolute top-1/3 left-10 w-[500px] h-[500px] bg-blue-600/20 rounded-full blur-[140px] pointer-events-none"
      />
      <motion.div
        animate={{
          scale: [1, 1.12, 1],
          opacity: [0.1, 0.2, 0.1],
        }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut", delay: 1 }}
        className="absolute bottom-10 right-10 w-[500px] h-[500px] bg-sky-500/15 rounded-full blur-[140px] pointer-events-none"
      />
      <div className="absolute inset-0 tech-grid-pattern opacity-25 pointer-events-none" />

      <div className="container mx-auto px-4 lg:max-w-7xl relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left Side: Title & Description */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900/90 text-sky-300 mb-6 border border-blue-500/30 shadow-[0_0_20px_rgba(0,82,204,0.3)] w-fit"
            >
              <span className="w-2 h-2 rounded-full bg-sky-400 animate-pulse" />
              <span className="text-xs font-bold tracking-widest uppercase">
                Production Case Studies
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.08 }}
              className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white mb-6 tracking-tight leading-[1.15]"
            >
              Engineered Architectures &{" "}
              <span className="bg-gradient-to-r from-blue-400 via-sky-300 to-indigo-300 bg-clip-text text-transparent">
                Digital Products
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.16 }}
              className="text-base sm:text-lg text-slate-300 max-w-xl leading-relaxed mb-8"
            >
              Explore our portfolio of selected client work across high-scale web platforms,
              mobile ecosystems, and cloud systems — engineered for clarity, speed, and
              long-term maintainability.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.24 }}
              className="flex flex-wrap items-center gap-4 mb-8"
            >
              <a
                href="#projects-grid"
                className="px-7 py-3.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 border border-blue-400/25 text-white font-bold text-sm shadow-[0_6px_25px_rgba(0,82,204,0.45)] hover:-translate-y-0.5 transition-all duration-300 flex items-center gap-2 group"
              >
                <span>Browse All Projects</span>
                <Icon
                  icon="solar:arrow-down-linear"
                  width="18"
                  height="18"
                  className="group-hover:translate-y-0.5 transition-transform"
                />
              </a>
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-300 px-3.5 py-2 rounded-xl bg-white/[0.03] border border-white/10">
                <Icon
                  icon="solar:shield-check-bold"
                  className="text-emerald-400"
                  width="18"
                  height="18"
                />
                <span>Verified Client Deliveries</span>
              </div>
            </motion.div>

            {/* Quick Trust Metrics */}
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.32 }}
              className="grid grid-cols-3 gap-3 max-w-lg"
            >
              {[
                { label: "Live Launches", value: "100+" },
                { label: "Cloud Uptime", value: "99.9%" },
                { label: "Client Rating", value: "4.9★" },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="px-3.5 py-2.5 rounded-2xl bg-slate-900/60 border border-white/10 backdrop-blur-md"
                >
                  <div className="text-lg sm:text-xl font-extrabold text-white">
                    {stat.value}
                  </div>
                  <div className="text-[11px] font-medium text-slate-400">
                    {stat.label}
                  </div>
                </div>
              ))}
            </motion.div>
          </div>

          {/* Right Side: Professional Workspace Image with Glass Tech Frame */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="lg:col-span-5 relative w-full h-[340px] sm:h-[400px] rounded-3xl overflow-hidden shadow-[0_25px_70px_-15px_rgba(0,82,204,0.35)] border border-white/15 group bg-slate-900"
          >
            <div className="absolute inset-0 bg-slate-950/25 group-hover:bg-transparent transition-colors duration-500 z-10" />

            <img
              src="https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&h=750&q=80"
              alt="Digital Agency Dashboard"
              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />

            {/* Floating Badge */}
            <motion.div
              animate={{ y: [0, -5, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
              className="absolute bottom-5 left-5 right-5 z-20 bg-slate-900/90 backdrop-blur-xl border border-white/15 px-5 py-3.5 rounded-2xl shadow-2xl flex items-center justify-between"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-emerald-500/20 border border-emerald-500/30 rounded-xl flex items-center justify-center text-emerald-400 font-bold">
                  <Icon icon="solar:check-circle-bold" width="20" height="20" />
                </div>
                <div>
                  <p className="text-white font-extrabold text-base">
                    100+ Enterprise Apps
                  </p>
                  <p className="text-slate-400 text-xs">
                    Delivered On-Time & Scaled
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-bold text-sky-400 bg-sky-500/10 border border-sky-500/20 px-2.5 py-1 rounded-full uppercase tracking-wider">
                Active
              </span>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

