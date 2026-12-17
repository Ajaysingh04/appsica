import ServicesCard from "@/app/components/Services/ServiceCard";
import { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@iconify/react";

export const metadata: Metadata = {
  title: "Enterprise Services & Engineering Capabilities | Appsica",
  description: "Appsica delivers mission-critical software solutions including Custom Enterprise Systems, Cloud Architecture, DevOps Pipelines, and High-Performance Mobile Ecosystems.",
  keywords: ["Enterprise Software", "Cloud DevOps", "Microservices", "Full-Stack Development", "Appsica Services"],
};

const ServicesHero = () => {
  return (
    <section className="bg-slate-950 relative overflow-hidden pt-36 sm:pt-44 pb-20 border-b border-white/10">
      {/* Dynamic ambient lights & grid pattern */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-blue-600/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 -right-32 w-96 h-96 bg-sky-500/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute inset-0 tech-grid-pattern opacity-25 pointer-events-none" />

      <div className="container mx-auto px-4 lg:max-w-7xl relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Left Side: Headline, Copy & CTAs */}
          <div className="lg:col-span-7 flex flex-col justify-center text-center lg:text-left">
            <div className="inline-flex items-center justify-center lg:justify-start gap-2 px-4 py-1.5 rounded-full bg-slate-900 border border-blue-500/30 text-sky-300 mb-6 w-fit mx-auto lg:mx-0 shadow-[0_0_20px_rgba(0,82,204,0.3)]">
              <Icon icon="solar:shield-check-bold" width="18" height="18" className="text-sky-400" />
              <span className="text-xs font-bold tracking-widest uppercase">Enterprise Capabilities</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white mb-6 tracking-tight leading-[1.15]">
              Engineering Scalable Platforms for{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-sky-300 to-indigo-300">
                Modern Enterprises
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed mb-8">
              From resilient cloud microservices to high-performance mobile and web systems. We engineer production-ready, secure, and future-proof digital architectures designed for rapid scale.
            </p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 mb-12">
              <a 
                href="#capabilities-catalog" 
                className="px-8 py-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-base shadow-[0_0_25px_rgba(0,82,204,0.4)] hover:-translate-y-0.5 transition-all duration-300 flex items-center gap-2.5"
              >
                <span>Explore Capabilities</span>
                <Icon icon="solar:arrow-down-linear" width="18" height="18" />
              </a>

              <Link 
                href="/contact" 
                className="px-8 py-4 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-200 hover:text-white font-semibold text-base border border-white/10 hover:border-white/20 transition-all duration-300 flex items-center gap-2"
              >
                <span>Technical Consultation</span>
                <Icon icon="solar:chat-round-dots-linear" width="18" height="18" />
              </Link>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-white/10">
              <div className="text-center lg:text-left">
                <span className="text-2xl sm:text-3xl font-black text-white block">99.99%</span>
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Uptime SLA</span>
              </div>
              <div className="text-center lg:text-left">
                <span className="text-2xl sm:text-3xl font-black text-sky-400 block">100+</span>
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Deployments</span>
              </div>
              <div className="text-center lg:text-left">
                <span className="text-2xl sm:text-3xl font-black text-indigo-400 block">Zero-Trust</span>
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Architecture</span>
              </div>
              <div className="text-center lg:text-left">
                <span className="text-2xl sm:text-3xl font-black text-emerald-400 block">24/7</span>
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">DevOps Support</span>
              </div>
            </div>
          </div>

          {/* Right Side: Professional Engineering Animation Video */}
          <div className="lg:col-span-5 relative">
            <div className="relative w-full h-[340px] sm:h-[420px] rounded-3xl p-1.5 bg-gradient-to-br from-blue-500/35 via-sky-400/15 to-indigo-500/35 shadow-[0_25px_75px_-15px_rgba(0,82,204,0.45)] group">
              <div className="relative w-full h-full rounded-[20px] overflow-hidden bg-slate-950 border border-white/10">
                <video
                  src="/videos/services-hero.mp4"
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="auto"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-slate-950/35" />
                <div className="absolute top-4 right-4 z-20 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-950/85 backdrop-blur-md border border-sky-400/35 text-[10px] font-extrabold uppercase tracking-wider text-sky-300 shadow-lg">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>Live Engineering</span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
};

const page = () => {
  return (
    <>
      <ServicesHero />
      <ServicesCard />
    </>
  );
};

export default page;
