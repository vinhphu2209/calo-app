import { z } from "zod";

import {
  type ActionResult,
  type DayKey,
  type ErrorCode,
  type FoodPortions,
  MAX_CHANGES,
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
export type SendFoodDays = (
  changes: readonly SaveFoodDayInput[],
  userId: string,
) => Promise<ActionResult>;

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

/** What became of the changes. Those that are neither sent nor refused go on waiting. */
export type Outcome = { sent: number; refused: ErrorCode | null; isSignedOut: boolean };

/** `isStored` is false when the phone could not keep it, so it can only be sent now. */
type Entry = Stored & { key: string; isStored: boolean };

/** Kept, to send again later: the server did not answer or nobody is signed in. */
const isTemporary = (code: ErrorCode): boolean =>
  code === "unexpected" || code === "unauthenticated";

/** Keeps the changes on the phone, sends them, and forgets each once the server has answered. */
export async function saveChanges(
  userId: string,
  changes: readonly SaveFoodDayInput[],
  send: SendFoodDays,
): Promise<Outcome> {
  const parsed = z.array(SaveFoodDaySchema).safeParse(changes);
  if (!parsed.success) return { sent: 0, refused: "invalid_input", isSignedOut: false };
  const entries = parsed.data.map((change): Entry => {
    const key = keyOf(userId, change);
    const version = crypto.randomUUID();
    try {
      localStorage.setItem(key, JSON.stringify({ change, version }));
      return { change, version, key, isStored: true };
    } catch {
      // Storage is full or not available: the change can still be sent.
      return { change, version, key, isStored: false };
    }
  });
  changed();
  return sendKept(userId, entries, send);
}

/** One request at a time: an older state must not reach the server after a newer one. */
let queue: Promise<unknown> = Promise.resolve();

function sendKept(userId: string, entries: readonly Entry[], send: SendFoodDays): Promise<Outcome> {
  const run = queue.then(async (): Promise<Outcome> => {
    const outcome: Outcome = { sent: 0, refused: null, isSignedOut: false };

    /** False when there is no answer, so that asking for the rest makes no sense. */
    async function sendBatch(batch: readonly Entry[]): Promise<boolean> {
      let result: ActionResult;
      try {
        result = await send(
          batch.map(({ change }) => change),
          userId,
        );
      } catch {
        result = { ok: false, error: { code: "unexpected" } };
      }
      if (!result.ok && isTemporary(result.error.code)) {
        outcome.isSignedOut = result.error.code === "unauthenticated";
        return false;
      }
      if (!result.ok && batch.length > 1) {
        // One of them is refused, and must not take the others with it.
        for (const entry of batch) {
          if (!(await sendBatch([entry]))) return false;
        }
        return true;
      }
      for (const { key, version, change } of batch) {
        // First, so that the screen has one of the two at any time.
        if (result.ok) rememberSaved(userId, change);
        if (read(key)?.version === version) localStorage.removeItem(key);
      }
      changed();
      if (result.ok) outcome.sent += batch.length;
      else outcome.refused = result.error.code;
      return true;
    }

    // Others were replaced by a newer state, or sent already, while they waited for their turn.
    const current = entries.filter(
      ({ key, version, isStored }) => !isStored || read(key)?.version === version,
    );
    for (let start = 0; start < current.length; start += MAX_CHANGES) {
      if (!(await sendBatch(current.slice(start, start + MAX_CHANGES)))) break;
    }
    return outcome;
  });
  queue = run;
  return run;
}

/** Sends everything that waits; stops when there is no answer. */
export async function sendPending(userId: string, send: SendFoodDays): Promise<Outcome> {
  const entries = keysOf(userId).flatMap((key): Entry[] => {
    const stored = read(key);
    return stored ? [{ ...stored, key, isStored: true }] : [];
  });
  return sendKept(userId, entries, send);
}
