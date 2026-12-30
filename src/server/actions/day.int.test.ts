import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import { type DayKey, portionsOfDay, setEaten, sumPortions } from "@/lib/domain";

import {
  createTestUser,
  deleteTestUser,
  readLocalSupabase,
  signInTestUser,
  type TestUser,
} from "../../../tests/support/local-supabase";
import { FOODS } from "../../../tests/support/seed-foods";
import { getPortions, getTemplates } from "../queries/days";
import { getFoods } from "../queries/foods";
import { getSession } from "../session";
import { saveFoodDays, saveTemplate } from "./day";
import { createFoods, deleteFood, fillNutrients, setFoodArchived, updateFood } from "./foods";
import { updateTemplate } from "./templates";

vi.mock("next/cache", () => ({ revalidatePath: () => undefined }));
vi.mock("../session", () => ({ getSession: vi.fn() }));

const local = readLocalSupabase();
const day = "2026-12-29" as DayKey;
let user: TestUser;
let supabase: Awaited<ReturnType<typeof signInTestUser>>;
let chicken: string;
let rice: string;

beforeAll(async () => {
  user = await createTestUser(local);
  supabase = await signInTestUser(local, user);
  vi.mocked(getSession).mockResolvedValue({ supabase, userId: user.id });
  expect(await createFoods({ foods: FOODS, source: "manual" })).toEqual({ ok: true, data: null });
  const foods = await getFoods(supabase);
  chicken = foods.find((food) => food.name === "Ức gà")!.id;
  rice = foods.find((food) => food.name === "Cơm trắng")!.id;
});

afterAll(async () => {
  if (user) await deleteTestUser(local, user.id);
});

const read = async (foodId: string) =>
  portionsOfDay(await getPortions(supabase, day, day), day)[foodId] ?? [];

describe("a day", () => {
  it("keeps what is eaten and what is left of a food", async () => {
    const planned = { quantity: 1.25, expression: null, eatenAt: null };
    const portions = setEaten([planned], 0.62, "2026-12-29T05:00:00.000Z");
    await saveFoodDays([{ day, foodId: chicken, portions }], user.id);
    // A repeated request, such as after a lost answer.
    await saveFoodDays([{ day, foodId: chicken, portions }], user.id);
    expect(sumPortions(await read(chicken))).toEqual({ total: 1.25, eaten: 0.62, left: 0.63 });
  });

  it("saves several foods at once, and says when one is refused", async () => {
    const portions = [{ quantity: 5, expression: null, eatenAt: null }];
    const unknown = { day, foodId: crypto.randomUUID(), portions };
    const result = await saveFoodDays([{ day, foodId: rice, portions }, unknown], user.id);
    expect(result).toEqual({ ok: false, error: { code: "invalid_input" } });
    expect(sumPortions(await read(rice))).toEqual({ total: 5, eaten: 0, left: 5 });
    expect(sumPortions(await read(chicken)).total).toBe(1.25);
  });

  it("removes a food that has no portions left", async () => {
    await saveFoodDays([{ day, foodId: rice, portions: [] }], user.id);
    expect(await read(rice)).toEqual([]);
  });

  it("rejects a wrong quantity", async () => {
    const portions = [{ quantity: -1, expression: null, eatenAt: null }];
    expect(await saveFoodDays([{ day, foodId: chicken, portions }], user.id)).toEqual({
      ok: false,
      error: { code: "invalid_input" },
    });
  });
});

it("saves a template and replaces it under the same name", async () => {
  await saveTemplate({ name: "Ngày tập", items: [{ foodId: rice, quantity: 5 }] });
  await saveTemplate({ name: "Ngày tập", items: [{ foodId: chicken, quantity: 2 }] });
  expect(await getTemplates(supabase)).toMatchObject([
    { name: "Ngày tập", items: [{ foodId: chicken, quantity: 2 }] },
  ]);
});

it("renames a template and replaces its foods, but not under a name that exists", async () => {
  await saveTemplate({ name: "Ngày nghỉ", items: [{ foodId: rice, quantity: 1 }] });
  const find = async (name: string) =>
    (await getTemplates(supabase)).find((template) => template.name === name);
  const { id } = (await find("Ngày nghỉ"))!;
  const items = [
    { foodId: rice, quantity: 3 },
    { foodId: chicken, quantity: 1.5 },
  ];
  expect(await updateTemplate({ id, name: "Ngày tập", items })).toMatchObject({
    error: { code: "name_taken" },
  });
  expect((await find("Ngày nghỉ"))?.items).toEqual([{ foodId: rice, quantity: 1 }]);
  expect((await find("Ngày tập"))?.items).toEqual([{ foodId: chicken, quantity: 2 }]);

  expect((await updateTemplate({ id, name: "Cuối tuần", items })).ok).toBe(true);
  const renamed = await find("Cuối tuần");
  expect(renamed?.id).toBe(id);
  expect(renamed?.items).toHaveLength(2);
  expect(await find("Ngày nghỉ")).toBeUndefined();
  expect(await updateTemplate({ id: crypto.randomUUID(), name: "X", items })).toMatchObject({
    error: { code: "not_found" },
  });
});

describe("foods", () => {
  it("does not allow a name twice", async () => {
    expect(await createFoods({ foods: [FOODS[0]!], source: "ai" })).toEqual({
      ok: false,
      error: { code: "name_taken" },
    });
  });

  it("hides, but does not delete, a food that a day uses", async () => {
    expect(await deleteFood(chicken)).toEqual({ ok: false, error: { code: "food_in_use" } });
    expect((await setFoodArchived({ id: chicken, isArchived: true })).ok).toBe(true);
    const foods = await getFoods(supabase);
    expect(foods.find((food) => food.id === chicken)?.isArchived).toBe(true);
  });

  it("updates a food", async () => {
    const fields = { ...FOODS[1]!, nutrients: { kcal: 131 } };
    expect((await updateFood({ id: rice, fields })).ok).toBe(true);
    const foods = await getFoods(supabase);
    expect(foods.find((food) => food.id === rice)?.nutrients).toEqual({ kcal: 131 });
  });
});

it("fills in unknown nutrients and never changes a known one", async () => {
  const nutrientsOf = async () =>
    (await getFoods(supabase)).find(({ id }) => id === rice)!.nutrients;
  const before = await nutrientsOf();
  const items = [{ id: rice, nutrients: { kcal: (before.kcal ?? 0) + 99, fibre: 0.4 } }];
  expect(await fillNutrients({ items })).toEqual({ ok: true, data: null });
  expect(await nutrientsOf()).toEqual({ ...before, fibre: 0.4 });

  const unknown = [{ id: crypto.randomUUID(), nutrients: { fibre: 1 } }];
  expect(await fillNutrients({ items: unknown })).toMatchObject({ error: { code: "not_found" } });
});
