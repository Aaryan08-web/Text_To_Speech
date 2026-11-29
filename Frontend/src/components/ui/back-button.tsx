import React from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BackButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  fallback?: string;
  label?: string;
}

export const BackButton: React.FC<BackButtonProps> = ({
  fallback = "/",
  label = "Go back",
  className,
  onClick,
  ...props
}) => {
  const navigate = useNavigate();

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (onClick) {
      onClick(e);
      if (e.defaultPrevented) return;
    }
    // Check history length; if direct entry or no history, navigate to fallback
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate(fallback);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label}
      title={label}
      className={cn(
        "group inline-flex items-center justify-center w-9 h-9 rounded-xl",
        "bg-[#100D18]/80 hover:bg-[#171222] backdrop-blur-md",
        "border border-[#292337] hover:border-[#8B5CF6]/50",
        "text-[#A6A0B5] hover:text-[#F8F7FC]",
        "shadow-sm hover:shadow-[0_0_15px_rgba(139,92,246,0.25)]",
        "transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]",
        className
      )}
      {...props}
    >
      <ArrowLeft className="w-4 h-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
    </button>
  );
};
