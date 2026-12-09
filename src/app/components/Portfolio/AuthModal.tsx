"use client";

import React, { useState, useEffect } from "react";
import { signIn, getProviders } from "next-auth/react";
import { Icon } from "@iconify/react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  pendingProjectTitle?: string;
  pendingProjectSlug?: string;
  onAuthSuccess?: () => void;
}

export default function AuthModal({
  isOpen,
  onClose,
  pendingProjectTitle,
  pendingProjectSlug,
  onAuthSuccess,
}: AuthModalProps) {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [hasGoogleProvider, setHasGoogleProvider] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    getProviders()
      .then((providers) => {
        setHasGoogleProvider(Boolean(providers?.google));
      })
      .catch(() => {
        setHasGoogleProvider(false);
      });
  }, [isOpen]);

  const handleGoogleSignIn = async () => {
    setError("");
    setGoogleLoading(true);
    try {
      if (pendingProjectSlug && typeof window !== "undefined") {
        sessionStorage.setItem("appsica_pending_like", pendingProjectSlug);
      }
      await signIn("google", {
        callbackUrl: typeof window !== "undefined" ? window.location.href : "/portfolio",
      });
    } catch {
      setError("Could not start Google Sign-In. Please try again.");
      setGoogleLoading(false);
    }
  };

  const resetForm = () => {
    setError("");
    setPassword("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      if (mode === "register") {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          setError(data.error || "Unable to create account.");
          setLoading(false);
          return;
        }
      }

      const signInRes = await signIn("user-credentials", {
        redirect: false,
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInRes?.error) {
        setError("Invalid email or password. Please try again.");
        setLoading(false);
        return;
      }

      toast.success(
        mode === "register"
          ? "Welcome to Appsica! Account created."
          : "Signed in successfully!"
      );
      resetForm();
      onClose();
      if (onAuthSuccess) {
        onAuthSuccess();
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-md"
          />

          {/* Modal Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-md overflow-hidden rounded-3xl border border-white/15 bg-slate-900 shadow-[0_25px_70px_rgba(0,0,0,0.75)]"
          >
            {/* Top gradient accent */}
            <div className="h-1.5 w-full bg-gradient-to-r from-blue-600 via-sky-400 to-indigo-500" />

            <div className="p-6 sm:p-8">
              {/* Header */}
              <div className="flex items-start justify-between gap-4 mb-5">
                <div>
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-400 text-[11px] font-bold mb-2">
                    <Icon icon="solar:heart-bold" width={13} height={13} />
                    <span>Appsica Community</span>
                  </div>
                  <h3 className="text-xl font-extrabold text-white tracking-tight">
                    Quick Sign in to Like
                  </h3>
                  {pendingProjectTitle && (
                    <p className="text-xs text-slate-400 mt-1">
                      Like{" "}
                      <span className="text-sky-300 font-semibold">
                        {pendingProjectTitle}
                      </span>{" "}
                      with your verified profile.
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
                  aria-label="Close modal"
                >
                  <Icon icon="solar:close-circle-linear" width={20} height={20} />
                </button>
              </div>

              {/* 1-Click Google Sign-In */}
              {hasGoogleProvider && (
                <div className="mb-5">
                  <button
                    type="button"
                    disabled={googleLoading}
                    onClick={handleGoogleSignIn}
                    className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-900 font-bold text-sm shadow-lg transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
                  >
                    {googleLoading ? (
                      <Icon icon="svg-spinners:ring-resize" width={18} height={18} />
                    ) : (
                      <Icon icon="logos:google-icon" width={18} height={18} />
                    )}
                    <span>
                      {googleLoading ? "Connecting to Google..." : "Continue with Google (1-Click)"}
                    </span>
                  </button>

                  <div className="relative my-5 flex items-center">
                    <div className="flex-grow border-t border-white/10" />
                    <span className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                      or with email
                    </span>
                    <div className="flex-grow border-t border-white/10" />
                  </div>
                </div>
              )}

              {/* Mode Switcher */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-950/80 border border-white/10 mb-5">
                <button
                  type="button"
                  onClick={() => {
                    setMode("login");
                    setError("");
                  }}
                  className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    mode === "login"
                      ? "bg-blue-600 text-white shadow-md"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("register");
                    setError("");
                  }}
                  className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    mode === "register"
                      ? "bg-blue-600 text-white shadow-md"
                      : "text-slate-400 hover:text-white"
                  }`}
                >
                  Create Account
                </button>
              </div>

              {error && (
                <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                  <Icon icon="solar:danger-triangle-bold" width={16} height={16} className="shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {mode === "register" && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Rahul Sharma"
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-950/90 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rahul@example.com"
                    className="w-full px-4 py-2.5 rounded-xl bg-slate-950/90 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full px-4 py-2.5 pr-10 rounded-xl bg-slate-950/90 border border-white/10 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                      tabIndex={-1}
                    >
                      <Icon
                        icon={showPassword ? "solar:eye-closed-linear" : "solar:eye-linear"}
                        width={18}
                        height={18}
                      />
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-blue-600 to-sky-500 hover:from-blue-500 hover:to-sky-400 text-white font-bold text-sm shadow-[0_0_25px_rgba(0,82,204,0.4)] transition-all disabled:opacity-60 flex items-center justify-center gap-2 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Icon icon="svg-spinners:ring-resize" width={18} height={18} />
                      <span>{mode === "login" ? "Signing In..." : "Creating Account..."}</span>
                    </>
                  ) : (
                    <>
                      <Icon icon="solar:heart-bold" width={16} height={16} />
                      <span>
                        {mode === "login" ? "Sign In & Continue" : "Create Account & Continue"}
                      </span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
