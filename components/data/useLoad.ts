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
 */
export function useLoad<T>(load: () => Promise<T>): Load<T> {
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
