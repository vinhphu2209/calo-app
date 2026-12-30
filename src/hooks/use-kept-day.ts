"use client";

import { useEffect, useSyncExternalStore } from "react";

import { type DayKey, DayKeySchema } from "@/lib/domain";

/** The day in the address when the app was opened with the kept page; null in any other case. */
let kept: { renderedAt: number; day: DayKey } | null | undefined;

function readKeptDay(renderedAt: number): DayKey | null {
  if (kept === undefined) {
    const isKept = "kept" in document.documentElement.dataset;
    const day = DayKeySchema.safeParse(new URLSearchParams(window.location.search).get("day"));
    kept = isKept && day.success ? { renderedAt, day: day.data } : null;
  }
  // Newer data comes from the server, which has read the address itself.
  return kept?.renderedAt === renderedAt ? kept.day : null;
}

const subscribe = () => () => undefined;

/**
 * The service worker answers every day with the page of today (ADR-0005), so the page itself has to
 * look at the address.
 */
export function useKeptDay(renderedAt: number): DayKey | null {
  const day = useSyncExternalStore(
    subscribe,
    () => readKeptDay(renderedAt),
    () => null,
  );
  useEffect(() => {
    if (day === null) return;
    // For Next this is the page of today already, so a link to it would change nothing but the
    // address. A page load goes through the service worker again.
    const onClick = (event: MouseEvent): void => {
      const link = event.target instanceof Element ? event.target.closest("a") : null;
      if (link?.origin !== window.location.origin || link.pathname !== "/") return;
      event.preventDefault();
      window.location.assign(link.href);
    };
    window.addEventListener("click", onClick, { capture: true });
    return () => window.removeEventListener("click", onClick, { capture: true });
  }, [day]);
  return day;
}
