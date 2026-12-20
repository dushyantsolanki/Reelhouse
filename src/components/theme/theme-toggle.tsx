"use client";

import * as React from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/components/theme/theme-provider";
import { cn } from "@/lib/utils";

export function ThemeToggle({
  className,
  showLabel = false,
  onDark = false,
}: {
  className?: string;
  showLabel?: boolean;
  onDark?: boolean;
}) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";
  const label = isDark ? "Light mode" : "Dark mode";

  return (
    <Button
      type="button"
      variant="outline"
      size={showLabel ? "sm" : "icon-sm"}
      onClick={toggleTheme}
      aria-label={`Switch to ${label.toLowerCase()}`}
      title={`Switch to ${label.toLowerCase()}`}
      className={cn("relative overflow-hidden", className)}
      suppressHydrationWarning
    >
      <Sun
        className={cn(
          "h-3.5 w-3.5 transition-all duration-200",
          isDark
            ? "rotate-0 scale-100 text-amber-300"
            : "-rotate-90 scale-0 absolute"
        )}
      />
      <Moon
        className={cn(
          "h-3.5 w-3.5 transition-all duration-200",
          !isDark
            ? cn(
                "rotate-0 scale-100",
                onDark ? "text-amber-300" : "text-zinc-700"
              )
            : "rotate-90 scale-0 absolute"
        )}
      />
      {showLabel && (
        <span className="text-xs font-medium" suppressHydrationWarning>
          {isDark ? "Light" : "Dark"}
        </span>
      )}
    </Button>
  );
}
