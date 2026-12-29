import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { type Config, configSchema } from "@readme-studio/engine";
import { afterEach, beforeEach, expect, it } from "vitest";
import { bundle } from "../build.mjs";
import { update } from "../src/update";

const now = new Date("2026-06-01T00:00:00Z");
const config: Config = configSchema.parse({
  version: 1, username: "ada", theme: "emerald", prompt: { user: "ada", host: "lisbon" },
  blocks: [
    { id: "header", type: "header", name: "Ada", headline: "Engineer", facts: [{ label: "repos", value: "{repos}" }] },
    { id: "stats", type: "stats", title: { command: "stats", label: "Activity" } },
    { id: "footer", type: "footer", message: "bye" },
  ],
});

let root: string;
let queries: string[];
beforeEach(async () => { root = await mkdtemp(join(tmpdir(), "readme-studio-")); queries = []; });
afterEach(() => rm(root, { recursive: true, force: true }));

/** Answers like GitHub for an account with this many repositories. */
const github = (repos: number) => (async (_url: string, init: RequestInit) => {
  const { query, variables } = JSON.parse(String(init.body));
  queries.push(JSON.stringify(variables));
  const calendar = { contributionCalendar: { totalContributions: 3, weeks: [] } };
  const user = query.includes("repositories(first")
    ? { all: { totalCount: repos }, repositories: { totalCount: repos, nodes: [] } }
    : query.includes("createdAt")
      ? { login: "ada", createdAt: "2026-01-01T00:00:00Z", last: calendar }
      : { y2026: calendar };
  return Response.json({ data: { user } });
}) as typeof fetch;

const write = (path: string, content: string) => writeFile(join(root, path), content);
const read = (path: string) => readFile(join(root, path), "utf8");
const run = (repos = 0) => update({ root, configPath: "profile.config.json", token: "t", fetch: github(repos), now });

it("creates the README and the cards, then changes nothing until the numbers do", async () => {
  await write("profile.config.json", JSON.stringify(config));
  expect((await run()).changed.sort()).toEqual(
    ["README.md", "readme-studio/footer.svg", "readme-studio/header.svg", "readme-studio/stats.svg", "readme-studio/stats.title.svg"]);
  expect(await run()).toEqual({ changed: [], warnings: [] });
  await write("README.md", (await read("README.md")).replaceAll("\n", "\r\n"));
  expect((await run()).changed).toEqual([]);
});

it("does not ask for profile details with the limited token", async () => {
  await write("profile.config.json", JSON.stringify(config));
  await run();
  expect(queries.filter((q) => q.includes('"details"'))).toEqual([expect.stringContaining('"details":false')]);
});

it("keeps the user's own text and files, and deletes only cards that left the page", async () => {
  await write("profile.config.json", JSON.stringify(config));
  await run();
  await write("README.md", `# Mine\n\n${await read("README.md")}\nThe end\n`);
  await write("readme-studio/photo.svg", "<svg/>");
  await write("profile.config.json", JSON.stringify({ ...config, blocks: config.blocks.slice(0, 2) }));
  expect((await run()).changed.sort()).toEqual(["README.md", "readme-studio/footer.svg"]);
  const readme = await read("README.md");
  expect(readme.startsWith("# Mine\n\n<!-- readme-studio:start -->")).toBe(true);
  expect(readme.endsWith("<!-- readme-studio:end -->\n\nThe end\n")).toBe(true);
  expect(await read("readme-studio/photo.svg")).toBe("<svg/>");
  await expect(read("readme-studio/footer.svg")).rejects.toThrow("ENOENT");
});

it("never overwrites a README without markers", async () => {
  await write("profile.config.json", JSON.stringify(config));
  await write("README.md", "# Handmade");
  const { changed, warnings } = await run();
  expect(changed).not.toContain("README.md");
  expect(warnings).toHaveLength(1);
  expect(await read("README.md")).toBe("# Handmade");
});

it("explains what is wrong with the config and writes nothing", async () => {
  await expect(run()).rejects.toThrow("profile.config.json was not found");
  await write("profile.config.json", "{");
  await expect(run()).rejects.toThrow("not valid JSON");
  await write("profile.config.json", JSON.stringify({ ...config, theme: "pink" }));
  await expect(run()).rejects.toThrow("theme:");
  await expect(read("README.md")).rejects.toThrow("ENOENT");
});

it("has an up to date build (run pnpm build:action)", async () => {
  const committed = (await readFile(new URL("../dist/index.js", import.meta.url), "utf8")).replaceAll("\r\n", "\n");
  expect(committed === (await bundle({ write: false }))).toBe(true);
});
