"use client";

import { MoonStar, SunMedium } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme/theme-provider";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <Button
      aria-label="Toggle light and dark mode"
      className="h-11 gap-2 rounded-full px-4"
      onClick={toggleTheme}
      variant="outline"
    >
      {theme === "light" ? (
        <MoonStar className="h-4 w-4" />
      ) : (
        <SunMedium className="h-4 w-4" />
      )}
      {theme === "light" ? "Dark mode" : "Light mode"}
    </Button>
  );
}
