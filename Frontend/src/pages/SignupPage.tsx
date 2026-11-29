import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Eye, EyeOff, Loader2, Headphones } from "lucide-react";
import { BackButton } from "@/components/ui/back-button";
import { useAuth } from "@/contexts/AuthContext";
import { ApiError } from "@/services/api";
import { BRAND_CONFIG } from "@/config/brand";
import { cn } from "@/lib/utils";

const GoogleIcon = () => (
  <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
    <path
      fill="#FFC107"
      d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s12-5.373 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-2.641-.21-5.236-.611-7.743z"
    />
    <path
      fill="#FF3D00"
      d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
    />
    <path
      fill="#4CAF50"
      d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
    />
    <path
      fill="#1976D2"
      d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l6.19 5.238C42.022 35.026 44 30.038 44 24c0-2.641-.21-5.236-.611-7.743z"
    />
  </svg>
);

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

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const { signupWithEmail, startGoogleLogin } = useAuth();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validateEmail = (val: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      setError("Please enter your full name.");
      return;
    }
    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }
    if (!validateEmail(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password) {
      setError("Please enter a password.");
      return;
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (!confirmPassword) {
      setError("Please confirm your password.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await signupWithEmail(name.trim(), email.trim(), password);
      navigate("/app");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to create account. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setLoading(true);
    setError(null);
    try {
      await startGoogleLogin();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError(
          "Google OAuth requires the FastAPI backend to be running with Google OAuth credentials configured."
        );
      }
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#08070D] text-[#F8F7FC] relative flex items-center justify-center px-4 py-12 overflow-hidden">
      {/* Back Button */}
      <div className="fixed top-5 left-5 z-50">
        <BackButton fallback="/" label="Back to home" />
      </div>

      {/* Subtle radial violet depth */}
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
            Create Account
          </h1>
          <p className="text-sm text-[#A6A0B5] mt-1.5 leading-relaxed">
            Join Cadence to transform your books into audio
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="signup-name"
              className="block text-xs font-medium text-[#A6A0B5] mb-1.5"
            >
              Full Name
            </label>
            <GlassInputWrapper hasError={Boolean(error && !name)}>
              <input
                id="signup-name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="Enter Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={loading}
                className="w-full bg-transparent text-sm p-3.5 sm:p-4 text-[#F8F7FC] placeholder-[#716B80] focus:outline-none"
              />
            </GlassInputWrapper>
          </div>

          <div>
            <label
              htmlFor="signup-email"
              className="block text-xs font-medium text-[#A6A0B5] mb-1.5"
            >
              Email Address
            </label>
            <GlassInputWrapper hasError={Boolean(error && !email)}>
              <input
                id="signup-email"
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

          <div>
            <label
              htmlFor="signup-password"
              className="block text-xs font-medium text-[#A6A0B5] mb-1.5"
            >
              Password
            </label>
            <GlassInputWrapper hasError={Boolean(error && !password)}>
              <div className="relative flex items-center">
                <input
                  id="signup-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                  className="w-full bg-transparent text-sm p-3.5 sm:p-4 pr-12 text-[#F8F7FC] placeholder-[#716B80] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-3.5 p-1 text-[#716B80] hover:text-[#F8F7FC] transition-colors rounded-md focus-visible:outline-none"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </GlassInputWrapper>
          </div>

          <div>
            <label
              htmlFor="signup-confirm-password"
              className="block text-xs font-medium text-[#A6A0B5] mb-1.5"
            >
              Confirm Password
            </label>
            <GlassInputWrapper hasError={Boolean(error && !confirmPassword)}>
              <div className="relative flex items-center">
                <input
                  id="signup-confirm-password"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Confirm Password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  disabled={loading}
                  className="w-full bg-transparent text-sm p-3.5 sm:p-4 pr-12 text-[#F8F7FC] placeholder-[#716B80] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword ? "Hide password" : "Show password"
                  }
                  className="absolute right-3.5 p-1 text-[#716B80] hover:text-[#F8F7FC] transition-colors rounded-md focus-visible:outline-none"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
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

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] py-3.5 font-medium text-white transition-all shadow-md hover:shadow-[0_0_20px_rgba(139,92,246,0.35)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>Create Account</span>
          </button>
        </form>

        <div className="relative flex items-center justify-center my-5">
          <span className="w-full border-t border-[#292337]"></span>
          <span className="px-3 text-xs text-[#716B80] bg-[#100D18] absolute">
            Or continue with
          </span>
        </div>

        <button
          type="button"
          onClick={handleGoogle}
          disabled={loading}
          className="w-full flex items-center justify-center gap-3 border border-[#292337] bg-[#171222]/60 hover:bg-[#171222] hover:border-[#3D3452] rounded-2xl py-3 text-sm font-medium text-[#F8F7FC] transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
        >
          <GoogleIcon />
          <span>Continue with Google</span>
        </button>

        <p className="text-center text-xs sm:text-sm text-[#A6A0B5] mt-6">
          Already have an account?{" "}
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
