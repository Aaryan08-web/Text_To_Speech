import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Eye, EyeOff, Headphones, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

// --- HELPER COMPONENTS (ICONS) ---

export const GoogleIcon: React.FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    className="h-5 w-5 shrink-0"
    viewBox="0 0 48 48"
    aria-hidden="true"
  >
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

// --- TYPE DEFINITIONS ---

export interface Testimonial {
  avatarSrc: string;
  name: string;
  handle: string;
  text: string;
}

export interface SignInPageProps {
  title?: React.ReactNode;
  description?: React.ReactNode;
  heroImageSrc?: string;
  testimonials?: Testimonial[];
  onSignIn?: (event: React.FormEvent<HTMLFormElement>) => void;
  onGoogleSignIn?: () => void;
  onResetPassword?: () => void;
  onCreateAccount?: () => void;
}

// --- SUB-COMPONENTS ---

export const GlassInputWrapper: React.FC<{
  children: React.ReactNode;
  hasError?: boolean;
  className?: string;
}> = ({ children, hasError, className }) => (
  <div
    className={cn(
      "rounded-2xl border bg-[#171222]/60 backdrop-blur-sm transition-all duration-200",
      hasError
        ? "border-red-500/50 bg-red-950/20"
        : "border-[#292337] focus-within:border-violet-400/80 focus-within:bg-violet-500/10 focus-within:ring-2 focus-within:ring-violet-500/20",
      className
    )}
  >
    {children}
  </div>
);

export const TestimonialCard: React.FC<{
  testimonial: Testimonial;
  delay: string;
}> = ({ testimonial, delay }) => (
  <div
    className={`animate-testimonial ${delay} flex items-start gap-3 rounded-3xl bg-card/40 dark:bg-zinc-800/40 backdrop-blur-xl border border-white/10 p-5 w-64`}
  >
    <img
      src={testimonial.avatarSrc}
      className="h-10 w-10 object-cover rounded-2xl"
      alt="avatar"
    />
    <div className="text-sm leading-snug">
      <p className="flex items-center gap-1 font-medium">{testimonial.name}</p>
      <p className="text-muted-foreground">{testimonial.handle}</p>
      <p className="mt-1 text-foreground/80">{testimonial.text}</p>
    </div>
  </div>
);

// --- CADENCE AUTH CONTAINER (CENTERED GLASSMORPHISM) ---

export interface CadenceAuthCardProps {
  title: string;
  description: string;
  children: React.ReactNode;
  onGoogleSignIn?: () => void;
  googleLoading?: boolean;
  switchPrompt?: string;
  switchActionText?: string;
  switchActionTo?: string;
  error?: string | null;
}

export const CadenceAuthCard: React.FC<CadenceAuthCardProps> = ({
  title,
  description,
  children,
  onGoogleSignIn,
  googleLoading = false,
  switchPrompt,
  switchActionText,
  switchActionTo,
  error,
}) => {
  return (
    <div className="relative z-10 w-full max-w-md mx-auto rounded-3xl bg-gradient-to-b from-[#171222]/90 to-[#100D18]/95 border border-[#292337] backdrop-blur-xl shadow-2xl p-7 sm:p-9 animate-element">
      {/* Brand Header */}
      <div className="flex flex-col items-center mb-6 text-center">
        <Link
          to="/"
          className="flex items-center justify-center w-12 h-12 rounded-2xl bg-[#171222] border border-[#292337] text-[#A78BFA] mb-4 shadow-lg hover:border-[#8B5CF6]/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
          aria-label="Cadence home"
        >
          <Headphones className="w-5 h-5" />
        </Link>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F8F7FC] tracking-tight">
          {title}
        </h1>
        <p className="text-sm text-[#A6A0B5] mt-1.5 leading-relaxed">
          {description}
        </p>
      </div>

      {/* Primary Form Children */}
      {children}

      {/* Optional Error Alert */}
      {error && (
        <div
          role="alert"
          className="mt-4 text-xs sm:text-sm text-red-300 bg-red-950/40 border border-red-500/30 rounded-xl px-3.5 py-2.5 text-left"
        >
          {error}
        </div>
      )}

      {/* Divider & Google Sign-In */}
      {onGoogleSignIn && (
        <>
          <div className="relative flex items-center justify-center my-5">
            <span className="w-full border-t border-[#292337]"></span>
            <span className="px-3 text-xs text-[#716B80] bg-[#100D18] absolute">
              Or continue with
            </span>
          </div>

          <button
            type="button"
            onClick={onGoogleSignIn}
            disabled={googleLoading}
            className="w-full flex items-center justify-center gap-3 border border-[#292337] bg-[#171222]/60 hover:bg-[#171222] hover:border-[#3D3452] rounded-2xl py-3 text-sm font-medium text-[#F8F7FC] transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
          >
            {googleLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-[#8B5CF6]" />
            ) : (
              <GoogleIcon />
            )}
            <span>Continue with Google</span>
          </button>
        </>
      )}

      {/* Account Switch Prompt */}
      {switchPrompt && switchActionText && switchActionTo && (
        <p className="text-center text-xs sm:text-sm text-[#A6A0B5] mt-6">
          {switchPrompt}{" "}
          <Link
            to={switchActionTo}
            className="text-violet-400 hover:text-violet-300 font-medium hover:underline transition-colors"
          >
            {switchActionText}
          </Link>
        </p>
      )}
    </div>
  );
};

