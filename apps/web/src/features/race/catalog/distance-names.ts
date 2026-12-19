const MAX = 4;

/** Marathon, Half Marathon, 10K and 3 more */
export function distanceNames(names: string[]) {
  if (names.length <= MAX) return names.join(", ");
  return `${names.slice(0, MAX - 1).join(", ")} and ${names.length - MAX + 1} more`;
}
