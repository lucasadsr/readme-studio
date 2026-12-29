import { type Block, blockSchema, type Config, type ConfigInput, configSchema } from "./config";
import type { GitHubData } from "./github";
import type { ThemeName } from "./theme";

const list = new Intl.ListFormat("en", { type: "conjunction" });
const clip = (s: string, max: number) => (s.length > max ? `${s.slice(0, max - 1).trimEnd()}…` : s);
const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");

/** Accepts the loose values people type in their GitHub profile ("example.com"). */
function toUrl(value: string): string | null {
  const url = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    return new URL(url).hostname.includes(".") ? url : null;
  } catch {
    return null;
  }
}

/** Lowercase words, without accents, for the fake shell prompt. */
const words = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const firstName = (s: string) => words(s).find((w) => w !== "the")?.slice(0, 14);
/** "San Francisco, CA" becomes "sanfrancisco". */
const city = (s: string) => words(s.split(/[,/|(]| - /)[0] ?? "").join("").slice(0, 14) || undefined;

/**
 * Terminal look, filled in only with what the GitHub profile says. Anything the
 * API cannot know (jobs, workflow) is left for the person to add.
 */
export function terminalPreset(data: GitHubData, theme: ThemeName = "emerald"): Config {
  const name = data.name ?? data.login;
  const top = data.languages.slice(0, 3).map((l) => l.name);
  const website = data.website ? toUrl(data.website) : null;
  const bioLine = data.bio?.split(/\r?\n|[|•·]|\.\s/)[0]?.trim();
  const has = <T>(value: T | null | undefined | false | "", item: (v: T) => { label: string; value: string }) =>
    value ? [item(value as T)] : [];

  const linkItems = [
    { label: "GitHub", url: `https://github.com/${data.login}` },
    ...(website ? [{ label: "Website", url: website }] : []),
    ...data.socials.filter((s) => toUrl(s.url)).map((s) => ({ label: clip(s.label || host(s.url), 30), url: s.url })),
  ].slice(0, 8);

  const config: ConfigInput = {
    version: 1,
    username: data.login,
    theme,
    prompt: { user: firstName(name) ?? firstName(data.login) ?? "dev", host: city(data.location ?? "") ?? "github" },
    blocks: [
      {
        id: "header", type: "header",
        name: clip(name, 120),
        headline: clip(bioLine || `@${data.login}`, 60).toUpperCase(),
        tagline: clip(data.languages.slice(0, 6).map((l) => l.name.toUpperCase()).join(" · "), 160),
        phrases: [
          ...(top.length ? [`writing ${list.format(top)}`] : []),
          ...(data.featured[0] ? [`building ${data.featured[0].name}`] : []),
          `on GitHub since ${data.since}`,
        ].map((p) => clip(p, 120)),
        facts: [
          { label: "user", value: data.login },
          ...has(data.company, (v) => ({ label: "company", value: clip(v, 120) })),
          ...has(data.location, (v) => ({ label: "from", value: clip(v, 120) })),
          ...has(top.length > 0, () => ({ label: "stack", value: "{languages}" })),
          { label: "repos", value: "{repos}" },
          { label: "since", value: String(data.since) },
          ...has(website && host(website), (v) => ({ label: "web", value: clip(v, 120) })),
        ].slice(0, 7),
      },
      { id: "links", type: "links", items: linkItems },
      {
        id: "about", type: "about", title: { command: "whoami", label: "About" },
        bio: clip(data.bio ?? "", 600),
        facts: [
          ...has(data.company, (v) => ({ label: "Company", value: clip(v, 120) })),
          ...has(data.location, (v) => ({ label: "Based in", value: clip(v, 120) })),
          ...has(website, (v) => ({ label: "Website", value: clip(v.replace(/^https?:\/\/|\/$/g, ""), 120) })),
        ],
      },
      {
        id: "projects", type: "projects", title: { command: "ls ~/projects --featured", label: "Projects" },
        items: data.featured.slice(0, 4).map((r) => ({
          name: clip(r.name, 120), url: r.url, kicker: r.language ?? "Repository",
          status: r.stars ? `${r.stars.toLocaleString("en-US")} ★` : "PUBLIC",
          description: clip(r.description, 400),
          stack: r.topics.slice(0, 4).map((t) => clip(t, 40)),
        })),
      },
      { id: "stats", type: "stats", title: { command: "git shortlog --all", label: "Activity" } },
      { id: "languages", type: "languages" },
      { id: "heatmap", type: "heatmap" },
      { id: "footer", type: "footer", message: "exit 0 · thanks for stopping by" },
    ],
  };
  return configSchema.parse(config);
}

export const presets = {
  terminal: { label: "Terminal", build: terminalPreset },
} as const;

export function uniqueId(base: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  let id = base;
  for (let n = 2; used.has(id); n++) id = `${base}-${n}`;
  return id;
}

/** Starting point for blocks that GitHub data cannot fill in. */
const manualBlocks = {
  work: {
    type: "work", title: { command: "git log --career", label: "Experience" },
    jobs: [{ period: "2025 — present", role: "Your role", company: "Company", description: "What you do there.", stack: [] }],
  },
  steps: {
    type: "steps", title: { command: "cat workflow.md", label: "Workflow" }, intro: "How I work, step by step.",
    steps: [
      { name: "Plan", description: "What comes first" },
      { name: "Build", description: "What comes next" },
      { name: "Review", description: "How it ends" },
    ],
  },
  stack: { type: "stack", title: { command: "cat package.json", label: "Tech stack" }, groups: [] },
} as const;

/** A new block, filled in from the profile whenever possible. */
export function createBlock(type: Block["type"], data: GitHubData, taken: Iterable<string>): Block {
  const id = uniqueId(type, taken);
  const filled = terminalPreset(data).blocks.find((b) => b.type === type);
  if (filled) return { ...filled, id };
  const manual = manualBlocks[type as keyof typeof manualBlocks];
  const groups = data.languages.length ? [{ name: "Languages", items: data.languages.slice(0, 8).map((l) => l.name) }] : [];
  return blockSchema.parse({ ...manual, id, ...(type === "stack" && { groups }) });
}
