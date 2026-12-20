import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium tracking-wide transition-colors",
  {
    variants: {
      variant: {
        default:
          "border-amber-500/35 bg-amber-500/12 text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300",
        secondary:
          "border-zinc-200 bg-zinc-100 text-zinc-700 dark:border-white/10 dark:bg-zinc-800/80 dark:text-zinc-200",
        outline:
          "border-zinc-300 bg-transparent text-zinc-600 dark:border-white/15 dark:text-zinc-300",
        success:
          "border-emerald-500/35 bg-emerald-500/12 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300",
        destructive:
          "border-red-500/35 bg-red-500/12 text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300",
        drive:
          "border-sky-500/35 bg-sky-500/12 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300",
        muted:
          "border-zinc-200 bg-zinc-100/70 text-zinc-600 dark:border-white/8 dark:bg-white/[0.04] dark:text-zinc-400",
      },
    },
    defaultVariants: {
      variant: "secondary",
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
