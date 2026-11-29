import React from "react";
import { Link, useNavigate } from "react-router-dom";
import { LogOut, User as UserIcon, ShieldCheck } from "lucide-react";
import { StudioLayout } from "@/components/layout/StudioLayout";
import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/ui/back-button";
import { useAuth } from "@/contexts/AuthContext";

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { user, backendStatus, logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate("/", { replace: true });
  };

  return (
    <StudioLayout>
      <div className="max-w-xl mx-auto space-y-8">
        <div className="flex items-start gap-4">
          <BackButton fallback="/app" className="mt-1 shrink-0" />
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F8F7FC] tracking-tight">
              Profile
            </h1>
            <p className="text-sm text-[#A6A0B5] mt-2">
              Manage your account session and authentication details.
            </p>
          </div>
        </div>

        {user ? (
          <div className="rounded-2xl bg-[#100D18] border border-[#292337] p-6 space-y-6">
            <div className="flex items-center gap-4">
              {user.avatar_url ? (
                <img
                  src={user.avatar_url}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-full object-cover border border-[#292337]"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-[#171222] border border-[#292337] flex items-center justify-center text-[#A78BFA]">
                  <UserIcon className="w-6 h-6" />
                </div>
              )}
              <div className="min-w-0">
                <h2 className="font-display text-lg font-semibold text-[#F8F7FC] truncate">
                  {user.name}
                </h2>
                <p className="text-sm text-[#A6A0B5] truncate">{user.email}</p>
              </div>
            </div>

            <div className="divide-y divide-[#292337] border-t border-[#292337] text-sm">
              <div className="py-3.5 flex items-center justify-between">
                <span className="text-[#716B80]">Authentication provider</span>
                <span className="text-[#F8F7FC] capitalize">
                  {user.auth_provider}
                </span>
              </div>
              <div className="py-3.5 flex items-center justify-between">
                <span className="text-[#716B80]">Email verification</span>
                <span className="inline-flex items-center gap-1.5 text-[#C4B5FD]">
                  <ShieldCheck className="w-4 h-4" />
                  {user.email_verified ? "Verified" : "Pending"}
                </span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <Button variant="outline" onClick={handleLogout}>
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl bg-[#100D18] border border-[#292337] p-8 space-y-4">
            <h2 className="font-display text-lg font-medium text-[#F8F7FC]">
              No active session
            </h2>
            <p className="text-sm text-[#A6A0B5] leading-relaxed">
              {backendStatus === "offline"
                ? "The Python FastAPI authentication backend is not currently running. Start the backend server and sign in to view your profile."
                : "Sign in with Google or email and password to sync your library, preferences, and listening progress."}
            </p>
            <div className="flex items-center gap-3 pt-2">
              <Button asChild>
                <Link to="/login">Sign in</Link>
              </Button>
              <Button asChild variant="outline">
                <Link to="/signup">Create account</Link>
              </Button>
            </div>
          </div>
        )}
      </div>
    </StudioLayout>
  );
};
