/** Codes returned by server actions. The UI maps them to Vietnamese messages. */
export const ERROR_CODES = [
  "invalid_input",
  "unauthenticated",
  "invalid_credentials",
  "not_found",
  "name_taken",
  "food_in_use",
  "unexpected",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];
