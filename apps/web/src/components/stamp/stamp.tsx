import { useId } from "react";
import { measure } from "@/components/race-banner";
import { formatDay, formatFinishTime } from "@/lib/format";
import classes from "./stamp.module.css";

export interface StampProps {
  title: string;
  /** Seconds. */
  finishTime: number;
  /** As the runner knows it: "21.1 km". */
  distance: string;
  /** YYYY-MM-DD */
  date: string;
  /** Plays the landing once. Set it only right after the time was saved. */
  land?: boolean;
}

/** Room for the title on the upper arc and for the distance under the time, in drawing units. */
const ARC = 262;
const LINE = 112;
const SMALLEST = 12.5;

/** Cuts at a word, so what is left stays readable. The label has the full text. */
function shorten(text: string, room: number) {
  const fits = (part: string) => measure(part) * SMALLEST <= room;
  if (fits(text)) return text;
  const words = text.split(" ");
  while (words.length > 1 && !fits(`${words.join(" ")}…`)) words.pop();
  let part = words.join(" ").replace(/[,.;:]$/, "");
  while (!fits(`${part}…`)) part = part.slice(0, -1);
  return `${part}…`;
}
const fit = (text: string, room: number, largest: number) =>
  Math.min(largest, room / measure(text)).toFixed(1);

export function Stamp({ title, finishTime, distance, date, land }: StampProps) {
  const id = useId();
  const time = formatFinishTime(finishTime);
  const day = formatDay(date);
  const name = shorten(title.trim(), ARC);
  const length = shorten(distance, LINE);
  const seed = [...title].reduce((sum, c) => sum + (c.codePointAt(0) as number), 0) % 97;
  return (
    <svg
      viewBox="0 0 240 240"
      role="img"
      aria-label={`Finished ${title} in ${time}, ${distance}, ${day}`}
      className={classes.stamp}
      data-land={land || undefined}
    >
      <defs>
        {/* Ink that did not reach the paper everywhere. */}
        <filter id={`${id}ink`} x="0" y="0" width="1" height="1">
          <feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="2" seed={seed} />
          <feColorMatrix values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -7 5.5" />
          <feComposite in="SourceGraphic" operator="in" />
        </filter>
        <path id={`${id}top`} d="M32 120a88 88 0 01176 0" />
        <path id={`${id}bottom`} d="M19 120a101 101 0 00202 0" />
      </defs>
      <g transform={`rotate(${seed % 2 ? -11 : 9} 120 120)`} filter={`url(#${id}ink)`}>
        <g fill="none" stroke="currentColor">
          <circle cx="120" cy="120" r="114" strokeWidth="7" />
          <circle cx="120" cy="120" r="76" strokeWidth="3" />
        </g>
        <g fill="currentColor" className={classes.lettering} aria-hidden>
          <text fontSize={fit(name, ARC, 21)}>
            <textPath href={`#${id}top`} startOffset="50%">
              {name}
            </textPath>
          </text>
          <text fontSize="18">
            <textPath href={`#${id}bottom`} startOffset="50%">
              {day}
            </textPath>
          </text>
          <text x="120" y="98" fontSize="18">
            Finished
          </text>
          <text x="120" y="136" fontSize={fit(time, 140, 39)}>
            {time}
          </text>
          <text x="120" y="162" fontSize={fit(length, LINE, 18)}>
            {length}
          </text>
        </g>
      </g>
    </svg>
  );
}
