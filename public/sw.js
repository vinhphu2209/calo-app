// Service worker: opens the Today page without a connection (ADR-0005). It keeps one page, "/",
// with the files that this page needs. Everything else goes to the network as if it did not exist.
// Changes are not its business: they are kept and sent by src/lib/offline/pending-days.ts.

// Same name in src/components/pwa/forget-home.tsx. Version 2 can show other days than today.
const HOME_CACHE = "home-v2";
const FILES_CACHE = "files-v1";
const HOME = "/";
const OFFLINE_PAGE = "/offline.html";
const SLOW_MS = 5_000;

/** Increased when the user signs out: a page that is still being kept then is not kept. */
let signOuts = 0;

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(FILES_CACHE)
      .then((cache) => cache.add(OFFLINE_PAGE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(removeOldCaches().then(() => self.clients.claim()));
});

async function removeOldCaches() {
  const old = (await caches.keys()).filter((name) => name !== HOME_CACHE && name !== FILES_CACHE);
  await Promise.all(old.map((name) => caches.delete(name)));
  // An earlier version had a page for offline use, so there must be one now too.
  if (old.some((name) => name.startsWith("home-"))) await fetchHome().catch(() => undefined);
}

// The app opened without a page load that went through this worker, such as after signing in.
self.addEventListener("message", (event) => {
  const { type, userId } = event.data ?? {};
  if (type === "forget-home") event.waitUntil(forgetHome());
  if (type === "keep-home") event.waitUntil(keepHomeOf(userId).catch(() => undefined));
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  if (request.mode === "navigate") {
    event.respondWith(openPage(event, url));
  } else if (url.pathname.startsWith("/_next/static/")) {
    // Their names change with their content, so a kept file is never outdated.
    event.respondWith(findFile(url.pathname).then((file) => file ?? fetch(request)));
  }
});

async function forgetHome() {
  signOuts += 1;
  await caches.delete(HOME_CACHE);
}

async function keepHomeOf(userId) {
  const kept = await findHome();
  // The page names its user, so the page of the user before is replaced.
  if (kept && (await kept.text()).includes(userId)) return;
  await fetchHome();
}

async function fetchHome() {
  const before = signOuts;
  const response = await fetch(HOME, { credentials: "same-origin" });
  if (!response.redirected) await keepHome(response, before);
}

async function openPage(event, url) {
  // Only the page of today is kept. It has the days around it too, and reads the day in the address
  // (use-kept-day.ts), so it can answer for another day.
  const isHome = url.pathname === HOME;
  const isToday = isHome && url.search === "";
  const before = signOuts;
  const network = fetch(event.request);
  if (isHome) {
    event.waitUntil(
      network
        .then(async (response) => {
          // Signed out: the proxy sends the visitor to the login page.
          if (response.type === "opaqueredirect") await forgetHome();
          else if (isToday) await keepHome(response.clone(), before);
        })
        .catch(() => undefined),
    );
  }

  const kept = isHome ? await findHome() : undefined;
  try {
    const response = await (kept ? Promise.race([network, tooSlow()]) : network);
    return kept && response.status >= 500 ? kept : response;
  } catch {
    return kept ?? (await findFile(OFFLINE_PAGE)) ?? Response.error();
  }
}

let keeping = Promise.resolve();

/** One at a time, because the end of a run deletes the files that its page does not need. */
function keepHome(response, before) {
  const run = keeping.catch(() => undefined).then(() => storeHome(response, before));
  keeping = run;
  return run;
}

/** Keeps the page only together with all its files; otherwise the earlier version stays. */
async function storeHome(response, before) {
  if (!response.ok) return;
  const html = await response.text();
  // An error or a loading screen also comes with status 200.
  if (!html.includes("data-today")) return;

  const files = await caches.open(FILES_CACHE);
  const paths = [...new Set([OFFLINE_PAGE, ...pathsIn(html)])];
  await Promise.all(paths.map((path) => keepFile(files, path)));
  const styles = paths.filter((path) => path.endsWith(".css"));
  const inStyles = (await Promise.all(styles.map((path) => pathsInStyle(files, path)))).flat();
  await Promise.all(inStyles.map((path) => keepFile(files, path)));

  if (signOuts !== before) return;
  const home = await caches.open(HOME_CACHE);
  // The mark tells the page that it may be old (use-newest-today.ts).
  const marked = html.replace("<html", "<html data-kept");
  await home.put(HOME, new Response(marked, { headers: headersOf(response) }));

  const needed = new Set([...paths, ...inStyles]);
  for (const request of await files.keys()) {
    if (!needed.has(new URL(request.url).pathname)) await files.delete(request);
  }
}

/** Rejects when the file cannot be loaded. */
async function keepFile(files, path) {
  if (!(await files.match(path))) await files.add(path);
}

async function pathsInStyle(files, path) {
  const text = await (await files.match(path)).text();
  return [...text.matchAll(/url\(["']?([^"')]+)["']?\)/g)]
    .map(([, name]) => name)
    .filter((name) => !name.startsWith("data:"))
    .map((name) => new URL(name, new URL(path, self.location.origin)).pathname);
}

/** Scripts, styles and fonts that the page names, in its tags and in the data for React. */
function pathsIn(html) {
  return [...html.matchAll(/\/_next\/static\/[^"'\\?&<>\s]+\.\w+/g)].map(([path]) => path);
}

function headersOf(response) {
  return { "Content-Type": response.headers.get("Content-Type") ?? "text/html; charset=utf-8" };
}

async function findHome() {
  return (await caches.open(HOME_CACHE)).match(HOME);
}

async function findFile(path) {
  return (await caches.open(FILES_CACHE)).match(path);
}

function tooSlow() {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error("The network is too slow")), SLOW_MS);
  });
}
