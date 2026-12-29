import "server-only";

/** The API returns at most 1000 rows (`max_rows`). */
const PAGE_SIZE = 1000;

/** Reads page after page. The query needs an order that never changes between pages. */
export async function readAll<T>(
  readPage: (from: number, to: number) => Promise<T[]>,
): Promise<T[]> {
  const all: T[] = [];
  for (;;) {
    const page = await readPage(all.length, all.length + PAGE_SIZE - 1);
    all.push(...page);
    if (page.length < PAGE_SIZE) return all;
  }
}
