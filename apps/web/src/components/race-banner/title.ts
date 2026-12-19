/** Advance widths of Outfit 800, in hundredths of the font size. */
const WIDTHS: [number, string][] = [
  [20, " "],
  [30, "'!(),.:;Iijl|"],
  [40, "[]`{}/1\\t"],
  [45, '"-^frs'],
  [50, "*?_cz"],
  [55, "+3578<=>JLekuvxy~"],
  [60, "$2469FSZabdghnopq"],
  [65, "#0BEPRT"],
  [70, "%&CKUVXY"],
  [75, "@ADHN"],
  [80, "GOQw"],
  [90, "Mm"],
  [100, "W"],
];
const widthOf = new Map(WIDTHS.flatMap(([w, chars]) => [...chars].map((c) => [c, w / 100])));
/** Width of a line in Outfit 800, in font sizes. Estimated, so the server can lay out lettering too. */
export const measure = (text: string) => {
  // An accent does not make a letter wider. Scripts Outfit does not have count as full width.
  let width = 0;
  for (const c of text.normalize("NFD").replace(/\p{M}/gu, "")) width += widthOf.get(c) ?? 1;
  return width;
};

function wrap(words: string[], limit: number) {
  const lines: string[] = [];
  for (const word of words) {
    const last = lines.at(-1);
    if (last !== undefined && measure(`${last} ${word}`) <= limit)
      lines[lines.length - 1] = `${last} ${word}`;
    else if (measure(word) <= limit) lines.push(word);
    else {
      // One word longer than a whole line: break it where it must.
      let part = "";
      for (const c of word) {
        if (part && measure(part + c) > limit) {
          lines.push(part);
          part = "";
        }
        part += c;
      }
      lines.push(part);
    }
  }
  return lines;
}

export const LINE_HEIGHT = 1.05;
/** In drawing units; a wide banner is 320 of them. */
const SMALLEST = 13;

export interface TitleBox {
  lines: string[];
  fontSize: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The largest lettering that fits; one more line only when it makes the letters clearly larger. */
export function layoutTitle(name: string, width: number, height: number): TitleBox {
  const words = name.split(" ");
  const total = measure(name);
  const room = width * 0.9;
  const fit = (maxHeight: number) => {
    let best = { lines: [name], fontSize: 0 };
    for (let count = 1; count <= 8; count++) {
      let limit = total / count;
      let lines = wrap(words, limit);
      while (lines.length > count) {
        limit *= 1.04;
        lines = wrap(words, limit);
      }
      const longest = Math.max(...lines.map(measure));
      const fontSize = Math.min(
        height * 0.2,
        room / longest,
        maxHeight / (lines.length * LINE_HEIGHT),
      );
      if (fontSize > best.fontSize * 1.12) best = { lines, fontSize };
    }
    return best;
  };
  let best = fit(height * 0.46);
  if (best.fontSize < SMALLEST) best = fit(height * 0.72);
  return {
    ...best,
    x: width * 0.05,
    y: height * 0.07,
    width: best.fontSize * Math.max(...best.lines.map(measure)),
    height: best.fontSize * LINE_HEIGHT * best.lines.length,
  };
}
