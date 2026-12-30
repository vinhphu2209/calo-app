"use client";

import { startTransition, useEffect, useEffectEvent } from "react";
import { toast } from "sonner";

import { errorMessage } from "@/components/shared/error-message";
import { sendPending } from "@/lib/offline/pending-days";
import { saveFoodDays } from "@/server/actions/day";

import { usePendingDays } from "./use-pending-days";

/** iOS has no background sync, so the app tries again while it is open. */
const RETRY_MS = 30_000;

/**
 * Sends waiting changes when the app opens, comes to the front or gets a connection. `keepShown`
 * runs first, so that the screen does not jump back until the new data has arrived.
 */
export function useSendPending(
  userId: string,
  keepShown: () => void,
  onAnswer: (isSignedOut: boolean) => void,
): void {
  const isWaiting = usePendingDays(userId).length > 0;
  const send = useEffectEvent(() => {
    if (document.visibilityState !== "visible" || !navigator.onLine) return;
    startTransition(async () => {
      keepShown();
      const { sent, refused, isSignedOut } = await sendPending(userId, saveFoodDays);
      onAnswer(isSignedOut);
      if (sent > 0) toast.success(`Đã gửi ${sent} thay đổi đang chờ`);
      if (refused) toast.error(errorMessage(refused));
    });
  });

  useEffect(() => {
    if (!isWaiting) return;
    const run = (): void => send();
    // A change that is being saved right now usually is not waiting a moment later.
    const first = window.setTimeout(run, 1_500);
    const timer = window.setInterval(run, RETRY_MS);
    window.addEventListener("online", run);
    document.addEventListener("visibilitychange", run);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
      window.removeEventListener("online", run);
      document.removeEventListener("visibilitychange", run);
    };
  }, [isWaiting]);
}
