import { z } from "zod";

import {
  type ActionResult,
  type DayKey,
  type ErrorCode,
  type FoodPortions,
  type Portion,
  type SaveFoodDayInput,
  SaveFoodDaySchema,
} from "@/lib/domain";

import { rememberSaved } from "./known-today";

/**
 * Changes that the server has not confirmed yet (ADR-0005). Each food of a day has its own key in
 * localStorage and only the last state counts, so sending one twice does no harm.
 */
const ChangeSchema = z.object({ change: SaveFoodDaySchema, version: z.string() });
type Stored = z.output<typeof ChangeSchema>;
export type FoodDay = Stored["change"];
export type SendFoodDay = (change: SaveFoodDayInput, userId: string) => Promise<ActionResult>;

const PREFIX = "pending-day:";
export const NONE: readonly FoodDay[] = [];

const listeners = new Set<() => void>();
const snapshots = new Map<string, readonly FoodDay[]>();

const prefixOf = (userId: string): string => `${PREFIX}${userId}:`;
const keyOf = (userId: string, { day, foodId }: { day: string; foodId: string }): string =>
  `${prefixOf(userId)}${day}:${foodId}`;

function changed(): void {
  snapshots.clear();
  for (const listener of listeners) listener();
}

function read(key: string): Stored | null {
  try {
    const parsed = ChangeSchema.safeParse(JSON.parse(localStorage.getItem(key) ?? ""));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

function keysOf(userId: string): string[] {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(prefixOf(userId)))
      .sort();
  } catch {
    // Storage is not available: nothing can be waiting.
    return [];
  }
}

/** Waiting changes of a user. The same object until something changes. */
export function listPending(userId: string): readonly FoodDay[] {
  const known = snapshots.get(userId);
  if (known) return known;
  const changes = keysOf(userId).flatMap((key) => read(key)?.change ?? []);
  const snapshot = changes.length === 0 ? NONE : changes;
  snapshots.set(userId, snapshot);
  return snapshot;
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // Changes made by another tab.
  const onStorage = (event: StorageEvent): void => {
    if (event.key === null || event.key.startsWith(PREFIX)) changed();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Lays the waiting changes of a day over what the server sent. */
export function withPending(
  portions: FoodPortions,
  pending: readonly FoodDay[],
  day: DayKey,
): FoodPortions {
  const changes = pending.filter((change) => change.day === day);
  if (changes.length === 0) return portions;
  return {
    ...portions,
    ...Object.fromEntries(
      changes.map(({ foodId, portions }): [string, Portion[]] => [foodId, portions]),
    ),
  };
}

export type SendResult = "sent" | "waiting" | ErrorCode;

/** Kept, to send again later: the server did not answer or nobody is signed in. */
const isTemporary = (code: ErrorCode): boolean =>
  code === "unexpected" || code === "unauthenticated";

/** Keeps the change on the phone, sends it, and forgets it once the server has answered. */
export async function saveChange(
  userId: string,
  change: SaveFoodDayInput,
  send: SendFoodDay,
): Promise<SendResult> {
  const parsed = SaveFoodDaySchema.safeParse(change);
  if (!parsed.success) return "invalid_input";
  const key = keyOf(userId, change);
  const version = crypto.randomUUID();
  let isStored = true;
  try {
    localStorage.setItem(key, JSON.stringify({ change, version }));
  } catch {
    // Storage is full or not available: the change can still be sent.
    isStored = false;
  }
  changed();
  const result = await sendKept(userId, key, { change: parsed.data, version }, isStored, send);
  return result === "skipped" ? "sent" : result;
}

/** One request at a time: an older state must not reach the server after a newer one. */
let queue: Promise<unknown> = Promise.resolve();

function sendKept(
  userId: string,
  key: string,
  { change, version }: Stored,
  isStored: boolean,
  send: SendFoodDay,
): Promise<SendResult | "skipped"> {
  const run = queue.then(async (): Promise<SendResult | "skipped"> => {
    // Replaced by a newer state, or sent already, while this one was waiting for its turn.
    if (isStored && read(key)?.version !== version) return "skipped";
    let result: ActionResult;
    try {
      result = await send(change, userId);
    } catch {
      result = { ok: false, error: { code: "unexpected" } };
    }
    if (!result.ok && isTemporary(result.error.code)) {
      return result.error.code === "unauthenticated" ? "unauthenticated" : "waiting";
    }
    // First, so that the screen has one of the two at any time.
    if (result.ok) rememberSaved(userId, change);
    if (read(key)?.version === version) {
      localStorage.removeItem(key);
      changed();
    }
    return result.ok ? "sent" : result.error.code;
  });
  queue = run;
  return run;
}

/** Sends everything that waits; stops at the first change that has to go on waiting. */
export async function sendPending(
  userId: string,
  send: SendFoodDay,
): Promise<{ sent: number; refused: ErrorCode | null; isSignedOut: boolean }> {
  let sent = 0;
  let refused: ErrorCode | null = null;
  for (const key of keysOf(userId)) {
    const stored = read(key);
    if (!stored) continue;
    const result = await sendKept(userId, key, stored, true, send);
    if (result === "unauthenticated") return { sent, refused, isSignedOut: true };
    if (result === "waiting") break;
    if (result === "sent") sent += 1;
    else if (result !== "skipped") refused = result;
  }
  return { sent, refused, isSignedOut: false };
}
