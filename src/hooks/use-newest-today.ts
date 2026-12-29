"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useSyncExternalStore } from "react";

import {
  newestOf,
  readKnown,
  rememberPage,
  subscribeKnown,
  type TodayData,
} from "@/lib/offline/known-today";

import { onceOnline } from "./once-online";

/** The page as the server sent it, or what this phone knows since then (ADR-0005). */
export function useNewestToday(userId: string, data: TodayData): TodayData {
  const router = useRouter();
  const known = useSyncExternalStore(
    subscribeKnown,
    () => readKnown(userId),
    () => null,
  );
  const remember = useEffectEvent(() => rememberPage(userId, data));
  useEffect(() => remember(), [userId, data.renderedAt]);
  useEffect(() => {
    // Set by the service worker on the page that it keeps: the server may have something newer.
    const root = document.documentElement;
    if (!("kept" in root.dataset)) return;
    return onceOnline(() => {
      delete root.dataset.kept;
      router.refresh();
    });
  }, [router]);
  return newestOf(data, known);
}
