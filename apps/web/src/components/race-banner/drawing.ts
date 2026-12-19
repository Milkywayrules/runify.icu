import { BANNER_PALETTES, type BANNER_SCENES, type Banner, type Sport } from "@runify/validation";
import { PALETTES, type Palette } from "./palettes";
import { layoutTitle, type TitleBox } from "./title";

type Scene = (typeof BANNER_SCENES)[number];

const SCENES_OF: Record<Sport, Scene[]> = {
  running: ["road", "city", "track"],
  trail_running: ["hills"],
  triathlon: ["coast"],
  duathlon: ["road", "hills"],
  aquathlon: ["coast"],
  cycling: ["road", "hills"],
  swimming: ["coast"],
};

const clean = (name: string) => name.trim().replace(/\s+/g, " ");

/** The same name and variant give the same numbers, on the server and in the browser. */
function numbers(name: string, variant: number) {
  let x = 2166136261;
  for (const c of `${clean(name)}|${variant}`)
    x = Math.imul(x ^ (c.codePointAt(0) as number), 16777619);
  x = x >>> 0 || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
}

function choose(name: string, sport: Sport, banner: Banner | null) {
  const next = numbers(name, banner?.variant ?? 0);
  const palette = Math.floor(next() * BANNER_PALETTES);
  const scenes = SCENES_OF[sport];
  const scene = scenes[Math.floor(next() * scenes.length)] as Scene;
  return { next, palette: banner?.palette ?? palette, scene: banner?.scene ?? scene };
}

/** What a race gets when nobody chose anything: the same drawing as `banner: null`. */
export function bannerDefaults(name: string, sport: Sport) {
  const { palette, scene } = choose(name, sport, null);
  return { variant: 0, scene, palette, showName: true } satisfies Banner;
}

export type Shape =
  | { kind: "circle"; cx: number; cy: number; r: number; fill: string; opacity: number }
  | { kind: "path"; d: string; fill?: string; stroke?: string; strokeWidth?: number; dash?: string }
  | {
      kind: "ellipse";
      cx: number;
      cy: number;
      rx: number;
      ry: number;
      fill: string;
      stroke: string;
      strokeWidth: number;
    };

export interface Drawing {
  palette: Palette;
  shapes: Shape[];
  title: TitleBox | null;
}

const f = (v: number) => v.toFixed(1);

/** A place in the sky that keeps clear of the lettering. */
function placeSun(title: TitleBox | null, x: number, width: number, height: number) {
  const r = height * 0.15;
  if (!title) return { cx: x, cy: height * 0.3, r };
  const right = title.x + title.width;
  const bottom = title.y + title.height;
  const gap = height * 0.05;
  const clear = (cx: number, cy: number) =>
    Math.hypot(Math.max(0, cx - right), Math.max(0, cy - bottom)) >= r + gap;
  for (const cy of [0.5, 0.57, 0.64])
    for (const cx of [x, width * 0.88])
      if (clear(cx, height * cy)) return { cx, cy: height * cy, r };
  return { cx: x, cy: bottom + gap + r, r };
}

