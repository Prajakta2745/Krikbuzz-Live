"use client";

import { useCallback } from "react";

export function useHaptics() {
  const vibrate = useCallback((pattern: number | number[]) => {
    if (typeof window !== "undefined" && typeof navigator !== "undefined" && "vibrate" in navigator) {
      try {
        navigator.vibrate(pattern);
      } catch {
        // ignore unsupported browser errors
      }
    }
  }, []);

  const triggerWicket = useCallback(() => vibrate([80, 40, 120]), [vibrate]);
  const triggerBoundary = useCallback(() => vibrate([40, 30, 60]), [vibrate]);

  return { triggerWicket, triggerBoundary };
}
