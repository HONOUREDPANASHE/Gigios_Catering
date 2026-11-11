"use client";

import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink min-h-11 px-4",
  {
    variants: {
      variant: {
        default: "bg-button text-white hover:bg-rosso-deep",
        outline:
          "border border-[#e7c3bd] bg-white text-ink hover:border-rosso hover:bg-[#fff1ee]",
        ghost: "bg-transparent text-ink hover:bg-black/5",
        cream: "bg-cream text-rosso-deep hover:bg-[#f6d7a8]",
      },
      size: {
        default: "px-4",
        sm: "min-h-11 px-3",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />
  );
}
