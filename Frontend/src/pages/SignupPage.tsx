import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import { BackButton } from "@/components/ui/back-button";
import {
  CadenceAuthCard,
  GlassInputWrapper,
} from "@/components/ui/sign-in";
import { useAuth } from "@/contexts/AuthContext";
import { ApiError } from "@/services/api";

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
  const [googleLoading, setGoogleLoading] = useState(false);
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
        title="Create Account"
        description="Join Cadence to transform your books into audio"
        onGoogleSignIn={handleGoogle}
        googleLoading={googleLoading}
        switchPrompt="Already have an account?"
        switchActionText="Sign In"
        switchActionTo="/login"
        error={error}
      >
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
                disabled={loading || googleLoading}
                required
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
                disabled={loading || googleLoading}
                required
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
                  disabled={loading || googleLoading}
                  required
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

          <button
            type="submit"
            disabled={loading || googleLoading}
            className="w-full rounded-2xl bg-[#8B5CF6] hover:bg-[#7C3AED] py-3.5 font-medium text-white transition-all shadow-md hover:shadow-[0_0_20px_rgba(139,92,246,0.35)] flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin text-white" />}
            <span>Create Account</span>
          </button>
        </form>
      </CadenceAuthCard>
    </div>
  );
};

export default SignupPage;
