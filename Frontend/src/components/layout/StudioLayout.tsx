import React, { useState } from "react";
import { FloatingNav } from "@/components/navigation/FloatingNav";

interface StudioLayoutProps {
  children: React.ReactNode;
  immersive?: boolean;
  controlsVisible?: boolean;
}

export const StudioLayout: React.FC<StudioLayoutProps> = ({
  children,
  immersive = false,
  controlsVisible = true,
}) => {
  const [navOpen, setNavOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#08070D] text-[#F8F7FC] relative overflow-x-hidden">
      <FloatingNav
        isOpen={navOpen}
        onOpenChange={setNavOpen}
        controlsVisible={controlsVisible}
      />

      {immersive ? (
        <main className="min-h-screen w-full">{children}</main>
      ) : (
        <main className="min-h-screen w-full max-w-5xl mx-auto px-4 sm:px-8 pt-24 pb-16">
          {children}
        </main>
      )}
    </div>
  );
};
