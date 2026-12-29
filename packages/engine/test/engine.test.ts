import { describe, expect, it } from "vitest";
import { blockSchema, type Config, configSchema, createBlock, fetchGitHubData, type GitHubData, mergeReadme, render, type RenderCache, stillFrame, terminalPreset, themeNames, themes, usedAssets, UserNotFoundError } from "../src";
import { languageShare } from "../src/github";
import { graphemes, measure, MONO, truncate, wrap } from "../src/text";
import { empty, hostile, typical } from "./fixtures";

/** Blocks the automatic preset leaves out, because GitHub cannot fill them in. */
function withManualBlocks(config: Config): Config {
  const long = "Building a platform with complex state and strict validation. ".repeat(9).trim();
  return configSchema.parse({
    ...config,
    blocks: [
      ...config.blocks,
      { id: "work", type: "work", title: { command: "git log --career", label: "Experience" }, jobs: [
        { period: "Jan 2025 — present", role: "Software Engineer", company: "Example", description: long, stack: ["React", "Go"] },
        { period: "2024", role: "Intern", company: "Example", description: "Short.", stack: [] },
      ] },
      { id: "steps", type: "steps", intro: "How I work.", tools: ["Claude Code"], steps: [
        { name: "Spec", description: "Context, scope and acceptance criteria" }, { name: "Build", description: "Follow it" },
      ] },
      { id: "stack", type: "stack", groups: [{ name: "Front-end", items: Array.from({ length: 30 }, (_, i) => `Tool ${i}`) }] },
    ],
  });
}

