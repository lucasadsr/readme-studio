import type { BlockOf } from "../config";
import { LANGUAGE_REPOS } from "../github";
import { appear, panel, r1, shade, svg, text } from "../svg";
import { fitSize, MONO, SANS, truncate } from "../text";
import { CARD_W, type Context, type Image } from "./types";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const num = (n: number) => n.toLocaleString("en-US");

export function stats(block: BlockOf<"stats">, { theme, data }: Context): Image[] {
  const [W, H, tw] = [CARD_W, 150, 205];
  const [mint, cyan, rose, amber] = theme.tones;
  const tiles = [
    [num(data.contributions.total), "CONTRIBUTIONS", `since ${data.since}`, mint],
    [num(data.contributions.lastYear), "LAST 12 MONTHS", "contributions", cyan],
    [num(data.repos), "REPOSITORIES", data.includesPrivate ? "public and private" : "public", amber],
    [num(data.stars), "STARS", "on my repositories", rose],
  ] as const;
  const body = tiles.map(([value, label, sub, c], i) => {
    const x = i * (tw + 20);
    const style = { size: 44, font: SANS, weight: 800, track: -1 };
    return appear(
      panel(theme, tw, H, x) + `<rect x="${x + 20}" y="0" width="36" height="3" rx="1.5" fill="${c}"/>` +
      text(x + 20, 72, value, { ...style, size: fitSize(value, tw - 40, style, 24), fill: theme.text }) +
      text(x + 20, 104, label, { size: 11.5, fill: c, font: MONO, weight: 700, track: 1.5 }) +
      text(x + 20, 125, sub, { size: 12.5, fill: theme.muted, font: MONO }), 0.1 + i * 0.12);
  }).join("\n");
  const alt = `${tiles[0][0]} contributions since ${data.since}, ${tiles[1][0]} in the last 12 months, ` +
    `${tiles[2][0]} ${data.includesPrivate ? "" : "public "}repositories, ${tiles[3][0]} stars`;
  return [{ file: `${block.id}.svg`, svg: svg(W, H, body, alt), width: W, alt }];
}

export function languages(block: BlockOf<"languages">, { theme, data }: Context): Image[] {
  if (!data.languages.length) return [];
  const W = CARD_W;
  const barW = W - 48;
  const rows = data.languages.slice(0, block.limit).map((l) => ({
    ...l, color: /^#[0-9a-f]{6}$/i.test(l.color ?? "") ? l.color! : theme.muted,
  }));
  const rest = 100 - rows.reduce((sum, l) => sum + l.percent, 0);
  if (rest > 0.05) rows.push({ name: "Other", color: theme.faint, percent: rest });
  const scope = data.repos > LANGUAGE_REPOS ? `my top ${LANGUAGE_REPOS} repositories` : "my repositories";
  const H = 98 + 27 * (Math.ceil(rows.length / 4) - 1) + 25;
  const out = [
    panel(theme, W, H),
    text(24, 36, "LANGUAGES", { size: 11.5, fill: theme.tones[0], font: MONO, weight: 700, track: 2 }),
    text(W - 24, 36, `average across ${scope}`, { size: 11.5, fill: theme.muted, font: MONO, anchor: "end" }),
    `<clipPath id="b"><rect x="24" y="52" width="${barW}" height="12" rx="6">` +
    `<animate attributeName="width" values="0;${barW}" dur="1.2s" calcMode="spline" keyTimes="0;1" keySplines=".2 .7 .2 1"/></rect></clipPath>`,
  ];
  let x = 24;
  const bars = rows.map((l) => {
    const w = (barW * l.percent) / 100;
    const rect = `<rect x="${r1(x)}" y="52" width="${r1(w + 0.5)}" height="12" fill="${l.color}"/>`;
    x += w;
    return rect;
  });
  out.push(`<g clip-path="url(#b)">${bars.join("")}</g>`);
  rows.forEach((l, i) => {
    const cx = 24 + (i % 4) * 208;
    const cy = 98 + Math.floor(i / 4) * 27;
    out.push(
      `<circle cx="${cx + 5}" cy="${cy - 5}" r="5" fill="${l.color}"/>` +
      text(cx + 18, cy, truncate(l.name, 112, { size: 14, weight: 600 }), { size: 14, fill: theme.text, weight: 600 }) +
      text(cx + 180, cy, `${l.percent.toFixed(1)}%`, { size: 12.5, fill: theme.muted, font: MONO, anchor: "end" }));
  });
  const alt = `Languages: ${rows.map((l) => `${l.name} ${l.percent.toFixed(1)}%`).join(", ")}`;
  return [{ file: `${block.id}.svg`, svg: svg(W, H, out.join("\n"), alt), width: W, alt }];
}

