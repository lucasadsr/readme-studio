export interface Theme {
  label: string;
  bg: string;
  panel: string;
  bar: string;
  border: string;
  text: string;
  soft: string;
  muted: string;
  faint: string;
  /** Strong accent used for prompts and markers. */
  accent: string;
  /** Five tones that blocks cycle through. The first one is the main tone. */
  tones: readonly [string, string, string, string, string];
  /** Heatmap colors, from no activity to the busiest days. */
  levels: readonly [string, string, string, string, string];
}

export const themes = {
  emerald: {
    label: "Emerald",
    bg: "#09090b", panel: "#101013", bar: "#18181b", border: "#27272a",
    text: "#f4f4f5", soft: "#c4c4cc", muted: "#8b8b96", faint: "#3f3f46",
    accent: "#10b981",
    tones: ["#34d399", "#22d3ee", "#fb7185", "#fbbf24", "#a78bfa"],
    levels: ["#18181b", "#064e3b", "#047857", "#10b981", "#6ee7b7"],
  },
  violet: {
    label: "Violet",
    bg: "#0b0a12", panel: "#12111c", bar: "#1b1929", border: "#2c2940",
    text: "#f5f3ff", soft: "#c9c5db", muted: "#918ca8", faint: "#443f5c",
    accent: "#8b5cf6",
    tones: ["#a78bfa", "#f472b6", "#38bdf8", "#facc15", "#4ade80"],
    levels: ["#1b1929", "#3b2a78", "#5b3fc0", "#8b5cf6", "#c4b5fd"],
  },
  light: {
    label: "Light",
    bg: "#ffffff", panel: "#fafafa", bar: "#f0f0f2", border: "#d9d9df",
    text: "#18181b", soft: "#3f3f46", muted: "#64646f", faint: "#c4c4cc",
    accent: "#047857",
    tones: ["#047857", "#0e7490", "#be123c", "#a14b06", "#6d28d9"],
    levels: ["#e6e6ea", "#a7f3d0", "#6ee7b7", "#10b981", "#047857"],
  },
} as const satisfies Record<string, Theme>;

export type ThemeName = keyof typeof themes;
export const themeNames = Object.keys(themes) as [ThemeName, ...ThemeName[]];
