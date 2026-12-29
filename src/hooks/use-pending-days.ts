"use client";

import { useSyncExternalStore } from "react";

import { type FoodDay, listPending, NONE, subscribe } from "@/lib/offline/pending-days";

export function usePendingDays(userId: string): readonly FoodDay[] {
  return useSyncExternalStore(
    subscribe,
    () => listPending(userId),
    () => NONE,
  );
}
