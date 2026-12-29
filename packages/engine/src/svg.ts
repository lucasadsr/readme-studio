/**
 * SVG building blocks shared by every card.
 *
 * Animation rule: base attributes always hold the FINAL state, so a viewer that
 * does not run animations shows the full card instead of an empty one.
 */
import { measure, MONO, SANS } from "./text";
import type { Theme } from "./theme";

// Characters that are not allowed in XML 1.0, plus lone surrogates: one of them breaks the whole image
const INVALID_XML =
  /[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g;

export function esc(s: string | number): string {
  return String(s)
    .replace(INVALID_XML, "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** Rounds coordinates so files stay small and output stays stable. */
export const r1 = (n: number) => String(Math.round(n * 10) / 10);

export function svg(w: number, h: number, body: string, title: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${r1(w)} ${r1(h)}" width="${r1(w)}" height="${r1(h)}" role="img">` +
    `<title>${esc(title)}</title>\n${body}\n</svg>\n`
  );
}

export interface TextOptions {
  size?: number;
  fill?: string;
  font?: string;
  weight?: number;
  anchor?: "start" | "middle" | "end";
  track?: number;
}

export function text(
  x: number, y: number, s: string | number,
  { size = 14, fill = "#000", font = SANS, weight = 400, anchor = "start", track = 0 }: TextOptions,
): string {
  const spacing = track ? ` letter-spacing="${track}"` : "";
  return (
    `<text x="${r1(x)}" y="${r1(y)}" font-family="${font}" font-size="${size}" font-weight="${weight}" ` +
    `fill="${fill}" text-anchor="${anchor}"${spacing}>${esc(s)}</text>`
  );
}

export function panel(theme: Theme, w: number, h: number, x = 0, y = 0): string {
  return (
    `<rect x="${r1(x + 0.5)}" y="${r1(y + 0.5)}" width="${r1(w - 1)}" height="${r1(h - 1)}" rx="12" ` +
    `fill="${theme.panel}" stroke="${theme.border}"/>`
  );
}

/** Fades and slides in. Without animation the content is already visible. */
export function appear(body: string, delay: number, dur = 0.45, rise = 8): string {
  const total = delay + dur;
  const k = (delay / total).toFixed(3);
  const t = total.toFixed(2);
  return (
    `<g><animate attributeName="opacity" values="0;0;1" keyTimes="0;${k};1" dur="${t}s"/>` +
    `<animateTransform attributeName="transform" type="translate" values="0 ${rise};0 ${rise};0 0" ` +
    `keyTimes="0;${k};1" dur="${t}s"/>${body}</g>`
  );
}

export function pulse(cx: number, cy: number, r: number, color: string): string {
  return (
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${color}" opacity="0">` +
    `<animate attributeName="r" values="${r};${r1(r * 2.6)}" dur="2s" repeatCount="indefinite"/>` +
    `<animate attributeName="opacity" values=".8;0" dur="2s" repeatCount="indefinite"/></circle>`
  );
}

const CHIP_H = 24;
const CHIP_GAP = 7;

/** Tags that flow to new rows. Those past `maxRows` are left out. */
export function chips(
  x: number, y: number, labels: readonly string[], color: string, maxWidth: number, maxRows = Infinity,
): { body: string; height: number } {
  const style = { size: 11, font: MONO, weight: 600 };
  let cx = x;
  let row = 0;
  let body = "";
  for (const label of labels.filter((l) => l.trim())) {
    const w = Math.ceil(measure(label, style)) + 20;
    if (w > maxWidth) continue;
    if (cx + w > x + maxWidth) {
      if (row + 1 >= maxRows) break;
      row += 1;
      cx = x;
    }
    const cy = y + row * (CHIP_H + CHIP_GAP);
    body +=
      `<rect x="${r1(cx)}" y="${r1(cy)}" width="${w}" height="${CHIP_H}" rx="6" fill="${color}" fill-opacity=".1" ` +
      `stroke="${color}" stroke-opacity=".4"/>` +
      text(cx + w / 2, cy + 16, label, { ...style, fill: color, anchor: "middle" });
    cx += w + CHIP_GAP;
  }
  return { body, height: body ? (row + 1) * CHIP_H + row * CHIP_GAP : 0 };
}

/** The card without movement. It works because base attributes hold the final state. */
export const stillFrame = (source: string) => source.replace(/<animate(Transform)?\b[^>]*\/>/g, "");

/** Darkens a hex color. */
export function shade(color: string, factor: number): string {
  return `#${[1, 3, 5].map((i) => Math.floor(parseInt(color.slice(i, i + 2), 16) * factor).toString(16).padStart(2, "0")).join("")}`;
}
