/**
 * Text measurement without a DOM, so the browser preview and the GitHub Action
 * lay out cards the same way.
 *
 * An SVG shown through <img> cannot load web fonts, so the real font depends on
 * the reader's system. Widths are deliberately a little generous: spare room is
 * fine, overflowing a card is not.
 */
export const SANS = "Inter,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif";
export const MONO = "'JetBrains Mono','Cascadia Code',Consolas,'SF Mono',Menlo,monospace";

export interface TextStyle {
  size: number;
  font?: string;
  weight?: number;
  track?: number;
}

// Arial advance widths in 1/1000 em, grouped by width.
const SANS_WIDTHS: Record<string, number> = {};
for (const [width, chars] of [
  [191, "'"], [222, "ijl"], [278, " !,./:;\\[]ftI|"], [333, "()-`r"], [355, '"'], [389, "*"],
  [500, "cksvxyzJ"], [556, "#$0123456789?_abdeghnopquL"], [584, "+<=>~"], [611, "FTZ"],
  [667, "&ABEKPSVXY"], [722, "wCDHNRU"], [778, "GOQ"], [833, "mM"], [889, "%"], [944, "W"], [1015, "@"],
] as const) {
  for (const ch of chars) SANS_WIDTHS[ch] = width;
}

const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });
export const graphemes = (s: string) => Array.from(segmenter.segment(s), (g) => g.segment);

// Fixed ranges on purpose. Classes like \p{Extended_Pictographic} depend on the Unicode version of
// each browser and Node, and the preview would not match what the Action draws.
const EMOJI = /[\u{1f000}-\u{1faff}]|\ufe0f/u;
const SYMBOL = /[\u2190-\u2bff]/;
const WIDE = /[\u1100-\u115f\u2e80-\ua4cf\uac00-\ud7a3\uf900-\ufaff\ufe30-\ufe6f\uff00-\uff60\uffe0-\uffe6]/;

function advance(g: string, mono: boolean): number {
  if (EMOJI.test(g)) return 1.4;
  if (WIDE.test(g) || SYMBOL.test(g)) return 1.05;
  if (mono) return 0.605;
  const base = g.normalize("NFD")[0] ?? g;
  return (SANS_WIDTHS[base] ?? 700) / 1000;
}

export function measure(s: string, { size, font = SANS, weight = 400, track = 0 }: TextStyle): number {
  const mono = font === MONO;
  const scale = mono ? 1 : weight >= 700 ? 1.14 : weight >= 600 ? 1.11 : 1.07;
  return graphemes(s).reduce((sum, g) => sum + advance(g, mono) * scale * size + track, 0);
}

export function truncate(s: string, maxWidth: number, style: TextStyle): string {
  if (measure(s, style) <= maxWidth) return s;
  const parts = graphemes(s);
  while (parts.length && measure(`${parts.join("").trimEnd()}…`, style) > maxWidth) parts.pop();
  return `${parts.join("").trimEnd()}…`;
}

/** Splits a single word that is wider than the line, such as a long URL. */
function breakWord(word: string, maxWidth: number, style: TextStyle): string[] {
  const out: string[] = [];
  let cur = "";
  for (const g of graphemes(word)) {
    if (cur && measure(cur + g, style) > maxWidth) {
      out.push(cur);
      cur = g;
    } else cur += g;
  }
  return cur ? [...out, cur] : out;
}

export function wrap(s: string, maxWidth: number, style: TextStyle, maxLines = Infinity): string[] {
  const lines: string[] = [];
  let cur = "";
  for (const word of s.split(/\s+/).filter(Boolean)) {
    const next = cur ? `${cur} ${word}` : word;
    if (measure(next, style) <= maxWidth) {
      cur = next;
      continue;
    }
    if (cur) lines.push(cur);
    const pieces = breakWord(word, maxWidth, style);
    cur = pieces.pop() ?? "";
    lines.push(...pieces);
  }
  if (cur) lines.push(cur);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  // The extra text forces truncate() to add the ellipsis
  kept[maxLines - 1] = truncate(`${kept[maxLines - 1]} ${lines[maxLines]}`, maxWidth, style);
  if (!kept[maxLines - 1]!.endsWith("…")) kept[maxLines - 1] += "…";
  return kept;
}

/** Largest font size, down to `min`, at which the text fits. */
export function fitSize(s: string, maxWidth: number, style: TextStyle, min: number): number {
  let size = style.size;
  while (size > min && measure(s, { ...style, size }) > maxWidth) size -= 1;
  return size;
}
