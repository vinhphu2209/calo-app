import { vi } from "vitest";

/** An empty `localStorage` for tests that run without a browser. */
export function stubLocalStorage(): void {
  const store = new Map<string, string>();
  // Like the real one, the keys are properties of the object.
  const storage = new Proxy({} as Storage, {
    get: (_, name) =>
      ({
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => void store.set(key, value),
        removeItem: (key: string) => void store.delete(key),
      })[name as "getItem"],
    ownKeys: () => [...store.keys()],
    getOwnPropertyDescriptor: (_, key) => ({
      value: store.get(key as string),
      enumerable: true,
      configurable: true,
    }),
  });
  vi.stubGlobal("localStorage", storage);
}
