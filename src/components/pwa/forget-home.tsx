"use client";

import { useEffect } from "react";

import { forgetKnown } from "@/lib/offline/known-today";

/** Nobody is signed in: the page kept for offline use shows what the user ate. */
export function ForgetHome(): null {
  useEffect(() => {
    forgetKnown();
    // Same name as HOME_CACHE in public/sw.js. `caches` is missing on pages without https.
    if ("caches" in window) caches.delete("home-v1").catch(() => undefined);
    // The worker may be about to keep the page again.
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.controller?.postMessage({ type: "forget-home" });
    }
  }, []);
  return null;
}
