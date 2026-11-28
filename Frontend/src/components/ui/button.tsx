import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] focus-visible:ring-offset-2 focus-visible:ring-offset-[#08070D] disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-[#8B5CF6] text-[#F8F7FC] hover:bg-[#7C3AED] shadow-sm",
        destructive:
          "bg-red-600/90 text-[#F8F7FC] hover:bg-red-600",
        outline:
          "border border-[#292337] bg-[#100D18] text-[#F8F7FC] hover:bg-[#171222] hover:border-[#3D3452]",
        secondary:
          "bg-[#171222] text-[#F8F7FC] border border-[#292337] hover:bg-[#211A30]",
        ghost:
          "text-[#A6A0B5] hover:bg-[#171222] hover:text-[#F8F7FC]",
        link: "text-[#A78BFA] underline-offset-4 hover:underline hover:text-[#C4B5FD]",
      },
      size: {
        default: "h-10 px-5 py-2.5",
        sm: "h-9 rounded-lg px-3.5 text-xs",
        lg: "h-12 rounded-xl px-7 text-sm",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
