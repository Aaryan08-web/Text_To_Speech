import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import "./cadence-start-button.css";

/* From Uiverse.io by adamgiebl - https://uiverse.io/adamgiebl/new-bird-34 */
export interface CadenceStartButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  to?: string;
  children?: React.ReactNode;
}

export const CadenceStartButton = React.forwardRef<
  HTMLButtonElement | HTMLAnchorElement,
  CadenceStartButtonProps
>(({ to, children = "Get Started", className, ...props }, ref) => {
  const content = (
    <>
      <span className="font-medium">{children}</span>
      <span className="cadence-start-button__icon" aria-hidden="true">
        <ArrowRight />
      </span>
    </>
  );

  if (to) {
    return (
      <Link
        to={to}
        ref={ref as React.Ref<HTMLAnchorElement>}
        className={cn("cadence-start-button", className)}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      ref={ref as React.Ref<HTMLButtonElement>}
      className={cn("cadence-start-button", className)}
      {...props}
    >
      {content}
    </button>
  );
});

CadenceStartButton.displayName = "CadenceStartButton";
