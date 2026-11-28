import * as React from "react";
import { cn } from "@/lib/utils";

export interface HeroBackgroundProps {
  className?: string;
  children?: React.ReactNode;
}

export const Hero: React.FC<HeroBackgroundProps> = ({
  className,
  children,
}) => {
  return (
    <div className={cn("w-full relative min-h-screen", className)}>
      {/* Background Pattern */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="absolute inset-0 -z-10 h-full w-full"
          style={{
            background:
              "radial-gradient(125% 125% at 50% 10%, #08070D 42%, #2E1065 82%, #4C1D95 100%)",
          }}
        />
      </div>
      {children}
    </div>
  );
};

export default Hero;
