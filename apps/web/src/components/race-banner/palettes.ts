export interface Palette {
  sky: string;
  /** Scenery from far to near. */
  far: string;
  mid: string;
  near: string;
  ink: string;
  /** Dark skies get a bright sun, and the road takes the colour of the sky. */
  night?: boolean;
}

/** Order is part of the data: `banner.palette` on a race is an index into this list. */
export const PALETTES: Palette[] = [
  { sky: "#ffd9b8", far: "#f08a5d", mid: "#b83b5e", near: "#5b2447", ink: "#3d1630" },
  { sky: "#c3e5f6", far: "#5fa8d3", mid: "#2a6f97", near: "#123f5c", ink: "#0d2f45" },
  { sky: "#d7ead0", far: "#7fb685", mid: "#3c7a57", near: "#17402f", ink: "#123024" },
  { sky: "#1c2450", far: "#3c4a9a", mid: "#6a77d6", near: "#ffcf5c", ink: "#ffffff", night: true },
  { sky: "#ffd24a", far: "#f39237", mid: "#d63230", near: "#5c1a1b", ink: "#3f1010" },
  { sky: "#0c5f6b", far: "#14919b", mid: "#45c4b0", near: "#f4e285", ink: "#ffffff", night: true },
  { sky: "#f3d3e4", far: "#c874a8", mid: "#7d3c7a", near: "#3a1a47", ink: "#32123f" },
  { sky: "#2347c9", far: "#1a349c", mid: "#122570", near: "#f6c744", ink: "#ffffff", night: true },
];
