import ContactInfo from "@/app/components/Contact/ContactInfo";
import React from "react";
import { Metadata } from "next";
import { Icon } from "@iconify/react";
import Image from "next/image";

export const metadata: Metadata = {
  title: "Contact Engineering & Consultations | Appsica",
  description: "Connect directly with Appsica's principal software architects and cloud consultants. Let's discuss your next mission-critical software development or infrastructure project.",
  keywords: ["Contact Appsica", "IT Consulting", "Software Architecture Consultation", "Hire Senior Engineers"],
};

const ContactHero = () => {
  return (
    <section className="bg-slate-950 relative overflow-hidden pt-36 sm:pt-44 pb-20 border-b border-white/10">
      {/* Background ambient lighting & cyber grid */}
      <div className="absolute top-1/4 -left-32 w-96 h-96 bg-blue-600/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute bottom-10 -right-32 w-96 h-96 bg-sky-500/15 rounded-full blur-[140px] pointer-events-none" />
      <div className="absolute inset-0 tech-grid-pattern opacity-25 pointer-events-none" />

      <div className="container mx-auto px-4 lg:max-w-7xl relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          
          {/* Left Column: Heading, Description & Action */}
          <div className="lg:col-span-7 flex flex-col justify-center text-center lg:text-left">
            <div className="inline-flex items-center justify-center lg:justify-start gap-2 px-4 py-1.5 rounded-full bg-slate-900 border border-blue-500/30 text-sky-300 mb-6 w-fit mx-auto lg:mx-0 shadow-[0_0_20px_rgba(0,82,204,0.3)]">
              <Icon icon="solar:chat-round-dots-bold" width="18" height="18" className="text-sky-400" />
              <span className="text-xs font-bold tracking-widest uppercase">Direct Principal Consultation</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold text-white mb-6 tracking-tight leading-[1.15]">
              Let's Architect Your Next{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-sky-300 to-indigo-300">
                Digital Breakthrough
              </span>
            </h1>

            <p className="text-base sm:text-lg text-slate-300 max-w-2xl mx-auto lg:mx-0 leading-relaxed mb-8">
              Whether you are planning a greenfield cloud-native platform, refactoring legacy enterprise systems, or expanding your mobile and web footprint—our senior engineering team is ready to collaborate.
            </p>

            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-4 mb-12">
              <a 
                href="#get-in-touch"
                className="px-8 py-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-base shadow-[0_0_25px_rgba(0,82,204,0.4)] hover:-translate-y-0.5 transition-all duration-300 flex items-center gap-2.5"
              >
                <span>Initiate Discussion</span>
                <Icon icon="solar:arrow-down-linear" width="18" height="18" />
              </a>

              <a 
                href="https://wa.me/919691847671?text=Hi%20Appsica%20Team%2C%20I%20would%20like%20to%20inquire%20about%20your%20software%20services."
                target="_blank"
                rel="noopener noreferrer"
                className="px-7 py-4 rounded-xl bg-slate-900/80 hover:bg-slate-800 text-slate-200 hover:text-white font-semibold text-base border border-white/10 hover:border-white/20 transition-all duration-300 flex items-center gap-2"
              >
                <Icon icon="ic:baseline-whatsapp" width="20" height="20" className="text-emerald-400" />
                <span>Instant WhatsApp</span>
              </a>
            </div>

            {/* 4-Item Quick Specs Dock */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-white/10">
              <div className="text-center lg:text-left">
                <span className="text-2xl font-black text-white block">&lt; 24h</span>
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Response SLA</span>
              </div>
              <div className="text-center lg:text-left">
                <span className="text-2xl font-black text-sky-400 block">Strict NDA</span>
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Confidentiality</span>
              </div>
              <div className="text-center lg:text-left">
                <span className="text-2xl font-black text-indigo-400 block">Direct</span>
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Architect Access</span>
              </div>
              <div className="text-center lg:text-left">
                <span className="text-2xl font-black text-emerald-400 block">Global</span>
                <span className="text-xs text-slate-400 font-medium uppercase tracking-wider">Timezone Support</span>
              </div>
            </div>
          </div>

          {/* Right Column: High-Tech Visual Container */}
          <div className="lg:col-span-5 relative">
            <div className="relative rounded-3xl p-1.5 bg-gradient-to-br from-blue-500/35 via-sky-400/15 to-indigo-500/35 shadow-[0_25px_75px_-15px_rgba(0,82,204,0.45)]">
              <div className="relative h-[360px] sm:h-[450px] w-full rounded-[20px] overflow-hidden bg-slate-950 border border-white/10 group">
                <video
                  src="/videos/contact-hero.mp4"
                  autoPlay
                  loop
                  muted
                  playsInline
                  preload="auto"
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-slate-950/35 pointer-events-none" />

                {/* Floating Status Badge */}
                <div className="absolute top-4 right-4 z-20 bg-slate-950/85 backdrop-blur-md border border-sky-400/35 px-3.5 py-1.5 rounded-full shadow-xl flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[10px] font-mono font-bold text-sky-300 uppercase tracking-wider">
                    Senior Architects On-Duty
                  </span>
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
      <ContactHero />
      <ContactInfo />
    </>
  );
};

export default page;
