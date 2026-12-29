import type { GitHubData } from "./github";

/** Written between braces in any text, such as "{repos} repositories", and filled in on every update. */
export const liveValues = {
  repos: (d) => d.repos.toLocaleString("en-US"),
  stars: (d) => d.stars.toLocaleString("en-US"),
  contributions: (d) => d.contributions.total.toLocaleString("en-US"),
  languages: (d) => d.languages.slice(0, 3).map((l) => l.name).join(" · "),
} satisfies Record<string, (data: GitHubData) => string>;

const PATTERN = new RegExp(`\\{(${Object.keys(liveValues).join("|")})\\}`, "g");

/** Fills in every text of a block. Links stay as they are. */
export function fillLive<T>(value: T, data: GitHubData): T {
  if (typeof value === "string") {
    return value.replace(PATTERN, (_, name: keyof typeof liveValues) => liveValues[name](data)) as T;
  }
  if (Array.isArray(value)) return value.map((v) => fillLive(v, data)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, k === "url" ? v : fillLive(v, data)])) as T;
  }
  return value;
}