/** 3D calendar. Height uses a square root so one unusual day does not flatten the rest. */
export function heatmap(block: BlockOf<"heatmap">, { theme, data }: Context): Image[] {
  const [W, H] = [CARD_W, 370];
  const { weeks } = data;
  if (!weeks.length) return [];
  const counts = weeks.flat().map((d) => d.count);
  const peak = Math.max(1, ...counts);
  const [mint, cyan, , amber] = theme.tones;

  const at = (w: number, day: number, z = 0): [number, number] =>
    [88 + w * 13.7 - day * 8, 168 + w * 2.1 + day * 7.2 - z];
  const poly = (...points: [number, number][]) => points.map(([x, y]) => `${r1(x)},${r1(y)}`).join(" ");
  const faces = (w: number, r: number, h: number, s = 0.8) => [
    poly(at(w, r, h), at(w + s, r, h), at(w + s, r + s, h), at(w, r + s, h)),
    poly(at(w, r + s), at(w + s, r + s), at(w + s, r + s, h), at(w, r + s, h)),
    poly(at(w + s, r), at(w + s, r + s), at(w + s, r + s, h), at(w + s, r, h)),
  ];

  let best = 0;
  let run = 0;
  for (const c of counts) {
    run = c ? run + 1 : 0;
    best = Math.max(best, run);
  }
  const active = counts.filter(Boolean).length;
  const out = [
    panel(theme, W, H),
    text(24, 36, "CONTRIBUTIONS IN THE LAST YEAR", { size: 11.5, fill: mint, font: MONO, weight: 700, track: 2 }),
    ...([
      [num(active), "active days", mint],
      [`${best} ${best === 1 ? "day" : "days"}`, "longest streak", cyan],
      [(data.contributions.lastYear / Math.max(active, 1)).toFixed(1), "average per active day", amber],
    ] as const).map(([value, label, c], i) => {
      const x = 24 + i * 145;
      return `<rect x="${x}" y="54" width="18" height="3" rx="1.5" fill="${c}"/>` +
        text(x, 82, value, { size: 20, fill: theme.text, weight: 800 }) +
        text(x, 100, label, { size: 11, fill: theme.muted, font: MONO });
    }),
    text(738, 36, "less", { size: 11, fill: theme.muted, font: MONO, anchor: "end" }) +
    text(826, 36, "more", { size: 11, fill: theme.muted, font: MONO }) +
    theme.levels.map((c, i) => `<rect x="${746 + i * 15}" y="26" width="11" height="11" rx="2" fill="${c}"/>`).join(""),
    `<polygon points="${poly(at(-0.4, -0.4), at(weeks.length + 0.2, -0.4), at(weeks.length + 0.2, 7.2), at(-0.4, 7.2))}" fill="${theme.bg}" stroke="${theme.border}"/>`,
  ];

  weeks
    .flatMap((week, w) => week.map((d) => ({ w, r: new Date(`${d.date}T00:00:00Z`).getUTCDay(), count: d.count })))
    .sort((a, b) => a.w + a.r - (b.w + b.r) || a.w - b.w) // back to front
    .forEach(({ w, r, count }) => {
      const rel = Math.sqrt(count / peak);
      const color = theme.levels[count ? 1 + [0.25, 0.45, 0.7].filter((lim) => rel > lim).length : 0]!;
      const flat = faces(w, r, 1.5);
      const when = 0.2 + w * 0.025;
      const total = when + 0.6;
      const sides = faces(w, r, count ? 5 + 95 * rel : 1.5).map((points, i) => {
        const open = `<polygon points="${points}" fill="${shade(color, [1, 0.66, 0.44][i]!)}"`;
        return count
          ? `${open}><animate attributeName="points" values="${flat[i]};${flat[i]};${points}" keyTimes="0;${(when / total).toFixed(3)};1" dur="${total.toFixed(2)}s"/></polygon>`
          : `${open}/>`;
      });
      out.push(sides.join(""));
    });

  const months = weeks.map((week) => Number(week[0]?.date.slice(5, 7)) - 1);
  months.forEach((month, w) => {
    // A month cut short by the edge of the calendar has no room for its name
    const starts = month !== months[w - 1];
    if (starts && months[w + 1] === month && months[w + 2] === month) {
      const [x, y] = at(w, 8);
      out.push(text(x, y + 8, MONTHS[month] ?? "", { size: 11, fill: theme.muted, font: MONO }));
    }
  });
  for (const [r, label] of [[1, "Mon"], [3, "Wed"], [5, "Fri"]] as const) {
    const [x, y] = at(-0.8, r + 0.5);
    out.push(text(x, y + 4, label, { size: 10.5, fill: theme.muted, font: MONO, anchor: "end" }));
  }
  const alt = `${num(data.contributions.lastYear)} contributions in the last year, ${num(active)} active days`;
  return [{ file: `${block.id}.svg`, svg: svg(W, H, out.join("\n"), alt), width: W, alt }];
}
