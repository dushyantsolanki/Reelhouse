import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandLogo({
  href = "/",
  className,
  showTag = false,
  onDark = false,
}: {
  href?: string;
  className?: string;
  showTag?: boolean;
  onDark?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center gap-2.5 focus-visible:outline-none",
        className
      )}
    >
      <span className="relative flex h-8 w-8 items-center justify-center rounded-lg border border-amber-500/35 bg-zinc-950 shadow-[0_0_20px_rgba(245,158,11,0.14)] transition-transform duration-200 group-hover:scale-105">
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="12"
            cy="12"
            r="9.25"
            stroke="#f59e0b"
            strokeWidth="1.5"
            strokeOpacity="0.9"
          />
          <path d="M10 8.5L16 12L10 15.5V8.5Z" fill="#fbbf24" />
        </svg>
      </span>
      <span className="flex items-center gap-2">
        <span
          className={cn(
            "text-lg font-bold leading-none tracking-tight",
            onDark ? "text-white" : "text-zinc-950 dark:text-white"
          )}
        >
          Reelhouse
        </span>
        {showTag && (
          <span className="rounded border border-amber-500/35 bg-amber-500/12 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300">
            Studio
          </span>
        )}
      </span>
    </Link>
  );
}
