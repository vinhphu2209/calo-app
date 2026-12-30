import { describe, expect, it } from "vitest";

import { plannedOf, progressOf } from "./progress";

describe("progressOf", () => {
  it("fills the bar up to the goal", () => {
    expect(progressOf({ total: 1500, eaten: 500 }, { target: 2000 })).toEqual({
      percent: 75,
      goal: null,
      eaten: 25,
      planned: 50,
      over: 0,
    });
  });

  it("stands for the total above the goal, and marks the goal", () => {
    expect(progressOf({ total: 2500, eaten: 1000 }, { target: 2000, isHigh: true })).toEqual({
      percent: 125,
      goal: 80,
      eaten: 40,
      planned: 40,
      over: 20,
    });
  });

  it("has no part that is too much while the value is inside its range", () => {
    expect(progressOf({ total: 125, eaten: 50 }, { target: 100 })).toEqual({
      percent: 125,
      goal: 80,
      eaten: 40,
      planned: 60,
      over: 0,
    });
  });

  it("counts what is eaten above the goal as too much", () => {
    const progress = progressOf({ total: 2500, eaten: 2250 }, { target: 2000, isHigh: true });
    expect(progress).toMatchObject({ eaten: 80, planned: 0, over: 20 });
  });

  it("starts the part that is too much at a maximum below the goal", () => {
    const progress = progressOf({ total: 90, eaten: 90 }, { target: 100, max: 80, isHigh: true });
    expect(progress).toMatchObject({ goal: null, eaten: 80, planned: 0, over: 10 });
  });

  it("copes with an empty day and a goal of zero", () => {
    const nothing = { percent: 0, goal: null, eaten: 0, planned: 0, over: 0 };
    expect(progressOf({ total: 0, eaten: 0 }, { target: 2000 })).toEqual(nothing);
    expect(progressOf({ total: 0, eaten: 0 }, { target: 0 })).toEqual(nothing);
    expect(progressOf({ total: 10, eaten: 5 }, { target: 0, isHigh: true })).toEqual({
      percent: 100,
      goal: 0,
      eaten: 0,
      planned: 0,
      over: 100,
    });
  });
});

it("tells what is planned but not eaten", () => {
  expect(plannedOf({ total: 850, eaten: 650 })).toBe(200);
});
