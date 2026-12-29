import { describe, expect, it, vi } from "vitest";

import { toErrorCode } from "./errors";

vi.mock("server-only", () => ({}));

describe("toErrorCode", () => {
  it("passes on codes raised by database functions", () => {
    expect(toErrorCode({ code: "P0001", message: "not_found" })).toBe("not_found");
  });

  it("treats constraint and format errors as invalid input", () => {
    expect(toErrorCode({ code: "23514", message: "violates check constraint" })).toBe(
      "invalid_input",
    );
    expect(toErrorCode({ code: "22P02", message: "invalid input syntax" })).toBe("invalid_input");
  });

  it("recognizes a name that is taken and a food that is in use", () => {
    const taken = 'duplicate key value violates unique constraint "uq_foods_user_id_name"';
    expect(toErrorCode({ code: "23505", message: taken })).toBe("name_taken");
    const used =
      'update or delete on table "foods" violates foreign key constraint "fk_day_portions_food" on table "day_portions"';
    expect(toErrorCode({ code: "23503", message: used })).toBe("food_in_use");
  });

  it("copes with an answer that has no body and so no code", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const empty = { message: "" } as Parameters<typeof toErrorCode>[0];
    expect(toErrorCode(empty)).toBe("unexpected");
    log.mockRestore();
  });

  it("logs only the code of an unknown error", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(toErrorCode({ code: "XX000", message: "secret detail" })).toBe("unexpected");
    expect(JSON.stringify(log.mock.calls)).not.toContain("secret detail");
    log.mockRestore();
  });
});
