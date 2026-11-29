import React, { useState } from "react";
import { Loader2, CheckCircle2 } from "lucide-react";
import { BackButton } from "@/components/ui/back-button";
import {
  CadenceAuthCard,
  GlassInputWrapper,
} from "@/components/ui/sign-in";
import { apiClient, ApiError } from "@/services/api";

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
      setSuccessMessage(
        res.message || "Password reset instructions have been sent to your email."
      );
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
    <div className="min-h-screen bg-[#08070D] text-[#F8F7FC] relative flex items-center justify-center px-4 py-8 sm:py-12 overflow-hidden">
      {/* Top-left Back Arrow Button */}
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

      {/* Main Authentication Card */}
      <CadenceAuthCard
        title="Reset Password"
        description="Enter your email and we'll send you instructions to reset your password."
        switchPrompt="Remember your password?"
        switchActionText="Sign In"
        switchActionTo="/login"
        error={error}
      >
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
                required
                className="w-full bg-transparent text-sm p-3.5 sm:p-4 text-[#F8F7FC] placeholder-[#716B80] focus:outline-none"
              />
            </GlassInputWrapper>
          </div>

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
            {loading && <Loader2 className="w-4 h-4 animate-spin text-white" />}
            <span>Send Reset Link</span>
          </button>
        </form>
      </CadenceAuthCard>
    </div>
  );
};

export default ForgotPasswordPage;
