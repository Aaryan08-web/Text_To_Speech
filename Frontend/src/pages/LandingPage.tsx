import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Headphones, ArrowRight } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";
import { Button } from "@/components/ui/button";
import { LandingFluidBackground } from "@/components/ui/landing-fluid-background";

export const LandingPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#08070D] text-[#F8F7FC] relative flex flex-col justify-between overflow-hidden">
      {/* Interactive WebGL fluid background (Landing Page only) */}
      <LandingFluidBackground />

      {/* Minimal Top Navigation */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-10 py-7 flex items-center justify-between gap-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 text-[#F8F7FC] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] rounded-lg"
        >
          <span className="w-8 h-8 rounded-lg bg-[#171222] border border-[#292337] flex items-center justify-center text-[#A78BFA]">
            <Headphones className="w-4 h-4" />
          </span>
          <span className="font-display text-lg font-semibold tracking-tight">
            {BRAND_CONFIG.name}
          </span>
        </Link>

        <div className="flex items-center gap-6 shrink-0">
          <Link
            to="/app"
            className="text-sm text-[#A6A0B5] hover:text-[#F8F7FC] transition-colors whitespace-nowrap"
          >
            Studio
          </Link>
          <Link
            to="/login"
            className="text-sm font-medium text-[#F8F7FC] hover:text-[#C4B5FD] transition-colors whitespace-nowrap"
          >
            Log in
          </Link>
        </div>
      </header>

      {/* Hero Centerpiece */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6 sm:px-10 py-12">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-3xl mx-auto text-center"
        >
          <p className="text-xs sm:text-sm font-medium tracking-wide text-[#A78BFA] mb-5">
            {BRAND_CONFIG.tagline}
          </p>

          <h1 className="font-display text-4xl sm:text-6xl lg:text-[68px] font-semibold leading-[1.06] tracking-tight text-[#F8F7FC] text-balance">
            Every book has a{" "}
            <span className="font-editorial italic font-normal text-[#C4B5FD]">
              voice.
            </span>
          </h1>

          <p className="mt-6 text-base sm:text-lg text-[#A6A0B5] max-w-xl mx-auto leading-relaxed font-normal">
            {BRAND_CONFIG.description}
          </p>

          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
            <Button asChild size="lg" className="rounded-full px-8">
              <Link to="/signup">
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </Button>

            <Link
              to="/login"
              className="px-6 py-3 text-sm font-medium text-[#A6A0B5] hover:text-[#F8F7FC] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] rounded-full"
            >
              Log in
            </Link>
          </div>
        </motion.div>
      </main>

      {/* Quiet Footer */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-6 sm:px-10 py-7 flex items-center justify-between text-xs text-[#716B80]">
        <span>{BRAND_CONFIG.name}</span>
        <span>Complete Audiobook · AI Chapter Explanation</span>
      </footer>
    </div>
  );
};
