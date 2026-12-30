import { beforeEach, describe, expect, it, vi } from "vitest";

import type { ActionResult, DayKey, ErrorCode, SaveFoodDayInput } from "@/lib/domain";

import { stubLocalStorage } from "../../../tests/support/local-storage";
import {
  listPending,
  NONE,
  type Outcome,
  saveChanges,
  sendPending,
  withPending,
} from "./pending-days";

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
const SENT: Outcome = { sent: 1, refused: null, isSignedOut: false };
const WAITING: Outcome = { sent: 0, refused: null, isSignedOut: false };
const offline = () => Promise.reject(new TypeError("Load failed"));

beforeEach(stubLocalStorage);

describe("saveChanges", () => {
  it("forgets a change once it is sent or refused", async () => {
    expect(await saveChanges(USER, [change(CHICKEN, 1)], async () => ok)).toEqual(SENT);
    expect(await saveChanges(USER, [change(RICE, 1)], async () => error("not_found"))).toEqual({
      ...WAITING,
      refused: "not_found",
    });
    expect(listPending(USER)).toBe(NONE);
  });

  it("keeps only the last state of a food while nobody answers", async () => {
    await saveChanges(USER, [change(CHICKEN, 1)], offline);
    await saveChanges(USER, [change(CHICKEN, 2)], async () => error("unexpected"));
    await saveChanges(USER, [change(RICE, 5)], offline);
    expect(listPending(USER)).toEqual([change(CHICKEN, 2), change(RICE, 5)]);
    expect(listPending(OTHER_USER)).toBe(NONE);
  });

  it("does not keep what the server would refuse", async () => {
    const send = vi.fn(async () => ok);
    expect(await saveChanges(USER, [change(CHICKEN, 20_000)], send)).toEqual({
      ...WAITING,
      refused: "invalid_input",
    });
    expect(send).not.toHaveBeenCalled();
    expect(Object.keys(localStorage)).toEqual([]);
  });

  it("does not let an older state arrive after a newer one", async () => {
    const send = vi.fn(async () => ok);
    await Promise.all([
      saveChanges(USER, [change(CHICKEN, 1)], send),
      saveChanges(USER, [change(CHICKEN, 2)], send),
    ]);
    expect(send.mock.lastCall).toEqual([[change(CHICKEN, 2)], USER]);
    expect(listPending(USER)).toBe(NONE);
  });

  it("keeps a change that was made while the one before was on its way", async () => {
    let answer: (result: ActionResult) => void = () => undefined;
    const first = saveChanges(
      USER,
      [change(CHICKEN, 1)],
      () => new Promise<ActionResult>((resolve) => (answer = resolve)),
    );
    await vi.waitFor(() => expect(listPending(USER)).toHaveLength(1));
    const second = saveChanges(USER, [change(CHICKEN, 2)], offline);
    await Promise.resolve();
    answer(ok);
    expect([await first, await second]).toEqual([SENT, WAITING]);
    expect(listPending(USER)).toEqual([change(CHICKEN, 2)]);
  });
});

describe("several changes", () => {
  const both = [change(CHICKEN, 1), change(RICE, 5)];

  it("go in one request", async () => {
    const send = vi.fn(async () => ok);
    expect(await saveChanges(USER, both, send)).toEqual({ ...SENT, sent: 2 });
    expect(send.mock.calls).toEqual([[both, USER]]);
    expect(listPending(USER)).toBe(NONE);
  });

  it("are sent one by one when one of them is refused", async () => {
    const send = async (changes: readonly SaveFoodDayInput[]) =>
      changes.some(({ foodId }) => foodId === CHICKEN) ? error("not_found") : ok;
    expect(await saveChanges(USER, both, send)).toEqual({ ...SENT, refused: "not_found" });
    expect(listPending(USER)).toBe(NONE);
  });

  it("all wait when nobody answers", async () => {
    expect(await saveChanges(USER, both, offline)).toEqual(WAITING);
    expect(listPending(USER)).toEqual(both);
  });
});

describe("sendPending", () => {
  it("sends what waits, and stops when there is no answer", async () => {
    await saveChanges(USER, [change(CHICKEN, 1)], offline);
    await saveChanges(USER, [change(RICE, 5)], offline);
    const failing = vi.fn(offline);
    expect(await sendPending(USER, failing)).toEqual({
      sent: 0,
      refused: null,
      isSignedOut: false,
    });
    expect(failing).toHaveBeenCalledTimes(1);
    expect(await sendPending(USER, async () => ok)).toEqual({
      sent: 2,
      refused: null,
      isSignedOut: false,
    });
    expect(listPending(USER)).toBe(NONE);
  });

  it("does not send a change again that is on its way", async () => {
    let answer: (result: ActionResult) => void = () => undefined;
    const send = vi.fn(() => new Promise<ActionResult>((resolve) => (answer = resolve)));
    const first = saveChanges(USER, [change(CHICKEN, 1)], send);
    await vi.waitFor(() => expect(send).toHaveBeenCalled());
    const again = sendPending(USER, send);
    answer(ok);
    expect(await first).toEqual(SENT);
    expect(await again).toEqual({ sent: 0, refused: null, isSignedOut: false });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("tells that nobody is signed in, and keeps the change", async () => {
    const signedOut = async () => error("unauthenticated");
    expect(await saveChanges(USER, [change(CHICKEN, 1)], signedOut)).toEqual({
      ...WAITING,
      isSignedOut: true,
    });
    expect(await sendPending(USER, signedOut)).toMatchObject({ sent: 0, isSignedOut: true });
    expect(listPending(USER)).toEqual([change(CHICKEN, 1)]);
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
