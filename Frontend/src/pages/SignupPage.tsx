import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { SignIn1 } from "@/components/ui/modern-stunning-sign-in";
import { useAuth } from "@/contexts/AuthContext";
import { ApiError } from "@/services/api";

export const SignupPage: React.FC = () => {
  const navigate = useNavigate();
  const { signupWithEmail, startGoogleLogin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignup = async ({
    name,
    email,
    password,
  }: {
    name?: string;
    email: string;
    password?: string;
  }) => {
    if (!name || !password) return;
    setLoading(true);
    setError(null);
    try {
      await signupWithEmail(name, email, password);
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
    <SignIn1
      mode="signup"
      onSubmitEmailAuth={handleSignup}
      onGoogleSignIn={handleGoogle}
      loading={loading}
      externalError={error}
      footerAction={
        <Link
          to="/app"
          className="text-xs text-[#716B80] hover:text-[#A6A0B5] transition-colors"
        >
          Open Listening Studio preview
        </Link>
      }
    />
  );
};
