import React, { useEffect, useRef } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Home,
  Library,
  Upload,
  Disc3,
  Settings,
  User as UserIcon,
  LogOut,
  X,
} from "lucide-react";
import { AnimatedSwitch } from "@/components/ui/animated-switch";
import { BRAND_CONFIG } from "@/config/brand";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";

interface FloatingNavProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  controlsVisible?: boolean;
}

const NAV_ITEMS = [
  { label: "Home", to: "/app", icon: Home },
  { label: "My Library", to: "/library", icon: Library },
  { label: "Upload Book", to: "/upload", icon: Upload },
  { label: "Now Playing", to: "/now-playing", icon: Disc3 },
  { label: "Settings", to: "/settings", icon: Settings },
  { label: "Profile", to: "/profile", icon: UserIcon },
] as const;

export const FloatingNav: React.FC<FloatingNavProps> = ({
  isOpen,
  onOpenChange,
  controlsVisible = true,
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    onOpenChange(false);
  }, [location.pathname, onOpenChange]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onOpenChange(false);
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        onOpenChange(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen, onOpenChange]);

  const handleLogout = async () => {
    await logout();
    onOpenChange(false);
    navigate("/", { replace: true });
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        "fixed top-3.5 left-3.5 sm:top-5 sm:left-5 z-50 transition-opacity duration-300",
        controlsVisible || isOpen
          ? "opacity-100 pointer-events-auto"
          : "opacity-0 pointer-events-none sm:opacity-100 sm:pointer-events-auto"
      )}
    >
      <div className="flex items-center gap-3">
        <AnimatedSwitch
          checked={isOpen}
          onCheckedChange={onOpenChange}
          ariaLabel={isOpen ? "Close navigation menu" : "Open navigation menu"}
          ariaControls="floating-navigation-panel"
        />
      </div>

      <AnimatePresence>
        {isOpen && (
          <motion.nav
            id="floating-navigation-panel"
            aria-label="Main navigation"
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="mt-3 w-64 rounded-2xl bg-[#100D18]/95 border border-[#292337] backdrop-blur-xl shadow-2xl p-3"
          >
            <div className="flex items-center justify-between px-2.5 pt-1 pb-2.5 mb-1.5 border-b border-[#292337]">
              <span className="font-display text-sm font-semibold text-[#F8F7FC] tracking-tight">
                {BRAND_CONFIG.name}
              </span>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label="Close navigation"
                className="p-1.5 rounded-lg text-[#716B80] hover:text-[#F8F7FC] hover:bg-[#171222] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <ul className="space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.to}>
                    <NavLink
                      to={item.to}
                      className={({ isActive }) =>
                        cn(
                          "flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-colors whitespace-nowrap",
                          isActive
                            ? "bg-[#171222] text-[#F8F7FC] border border-[#292337]"
                            : "text-[#A6A0B5] hover:text-[#F8F7FC] hover:bg-[#171222]/60"
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          <Icon
                            className={cn(
                              "w-4 h-4 shrink-0",
                              isActive ? "text-[#A78BFA]" : "text-[#716B80]"
                            )}
                          />
                          <span>{item.label}</span>
                        </>
                      )}
                    </NavLink>
                  </li>
                );
              })}
            </ul>

            <div className="mt-2 pt-2 border-t border-[#292337]">
              {user && (
                <div className="px-3 py-1.5 mb-1 text-xs text-[#716B80] truncate">
                  {user.email}
                </div>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium text-[#A6A0B5] hover:text-red-300 hover:bg-red-950/20 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </div>
  );
};
