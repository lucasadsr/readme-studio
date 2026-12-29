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
  ocean: {
    label: "Ocean",
    bg: "#080b12", panel: "#0e131d", bar: "#161d2a", border: "#253044",
    text: "#f0f6ff", soft: "#c0cad9", muted: "#8593a8", faint: "#3b4a61",
    accent: "#3b82f6",
    tones: ["#60a5fa", "#2dd4bf", "#f472b6", "#fbbf24", "#a78bfa"],
    levels: ["#161d2a", "#1e3a75", "#1d56c4", "#3b82f6", "#93c5fd"],
  },
  crimson: {
    label: "Crimson",
    bg: "#0f0a0a", panel: "#171011", bar: "#221819", border: "#362628",
    text: "#fef2f2", soft: "#d6c5c6", muted: "#a08b8d", faint: "#574245",
    accent: "#ef4444",
    tones: ["#f87171", "#fb923c", "#38bdf8", "#facc15", "#c084fc"],
    levels: ["#221819", "#5f1a1d", "#a32024", "#ef4444", "#fca5a5"],
  },
  amber: {
    label: "Amber",
    bg: "#0e0b07", panel: "#16120c", bar: "#211b12", border: "#352c1e",
    text: "#fffbeb", soft: "#d6ccba", muted: "#9f927c", faint: "#564a37",
    accent: "#f59e0b",
    tones: ["#fbbf24", "#fb7185", "#22d3ee", "#a3e635", "#c084fc"],
    levels: ["#211b12", "#5c3a0a", "#a1620b", "#f59e0b", "#fde08a"],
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