export function drawBanner(
  name: string,
  sport: Sport,
  banner: Banner | null,
  { width: W, height: H, text }: { width: number; height: number; text: boolean },
): Drawing {
  const { next, palette: index, scene } = choose(name, sport, banner);
  const palette = PALETTES[index] as Palette;
  const { sky, far, mid, near, night } = palette;
  const title = text ? layoutTitle(clean(name), W, H) : null;
  // The land starts under the lettering, however long the name is.
  const base = title ? Math.min(0.76, Math.max(0.56, (title.y + title.height) / H + 0.06)) : 0.34;
  const front = night ? far : near;
  const road = night ? sky : near;
  const line = night ? near : sky;

  const shapes: Shape[] = [
    {
      kind: "circle",
      ...placeSun(title, W * (0.68 + next() * 0.2), W, H),
      fill: night ? near : far,
      opacity: night ? 1 : 0.75,
    },
  ];
  const land = (d: string, fill: string) => shapes.push({ kind: "path", d: `${d}V${H}H0z`, fill });

  const ridge = (y: number, rise: number, fill: string) => {
    let d = `M0 ${H}V${f(H * y)}`;
    for (let i = 0; i < 4; i++)
      d += `Q${f((W * (i + 0.5)) / 4)} ${f(H * (y - rise * (0.4 + next())))} ${f((W * (i + 1)) / 4)} ${f(H * (y + (next() - 0.5) * rise * 0.5))}`;
    land(d, fill);
  };
  const peaks = (y: number, rise: number, fill: string, count: number) => {
    let d = `M0 ${H}V${f(H * (y + rise * 0.5))}`;
    for (let i = 0; i < count; i++)
      d += `L${f((W * (i + 0.3 + next() * 0.4)) / count)} ${f(H * (y - rise * (0.3 + next() * 0.7)))}L${f((W * (i + 1)) / count)} ${f(H * (y + rise * (0.3 + next() * 0.4)))}`;
    land(d, fill);
  };
  const waves = (y: number, fill: string) => {
    const step = W / 6;
    let d = `M${f(-next() * step)} ${f(H * y)}`;
    for (let i = 0; i < 9; i++)
      d += `q${f(step / 2)} ${f(i % 2 ? H * 0.07 : -H * 0.07)} ${f(step)} 0`;
    land(d, fill);
  };
  const houses = (y: number, fill: string, count: number) => {
    const step = W / count;
    let d = "";
    for (let i = 0; i < count; i++) {
      const top = f(H * (y - 0.02 + next() * 0.16));
      d += `M${f(i * step)} ${H}V${top}h${f(step * (0.72 + next() * 0.3))}V${H}z`;
    }
    shapes.push({ kind: "path", d, fill });
  };

  if (scene === "hills") {
    peaks(base + 0.12, 0.2, far, 3);
    peaks(base + 0.22, 0.16, mid, 4);
    ridge(0.92, 0.1, front);
  } else if (scene === "coast") {
    waves(base + 0.14, far);
    waves(base + 0.25, mid);
    waves(0.91, front);
  } else if (scene === "city") {
    houses(base + 0.1, far, 9);
    houses(base + 0.2, mid, 7);
    shapes.push(
      { kind: "path", d: `M0 ${f(H * 0.87)}H${W}V${H}H0z`, fill: road },
      {
        kind: "path",
        d: `M0 ${f(H * 0.935)}H${W}`,
        stroke: line,
        strokeWidth: H * 0.018,
        dash: `${f(H * 0.09)} ${f(H * 0.07)}`,
      },
    );
  } else if (scene === "track") {
    const cx = W * (0.74 + next() * 0.2);
    const cy = H * (title ? 1.16 + (base - 0.56) : 1.16);
    [0.62, 0.5, 0.38, 0.26].forEach((size, i) => {
      shapes.push({
        kind: "ellipse",
        cx,
        cy,
        rx: W * (size + 0.12),
        ry: H * size * (title ? 1 : 1.35),
        fill: i % 2 ? mid : far,
        stroke: sky,
        strokeWidth: H * 0.014,
      });
    });
  } else {
    const flip = next() > 0.5;
    const x = (v: number) => f(flip ? W - v * W : v * W);
    const bend = (v: number) => f(H * Math.max(v, base + 0.26));
    const top = f(H * (base + 0.25));
    ridge(base + 0.17, 0.12, far);
    ridge(base + 0.27, 0.06, mid);
    shapes.push(
      {
        kind: "path",
        d: `M${x(0.71)} ${top}C${x(0.5)} ${bend(0.86)} ${x(0.72)} ${bend(0.86)} ${x(0.28)} ${H}H${x(0.78)}C${x(0.93)} ${bend(0.86)} ${x(0.6)} ${bend(0.87)} ${x(0.735)} ${top}z`,
        fill: road,
      },
      {
        kind: "path",
        d: `M${x(0.722)} ${top}C${x(0.555)} ${bend(0.865)} ${x(0.83)} ${bend(0.86)} ${x(0.53)} ${H}`,
        stroke: line,
        strokeWidth: H * 0.013,
        dash: `${f(H * 0.05)} ${f(H * 0.04)}`,
      },
    );
  }
  return { palette, shapes, title };
}
