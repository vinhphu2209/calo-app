import {
  formatQuantity,
  NUTRIENT_KEYS,
  type NutrientKey,
  NUTRIENTS,
  type Nutrients,
} from "../nutrition";
import {
  FOOD_CATEGORIES,
  FOOD_CATEGORY_KEYS,
  type FoodCategory,
  type FoodFields,
  FoodFieldsSchema,
} from "./schema";
import { foldText } from "./search";

type Column = "name" | "category" | "unit" | "animal" | NutrientKey;

const COLUMNS: readonly Column[] = ["name", "category", "unit", "animal", ...NUTRIENT_KEYS];

const PARENTHESES = /\s*\(([^)]*)\)$/;

const HEADERS: Record<Column, string> = {
  name: "Tên",
  category: "Nhóm",
  unit: "Đơn vị",
  animal: "Đạm động vật",
  ...(Object.fromEntries(
    NUTRIENT_KEYS.map((key) => [key, `${NUTRIENTS[key].label} (${NUTRIENTS[key].unit})`]),
  ) as Record<NutrientKey, string>),
};

/** How the AI has to answer, so that the app can read it. `rules` are about the unit and amounts. */
export function buildAnswerFormat(rules: readonly string[]): string[] {
  return [
    "Trả lời đúng một khối văn bản, không giải thích. Dòng đầu là tiêu đề dưới đây, sau đó mỗi món một dòng, các cột ngăn bởi dấu |:",
    COLUMNS.map((column) => HEADERS[column]).join(" | "),
    "",
    "Quy tắc:",
    `- Nhóm: một trong ${FOOD_CATEGORY_KEYS.map((key) => FOOD_CATEGORIES[key]).join(", ")}.`,
    ...rules,
    "- Đạm động vật: 1 nếu đạm chủ yếu từ động vật, 0 nếu không.",
    "- Chỉ ghi số, dùng dấu chấm cho phần thập phân, không ghi đơn vị đo.",
    `- Mỗi dòng đủ ${COLUMNS.length} cột.`,
  ];
}

/** The text to give to any AI chat (ADR-0004). */
export function buildFoodPrompt(foodNames = ""): string {
  const wanted = foodNames.trim() || "<ghi tên món ở đây, mỗi món một dòng>";
  return [
    "Bạn là chuyên gia dinh dưỡng. Hãy cho biết thành phần dinh dưỡng của các món sau:",
    wanted,
    "",
    ...buildAnswerFormat([
      '- Đơn vị: "lạng" nghĩa là 100 g phần ăn được. Món đóng gói hoặc đếm được thì ghi viên, gói, hộp, tô, cái…',
      "- Mọi chỉ số tính cho 1 đơn vị đã ghi. Ghi rõ sống hoặc chín trong tên nếu có khác biệt.",
      "- Không biết chắc thì ghi ?, không ghi 0. Chỉ ghi 0 khi thật sự không có.",
    ]),
  ].join("\n");
}

export type PastedFood = {
  fields: FoodFields;
  /** Vietnamese hints for the preview; the food can still be saved. */
  warnings: string[];
};
export type PasteProblem = { line: number; message: string };
export type PasteResult = { foods: PastedFood[]; problems: PasteProblem[] };

/** Other names that an AI gives the columns, without diacritics. */
const OTHER_NAMES: Partial<Record<Column, readonly string[]>> = {
  name: ["ten mon", "mon", "mon an", "thuc pham"],
  category: ["nhom mon", "nhom thuc pham", "loai"],
  unit: ["don vi tinh"],
  kcal: ["calories", "kcal", "nang luong"],
  protein: ["protein", "chat dam"],
  carbs: ["carb", "carbohydrate", "tinh bot"],
  fat: ["beo", "fat", "lipid"],
  fibre: ["xo", "fiber", "fibre"],
  omega3: ["omega 3"],
  vitaminD: ["vitamin d"],
};

const HEADER_NAMES = new Map<string, Column>(
  COLUMNS.flatMap((column) =>
    [foldText(HEADERS[column].replace(PARENTHESES, "")), ...(OTHER_NAMES[column] ?? [])].map(
      (name) => [name, column],
    ),
  ),
);

function splitLine(line: string, columnCount: number): string[] {
  if (line.includes("|")) {
    return line
      .replace(/^\s*\|/, "")
      .replace(/\|\s*$/, "")
      .split("|")
      .map((cell) => cell.trim());
  }
  for (const separator of ["\t", ";", ","]) {
    const cells = line.split(separator);
    // A decimal comma would give more cells, so the count has to match.
    if (cells.length === columnCount) return cells.map((cell) => cell.trim());
  }
  return [line.trim()];
}

function readColumn(cell: string): Column | null {
  const text = cell.replace(/\*/g, "").trim();
  const column = HEADER_NAMES.get(foldText(text.replace(PARENTHESES, "")));
  if (!column) return null;
  // Numbers in another unit, such as vitamin D in mcg, would be wrong.
  const unit = PARENTHESES.exec(text)?.[1];
  const isOther = unit !== undefined && column in NUTRIENTS;
  if (isOther && foldText(unit) !== foldText(NUTRIENTS[column as NutrientKey].unit)) return null;
  return column;
}