/** Minimal well-formedness check: every tag closes in order and no raw & or < is left. */
function assertWellFormed(xml: string) {
  const open: string[] = [];
  const rest = xml.replace(/<(\/?)([a-zA-Z]+)((?:\s+[\w:-]+="[^"<]*")*)\s*(\/?)>/g, (_, close, name, _attrs, self) => {
    if (close) expect(open.pop()).toBe(name);
    else if (!self) open.push(name);
    return "";
  });
  expect(open).toEqual([]);
  expect(rest).not.toMatch(/[<>]|&(?!(amp|lt|gt|quot|#39);)/);
  // eslint-disable-next-line no-control-regex
  expect(xml).not.toMatch(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]|NaN|undefined|Infinity/);
}

describe.each([["typical", typical], ["empty", empty], ["hostile", hostile]])("%s profile", (_, data: GitHubData) => {
  it.each(themeNames)("renders valid files with the %s theme", (theme) => {
    const { files, readme } = render(withManualBlocks(terminalPreset(data, theme)), data);
    expect(Object.keys(files).length).toBeGreaterThan(5);
    Object.values(files).forEach(assertWellFormed);
    for (const [, src] of readme.matchAll(/src="([^"]+)"/g)) expect(files).toHaveProperty([src!]);
  });
});

/** Contrast between two colors, from 1 to 21, as WCAG measures it. */
function contrast(a: string, b: string): number {
  const [low, high] = [a, b].map((hex) => {
    const [r, g, blue] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * blue! + 0.05;
  }).sort((x, y) => x - y);
  return high! / low!;
}

it.each(themeNames)("keeps the %s theme readable", (name) => {
  const { bg, panel, bar, text, soft, muted, accent, tones, levels } = themes[name];
  for (const behind of [bg, panel, bar]) {
    for (const color of [text, soft, muted]) expect(contrast(color, behind), `${color} on ${behind}`).toBeGreaterThanOrEqual(4.5);
  }
  for (const color of tones) expect(contrast(color, panel), `${color} on ${panel}`).toBeGreaterThanOrEqual(4.5);
  expect(contrast(accent, panel)).toBeGreaterThanOrEqual(3);
  // Busier days stand out more
  const steps = levels.map((color) => contrast(color, bg));
  expect(steps).toEqual([...steps].sort((a, b) => a - b));
});

describe("render", () => {
  it("is deterministic", () => {
    const config = terminalPreset(typical);
    expect(render(config, typical)).toEqual(render(config, typical));
  });

  it("numbers headings by position and skips blocks without content", () => {
    const labels = (data: GitHubData) =>
      render(terminalPreset(data), data).sections.flatMap((s) => (s.title ? [s.title.alt] : []));
    expect(labels(typical)).toEqual(["01 / About", "02 / Projects", "03 / Activity"]);
    expect(labels(empty)).toEqual(["01 / Activity"]);
  });

  it("keeps unsafe links and markup out of the README", () => {
    const { readme } = render(terminalPreset(hostile), hostile);
    expect(readme).not.toMatch(/<script|javascript:/i);
    expect(readme.split("\n").filter((l) => l.trim() && !/^\s*(## )?<(\/?p|a|img|!--)( |>).*>?$/.test(l))).toEqual([]);
  });

  it("matches the README snapshot", () => {
    expect(render(terminalPreset(typical), typical).readme).toMatchSnapshot();
  });
});

describe("live numbers", () => {
  const withMessage = (message: string) => {
    const config = terminalPreset(typical);
    return { ...config, blocks: config.blocks.map((b) => (b.type === "footer" ? { ...b, message } : b)) };
  };
  it("fills in known names and leaves the rest alone", () => {
    const { files } = render(withMessage("{repos} repos, {stars} stars, {languages}, {other} {}"), { ...typical, repos: 1234 });
    expect(files["readme-studio/footer.svg"]).toContain("1,234 repos, 87 stars, TypeScript · Go · Python, {other} {}");
  });
  it("keeps the header current when the numbers change", () => {
    const config = terminalPreset(typical);
    expect(render(config, { ...typical, repos: 777 }).files["readme-studio/header.svg"]).toContain(">777<");
  });
  it("does not touch links", () => {
    const config = configSchema.parse({ ...terminalPreset(typical), blocks: [{ id: "l", type: "links", items: [{ label: "x", url: "https://example.com/{repos}" }] }] });
    expect(render(config, typical).readme).toContain("https://example.com/{repos}");
  });
});

describe("README markers", () => {
  const generated = render(terminalPreset(typical), typical).readme;
  it("replaces only the generated part, keeping what is around it", () => {
    const newer = render(terminalPreset({ ...typical, stars: 5000 }), { ...typical, stars: 5000 }).readme;
    const mine = `# Hi $& $1\n\n${generated}\nMy own notes\n`;
    const merged = mergeReadme(mine, newer)!;
    expect(merged).toBe(`# Hi $& $1\n\n${newer}\nMy own notes\n`);
    expect(mergeReadme(merged, newer)).toBe(merged);
  });
  it("refuses a README without both markers", () => {
    expect(mergeReadme("# Mine", generated)).toBeNull();
    expect(mergeReadme("<!-- readme-studio:start -->\nhalf", generated)).toBeNull();
    expect(mergeReadme("<!-- readme-studio:end --> <!-- readme-studio:start -->", generated)).toBeNull();
  });
  it("lists only card files from the generated part", () => {
    expect(usedAssets(`<img src="readme-studio/mine.svg">\n${generated}`)).toEqual(Object.keys(render(terminalPreset(typical), typical).files).sort((a, b) =>
      generated.indexOf(`"${a}"`) - generated.indexOf(`"${b}"`)));
  });
});

describe("editor support", () => {
  const types = blockSchema.options.map((o) => o.shape.type.value);

  it.each(types)("creates a valid %s block that can be drawn", (type) => {
    for (const data of [typical, empty]) {
      const block = createBlock(type, data, [type, `${type}-2`]);
      expect(block).toMatchObject({ type, id: `${type}-3` });
      const config = configSchema.parse({ ...terminalPreset(data), blocks: [block] });
      Object.values(render(config, data).files).forEach(assertWellFormed);
    }
  });

  it("draws unfinished blocks without breaking", () => {
    const base = terminalPreset(typical);
    const blocks = types.map((type) => {
      const wipe = (v: unknown): unknown => (typeof v === "string" ? "" : Array.isArray(v) ? v.map(wipe)
        : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, wipe(x)])) : v);
      return { ...(wipe(createBlock(type, typical, [])) as object), id: type, type } as Config["blocks"][number];
    });
    Object.values(render({ ...base, prompt: { user: "", host: "" }, blocks }, typical).files).forEach(assertWellFormed);
    const lists = blocks.map((b) => Object.fromEntries(Object.entries(b).map(([k, v]) => [k, Array.isArray(v) ? [] : v])));
    Object.values(render({ ...base, blocks: lists as Config["blocks"] }, typical).files).forEach(assertWellFormed);
  });

  it("redraws only the block that changed", () => {
    const cache: RenderCache = new WeakMap();
    const config = terminalPreset(typical);
    const images = (c: Config) => Object.fromEntries(render(c, typical, cache).sections.map((s) => [s.blockId, s.images]));
    const before = images(config);
    const after = images({ ...config, blocks: config.blocks.map((b) => (b.type === "footer" ? { ...b, message: "bye" } : b)) });
    expect(after.heatmap).toBe(before.heatmap);
    expect(after.footer![0]!.svg).toContain("bye");
    expect(images({ ...config, theme: "light" }).heatmap).not.toBe(before.heatmap);
  });

  it("removes every animation from the still version", () => {
    for (const svg of Object.values(render(withManualBlocks(terminalPreset(typical)), typical).files)) {
      expect(stillFrame(svg)).not.toContain("<animate");
      assertWellFormed(stillFrame(svg));
    }
  });
});

describe("preset", () => {
  it.each([
    ["The Octocat", "San Francisco", "octocat@sanfrancisco"],
    ["José da Silva", "São Paulo - Brasil", "jose@saopaulo"],
    ["Lucas Ribeiro", "Recife, PE - Brazil", "lucas@recife"],
    ["日本", null, "ada@github"],
  ])("turns %s from %s into %s", (name, location, prompt) => {
    const { user, host } = terminalPreset({ ...typical, name, location }).prompt;
    expect(`${user}@${host}`).toBe(prompt);
  });
});

describe("config", () => {
  it("rejects duplicate ids and unsafe links", () => {
    const config = terminalPreset(typical);
    const parse = (blocks: unknown[]) => configSchema.safeParse({ ...config, blocks }).success;
    expect(parse([{ id: "a", type: "stats" }, { id: "a", type: "heatmap" }])).toBe(false);
    expect(parse([{ id: "../x", type: "stats" }])).toBe(false);
    expect(parse([{ id: "l", type: "links", items: [{ label: "x", url: "javascript:alert(1)" }] }])).toBe(false);
  });

  it("survives a round trip through JSON", () => {
    const config = terminalPreset(typical);
    expect(configSchema.parse(JSON.parse(JSON.stringify(config)))).toEqual(config);
  });
});

describe("text", () => {
  const style = { size: 14 };
  it("never returns a line wider than the limit", () => {
    for (const line of wrap(hostile.bio!, 300, style)) expect(measure(line, style)).toBeLessThanOrEqual(300);
    expect(measure(truncate("W".repeat(99), 120, { size: 20, font: MONO }), { size: 20, font: MONO })).toBeLessThanOrEqual(120);
  });
  it("does not depend on the Unicode version of the browser or Node", async () => {
    const { readFile } = await import("node:fs/promises");
    const code = (await readFile(new URL("../src/text.ts", import.meta.url), "utf8")).replace(/^\s*\/\/.*$/gm, "");
    expect(code).not.toMatch(/\\p\{/);
    const width = (s: string) => measure(s, { size: 100, font: MONO });
    expect(width("★")).toBeCloseTo(105);
    expect(width("🚀")).toBeCloseTo(140);
    expect(width("❤️")).toBeCloseTo(140);
  });
  it("marks cut text and keeps emoji whole", () => {
    const lines = wrap("one two three four five six", 60, style, 2);
    expect(lines).toHaveLength(2);
    expect(lines[1]).toMatch(/…$/);
    const family = "👩‍👩‍👧‍👦";
    expect(graphemes(truncate(family.repeat(20), 100, style)).slice(0, -1).every((g) => g === family)).toBe(true);
  });
});

describe("github", () => {
  it("weighs every repository the same", () => {
    const lang = (name: string, size: number) => ({ size, node: { name, color: null } });
    const share = languageShare([
      { languages: { edges: [lang("Go", 1_000_000), lang("HTML", 9_000_000)] } },
      { languages: { edges: [lang("Rust", 10)] } },
      { languages: { edges: [lang("CSS", 10)] } },
    ]);
    expect(share.map((l) => [l.name, l.percent])).toEqual([["Go", 50], ["Rust", 50]]);
  });

  it("asks only for public repositories unless told otherwise", async () => {
    const asked: unknown[] = [];
    const calendar = { contributionCalendar: { totalContributions: 5, weeks: [] } };
    const fake = (async (url: string, init: RequestInit) => {
      if (url.endsWith("/repos/x/x")) return Response.json({ private: false, default_branch: "trunk" });
      const { query, variables } = JSON.parse(String(init.body));
      if ("p" in variables) asked.push(variables.p);
      const user = query.includes("repositories(first")
        ? { all: { totalCount: 0 }, repositories: { totalCount: 0, nodes: [] } }
        : query.includes("socialAccounts")
          ? { login: "x", createdAt: "2019-05-01T00:00:00Z", socialAccounts: { nodes: [] }, last: calendar,
              pinnedItems: { nodes: [{ name: "secret", isPrivate: true, repositoryTopics: { nodes: [] } }] } }
          : Object.fromEntries([...query.matchAll(/(y\d{4}):/g)].map(([, y]) => [y, calendar]));
      return Response.json({ data: { user } });
    }) as typeof fetch;
    const options = { token: "t", fetch: fake, now: new Date("2026-06-01T00:00:00Z") };
    const data = await fetchGitHubData("x", options);
    expect(data).toMatchObject({ contributions: { total: 8 * 5 }, featured: [], includesPrivate: false, profileRepo: { branch: "trunk" } });
    await fetchGitHubData("x", { ...options, includePrivate: true, details: false });
    expect(asked).toEqual(["PUBLIC", null]);
  });

  it("adds up stars from every page, without forks, when there are many repositories", async () => {
    const calendar = { contributionCalendar: { totalContributions: 0, weeks: [] } };
    const pages: string[] = [];
    const fake = (async (url: string, init: RequestInit) => {
      if (url.endsWith("/repos/x/x")) return new Response("", { status: 404 });
      if (!url.endsWith("/graphql")) {
        pages.push(new URL(url).searchParams.get("page")!);
        return Response.json([{ fork: false, stargazers_count: 7 }, { fork: true, stargazers_count: 1000 }]);
      }
      const { query } = JSON.parse(String(init.body));
      const user = query.includes("repositories(first")
        ? { all: { totalCount: 250 }, repositories: { totalCount: 240, nodes: [] } }
        : query.includes("socialAccounts")
          ? { login: "x", createdAt: "2026-01-01T00:00:00Z", socialAccounts: { nodes: [] }, pinnedItems: { nodes: [] }, last: calendar }
          : { y2026: calendar };
      return Response.json({ data: { user } });
    }) as typeof fetch;
    const data = await fetchGitHubData("x", { token: "t", fetch: fake, now: new Date("2026-06-01T00:00:00Z") });
    expect(data).toMatchObject({ repos: 240, stars: 21, profileRepo: null });
    expect(pages.sort()).toEqual(["1", "2", "3"]);
  });

  it("retries when GitHub times out, then gives up", async () => {
    let calls = 0;
    const fake = (async (url: string) => { if (url.endsWith("/graphql")) calls++; return new Response("", { status: 502 }); }) as unknown as typeof fetch;
    await expect(fetchGitHubData("x", { token: "t", fetch: fake, retryDelay: 0 })).rejects.toThrow("502");
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(calls).toBe(6); // two parallel queries, three attempts each
  });

  it("reports a missing user with its own error", async () => {
    const fake = (async () => Response.json({ data: { user: null }, errors: [{ type: "NOT_FOUND", message: "nope" }] })) as unknown as typeof fetch;
    await expect(fetchGitHubData("ghost", { token: "t", fetch: fake })).rejects.toBeInstanceOf(UserNotFoundError);
  });
});
