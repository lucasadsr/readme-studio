import type { Config } from "../config";
import type { GitHubData } from "../github";
import type { Theme } from "../theme";

export const WIDE_W = 1200;
export const CARD_W = 880;
export const HALF_W = 430;

export interface Context {
  theme: Theme;
  prompt: Config["prompt"];
  data: GitHubData;
}

/** One generated file and how the README shows it. Block ids have no dots, so "id.1.svg" is always unique. */
export interface Image {
  file: string;
  svg: string;
  alt: string;
  /** Without a width the image keeps its natural size. */
  width?: number | string;
  href?: string;
}

/** Joins pieces into sentences for alt text, without doubling the final period. */
export const sentences = (...parts: string[]) =>
  parts.map((p) => p.trim()).filter(Boolean).map((p) => (/[.!?…]$/.test(p) ? p : `${p}.`)).join(" ");

/** Picks the chosen tone (1 to 5), or cycles through the theme by position. */
export function toneAt(theme: Theme, tone: number | undefined, index: number): string {
  return theme.tones[tone ? tone - 1 : index % theme.tones.length]!;
}