/** The columns of a header line, or null when the line is not a header. */
function readHeader(cells: readonly string[]): (Column | null)[] | null {
  const columns = cells.map(readColumn);
  return columns.includes("name") && columns.includes("kcal") ? columns : null;
}

const withoutUnit = (text: string): string => text.replace(/\s*(?:kcal|g|mg|iu)$/i, "");

/** Three digits after the only separator: thousands or decimals, nobody can tell. */
const DOUBTFUL = /^[1-9]\d{0,2}[.,]\d{3}$/;

/**
 * Undefined when unknown, null when it cannot be read. The prompt asks for decimal points, so a
 * comma before three digits separates thousands.
 */
function readNumber(cell: string): number | undefined | null {
  const text = cell.replace(/^[~≈<]\s*/, "");
  if (["", "?", "-", "–", "—"].includes(text) || /^(n\/a|null|unknown)$/i.test(text)) {
    return undefined;
  }
  const digits = withoutUnit(text);
  if (/^[1-9]\d{0,2}(?:,\d{3})+(?:\.\d+)?$/.test(digits)) return Number(digits.replaceAll(",", ""));
  if (
    /^[1-9]\d{0,2}(?:\.\d{3})+,\d+$/.test(digits) ||
    /^[1-9]\d{0,2}(?:\.\d{3}){2,}$/.test(digits)
  ) {
    return Number(digits.replaceAll(".", "").replace(",", "."));
  }
  return /^\d+(?:[.,]\d+)?$/.test(digits) ? Number(digits.replace(",", ".")) : null;
}

function readCategory(cell: string): FoodCategory {
  const folded = foldText(cell);
  return (
    FOOD_CATEGORY_KEYS.find((key) => key === folded || foldText(FOOD_CATEGORIES[key]) === folded) ??
    "other"
  );
}

/** Calories that differ a lot from 4 × protein + 4 × carbs + 9 × fat are often a wrong unit. */
function checkCalories({ kcal, protein, carbs, fat }: Nutrients): string | null {
  if (kcal === undefined || protein === undefined || carbs === undefined || fat === undefined) {
    return null;
  }
  const expected = 4 * protein + 4 * carbs + 9 * fat;
  if (Math.abs(kcal - expected) <= Math.max(15, expected * 0.2)) return null;
  return `Calo ${Math.round(kcal)} lệch so với ${Math.round(expected)} tính từ đạm, carbs và béo`;
}

/** Reads the answer of the AI: a table with `|`, with or without a header and code fences. */
export function parsePastedFoods(text: string, defaultUnit = "lạng"): PasteResult {
  const result: PasteResult = { foods: [], problems: [] };
  let columns: readonly (Column | null)[] = COLUMNS;

  text.split(/\r?\n/).forEach((raw, index) => {
    const line = raw.trim();
    const isRule = /^[|\s:-]+$/.test(line);
    if (line === "" || line.startsWith("```") || isRule) return;

    const cells = splitLine(line, columns.length);
    const header = readHeader(cells);
    if (header) {
      columns = header;
      const ignored = cells.filter((cell, position) => cell !== "" && header[position] === null);
      if (ignored.length > 0) {
        const message = `Không đọc được cột: ${ignored.join(", ")}. App bỏ qua các cột này.`;
        result.problems.push({ line: index + 1, message });
      }
      return;
    }
    // Sentences around the table.
    if (cells.length === 1) return;
    const problem = (message: string) => result.problems.push({ line: index + 1, message });
    if (cells.length !== columns.length) {
      problem(`Có ${cells.length} cột, cần ${columns.length} cột`);
      return;
    }

    const read = (column: Column) => cells[columns.indexOf(column)] ?? "";
    const nutrients: Nutrients = {};
    const unread: string[] = [];
    const doubtful: string[] = [];
    for (const key of NUTRIENT_KEYS) {
      const cell = read(key);
      const value = readNumber(cell);
      if (typeof value === "number" && DOUBTFUL.test(withoutUnit(cell))) {
        doubtful.push(`${NUTRIENTS[key].label} ghi ${cell}, app đọc là ${formatQuantity(value)}`);
      }
      if (value === null) unread.push(NUTRIENTS[key].label);
      else if (value !== undefined) nutrients[key] = value;
    }
    const parsed = FoodFieldsSchema.safeParse({
      name: read("name").replace(/\*/g, ""),
      category: readCategory(read("category")),
      unit: read("unit") || defaultUnit,
      nutrients,
      isAnimal: /^(1|có|co|x|true|yes)$/i.test(read("animal")),
      price: null,
      dailyMax: null,
    });
    if (!parsed.success) {
      problem("Tên, đơn vị hoặc chỉ số không hợp lệ");
      return;
    }
    const calories = checkCalories(nutrients);
    result.foods.push({
      fields: parsed.data,
      warnings: [
        ...(unread.length > 0 ? [`Không đọc được: ${unread.join(", ")}`] : []),
        ...doubtful.map((text) => `Kiểm tra lại: ${text}`),
        ...(read("unit") === "" ? [`Chưa có đơn vị, app lấy ${defaultUnit}`] : []),
        ...(nutrients.kcal === undefined ? ["Chưa có calo"] : []),
        ...(calories ? [calories] : []),
      ],
    });
  });
  return result;
}
