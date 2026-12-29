/** Lower case without diacritics, so that "uc ga" finds "Ức gà". */
export function foldText(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/gi, "d").toLowerCase().trim();
}

/** Foods whose name has every word of the query; names that start with it come first. */
export function searchFoods<T extends { name: string }>(foods: readonly T[], query: string): T[] {
  const folded = foldText(query);
  if (folded === "") return [...foods];
  const words = folded.split(/\s+/);
  return foods
    .map((food) => ({ food, name: foldText(food.name) }))
    .filter(({ name }) => words.every((word) => name.includes(word)))
    .toSorted((a, b) => Number(b.name.startsWith(folded)) - Number(a.name.startsWith(folded)))
    .map(({ food }) => food);
}
