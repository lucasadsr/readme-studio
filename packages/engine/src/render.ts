import { heatmap, languages, stats } from "./blocks/activity";
import { about, footer, header, links, projects, stack, steps, title, work } from "./blocks/content";
import type { Context, Image } from "./blocks/types";
import type { Block, Config } from "./config";
import type { GitHubData } from "./github";
import { fillLive } from "./live";
import { esc } from "./svg";
import { type Theme, themes } from "./theme";

export interface Section {
  blockId: string;
  title?: Image;
  images: Image[];
}

export interface RenderResult {
  /** What each block shows, in order. The preview and the README both come from here. */
  sections: Section[];
  readme: string;
  /** Repository path to content. */
  files: Record<string, string>;
}

export const ASSET_DIR = "readme-studio";

const START = "<!-- readme-studio:start -->";
const END = "<!-- readme-studio:end -->";

/** Finds the generated part of a README. Everything around it belongs to the user. */
function findGenerated(readme: string): { start: number; end: number } | null {
  const start = readme.indexOf(START);
  const end = readme.indexOf(END, start);
  return start < 0 || end < 0 ? null : { start, end: end + END.length };
}

/** Replaces only the generated part. Returns null when the README has no markers, so nothing is lost. */
export function mergeReadme(current: string, generated: string): string | null {
  const old = findGenerated(current);
  const fresh = findGenerated(generated);
  if (!old || !fresh) return null;
  return current.slice(0, old.start) + generated.slice(fresh.start, fresh.end) + current.slice(old.end);
}

/** Card files that the generated part of a README uses. */
export function usedAssets(readme: string): string[] {
  const part = findGenerated(readme);
  if (!part) return [];
  const images = readme.slice(part.start, part.end).matchAll(new RegExp(`src="(${ASSET_DIR}/[a-z0-9.-]+\\.svg)"`, "g"));
  return [...new Set(Array.from(images, ([, path]) => path!))];
}

/**
 * Lets an editor redraw only the block that changed. Entries are found by object
 * identity, so it only works with configs that are replaced instead of mutated.
 */
export type RenderCache = WeakMap<Block, {
  theme: Theme; prompt: Config["prompt"]; data: GitHubData; images: Image[];
}>;

function cachedBlock(block: Block, ctx: Context, cache?: RenderCache): Image[] {
  const hit = cache?.get(block);
  if (hit && hit.theme === ctx.theme && hit.prompt === ctx.prompt && hit.data === ctx.data) return hit.images;
  const images = renderBlock(fillLive(block, ctx.data), ctx);
  cache?.set(block, { ...ctx, images });
  return images;
}

function renderBlock(block: Block, ctx: Context): Image[] {
  switch (block.type) {
    case "header": return header(block, ctx);
    case "links": return links(block, ctx);
    case "about": return about(block, ctx);
    case "work": return work(block, ctx);
    case "steps": return steps(block, ctx);
    case "projects": return projects(block, ctx);
    case "stack": return stack(block, ctx);
    case "stats": return stats(block, ctx);
    case "languages": return languages(block, ctx);
    case "heatmap": return heatmap(block, ctx);
    case "footer": return footer(block, ctx);
  }
}

function imageHtml({ file, alt, width, href }: Image): string {
  // A line break inside the attribute would end the HTML block in Markdown
  const label = esc(alt.replace(/\s+/g, " ").trim());
  const img = `<img src="${ASSET_DIR}/${file}"${width ? ` width="${width}"` : ""} alt="${label}" />`;
  return href ? `<a href="${esc(href)}">${img}</a>` : img;
}

export function render(config: Config, data: GitHubData, cache?: RenderCache): RenderResult {
  const ctx: Context = { theme: themes[config.theme], prompt: config.prompt, data };
  const sections: Section[] = [];
  let number = 0;
  for (const block of config.blocks) {
    const images = cachedBlock(block, ctx, cache);
    if (!images.length) continue; // Nothing to show, so no lonely heading either
    sections.push({
      blockId: block.id,
      images,
      ...(block.title && { title: title(block.id, fillLive(block.title, data), ++number, ctx) }),
    });
  }

  const readme = sections.map((s) => [
    ...(s.title ? [`## ${imageHtml(s.title)}`, ""] : []),
    `<p align="center">\n${s.images.map((i) => `  ${imageHtml(i)}`).join("\n")}\n</p>`,
  ].join("\n")).join("\n\n");

  const files: Record<string, string> = {};
  for (const s of sections) {
    for (const image of s.title ? [s.title, ...s.images] : s.images) files[`${ASSET_DIR}/${image.file}`] = image.svg;
  }
  return { sections, readme: `${START}\n\n${readme}\n\n${END}\n`, files };
}
