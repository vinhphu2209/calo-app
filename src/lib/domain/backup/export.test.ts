import { expect, it } from "vitest";

import { chunkByDay } from "./export";

it("never splits a day over two chunks", () => {
  const entries = ["a", "a", "b", "c", "c", "c", "c", "b"].map((day, index) => ({ day, index }));
  const chunks = chunkByDay(entries, 4);
  expect(chunks.map((chunk) => chunk.map(({ day }) => day).join(""))).toEqual(["aabb", "cccc"]);
  expect(chunkByDay(entries, 1).map((chunk) => chunk.length)).toEqual([2, 2, 4]);
  expect(chunkByDay([], 4)).toEqual([]);
});
