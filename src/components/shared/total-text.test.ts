import { expect, it } from "vitest";

import { totalText } from "./total-text";

it("never shows something unknown as 0", () => {
  expect(totalText(0, true, String)).toBe("?");
  expect(totalText(5, true, String)).toBe("≥ 5");
  expect(totalText(0, false, String)).toBe("0");
});
