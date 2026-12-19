import type { Banner, Sport } from "@runify/validation";
import { memo } from "react";
import { drawBanner, type Shape } from "./drawing";
import classes from "./race-banner.module.css";
import { LINE_HEIGHT } from "./title";

/** Drawing units. `tall` and `hero` are the faded ground under a stamp. */
const SIZES = {
  wide: { width: 320, height: 180 },
  slim: { width: 320, height: 110 },
  tall: { width: 320, height: 190 },
  hero: { width: 320, height: 236 },
  square: { width: 120, height: 120 },
};

export interface RaceBannerProps {
  name: string;
  sport: Sport;
  /** Null draws it from the name alone. */
  banner: Banner | null;
  size: keyof typeof SIZES;
  /** Shown in place of the drawing. */
  picture?: string | null;
  faded?: boolean;
  /** Square corners, for a banner that runs to the edges of the screen. */
  edge?: boolean;
  hideName?: boolean;
  /** Set when the race name stands next to it, so it is not read out twice. */
  decorative?: boolean;
  className?: string;
}

export const RaceBanner = memo(function RaceBanner(props: RaceBannerProps) {
  const { name, sport, banner, size, picture, faded, edge, hideName, decorative } = props;
  const { width, height } = SIZES[size];
  const className = [classes.banner, props.className].filter(Boolean).join(" ");

  if (picture)
    return (
      // biome-ignore lint/performance/noImgElement: pictures come from our own server, already sized
      <img
        src={picture}
        alt={decorative ? "" : name}
        loading="lazy"
        decoding="async"
        className={className}
        data-faded={faded || undefined}
        data-edge={edge || undefined}
        style={{ aspectRatio: `${width} / ${height}` }}
      />
    );

  const text = size !== "square" && !hideName && (banner?.showName ?? true);
  const { palette, shapes, title } = drawBanner(name, sport, banner, { width, height, text });
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      data-faded={faded || undefined}
      data-edge={edge || undefined}
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative}
    >
      <rect width={width} height={height} fill={palette.sky} />
      {shapes.map((shape, index) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: a fixed drawing, never reordered
        <Draw key={index} shape={shape} />
      ))}
      {title && (
        <text
          className={classes.title}
          fill={palette.ink}
          fontSize={title.fontSize.toFixed(1)}
          aria-hidden
        >
          {title.lines.map((line, i) => (
            <tspan
              // biome-ignore lint/suspicious/noArrayIndexKey: lines have no other identity
              key={i}
              x={title.x}
              y={(title.y + title.fontSize * (0.82 + i * LINE_HEIGHT)).toFixed(1)}
            >
              {line}
            </tspan>
          ))}
        </text>
      )}
    </svg>
  );
});

function Draw({ shape }: { shape: Shape }) {
  if (shape.kind === "circle") {
    const { cx, cy, r, fill, opacity } = shape;
    return (
      <circle
        cx={cx.toFixed(1)}
        cy={cy.toFixed(1)}
        r={r.toFixed(1)}
        fill={fill}
        opacity={opacity}
      />
    );
  }
  if (shape.kind === "ellipse") {
    const { cx, cy, rx, ry, fill, stroke, strokeWidth } = shape;
    return (
      <ellipse
        cx={cx.toFixed(1)}
        cy={cy.toFixed(1)}
        rx={rx.toFixed(1)}
        ry={ry.toFixed(1)}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth.toFixed(1)}
      />
    );
  }
  return (
    <path
      d={shape.d}
      fill={shape.fill ?? "none"}
      stroke={shape.stroke}
      strokeWidth={shape.strokeWidth?.toFixed(1)}
      strokeDasharray={shape.dash}
    />
  );
}
