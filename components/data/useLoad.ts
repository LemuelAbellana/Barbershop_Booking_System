"use client";

import { useEffect, useState } from "react";

type Outcome<T> = { data: T } | { error: string };

const messageOf = (error: unknown) =>
  error instanceof Error && error.message
    ? error.message
    : "We couldn't load this. Check your connection and try again.";

export interface Load<T> {
  /** `undefined` while loading or after an error. */
  data: T | undefined;
  error: string | undefined;
  /** Fetches again and keeps the current data on screen until it arrives. */
  reload: () => void;
  /** Fetches again from the loading state, for the error screen. */
  retry: () => void;
}

/**
 * Runs `load` in the browser. Pass a stable function (module level or useCallback):
 * a new function starts a new load and shows the loading state again.
 * `refreshMs` keeps the data fresh while the tab is visible. A failed refresh keeps what is on screen.
 */
export function useLoad<T>(
  load: () => Promise<T>,
  { refreshMs }: { refreshMs?: number } = {},
): Load<T> {
  const [result, setResult] = useState<{
    load: () => Promise<T>;
    outcome: Outcome<T>;
  }>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let isCurrent = true;
    load().then(
      (data) => isCurrent && setResult({ load, outcome: { data } }),
      (error: unknown) =>
        isCurrent && setResult({ load, outcome: { error: messageOf(error) } }),
    );
    return () => {
      isCurrent = false;
    };
  }, [load, attempt]);

  useEffect(() => {
    if (!refreshMs) return;
    let isCurrent = true;
    const refresh = () => {
      if (document.hidden) return;
      load().then(
        (data) => isCurrent && setResult({ load, outcome: { data } }),
        // The data on screen stays. The next refresh tries again.
        () => undefined,
      );
    };
    const timer = setInterval(refresh, refreshMs);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      isCurrent = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [load, refreshMs]);

  const outcome = result?.load === load ? result.outcome : undefined;
  return {
    data: outcome && "data" in outcome ? outcome.data : undefined,
    error: outcome && "error" in outcome ? outcome.error : undefined,
    reload: () => setAttempt((n) => n + 1),
    retry: () => {
      setResult(undefined);
      setAttempt((n) => n + 1);
    },
  };
}
