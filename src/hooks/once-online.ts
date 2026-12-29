/** A small file that the service worker does not keep. */
const PROBE = "/manifest.webmanifest";

/**
 * Runs the work once, now or as soon as the server can be reached. `navigator.onLine` is also true
 * on a network without internet, and a refresh that fails there turns into a full page load, which
 * would start all over again.
 */
export function onceOnline(work: () => void): () => void {
  let isOver = false;
  let isAsking = false;
  const stop = (): void => {
    isOver = true;
    window.removeEventListener("online", attempt);
    document.removeEventListener("visibilitychange", attempt);
  };
  async function attempt(): Promise<void> {
    if (isAsking || !navigator.onLine || document.visibilityState !== "visible") return;
    isAsking = true;
    const isReachable = await fetch(PROBE, { method: "HEAD", cache: "no-store" }).then(
      (response) => response.ok,
      () => false,
    );
    isAsking = false;
    if (!isReachable || isOver) return;
    stop();
    work();
  }
  window.addEventListener("online", attempt);
  document.addEventListener("visibilitychange", attempt);
  void attempt();
  return stop;
}
