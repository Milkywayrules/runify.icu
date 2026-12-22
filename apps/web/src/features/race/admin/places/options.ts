import type { Province } from "./indonesia";

export interface City {
  /** What a race stores and runners read. */
  name: string;
  kind: "Kota" | "Kabupaten";
  province: string;
}

/**
 * Plain names, as people say them. Only where a city and a regency in one province share a name
 * do both carry the word: "Kota Bandung" and "Kabupaten Bandung".
 */
export function citiesOf({ name: province, cities, regencies }: Province): City[] {
  const list = (kind: City["kind"], names: string[], others: string[]) =>
    names.map((name) => ({
      name: others.includes(name) ? `${kind} ${name}` : name,
      kind,
      province,
    }));
  return [...list("Kota", cities, regencies), ...list("Kabupaten", regencies, cities)].sort(
    (a, b) => a.name.localeCompare(b.name),
  );
}
