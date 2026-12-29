import type { BlockOf } from "../config";
import { appear, chips, esc, panel, pulse, r1, svg, text } from "../svg";
import { fitSize, measure, MONO, SANS, truncate, wrap } from "../text";
import type { Theme } from "../theme";
import { CARD_W, type Context, HALF_W, type Image, sentences, toneAt, WIDE_W } from "./types";

/** Small seeded generator: the banner stays the same between runs. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function rain(height: number): string {
  const rnd = seeded(7);
  const between = (a: number, b: number) => a + rnd() * (b - a);
  const symbols = "01<>/{}[]=+*;#$";
  return Array.from({ length: 50 }, (_, col) => {
    const n = Math.floor(between(5, 12));
    const glyphs = Array.from({ length: n }, (_, j) =>
      `<text x="${12 + col * 24}" y="${j * 20}" fill-opacity="${(0.05 + (0.16 * j) / n).toFixed(2)}">` +
      `${esc(symbols[Math.floor(rnd() * symbols.length)]!)}</text>`).join("");
    return (
      `<g transform="translate(0 ${Math.floor(between(-40, 260))})">` +
      `<animateTransform attributeName="transform" type="translate" values="0 ${-n * 20};0 ${height + 20}" ` +
      `dur="${between(14, 28).toFixed(1)}s" begin="-${between(0, 28).toFixed(1)}s" repeatCount="indefinite"/>${glyphs}</g>`
    );
  }).join("");
}

function typing(phrases: string[], x: number, y: number, theme: Theme): string {
  const slot = 3.6;
  const total = slot * phrases.length;
  return phrases.map((phrase, i) => {
    const [a, b, c, d] = [i * slot, i * slot + 1.2, (i + 1) * slot - 0.4, (i + 1) * slot].map((v) => v / total) as
      [number, number, number, number];
    const full = Math.ceil(measure(phrase, { size: 19, font: MONO })) + 8;
    const frames: [number, number][] = [[a, 0], [b, full], [c, full], [d, 0]];
    if (i > 0) frames.unshift([0, 0]);
    if (i < phrases.length - 1) frames.push([1, 0]);
    return (
      `<clipPath id="p${i}"><rect x="${x}" y="${y - 24}" width="${i === 0 ? full : 0}" height="34">` +
      `<animate attributeName="width" dur="${total.toFixed(1)}s" repeatCount="indefinite" ` +
      `keyTimes="${frames.map(([k]) => k.toFixed(4)).join(";")}" values="${frames.map(([, v]) => v).join(";")}"/>` +
      `</rect></clipPath><g clip-path="url(#p${i})">${text(x, y, phrase, { size: 19, fill: theme.text, font: MONO })}</g>`
    );
  }).join("");
}

export function header(block: BlockOf<"header">, { theme, prompt, data }: Context): Image[] {
  const [W, H] = [WIDE_W, 360];
  const [main, second] = theme.tones;
  // Without facts there is no terminal window, and the text can use the full width
  const hasPanel = block.facts.length > 0;
  const room = (hasPanel ? 676 : W - 58) - 62;
  const nameStyle = { size: 82, font: SANS, weight: 800, track: -2 };
  const size = fitSize(block.name, room, nameStyle, 36);
  const line = (s: string, fontSize: number, track: number, weight = 400) =>
    truncate(s, room, { size: fontSize, font: MONO, weight, track });
  const where = [`~/${data.login}`, data.location].filter(Boolean).join(" · ");

  let terminal = "";
  if (hasPanel) {
    const rows = block.facts.map((f, i) => {
      const y = 153 + i * 21;
      const key = truncate(f.label, 74, { size: 13.5, font: MONO, weight: 600 });
      return appear(
        text(724, y, key, { size: 13.5, fill: main, font: MONO, weight: 600 }) +
        text(806, y, truncate(f.value, 326, { size: 13.5, font: MONO }), { size: 13.5, fill: theme.soft, font: MONO }),
        0.7 + i * 0.18,
      );
    }).join("");
    const swatches = [theme.accent, ...theme.tones].map((c, i) =>
      `<rect x="${724 + i * 24}" y="292" width="18" height="10" rx="2" fill="${c}"/>`).join("");
    const bar = truncate(`${prompt.user}@${prompt.host}: ~`, 280, { size: 12, font: MONO });
    terminal = `${panel(theme, 456, 268, 700, 50)}
<path d="M700.5 84V62a11.5 11.5 0 0 1 11.5-11.5h432a11.5 11.5 0 0 1 11.5 11.5v22z" fill="${theme.bar}"/>
<circle cx="720" cy="67" r="5" fill="#ff5f57"/><circle cx="737" cy="67" r="5" fill="#febc2e"/><circle cx="754" cy="67" r="5" fill="#28c840"/>
${text(928, 71, bar, { size: 12, fill: theme.muted, font: MONO, anchor: "middle" })}
<text x="724" y="118" font-family="${MONO}" font-size="13.5"><tspan fill="${theme.accent}">$</tspan><tspan fill="${theme.text}"> neofetch</tspan></text>
<line x1="724" y1="130" x2="1132" y2="130" stroke="${theme.border}"/>
${rows}${swatches}`;
  }

  const phrases = block.phrases.map((p) => truncate(p, room - 34, { size: 19, font: MONO }));
  const body = `<defs>
<clipPath id="card"><rect width="${W}" height="${H}" rx="14"/></clipPath>
<radialGradient id="g1" cx=".2" cy=".1" r=".6"><stop stop-color="${theme.accent}" stop-opacity=".28"/><stop offset="1" stop-color="${theme.accent}" stop-opacity="0"/></radialGradient>
<radialGradient id="g2" cx=".95" cy="1" r=".55"><stop stop-color="${second}" stop-opacity=".2"/><stop offset="1" stop-color="${second}" stop-opacity="0"/></radialGradient>
<linearGradient id="nm" x1="0" x2="1"><stop stop-color="${theme.text}"/><stop offset=".6" stop-color="${main}"/><stop offset="1" stop-color="${second}"/></linearGradient>
</defs>
<g clip-path="url(#card)"><rect width="${W}" height="${H}" fill="${theme.bg}"/>
<g font-family="${MONO}" font-size="14" fill="${main}">${rain(H)}</g>
<rect width="${W}" height="${H}" fill="url(#g1)"/><rect width="${W}" height="${H}" fill="url(#g2)"/></g>
<rect x=".5" y=".5" width="${W - 1}" height="${H - 1}" rx="14" fill="none" stroke="${theme.border}"/>
${pulse(68, 62, 4.5, main)}${text(84, 67, truncate(where, room - 22, { size: 13, font: MONO, track: 1 }), { size: 13, fill: theme.muted, font: MONO, track: 1 })}
${appear(text(58, 152, truncate(block.name, room, { ...nameStyle, size }), { ...nameStyle, size, fill: "url(#nm)" }), 0.1, 0.7)}
${text(62, 196, line(block.headline, 14, 2.5, 600), { size: 14, fill: main, font: MONO, weight: 600, track: 2.5 })}
${phrases.length ? text(62, 246, "$", { size: 19, fill: theme.accent, font: MONO, weight: 700 }) + typing(phrases, 88, 246, theme) : ""}
${block.tagline ? text(62, 300, line(block.tagline, 12, 2), { size: 12, fill: theme.muted, font: MONO, track: 2 }) : ""}
${terminal}`;
  const alt = sentences(block.name, block.headline, block.tagline);
  return [{ file: `${block.id}.svg`, svg: svg(W, H, body, alt), width: "100%", alt }];
}

export function title(
  id: string, { command, label }: { command: string; label: string }, number: number, { theme, prompt }: Context,
): Image {
  const [W, H] = [CARD_W, 50];
  const num = String(number).padStart(2, "0");
  const tag = truncate(label.toUpperCase(), 240, { size: 11, font: MONO, track: 2 });
  const user = `${prompt.user}@${prompt.host}`;
  const room = W - 54 - 22 - measure(tag, { size: 11, font: MONO, track: 2 }) - measure(`${user}:~$  ▍`, { size: 15, font: MONO }) - 16;
  const cmd = truncate(command, room, { size: 15, font: MONO, weight: 700 });
  const body = `${panel(theme, W, H)}
<rect y="12" width="4" height="26" rx="2" fill="${theme.accent}"/>${text(22, 31, num, { size: 13, fill: theme.accent, font: MONO, weight: 700 })}
<text x="54" y="31" font-family="${MONO}" font-size="15"><tspan fill="${theme.tones[0]}">${esc(user)}</tspan><tspan fill="${theme.muted}">:</tspan><tspan fill="${theme.tones[1]}">~</tspan><tspan fill="${theme.muted}">$ </tspan><tspan fill="${theme.text}" font-weight="700">${esc(cmd)}</tspan><tspan fill="${theme.accent}"> ▍<animate attributeName="fill-opacity" values="1;0" calcMode="discrete" dur="1.1s" repeatCount="indefinite"/></tspan></text>
${text(W - 22, 30, tag, { size: 11, fill: theme.muted, font: MONO, anchor: "end", track: 2 })}`;
  const alt = `${num} / ${label}`;
  return { file: `${id}.title.svg`, svg: svg(W, H, body, alt), width: W, alt };
}

export function links(block: BlockOf<"links">, { theme }: Context): Image[] {
  const style = { size: 12, font: MONO, weight: 700, track: 1.2 };
  return block.items.map((item, i) => {
    const label = truncate(item.label.toUpperCase(), 260, style);
    const w = Math.ceil(measure(label, style)) + 44;
    const c = toneAt(theme, undefined, i);
    // Transparent pixels at the bottom separate the rows when the buttons wrap
    const body =
      `<rect x=".5" y=".5" width="${w - 1}" height="31" rx="8" fill="${theme.bar}" stroke="${c}" stroke-opacity=".45"/>` +
      `<circle cx="18" cy="16" r="3.5" fill="${c}"/>` + text(30, 20.5, label, { ...style, fill: theme.text });
    return { file: `${block.id}.${i + 1}.svg`, svg: svg(w, 38, body, item.label), alt: item.label, href: item.url };
  });
}

export function about(block: BlockOf<"about">, { theme }: Context): Image[] {
  const W = CARD_W;
  const bio = wrap(block.bio, W - 72, { size: 18 }, 8);
  if (!bio.length && !block.facts.length) return [];
  const out = bio.map((l, i) => text(36, 52 + i * 28, l, { size: 18, fill: theme.text }));
  let y = bio.length ? 52 + (bio.length - 1) * 28 : 6;
  if (block.facts.length) {
    if (bio.length) {
      y += 26;
      out.push(
        `<line x1="36" y1="${y}" x2="${W - 36}" y2="${y}" stroke="${theme.border}"/>` +
        `<rect x="36" y="${y - 1}" width="56" height="3" rx="1.5" fill="${theme.accent}"/>`);
    }
    y += 38;
    block.facts.forEach((f, i) => {
      const c = toneAt(theme, f.tone, i);
      const label = truncate(f.label.toUpperCase(), 130, { size: 12, font: MONO, weight: 700, track: 1.5 });
      out.push(appear(
        `<rect x="36" y="${y - 10}" width="3" height="12" rx="1.5" fill="${c}"/>` +
        text(52, y, label, { size: 12, fill: c, font: MONO, weight: 700, track: 1.5 }) +
        text(190, y, truncate(f.value, W - 226, { size: 16 }), { size: 16, fill: theme.text }), 0.2 + i * 0.15));
      y += 31;
    });
    y -= 31;
  }
  const H = y + 26;
  const alt = sentences(block.bio, ...block.facts.map((f) => `${f.label}: ${f.value}`));
  return [{ file: `${block.id}.svg`, svg: svg(W, H, [panel(theme, W, H), ...out].join("\n"), "About"), width: W, alt }];
}

export function work(block: BlockOf<"work">, { theme }: Context): Image[] {
  if (!block.jobs.length) return [];
  const W = CARD_W;
  const room = W - 28 - 68;
  const out: string[] = [];
  let y = 48;
  let bottom = y;
  block.jobs.forEach((job, i) => {
    const c = toneAt(theme, job.tone, i);
    const period = truncate(job.period, 260, { size: 12.5, font: MONO, weight: 600 });
    const roleRoom = room - measure(period, { size: 12.5, font: MONO, weight: 600 }) - 20;
    const lines = wrap(job.description, room, { size: 14.5 }, 5);
    const chipY = y + 42 + lines.length * 21;
    const tags = chips(68, chipY, job.stack, c, room, 3);
    out.push(
      (i === 0
        ? pulse(42, y - 5, 6, c)
        : `<circle cx="42" cy="${y - 5}" r="6" fill="${theme.panel}" stroke="${c}" stroke-width="2"/>`) +
      appear(
        text(68, y, truncate(job.role, roleRoom, { size: 18, weight: 700 }), { size: 18, fill: theme.text, weight: 700 }) +
        text(W - 28, y, period, { size: 12.5, fill: c, font: MONO, weight: 600, anchor: "end" }) +
        text(68, y + 23, truncate(job.company, room, { size: 14, weight: 600 }), { size: 14, fill: c, weight: 600 }) +
        lines.map((l, j) => text(68, y + 48 + j * 21, l, { size: 14.5, fill: theme.soft })).join("") + tags.body,
        0.2 + i * 0.25));
    bottom = tags.height ? chipY + tags.height : y + 48 + (lines.length - 1) * 21 + 4;
    y = bottom + 48;
  });
  const H = bottom + 34;
  const rail = `<line x1="42" y1="48" x2="42" y2="${H - 36}" stroke="${theme.border}" stroke-width="2"/>`;
  const alt = sentences(...block.jobs.map((j) => `${j.company}, ${j.role}, ${j.period}: ${j.description}`));
  return [{ file: `${block.id}.svg`, svg: svg(W, H, [panel(theme, W, H), rail, ...out].join("\n"), "Work experience"), width: W, alt }];
}

export function steps(block: BlockOf<"steps">, { theme }: Context): Image[] {
  if (!block.steps.length) return [];
  const W = CARD_W;
  const gap = 16;
  const n = block.steps.length;
  const bw = (W - 72 - gap * (n - 1)) / n;
  const intro = wrap(block.intro, W - 72, { size: 18 }, 6);
  const out = intro.map((l, i) => text(36, 52 + i * 28, l, { size: 18, fill: theme.text }));
  const top = intro.length ? 52 + (intro.length - 1) * 28 + 32 : 28;
  const descriptions = block.steps.map((s) => wrap(s.description, bw - 36, { size: 14 }, 5));
  const bh = 72 + Math.max(...descriptions.map((d) => d.length)) * 20;
  block.steps.forEach((step, i) => {
    const c = toneAt(theme, step.tone, i);
    const x = 36 + i * (bw + gap);
    const name = truncate(step.name.toUpperCase(), bw - 54, { size: 15, font: MONO, weight: 700, track: 1.5 });
    out.push(appear(
      `<rect x="${r1(x + 0.5)}" y="${top + 0.5}" width="${r1(bw - 1)}" height="${bh - 1}" rx="10" fill="${c}" fill-opacity=".06" stroke="${c}" stroke-opacity=".35"/>` +
      text(x + 18, top + 32, i + 1, { size: 13, fill: theme.muted, font: MONO, weight: 700 }) +
      text(x + 36, top + 32, name, { size: 15, fill: c, font: MONO, weight: 700, track: 1.5 }) +
      descriptions[i]!.map((l, j) => text(x + 18, top + 64 + j * 20, l, { size: 14, fill: theme.soft })).join(""),
      0.2 + i * 0.2));
    if (i) {
      out.push(`<path d="M${r1(x - gap + 5)} ${top + bh / 2 - 5}l5 5l-5 5" fill="none" stroke="${theme.muted}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`);
    }
  });
  const tags = chips(36, top + bh + 24, block.tools, theme.tones[0], W - 72, 3);
  const H = top + bh + (tags.height ? 24 + tags.height : 0) + 24;
  const alt = sentences(
    block.intro, `Steps: ${block.steps.map((s) => `${s.name} (${s.description})`).join(", ")}`,
    block.tools.length ? `Tools: ${block.tools.join(", ")}` : "",
  );
  return [{ file: `${block.id}.svg`, svg: svg(W, H, [panel(theme, W, H), ...out, tags.body].join("\n"), "Workflow"), width: W, alt }];
}

export function projects(block: BlockOf<"projects">, { theme }: Context): Image[] {
  const [W, H] = [HALF_W, 216];
  const main = theme.tones[0];
  return block.items.map((item, i) => {
    const c = toneAt(theme, item.tone, i);
    const statusStyle = { size: 10.5, font: MONO, weight: 700, track: 0.7 };
    const status = truncate(item.status, 150, statusStyle);
    const sw = status ? Math.ceil(measure(status, statusStyle)) + 32 : 0;
    const sx = W - 20 - sw;
    const kicker = truncate(item.kicker.toUpperCase(), W - 48 - sw - 8, { size: 10.5, font: MONO, weight: 700, track: 1.5 });
    const nameStyle = { size: 25, font: SANS, weight: 800 };
    const size = fitSize(item.name, W - 48, nameStyle, 17);
    const badge = status
      ? `<rect x="${sx}" y="21" width="${sw}" height="22" rx="11" fill="${main}" fill-opacity=".1" stroke="${main}" stroke-opacity=".4"/>` +
        `<circle cx="${sx + 13}" cy="32" r="3" fill="${main}"/>` + text(sx + 22, 36, status, { ...statusStyle, fill: main })
      : "";
    const body = `<defs>
<radialGradient id="g" cx="1" cy="0" r=".9"><stop stop-color="${c}" stop-opacity=".17"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>
<linearGradient id="s"><stop stop-color="${c}" stop-opacity="0"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>
<clipPath id="c"><rect width="${W}" height="${H}" rx="12"/></clipPath></defs>
${panel(theme, W, H)}<rect width="${W}" height="${H}" rx="12" fill="url(#g)"/>
<g clip-path="url(#c)"><rect x="-150" width="150" height="2.5" fill="url(#s)"><animate attributeName="x" values="-150;${W};${W}" keyTimes="0;.6;1" dur="5s" repeatCount="indefinite"/></rect></g>
${text(24, 37, kicker, { size: 10.5, fill: c, font: MONO, weight: 700, track: 1.5 })}
${badge}
${text(24, 76, truncate(item.name, W - 48, { ...nameStyle, size }), { ...nameStyle, size, fill: theme.text })}
${wrap(item.description, W - 48, { size: 14.5 }, 3).map((l, j) => text(24, 104 + j * 21, l, { size: 14.5, fill: theme.soft })).join("")}
${chips(24, H - 42, item.stack, c, W - 48, 1).body}`;
    const alt = item.description ? `${item.name}: ${item.description}` : item.name;
    // 9 transparent px at the bottom separate the card rows in the README
    return { file: `${block.id}.${i + 1}.svg`, svg: svg(W, H + 9, body, alt), width: "49%", alt, href: item.url };
  });
}

export function stack(block: BlockOf<"stack">, { theme }: Context): Image[] {
  const groups = block.groups.filter((g) => g.items.length);
  if (!groups.length) return [];
  const W = CARD_W;
  const out: string[] = [];
  let y = 24;
  groups.forEach((group, i) => {
    const c = toneAt(theme, group.tone, i);
    const label = truncate(group.name.toUpperCase(), 190, { size: 11.5, font: MONO, weight: 700, track: 1.5 });
    const tags = chips(236, y, group.items, c, W - 236 - 28, 6);
    out.push(appear(
      `<rect x="28" y="${y + 6}" width="3" height="12" rx="1.5" fill="${c}"/>` +
      text(42, y + 16, label, { size: 11.5, fill: c, font: MONO, weight: 700, track: 1.5 }) + tags.body, 0.15 + i * 0.15));
    y += Math.max(tags.height, 24) + 22;
  });
  const H = y - 22 + 24;
  const alt = sentences(...groups.map((g) => `${g.name}: ${g.items.join(", ")}`));
  return [{ file: `${block.id}.svg`, svg: svg(W, H, [panel(theme, W, H), ...out].join("\n"), "Tech stack"), width: W, alt }];
}

export function footer(block: BlockOf<"footer">, { theme }: Context): Image[] {
  const [W, H] = [WIDE_W, 120];
  const wave = (y: number, amp: number, dur: number, opacity: number) => {
    const [a, b] = [amp, -amp].map((s) => `M0 ${y}C200 ${y - s} 400 ${y + s} 600 ${y}S1000 ${y - s} 1200 ${y}V${H}H0Z`);
    return (
      `<path d="${a}" fill="url(#w)" fill-opacity="${opacity}"><animate attributeName="d" values="${a};${b};${a}" ` +
      `dur="${dur}s" repeatCount="indefinite"/></path>`
    );
  };
  const message = truncate(block.message, W - 160, { size: 14, font: MONO });
  const body = `<defs><linearGradient id="w"><stop stop-color="${theme.accent}"/><stop offset="1" stop-color="${theme.tones[1]}"/></linearGradient></defs>
${wave(62, 26, 10, 0.18)}${wave(84, 18, 7, 0.35)}
<text x="600" y="26" text-anchor="middle" font-family="${MONO}" font-size="14" fill="${theme.muted}"><tspan fill="${theme.accent}">$</tspan> ${esc(message)}</text>`;
  return [{ file: `${block.id}.svg`, svg: svg(W, H, body, block.message), width: "100%", alt: block.message }];
}
