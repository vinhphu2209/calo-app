import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ActionResult, DayKey, ErrorCode, SaveFoodDayInput } from "@/lib/domain";

import { listPending, NONE, saveChange, sendPending, withPending } from "./pending-days";

const USER = "11111111-1111-4111-8111-111111111111";
const OTHER_USER = "22222222-2222-4222-8222-222222222222";
const CHICKEN = "33333333-3333-4333-8333-333333333333";
const RICE = "44444444-4444-4444-8444-444444444444";
const DAY = "2026-12-29";

const change = (foodId: string, quantity: number, day = DAY): SaveFoodDayInput => ({
  day,
  foodId,
  portions: [{ quantity, expression: null, eatenAt: null }],
});
const ok: ActionResult = { ok: true, data: null };
const error = (code: ErrorCode): ActionResult => ({ ok: false, error: { code } });
const offline = () => Promise.reject(new TypeError("Load failed"));

beforeEach(() => {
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
});

describe("saveChange", () => {
  it("forgets a change once it is sent or refused", async () => {
    expect(await saveChange(USER, change(CHICKEN, 1), async () => ok)).toBe("sent");
    expect(await saveChange(USER, change(RICE, 1), async () => error("not_found"))).toBe(
      "not_found",
    );
    expect(listPending(USER)).toBe(NONE);
  });

  it("keeps only the last state of a food while nobody answers", async () => {
    await saveChange(USER, change(CHICKEN, 1), offline);
    await saveChange(USER, change(CHICKEN, 2), async () => error("unauthenticated"));
    await saveChange(USER, change(RICE, 5), offline);
    expect(listPending(USER)).toEqual([change(CHICKEN, 2), change(RICE, 5)]);
    expect(listPending(OTHER_USER)).toBe(NONE);
  });

  it("does not let an older state arrive after a newer one", async () => {
    const send = vi.fn(async () => ok);
    await Promise.all([
      saveChange(USER, change(CHICKEN, 1), send),
      saveChange(USER, change(CHICKEN, 2), send),
    ]);
    expect(send.mock.lastCall).toEqual([change(CHICKEN, 2), USER]);
    expect(listPending(USER)).toBe(NONE);
  });

  it("keeps a change that was made while the one before was on its way", async () => {
    let answer: (result: ActionResult) => void = () => undefined;
    const first = saveChange(
      USER,
      change(CHICKEN, 1),
      () => new Promise<ActionResult>((resolve) => (answer = resolve)),
    );
    await vi.waitFor(() => expect(listPending(USER)).toHaveLength(1));
    const second = saveChange(USER, change(CHICKEN, 2), offline);
    await Promise.resolve();
    answer(ok);
    expect([await first, await second]).toEqual(["sent", "waiting"]);
    expect(listPending(USER)).toEqual([change(CHICKEN, 2)]);
  });
});

describe("sendPending", () => {
  it("sends what waits, and stops when there is no answer", async () => {
    await saveChange(USER, change(CHICKEN, 1), offline);
    await saveChange(USER, change(RICE, 5), offline);
    const failing = vi.fn(offline);
    expect(await sendPending(USER, failing)).toEqual({ sent: 0, refused: null });
    expect(failing).toHaveBeenCalledTimes(1);
    expect(await sendPending(USER, async () => ok)).toEqual({ sent: 2, refused: null });
    expect(listPending(USER)).toBe(NONE);
  });
});

it("lays changes of the same day over the saved ones", () => {
  const saved = { [CHICKEN]: change(CHICKEN, 1).portions, [RICE]: change(RICE, 5).portions };
  const pending = [change(CHICKEN, 2), change(RICE, 9, "2026-12-30")].map((entry) => ({
    ...entry,
    day: entry.day as DayKey,
  }));
  expect(withPending(saved, pending, DAY as DayKey)).toEqual({
    [CHICKEN]: change(CHICKEN, 2).portions,
    [RICE]: change(RICE, 5).portions,
  });
  expect(withPending(saved, NONE, DAY as DayKey)).toBe(saved);
});
