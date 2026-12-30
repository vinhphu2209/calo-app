import { beforeEach, expect, it } from "vitest";

import type { DayKey, Food, FoodPortions } from "@/lib/domain";

import { stubLocalStorage } from "../../../tests/support/local-storage";
import {
  forgetKnown,
  newestOf,
  readKnown,
  rememberPage,
  rememberSaved,
  type TodayData,
} from "./known-today";

const USER = "11111111-1111-4111-8111-111111111111";
const CHICKEN = "33333333-3333-4333-8333-333333333333";
const TODAY = "2026-12-29" as DayKey;
const TOMORROW = "2026-12-30" as DayKey;

const eat = (quantity: number): FoodPortions => ({
  [CHICKEN]: [{ quantity, expression: null, eatenAt: null }],
});
const page = (renderedAt: number, days: TodayData["days"], day = TODAY): TodayData => ({
  renderedAt,
  day,
  today: TODAY,
  foods: [{ id: CHICKEN, name: `Chicken ${renderedAt}` } as Food],
  usage: {},
  targets: {},
  templates: [],
  days,
});
const shown = (data: TodayData) => newestOf(data, readKnown(USER));

beforeEach(() => {
  forgetKnown();
  stubLocalStorage();
});

it("shows what was saved after the kept page", () => {
  const kept = page(1, { [TODAY]: {}, [TOMORROW]: {} });
  rememberPage(USER, kept);
  rememberSaved(USER, { day: TODAY, foodId: CHICKEN, portions: [...eat(2)[CHICKEN]!] });
  // Opening the kept page again must not bring back its older state.
  rememberPage(USER, kept);
  expect(shown(kept).days).toEqual({ [TODAY]: eat(2), [TOMORROW]: {} });
});

it("shows a newer page as it is", () => {
  rememberPage(USER, page(1, { [TODAY]: eat(1) }));
  const newer = page(2, { [TODAY]: eat(5) });
  expect(shown(newer)).toEqual(newer);
  rememberPage(USER, newer);
  expect(shown(page(1, { [TODAY]: eat(1) })).days).toEqual({ [TODAY]: eat(5) });
});

it("adds what another day's page said about that day only", () => {
  const kept = page(1, { [TODAY]: eat(1), [TOMORROW]: {} });
  rememberPage(USER, kept);
  rememberPage(USER, page(2, { [TOMORROW]: eat(3) }, TOMORROW));
  expect(shown(kept).days).toEqual({ [TODAY]: eat(1), [TOMORROW]: eat(3) });
  expect(shown(kept).foods[0]?.name).toBe("Chicken 2");
  // The page of tomorrow does not get the day of today.
  expect(shown(page(1, { [TOMORROW]: {} }, TOMORROW)).days).toEqual({ [TOMORROW]: eat(3) });
});

it("drops days that are too long ago to open or to copy", () => {
  rememberPage(USER, page(1, { ["2026-12-21"]: eat(1), ["2026-12-22"]: eat(1), [TODAY]: {} }));
  expect(Object.keys(readKnown(USER)!.days)).toEqual(["2026-12-22", TODAY]);
});

it("forgets everything when nobody is signed in", () => {
  rememberPage(USER, page(1, { [TODAY]: eat(1) }));
  forgetKnown();
  expect(readKnown(USER)).toBeNull();
  expect(Object.keys(localStorage)).toEqual([]);
});
