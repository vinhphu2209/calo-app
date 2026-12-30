import { afterAll, beforeAll, expect, it, vi } from "vitest";

import { type DayKey, portionsOfDay, type SaveMealInput } from "@/lib/domain";

import {
  createTestUser,
  deleteTestUser,
  readLocalSupabase,
  signInTestUser,
  type TestUser,
} from "../../../tests/support/local-supabase";
import { FOODS } from "../../../tests/support/seed-foods";
import { getPortions } from "../queries/days";
import { getFoods } from "../queries/foods";
import { getSession } from "../session";
import { saveMeal } from "./meals";

vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("../session", () => ({ getSession: vi.fn() }));

const local = readLocalSupabase();
const day = "2026-12-20" as DayKey;
let user: TestUser;
let supabase: Awaited<ReturnType<typeof signInTestUser>>;

const mealOf = (names: string[], options: Partial<SaveMealInput> = {}): SaveMealInput => ({
  day,
  foods: names.map((name) => ({ ...FOODS[0]!, name, unit: "phần" })),
  source: "ai",
  isEaten: true,
  isReusable: false,
  ...options,
});
const find = async (name: string) => (await getFoods(supabase)).find((food) => food.name === name);
const portionsOf = async (name: string) => {
  const { id = "" } = (await find(name)) ?? {};
  return portionsOfDay(await getPortions(supabase, day, day), day)[id];
};

beforeAll(async () => {
  user = await createTestUser(local);
  supabase = await signInTestUser(local, user);
  vi.mocked(getSession).mockResolvedValue({ supabase, userId: user.id });
});

afterAll(async () => {
  if (user) await deleteTestUser(local, user.id);
});

it("adds one portion of each dish to the day, and hides the dishes from the list", async () => {
  expect(await saveMeal(mealOf(["Phở", "Trà đá"]))).toEqual({ ok: true, data: null });
  expect((await find("Phở"))?.isArchived).toBe(true);
  expect(await portionsOf("Phở")).toMatchObject([{ quantity: 1, expression: null }]);
  // Noon in Vietnam, because the day is not today.
  expect(Date.parse((await portionsOf("Trà đá"))?.[0]?.eatenAt ?? "")).toBe(
    Date.parse("2026-12-20T05:00:00Z"),
  );
});

it("keeps a dish in the list to use it again, and can plan it", async () => {
  const meal = mealOf(["Cơm tấm"], { isReusable: true, isEaten: false });
  expect((await saveMeal(meal)).ok).toBe(true);
  expect((await find("Cơm tấm"))?.isArchived).toBe(false);
  expect(await portionsOf("Cơm tấm")).toMatchObject([{ quantity: 1, eatenAt: null }]);
});

it("saves nothing when a name exists already", async () => {
  expect(await saveMeal(mealOf(["Bún chả", "Phở"]))).toEqual({
    ok: false,
    error: { code: "name_taken" },
  });
  expect(await find("Bún chả")).toBeUndefined();
  expect(await portionsOf("Phở")).toHaveLength(1);
});

it("takes the foods back when the day cannot be saved", async () => {
  const from = supabase.from.bind(supabase);
  const error = { code: "XX000", message: "down", details: "", hint: "" };
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.spyOn(supabase, "from").mockImplementation(((table: "foods") =>
    (table as string) === "day_portions"
      ? { insert: () => Promise.resolve({ data: null, error }) }
      : from(table)) as unknown as typeof supabase.from);
  expect(await saveMeal(mealOf(["Bánh mì"]))).toMatchObject({ ok: false });
  vi.mocked(supabase.from).mockRestore();
  expect(await find("Bánh mì")).toBeUndefined();
});
