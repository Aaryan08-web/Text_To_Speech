import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

interface PublicOnlyRouteProps {
  children: React.ReactElement;
}

export const PublicOnlyRoute: React.FC<PublicOnlyRouteProps> = ({ children }) => {
  const { user, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen w-full flex flex-col items-center justify-center bg-[#08070D] text-[#F8F7FC]">
        <Loader2 className="w-8 h-8 animate-spin text-[#8B5CF6] mb-3" />
        <p className="text-sm text-[#A6A0B5]">Loading...</p>
      </div>
    );
  }

  if (user) {
    const from = (location.state as { from?: { pathname: string } })?.from?.pathname || "/app";
    return <Navigate to={from} replace />;
  }

  return children;
};
