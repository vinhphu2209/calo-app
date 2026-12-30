import { describe, expect, it } from "vitest";

import {
  addPortion,
  eatMore,
  editPortions,
  type Portion,
  type PortionEdit,
  setEaten,
  setTotal,
  sumPortions,
} from "./portions";

const NOW = "2026-12-29T12:00:00.000Z";
const EARLIER = "2026-12-29T01:00:00.000Z";
const plan = (quantity: number, expression: string | null = null): Portion => ({
  quantity,
  expression,
  eatenAt: null,
});
const ate = (quantity: number, eatenAt = EARLIER): Portion => ({
  quantity,
  expression: null,
  eatenAt,
});

describe("setEaten", () => {
  it("splits a portion: 0.62 of 1.25 eaten, 0.63 left", () => {
    const result = setEaten([plan(1.25)], 0.62, NOW);
    expect(result).toEqual([ate(0.62, NOW), plan(0.63)]);
    expect(sumPortions(result)).toEqual({ total: 1.25, eaten: 0.62, left: 0.63 });
  });

  it("keeps the time of what was eaten before", () => {
    expect(setEaten([ate(0.62), plan(0.63)], 1.25, NOW)).toEqual([ate(0.62), ate(0.63, NOW)]);
  });

  it("raises the total when more is eaten than planned", () => {
    expect(sumPortions(setEaten([plan(1)], 1.5, NOW))).toEqual({ total: 1.5, eaten: 1.5, left: 0 });
  });

  it("takes back the latest portion first", () => {
    expect(setEaten([ate(1, NOW), ate(0.5)], 0.5, NOW)).toEqual([ate(0.5), plan(1)]);
  });

  it("keeps the calculation when all of it is eaten or taken back", () => {
    const eaten = setEaten([plan(1.45, "2.65-1.2")], 1.45, NOW);
    expect(eaten).toEqual([{ quantity: 1.45, expression: "2.65-1.2", eatenAt: NOW }]);
    expect(setEaten(eaten, 0, NOW)).toEqual([plan(1.45, "2.65-1.2")]);
  });
});

describe("setTotal", () => {
  it("changes what is planned and keeps what is eaten", () => {
    expect(setTotal([ate(0.62), plan(0.63)], 1.1)).toEqual([ate(0.62), plan(0.48)]);
  });

  it("is a correction when everything is eaten", () => {
    expect(setTotal([ate(1), ate(0.5, NOW)], 2)).toEqual([ate(1), ate(1, NOW)]);
  });

  it("trims what is eaten when the total goes below it", () => {
    expect(setTotal([ate(1), plan(1)], 0.4)).toEqual([ate(0.4)]);
  });

  it("removes the food at 0", () => {
    expect(setTotal([ate(1), plan(1)], 0)).toEqual([]);
  });

  it("keeps the calculation of a single portion", () => {
    expect(setTotal([], 1.45, "2.65-1.2")).toEqual([plan(1.45, "2.65-1.2")]);
  });
});

describe("editPortions", () => {
  const edit = (portions: Portion[], change: Partial<PortionEdit>) =>
    sumPortions(
      editPortions(
        portions,
        { total: null, expression: null, eaten: null, last: "total", ...change },
        NOW,
      ),
    );

  it("keeps everything eaten when only the total is corrected", () => {
    expect(edit([ate(1)], { total: 2 })).toEqual({ total: 2, eaten: 2, left: 0 });
  });

  it("keeps what was typed as eaten when the total changes too", () => {
    expect(edit([ate(1)], { total: 2, eaten: 1 })).toEqual({ total: 2, eaten: 1, left: 1 });
    expect(edit([plan(1)], { total: 2, eaten: 1 })).toEqual({ total: 2, eaten: 1, left: 1 });
  });

  it("follows the field that was typed last when they do not fit together", () => {
    const both = { total: 1, eaten: 1.5 };
    expect(edit([plan(3)], { ...both, last: "eaten" })).toMatchObject({ total: 1.5, eaten: 1.5 });
    expect(edit([plan(3)], { ...both, last: "total" })).toMatchObject({ total: 1, eaten: 1 });
    expect(edit([ate(1)], { total: 0, eaten: 0.5, last: "eaten" })).toMatchObject({ total: 0.5 });
    expect(edit([ate(1)], { total: 0, eaten: 0.5, last: "total" })).toMatchObject({ total: 0 });
  });
});

it("eats a share of what is left", () => {
  const sums = sumPortions([ate(0.62), plan(0.63)]);
  expect(eatMore(sums, 0.5)).toEqual({ added: 0.315, eaten: 0.935 });
  expect(eatMore(sums, 1)).toEqual({ added: 0.63, eaten: 1.25 });
});

it("adds to a food that the day already has", () => {
  expect(addPortion([ate(1), plan(0.5)], plan(0.25))).toEqual([ate(1), plan(0.75)]);
  expect(addPortion([ate(1)], ate(2, NOW))).toEqual([ate(1), ate(2, NOW)]);
});
