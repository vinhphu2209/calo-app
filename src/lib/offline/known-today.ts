import {
  addDays,
  type DayKey,
  type Food,
  type FoodPortions,
  type FoodUsage,
  type SaveFoodDayInput,
  type Targets,
  type Template,
} from "@/lib/domain";

/** The page of today has this many days before and after it, to open and to copy offline. */
export const KNOWN_DAYS = 7;

/** What the server gave the Today screen, for today or for another day. */
export type TodayData = {
  /** Server time in ms, taken before the data was read. */
  renderedAt: number;
  day: DayKey;
  today: DayKey;
  foods: Food[];
  usage: Record<string, FoodUsage>;
  /** By day, because the goal and the weight change. */
  targets: Readonly<Record<string, Targets | null>>;
  templates: Template[];
  days: Readonly<Record<string, FoodPortions>>;
};

type Dated<T> = T & { at: number };

/**
 * The newest data of the server that this phone has seen (ADR-0005). The page kept for offline use
 * is as old as the last full page load, so on its own it lacks what was logged after that, and a
 * change that starts from it would replace that food.
 */
export type Known = {
  foods: Dated<{ list: Food[] }>;
  page: Dated<Pick<TodayData, "today" | "usage" | "targets" | "templates">> | null;
  days: Record<string, Dated<{ portions: FoodPortions }>>;
};

/** Increased when the shape changes: what an earlier version stored is then ignored. */
const PREFIX = "known-today:2:";
const ANY_VERSION = "known-today:";

const listeners = new Set<() => void>();
const memory = new Map<string, Known | null>();

export function readKnown(userId: string): Known | null {
  const known = memory.get(userId);
  if (known !== undefined) return known;
  let stored: Known | null;
  try {
    stored = JSON.parse(localStorage.getItem(PREFIX + userId) ?? "null") as Known | null;
  } catch {
    stored = null;
  }
  memory.set(userId, stored);
  return stored;
}

function write(userId: string, known: Known): void {
  memory.set(userId, known);
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(ANY_VERSION) && !key.startsWith(PREFIX)) localStorage.removeItem(key);
    }
    localStorage.setItem(PREFIX + userId, JSON.stringify(known));
  } catch {
    // Full or not available. An older copy must not stay: it would hide newer data next time.
    try {
      localStorage.removeItem(PREFIX + userId);
    } catch {
      // Not available at all, so there is no older copy either.
    }
  }
  for (const listener of listeners) listener();
}

export function subscribeKnown(listener: () => void): () => void {
  listeners.add(listener);
  // Changes made by another tab.
  const onStorage = (event: StorageEvent): void => {
    if (event.key !== null && !event.key.startsWith(ANY_VERSION)) return;
    memory.clear();
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Takes over what is newer than what is known. */
export function rememberPage(userId: string, data: TodayData): void {
  const known = readKnown(userId);
  const at = data.renderedAt;
  const isNewer = (part: { at: number } | null | undefined): boolean => !part || at > part.at;

  const newDays = Object.entries(data.days).filter(([day]) => isNewer(known?.days[day]));
  const hasNewFoods = isNewer(known?.foods);
  const hasNewPage = data.day === data.today && isNewer(known?.page);
  if (newDays.length === 0 && !hasNewFoods && !hasNewPage) return;

  const { today, usage, targets, templates } = data;
  const oldest = addDays(today, -KNOWN_DAYS);
  const days = Object.fromEntries(
    Object.entries({
      ...known?.days,
      ...Object.fromEntries(newDays.map(([day, portions]) => [day, { at, portions }])),
    }).filter(([day]) => day >= oldest),
  );
  write(userId, {
    foods: known && !hasNewFoods ? known.foods : { at, list: data.foods },
    page: hasNewPage ? { at, today, usage, targets, templates } : (known?.page ?? null),
    days,
  });
}

/** The server has saved this change, but the page with it may never arrive. */
export function rememberSaved(userId: string, { day, foodId, portions }: SaveFoodDayInput): void {
  const known = readKnown(userId);
  const saved = known?.days[day];
  if (!known || !saved) return;
  write(userId, {
    ...known,
    days: {
      ...known.days,
      [day]: { ...saved, portions: { ...saved.portions, [foodId]: portions } },
    },
  });
}

/** The data to show: each part from the page or from what is known, whichever is newer. */
export function newestOf(data: TodayData, known: Known | null): TodayData {
  if (!known) return data;
  const isNewer = (part: { at: number }): boolean => part.at >= data.renderedAt;
  const isHome = data.day === data.today;
  const page = isHome && known.page && isNewer(known.page) ? known.page : null;
  const days = Object.entries(known.days).filter(
    ([day, entry]) => isNewer(entry) && (isHome || day in data.days),
  );
  return {
    ...data,
    ...(page && {
      day: page.today,
      today: page.today,
      usage: page.usage,
      targets: page.targets,
      templates: page.templates,
    }),
    foods: isNewer(known.foods) ? known.foods.list : data.foods,
    days: {
      ...data.days,
      ...Object.fromEntries(days.map(([day, { portions }]) => [day, portions])),
    },
  };
}

/** Nobody is signed in: this is what the user ate. */
export function forgetKnown(): void {
  memory.clear();
  try {
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith(ANY_VERSION)) localStorage.removeItem(key);
    }
  } catch {
    // Storage is not available: nothing is kept.
  }
}