// --- BASE UIVERSE SIGN-IN PAGE REFERENCE ---

export const SignInPage: React.FC<SignInPageProps> = ({
  title = <span className="font-light text-foreground tracking-tighter">Welcome</span>,
  description = "Access your account and continue your journey with us",
  heroImageSrc,
  testimonials = [],
  onSignIn,
  onGoogleSignIn,
  onResetPassword,
  onCreateAccount,
}) => {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="h-[100dvh] flex flex-col md:flex-row font-geist w-[100dvw]">
      {/* Left column: sign-in form */}
      <section className="flex-1 flex items-center justify-center p-8">
        <div className="w-full max-w-md">
          <div className="flex flex-col gap-6">
            <h1 className="animate-element animate-delay-100 text-4xl md:text-5xl font-semibold leading-tight">
              {title}
            </h1>
            <p className="animate-element animate-delay-200 text-muted-foreground">
              {description}
            </p>

            <form className="space-y-5" onSubmit={onSignIn}>
              <div className="animate-element animate-delay-300">
                <label className="text-sm font-medium text-muted-foreground">
                  Email Address
                </label>
                <GlassInputWrapper>
                  <input
                    name="email"
                    type="email"
                    placeholder="Enter your email address"
                    className="w-full bg-transparent text-sm p-4 rounded-2xl focus:outline-none"
                  />
                </GlassInputWrapper>
              </div>

              <div className="animate-element animate-delay-400">
                <label className="text-sm font-medium text-muted-foreground">
                  Password
                </label>
                <GlassInputWrapper>
                  <div className="relative">
                    <input
                      name="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      className="w-full bg-transparent text-sm p-4 pr-12 rounded-2xl focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-3 flex items-center"
                    >
                      {showPassword ? (
                        <EyeOff className="w-5 h-5 text-muted-foreground hover:text-foreground transition-colors" />
                      ) : (
                        <Eye className="w-5 h-5 text-muted-foreground hover:text-foreground transition-colors" />
                      )}
                    </button>
                  </div>
                </GlassInputWrapper>
              </div>

              <div className="animate-element animate-delay-500 flex items-center justify-between text-sm">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    name="rememberMe"
                    className="custom-checkbox"
                  />
                  <span className="text-foreground/90">Keep me signed in</span>
                </label>
                <a
                  href="#"
                  onClick={(e) => {
                    e.preventDefault();
                    onResetPassword?.();
                  }}
                  className="hover:underline text-violet-400 transition-colors"
                >
                  Reset password
                </a>
              </div>

              <button
                type="submit"
                className="animate-element animate-delay-600 w-full rounded-2xl bg-primary py-4 font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
              >
                Sign In
              </button>
            </form>

            <div className="animate-element animate-delay-700 relative flex items-center justify-center">
              <span className="w-full border-t border-border"></span>
              <span className="px-4 text-sm text-muted-foreground bg-background absolute">
                Or continue with
              </span>
            </div>

            <button
              onClick={onGoogleSignIn}
              className="animate-element animate-delay-800 w-full flex items-center justify-center gap-3 border border-border rounded-2xl py-4 hover:bg-secondary transition-colors"
            >
              <GoogleIcon />
              Continue with Google
            </button>

            <p className="animate-element animate-delay-900 text-center text-sm text-muted-foreground">
              New to our platform?{" "}
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  onCreateAccount?.();
                }}
                className="text-violet-400 hover:underline transition-colors"
              >
                Create Account
              </a>
            </p>
          </div>
        </div>
      </section>

      {/* Right column: hero image + testimonials */}
      {heroImageSrc && (
        <section className="hidden md:block flex-1 relative p-4">
          <div
            className="animate-slide-right animate-delay-300 absolute inset-4 rounded-3xl bg-cover bg-center"
            style={{ backgroundImage: `url(${heroImageSrc})` }}
          ></div>
          {testimonials.length > 0 && (
            <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-4 px-8 w-full justify-center">
              <TestimonialCard
                testimonial={testimonials[0]}
                delay="animate-delay-1000"
              />
              {testimonials[1] && (
                <div className="hidden xl:flex">
                  <TestimonialCard
                    testimonial={testimonials[1]}
                    delay="animate-delay-1200"
                  />
                </div>
              )}
              {testimonials[2] && (
                <div className="hidden 2xl:flex">
                  <TestimonialCard
                    testimonial={testimonials[2]}
                    delay="animate-delay-1400"
                  />
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
};

export default SignInPage;
