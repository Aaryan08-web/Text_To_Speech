import React, { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Loader2, Headphones, CheckCircle2 } from "lucide-react";
import { BackButton } from "@/components/ui/back-button";
import { apiClient, ApiError } from "@/services/api";
import { BRAND_CONFIG } from "@/config/brand";
import { cn } from "@/lib/utils";

const GlassInputWrapper = ({
  children,
  hasError,
}: {
  children: React.ReactNode;
  hasError?: boolean;
}) => (
  <div
    className={cn(
      "rounded-2xl border bg-[#171222]/60 backdrop-blur-sm transition-all duration-200",
      hasError
        ? "border-red-500/50 bg-red-950/20"
        : "border-[#292337] focus-within:border-violet-400/80 focus-within:bg-violet-500/10 focus-within:ring-2 focus-within:ring-violet-500/20"
    )}
  >
    {children}
  </div>
);

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const validateEmail = (val: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    if (!validateEmail(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const res = await apiClient.forgotPassword({ email: email.trim() });
      setSuccessMessage(res.message || "Password reset instructions have been sent to your email.");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to request password reset. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#08070D] text-[#F8F7FC] relative flex items-center justify-center px-4 py-12 overflow-hidden">
      {/* Back Button */}
      <div className="fixed top-5 left-5 z-50">
        <BackButton fallback="/login" label="Back to Login" />
      </div>

      {/* Radial violet depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 25%, rgba(139, 92, 246, 0.12) 0%, rgba(8, 7, 13, 0) 65%)",
        }}
      />

      {/* Glassmorphic Form Card */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
        className="relative z-10 w-full max-w-md rounded-3xl bg-gradient-to-b from-[#171222]/90 to-[#100D18]/95 border border-[#292337] backdrop-blur-xl shadow-2xl p-7 sm:p-9"
      >
        {/* Brand Mark */}
        <div className="flex flex-col items-center mb-6 text-center">
          <Link
            to="/"
            className="flex items-center justify-center w-12 h-12 rounded-2xl bg-[#171222] border border-[#292337] text-[#A78BFA] mb-4 shadow-lg hover:border-[#8B5CF6]/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
            aria-label={`${BRAND_CONFIG.name} home`}
          >
            <Headphones className="w-5 h-5" />
          </Link>
          <h1 className="font-display text-3xl font-semibold text-[#F8F7FC] tracking-tight">
            Reset Password
          </h1>
          <p className="text-sm text-[#A6A0B5] mt-1.5 leading-relaxed">
            Enter your email and we'll send you instructions to reset your password.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="forgot-email"
              className="block text-xs font-medium text-[#A6A0B5] mb-1.5"
            >
              Email Address
            </label>
            <GlassInputWrapper hasError={Boolean(error && !email)}>
              <input
                id="forgot-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="Enter Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                className="w-full bg-transparent text-sm p-3.5 sm:p-4 text-[#F8F7FC] placeholder-[#716B80] focus:outline-none"
              />
            </GlassInputWrapper>
          </div>

          {error && (
            <div
              role="alert"
              className="text-xs sm:text-sm text-red-300 bg-red-950/40 border border-red-500/30 rounded-xl px-3.5 py-2.5 text-left"
            >
              {error}
            </div>
          )}

          {successMessage && (
            <div
              role="status"
              className="flex items-start gap-2.5 text-xs sm:text-sm text-[#C4B5FD] bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 rounded-xl px-3.5 py-2.5 text-left"
            >
              <CheckCircle2 className="w-4 h-4 text-[#A78BFA] shrink-0 mt-0.5" />
              <span>{successMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] py-3.5 font-medium text-white transition-all shadow-md hover:shadow-[0_0_20px_rgba(139,92,246,0.35)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Send Reset Link</span>
          </button>
        </form>

        <p className="text-center text-xs sm:text-sm text-[#A6A0B5] mt-6">
          Remember your password?{" "}
          <Link
            to="/login"
            className="text-violet-400 hover:text-violet-300 font-medium hover:underline transition-colors"
          >
            Sign In
          </Link>
        </p>

        <div className="w-full mt-6 pt-4 border-t border-[#292337]/60 text-center">
          <Link
            to="/app"
            className="text-xs text-[#716B80] hover:text-[#A6A0B5] transition-colors"
          >
            Open Listening Studio preview
          </Link>
        </div>
      </motion.div>
    </div>
  );
};
