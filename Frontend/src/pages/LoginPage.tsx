import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { SignIn1 } from "@/components/ui/modern-stunning-sign-in";
import { useAuth } from "@/contexts/AuthContext";
import { ApiError } from "@/services/api";

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const oauthError = searchParams.get("error");
  const { loginWithEmail, startGoogleLogin } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const displayError = error || oauthError;

  const handleEmailLogin = async ({
    email,
    password,
  }: {
    email: string;
    password?: string;
  }) => {
    if (!password) return;
    setLoading(true);
    setError(null);
    try {
      await loginWithEmail(email, password);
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
      mode="signin"
      onSubmitEmailAuth={handleEmailLogin}
      onGoogleSignIn={handleGoogle}
      loading={loading}
      externalError={displayError}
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
