"use client";

import * as React from "react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Loader2, Headphones } from "lucide-react";
import { BRAND_CONFIG } from "@/config/brand";
import { cn } from "@/lib/utils";

export interface AuthCardProps {
  mode: "signin" | "signup" | "forgot";
  onSubmitEmailAuth: (payload: {
    name?: string;
    email: string;
    password?: string;
  }) => Promise<void>;
  onGoogleSignIn?: () => Promise<void>;
  loading?: boolean;
  externalError?: string | null;
  successMessage?: string | null;
  footerAction?: React.ReactNode;
}

const validateEmail = (email: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
};

export const SignIn1: React.FC<AuthCardProps> = ({
  mode,
  onSubmitEmailAuth,
  onGoogleSignIn,
  loading = false,
  externalError = null,
  successMessage = null,
  footerAction,
}) => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const displayError = externalError || error;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (mode === "signup" && !name.trim()) {
      setError("Please enter your name.");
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

    if (mode !== "forgot") {
      if (!password) {
        setError("Please enter your password.");
        return;
      }
      if (mode === "signup" && password.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }
    }

    setError("");
    await onSubmitEmailAuth({
      name: mode === "signup" ? name.trim() : undefined,
      email: email.trim(),
      password: mode === "forgot" ? undefined : password,
    });
  };

  const titleByMode = {
    signin: `Sign in to ${BRAND_CONFIG.name}`,
    signup: `Create your ${BRAND_CONFIG.name} account`,
    forgot: "Reset your password",
  }[mode];

  const subtitleByMode = {
    signin: "Resume your books, chapter explanations, and listening sessions.",
    signup: "Upload books and listen with expressive narration and clarity.",
    forgot: "Enter your account email and we will send reset instructions.",
  }[mode];

  const submitLabelByMode = {
    signin: "Sign in",
    signup: "Create account",
    forgot: "Send reset link",
  }[mode];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#08070D] relative overflow-hidden w-full px-4 py-12">
      {/* Subtle radial violet depth */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 28%, rgba(139, 92, 246, 0.12) 0%, rgba(8, 7, 13, 0) 58%)",
        }}
      />

      {/* Centered glass-style card adapted from modern-stunning-sign-in */}
      <div className="relative z-10 w-full max-w-md rounded-3xl bg-gradient-to-b from-[#171222]/90 to-[#100D18]/95 border border-[#292337] backdrop-blur-md shadow-2xl p-7 sm:p-9 flex flex-col items-center">
        {/* Brand Logo Mark */}
        <Link
          to="/"
          className="flex items-center justify-center w-12 h-12 rounded-2xl bg-[#171222] border border-[#292337] text-[#A78BFA] mb-5 shadow-lg hover:border-[#8B5CF6]/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
          aria-label={`${BRAND_CONFIG.name} home`}
        >
          <Headphones className="w-5 h-5" />
        </Link>

        {/* Title */}
        <h1 className="font-display text-2xl font-semibold text-[#F8F7FC] text-center tracking-tight">
          {titleByMode}
        </h1>
        <p className="text-sm text-[#A6A0B5] text-center mt-2 mb-7 max-w-xs leading-relaxed">
          {subtitleByMode}
        </p>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="flex flex-col w-full gap-4">
          <div className="w-full flex flex-col gap-3.5">
            {mode === "signup" && (
              <div>
                <label
                  htmlFor="auth-name"
                  className="block text-xs font-medium text-[#A6A0B5] mb-1.5"
                >
                  Full name
                </label>
                <input
                  id="auth-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder="Alex Rivera"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={loading}
                  className={cn(
                    "w-full px-4 py-3 rounded-xl bg-[#08070D]/80 border border-[#292337] text-[#F8F7FC] placeholder-[#716B80] text-sm transition-colors",
                    "focus:outline-none focus:border-[#8B5CF6] focus:ring-1 focus:ring-[#8B5CF6]"
                  )}
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-medium text-[#A6A0B5] mb-1.5"
              >
                Email address
              </label>
              <input
                id="auth-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading}
                aria-invalid={Boolean(displayError)}
                className={cn(
                  "w-full px-4 py-3 rounded-xl bg-[#08070D]/80 border border-[#292337] text-[#F8F7FC] placeholder-[#716B80] text-sm transition-colors",
                  "focus:outline-none focus:border-[#8B5CF6] focus:ring-1 focus:ring-[#8B5CF6]"
                )}
              />
            </div>

            {mode !== "forgot" && (
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-medium text-[#A6A0B5]"
                  >
                    Password
                  </label>
                  {mode === "signin" && (
                    <Link
                      to="/forgot-password"
                      className="text-xs text-[#A78BFA] hover:text-[#C4B5FD] transition-colors"
                    >
                      Forgot password?
                    </Link>
                  )}
                </div>
                <div className="relative">
                  <input
                    id="auth-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={
                      mode === "signup" ? "new-password" : "current-password"
                    }
                    placeholder={
                      mode === "signup"
                        ? "Minimum 8 characters"
                        : "Enter your password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    aria-invalid={Boolean(displayError)}
                    className={cn(
                      "w-full pl-4 pr-11 py-3 rounded-xl bg-[#08070D]/80 border border-[#292337] text-[#F8F7FC] placeholder-[#716B80] text-sm transition-colors",
                      "focus:outline-none focus:border-[#8B5CF6] focus:ring-1 focus:ring-[#8B5CF6]"
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#716B80] hover:text-[#F8F7FC] transition-colors rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            {displayError && (
              <div
                role="alert"
                className="text-xs sm:text-sm text-red-300 bg-red-950/40 border border-red-500/30 rounded-xl px-3.5 py-2.5 text-left"
              >
                {displayError}
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                className="text-xs sm:text-sm text-[#C4B5FD] bg-[#8B5CF6]/10 border border-[#8B5CF6]/30 rounded-xl px-3.5 py-2.5 text-left"
              >
                {successMessage}
              </div>
            )}
          </div>

          <div className="pt-1 flex flex-col gap-3">
            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 bg-[#8B5CF6] text-[#F8F7FC] font-medium px-5 py-3 rounded-full shadow-sm hover:bg-[#7C3AED] transition-colors text-sm disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A78BFA] focus-visible:ring-offset-2 focus-visible:ring-offset-[#100D18]"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{submitLabelByMode}</span>
            </button>

            {mode !== "forgot" && onGoogleSignIn && (
              <>
                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-[#292337]" />
                  <span className="mx-3 text-xs text-[#716B80]">or</span>
                  <div className="flex-grow border-t border-[#292337]" />
                </div>

                <button
                  type="button"
                  onClick={onGoogleSignIn}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2.5 bg-[#171222] border border-[#292337] rounded-full px-5 py-3 font-medium text-[#F8F7FC] hover:bg-[#211A30] hover:border-[#3D3452] transition-colors text-sm disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
                >
                  <svg
                    className="w-4 h-4 shrink-0"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      fill="#EA4335"
                      d="M12 5.04c1.94 0 3.51.68 4.74 1.85l3.54-3.54C18.14 1.35 15.32 0 12 0 7.31 0 3.25 2.69 1.27 6.61l4.15 3.22C6.41 6.95 8.97 5.04 12 5.04z"
                    />
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.86-.08-1.69-.22-2.49H12v4.71h6.44c-.28 1.49-1.12 2.75-2.39 3.6l3.87 3c2.26-2.08 3.57-5.15 3.57-8.82z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.42 14.17c-.24-.71-.38-1.46-.38-2.24s.14-1.53.38-2.24L1.27 6.47C.46 8.1 0 9.95 0 11.93s.46 3.83 1.27 5.46l4.15-3.22z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.87-3c-1.07.72-2.45 1.15-4.07 1.15-3.03 0-5.59-1.91-6.58-4.79l-4.15 3.22C3.25 21.31 7.31 24 12 24z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>
              </>
            )}
          </div>

          <div className="w-full text-center mt-2">
            {mode === "signin" && (
              <p className="text-xs text-[#A6A0B5]">
                Don&apos;t have an account?{" "}
                <Link
                  to="/signup"
                  className="text-[#C4B5FD] hover:text-[#F8F7FC] underline underline-offset-4 transition-colors"
                >
                  Create one
                </Link>
              </p>
            )}
            {mode === "signup" && (
              <p className="text-xs text-[#A6A0B5]">
                Already have an account?{" "}
                <Link
                  to="/login"
                  className="text-[#C4B5FD] hover:text-[#F8F7FC] underline underline-offset-4 transition-colors"
                >
                  Sign in
                </Link>
              </p>
            )}
            {mode === "forgot" && (
              <p className="text-xs text-[#A6A0B5]">
                Remembered your password?{" "}
                <Link
                  to="/login"
                  className="text-[#C4B5FD] hover:text-[#F8F7FC] underline underline-offset-4 transition-colors"
                >
                  Back to sign in
                </Link>
              </p>
            )}
          </div>
        </form>

        {footerAction && (
          <div className="w-full mt-5 pt-5 border-t border-[#292337] text-center">
            {footerAction}
          </div>
        )}
      </div>
    </div>
  );
};

export { SignIn1 as AuthCard };
export default SignIn1;
