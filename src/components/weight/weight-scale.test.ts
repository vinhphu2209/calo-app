import { describe, expect, it } from "vitest";

import type { DayKey, WeightPoint } from "@/lib/domain";

import { chartScale } from "./weight-scale";

const plot = { left: 0, right: 100, top: 0, bottom: 100 };
const weight = (day: string, kg: number, average = kg): WeightPoint => ({
  day: day as DayKey,
  kg,
  average,
});

describe("chartScale", () => {
  it("places points by date and value", () => {
    const { points, ticks } = chartScale(
      [weight("2026-12-01", 70), weight("2026-12-02", 71), weight("2026-12-11", 70.5)],
      plot,
    );
    expect(points.map(({ x }) => x)).toEqual([0, 10, 100]);
    expect(points.map(({ y }) => y)).toEqual([100, 0, 50]);
    expect(ticks.map(({ kg }) => kg)).toEqual([70, 70.5, 71]);
  });

  it("leaves room for an average outside the weights that are shown", () => {
    const { points } = chartScale(
      [weight("2026-12-01", 70, 72), weight("2026-12-02", 71, 71.5)],
      plot,
    );
    expect(points.every(({ averageY }) => averageY >= 0 && averageY <= 100)).toBe(true);
    expect(points[0]?.averageY).toBe(0);
  });

  it("copes with equal weights, one weight and none", () => {
    const flat = chartScale([weight("2026-12-01", 70), weight("2026-12-02", 70)], plot);
    expect(flat.points.map(({ y }) => y)).toEqual([100, 100]);
    expect(chartScale([weight("2026-12-01", 70)], plot).points[0]?.x).toBe(100);
    expect(chartScale([], plot)).toEqual({ points: [], ticks: [] });
  });

  it("never draws more than five lines", () => {
    for (const high of [70.4, 72, 75.1, 88, 130]) {
      const { ticks, points } = chartScale(
        [weight("2026-12-01", 69.7), weight("2026-12-02", high)],
        plot,
      );
      expect(ticks.length).toBeLessThanOrEqual(5);
      expect(points.every(({ y }) => y >= 0 && y <= 100)).toBe(true);
    }
  });
});
