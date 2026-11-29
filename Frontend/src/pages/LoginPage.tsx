import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { BackButton } from "@/components/ui/back-button";
import {
  CadenceAuthCard,
  GlassInputWrapper,
} from "@/components/ui/sign-in";
import { useAuth } from "@/contexts/AuthContext";
import { ApiError } from "@/services/api";

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const oauthError = searchParams.get("error");
  const { loginWithEmail, startGoogleLogin } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const displayError = error || oauthError;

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
    if (!password) {
      setError("Please enter your password.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await loginWithEmail(email.trim(), password);
      navigate("/app");
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to sign in. Please verify your credentials.");
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setGoogleLoading(true);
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
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#08070D] text-[#F8F7FC] relative flex items-center justify-center px-4 py-8 sm:py-12 overflow-hidden">
      {/* Top-left Back Arrow Button */}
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

      {/* Main Authentication Card */}
      <CadenceAuthCard
        title="Welcome Back"
        description="Access your account and continue listening"
        onGoogleSignIn={handleGoogle}
        googleLoading={googleLoading}
        switchPrompt="New to Cadence?"
        switchActionText="Create Account"
        switchActionTo="/signup"
        error={displayError}
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="block text-xs font-medium text-[#A6A0B5] mb-1.5"
            >
              Email Address
            </label>
            <GlassInputWrapper hasError={Boolean(displayError && !email)}>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="Enter Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={loading || googleLoading}
                required
                className="w-full bg-transparent text-sm p-3.5 sm:p-4 text-[#F8F7FC] placeholder-[#716B80] focus:outline-none"
              />
            </GlassInputWrapper>
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block text-xs font-medium text-[#A6A0B5] mb-1.5"
            >
              Password
            </label>
            <GlassInputWrapper hasError={Boolean(displayError && !password)}>
              <div className="relative flex items-center">
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading || googleLoading}
                  required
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

          <div className="flex items-center justify-between text-sm pt-1">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                name="rememberMe"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded border-[#292337] bg-[#100D18] text-[#8B5CF6] focus:ring-[#8B5CF6] cursor-pointer accent-[#8B5CF6]"
              />
              <span className="text-xs text-[#A6A0B5] hover:text-[#F8F7FC] transition-colors">
                Keep me signed in
              </span>
            </label>
            <Link
              to="/forgot-password"
              className="text-xs text-violet-400 hover:text-violet-300 hover:underline transition-colors font-medium"
            >
              Reset password
            </Link>
          </div>

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] py-3.5 font-medium text-white transition-all shadow-md hover:shadow-[0_0_20px_rgba(139,92,246,0.35)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin text-white" />}
            <span>Sign In</span>
          </button>
        </form>
      </CadenceAuthCard>
    </div>
  );
};

export default LoginPage;
