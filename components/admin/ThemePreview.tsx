"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { useTheme } from "next-themes";
import { useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";

const subscribe = () => () => {};

/** next-themes syncs the choice to other frames on this site, so the frame follows the buttons. */
export function ThemePreview() {
  const { resolvedTheme: theme, setTheme } = useTheme();
  // The saved theme is only known in the browser, so wait for it to match the server markup.
  const isMounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
  const resolvedTheme = isMounted ? theme : undefined;
  const [isShown, setIsShown] = useState(false);

  return (
    <div className="grid gap-4">
      <div
        role="group"
        aria-label="Public site theme"
        className="flex flex-wrap gap-2"
      >
        <Button
          variant={resolvedTheme === "light" ? "default" : "outline"}
          aria-pressed={resolvedTheme === "light"}
          className="h-11 border-input px-4"
          onClick={() => setTheme("light")}
        >
          <SunIcon aria-hidden data-icon="inline-start" />
          Light
        </Button>
        <Button
          variant={resolvedTheme === "dark" ? "default" : "outline"}
          aria-pressed={resolvedTheme === "dark"}
          className="h-11 border-input px-4"
          onClick={() => setTheme("dark")}
        >
          <MoonIcon aria-hidden data-icon="inline-start" />
          Dark
        </Button>
        <Button
          variant="outline"
          aria-expanded={isShown}
          className="h-11 border-input px-4"
          onClick={() => setIsShown((shown) => !shown)}
        >
          {isShown ? "Hide preview" : "Show preview"}
        </Button>
      </div>
      {isShown ? (
        <iframe
          src="/"
          title="Public site preview"
          loading="lazy"
          className="h-96 w-full max-w-sm rounded-xl border border-input bg-background"
        />
      ) : null}
    </div>
  );
}
