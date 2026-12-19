import { expect, test } from "bun:test";
import { BANNER_PALETTES, BANNER_SCENES, SPORTS } from "@runify/validation";
import { bannerDefaults, drawBanner } from "./drawing";
import { PALETTES } from "./palettes";

const WIDE = { width: 320, height: 180, text: true };
const SLIM = { width: 320, height: 110, text: true };
const NAMES = [
  "Run",
  "Lintang Kota Run",
  "Fajar Danau 10K",
  "Marathon Internasional Pemandangan Alam Pegunungan Borobudur",
  "Ultra".repeat(32),
  `${"Lintas Alam Nusantara ".repeat(7)}2027`,
  "東京レインボーマラソン大会",
];

test("the same name gives the same drawing, another variant gives another one", () => {
  const draw = (variant: number) =>
    drawBanner("Lintang Kota Run", "running", { ...bannerDefaults("x", "running"), variant }, WIDE);
  expect(draw(1)).toEqual(draw(1));
  expect(draw(1)).not.toEqual(draw(2));
  expect(PALETTES).toHaveLength(BANNER_PALETTES);
});

test("the automatic choice saved as a banner draws the same as no banner", () => {
  for (const sport of SPORTS)
    for (const name of NAMES)
      expect(drawBanner(name, sport, bannerDefaults(name, sport), WIDE)).toEqual(
        drawBanner(name, sport, null, WIDE),
      );
});

test("any title fits, stays readable and never touches the sun", () => {
  for (const size of [WIDE, SLIM])
    for (const name of NAMES)
      for (const scene of BANNER_SCENES)
        for (let variant = 0; variant < 20; variant++) {
          const banner = { variant, scene, palette: null, showName: true };
          const { title, shapes } = drawBanner(name, "running", banner, size);
          if (!title) throw new Error("no title");
          expect(title.lines.join("").replaceAll(" ", "")).toBe(name.trim().replaceAll(" ", ""));
          expect(title.fontSize).toBeGreaterThanOrEqual(11.5);
          expect(title.x + title.width).toBeLessThanOrEqual(size.width * 0.96);
          expect(title.y + title.height).toBeLessThanOrEqual(size.height * 0.8);
          const sun = shapes.find((shape) => shape.kind === "circle");
          if (!sun) throw new Error("no sun");
          const dx = Math.max(0, sun.cx - title.x - title.width);
          const dy = Math.max(0, sun.cy - title.y - title.height);
          expect(Math.hypot(dx, dy)).toBeGreaterThan(sun.r);
        }
});
