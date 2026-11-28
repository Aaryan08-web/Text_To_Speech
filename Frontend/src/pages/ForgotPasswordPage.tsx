import React, { useState } from "react";
import { SignIn1 } from "@/components/ui/modern-stunning-sign-in";
import { apiClient, ApiError } from "@/services/api";

export const ForgotPasswordPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleForgotPassword = async ({ email }: { email: string }) => {
    setLoading(true);
    setError(null);
    setSuccessMessage(null);
    try {
      const res = await apiClient.forgotPassword({ email });
      setSuccessMessage(res.message);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Unable to request password reset.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SignIn1
      mode="forgot"
      onSubmitEmailAuth={handleForgotPassword}
      loading={loading}
      externalError={error}
      successMessage={successMessage}
    />
  );
};
