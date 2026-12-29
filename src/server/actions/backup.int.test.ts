import { afterAll, beforeAll, expect, it, vi } from "vitest";

import { type Backup, BackupSchema, type DayKey, DEFAULT_GOAL } from "@/lib/domain";

import {
  createTestUser,
  deleteTestUser,
  readLocalSupabase,
  signInTestUser,
  type TestUser,
} from "../../../tests/support/local-supabase";
import { FOODS } from "../../../tests/support/seed-foods";
import { getSession } from "../session";
import { exportBackup, importBackup } from "./backup";

vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("../session", () => ({ getSession: vi.fn() }));

const local = readLocalSupabase();
let user: TestUser;

beforeAll(async () => {
  user = await createTestUser(local);
  const supabase = await signInTestUser(local, user);
  vi.mocked(getSession).mockResolvedValue({ supabase, userId: user.id });
});

afterAll(async () => {
  if (user) await deleteTestUser(local, user.id);
});

const day = (key: string) => key as DayKey;
const portion = (key: string, food: string, quantity: number, eatenAt: string | null = null) => ({
  day: day(key),
  food,
  quantity,
  expression: null,
  eatenAt,
});

const backup: Backup = BackupSchema.parse({
  app: "calo-app",
  version: 1,
  foods: FOODS.toSorted((a, b) => a.name.localeCompare(b.name)).map((food, index) => ({
    ...food,
    isArchived: index === 0,
  })),
  portions: [
    portion("2026-12-28", "Ức gà", 1.25, "2026-12-28T05:00:00+00:00"),
    portion("2026-12-29", "Cơm trắng", 3),
  ],
  templates: [{ name: "Ngày tập", items: [{ food: "Ức gà", quantity: 1.5 }] }],
  weights: [{ day: "2026-12-28", kg: 70.5 }],
  goals: [{ ...DEFAULT_GOAL, effectiveFrom: "2026-12-28" }],
  profile: {
    sex: "female",
    birthYear: 1990,
    heightCm: 160,
    targets: { fibre: { min: 25, max: null } },
  },
});

async function read(): Promise<Backup> {
  const result = await exportBackup();
  if (!result.ok) throw new Error(result.error.code);
  const { foods, ...rest } = result.data;
  return { ...rest, foods: foods.toSorted((a, b) => a.name.localeCompare(b.name)) };
}

it("gives back what was imported, also after importing twice", async () => {
  expect(await importBackup(backup)).toEqual({ ok: true, data: null });
  expect(await read()).toEqual(backup);
  expect(await importBackup(backup)).toEqual({ ok: true, data: null });
  expect(await read()).toEqual(backup);
});

it("replaces only the days that the file has", async () => {
  await importBackup({ ...backup, portions: [portion("2026-12-29", "Ức gà", 2)] });
  expect((await read()).portions).toEqual([backup.portions[0], portion("2026-12-29", "Ức gà", 2)]);
});

it("refuses a file with a portion of an unknown food", async () => {
  const portions = [portion("2026-12-29", "Không có", 2)];
  expect(await importBackup({ ...backup, portions })).toEqual({
    ok: false,
    error: { code: "invalid_input" },
  });
});
