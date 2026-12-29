"use client";

import { useRouter } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

import { type DayKey, dayKeyOf } from "@/lib/domain";

import { onceOnline } from "./once-online";

function subscribe(onChange: () => void): () => void {
  document.addEventListener("visibilitychange", onChange);
  return () => {
    document.removeEventListener("visibilitychange", onChange);
  };
}

/**
 * The day it is now. An installed app can stay open for days, and the page kept for offline use can
 * be from an earlier day: then this differs from `rendered`, and the page is loaded again once there
 * is a connection.
 */
export function useCurrentDay(rendered: DayKey): DayKey {
  const router = useRouter();
  const current = useSyncExternalStore(
    subscribe,
    () => dayKeyOf(new Date()),
    () => rendered,
  );
  useEffect(() => {
    if (current !== rendered) return onceOnline(() => router.refresh());
  }, [current, rendered, router]);
  return current;
}
