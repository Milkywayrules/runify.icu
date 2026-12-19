import { expect, test } from "bun:test";
import { PROVINCES } from "./indonesia";
import { citiesOf } from "./options";

const all = PROVINCES.flatMap(citiesOf);
const find = (name: string) => all.filter((city) => city.name === name);

test("38 provinces, 514 cities and regencies", () => {
  expect(PROVINCES).toHaveLength(38);
  expect(new Set(PROVINCES.map((p) => p.name)).size).toBe(38);
  expect(all).toHaveLength(514);
  expect(all.filter((city) => city.kind === "Kota")).toHaveLength(98);
});

test("no name twice inside a province", () => {
  for (const province of PROVINCES) {
    const names = citiesOf(province).map((city) => city.name.toLowerCase());
    expect(new Set(names).size).toBe(names.length);
  }
});

test("plain names, with the kind only where it is needed", () => {
  expect(find("Jakarta Selatan")).toMatchObject([{ province: "DKI Jakarta", kind: "Kota" }]);
  expect(find("Kota Bandung")).toMatchObject([{ province: "Jawa Barat" }]);
  expect(find("Kabupaten Bandung")).toMatchObject([{ province: "Jawa Barat" }]);
  expect(find("Bandung")).toEqual([]);
  expect(find("Sleman")).toMatchObject([{ province: "DI Yogyakarta", kind: "Kabupaten" }]);
});
