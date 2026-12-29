import { type Block, type Config, type GitHubData, render, type Section, type ThemeName } from "@readme-studio/engine";

const DAY = 86_400_000;
const start = Date.UTC(2026, 0, 4);
/** A believable year: busier on weekdays, with quiet weeks here and there. */
const sampleWeeks = Array.from({ length: 52 }, (_, w) =>
  Array.from({ length: 7 }, (_, d) => {
    const mood = Math.sin(w * 0.55) + Math.sin(w * 0.21 + 2);
    const noise = ((w * 7 + d) * 7919) % 11;
    return { date: new Date(start + (w * 7 + d) * DAY).toISOString().slice(0, 10), count: Math.max(0, Math.round(mood * 4 + noise - (d % 6 ? 2 : 8))) };
  }));
const lastYear = sampleWeeks.flat().reduce((sum, day) => sum + day.count, 0);

const dataFor = (login: string): GitHubData => ({
  login, name: null, bio: null, location: null, company: null, website: null, socials: [], since: 2020, featured: [],
  contributions: { total: lastYear * 4, lastYear }, repos: 48, includesPrivate: false, stars: 312,
  languages: [
    { name: "TypeScript", color: "#3178c6", percent: 46 }, { name: "Go", color: "#00ADD8", percent: 23 },
    { name: "Python", color: "#3572A5", percent: 18 }, { name: "Rust", color: "#dea584", percent: 13 },
  ],
  weeks: sampleWeeks, profileRepo: null,
});

export const sampleData = dataFor("your-name");

/** The texts explain what each card will hold. */
const rest: Block[] = [
  { id: "links", type: "links", items: ["GitHub", "Website", "LinkedIn"].map((label) => ({ label, url: "https://github.com" })) },
  {
    id: "about", type: "about", title: { command: "whoami", label: "About" }, bio: "A few lines about you. They start from your GitHub bio.",
    facts: [{ label: "company", value: "Your company" }, { label: "based in", value: "Your city" }, { label: "website", value: "your-site.com" }],
  },
  {
    id: "projects", type: "projects", title: { command: "ls ~/projects --featured", label: "Projects" },
    items: [
      { name: "Your pinned repo", description: "Each repository you pinned becomes a card with its description and topics.", status: "128 ★", stack: ["react", "nextjs"] },
      { name: "Another one", description: "Edit the text, the badge and the color, or add projects from anywhere.", status: "64 ★", stack: ["cli", "go"] },
    ].map((item) => ({ ...item, url: "https://github.com", kicker: "From GitHub" })),
  },
  { id: "stats", type: "stats", title: { command: "git shortlog --all", label: "Activity" } },
  { id: "languages", type: "languages", limit: 7 },
  { id: "heatmap", type: "heatmap" },
  {
    id: "work", type: "work", title: { command: "git log --career", label: "Experience" },
    jobs: [
      { period: "2024 — present", role: "Your current role", company: "Company", description: "What you build there, in a sentence or two.", stack: ["TypeScript", "React"] },
      { period: "2022 — 2024", role: "The one before", company: "Another company", description: "What you learned and shipped.", stack: ["Node.js"] },
    ],
  },
  {
    id: "steps", type: "steps", title: { command: "cat workflow.md", label: "Workflow" }, intro: "How you work, step by step.", tools: [],
    steps: [
      { name: "Plan", description: "What comes first" }, { name: "Build", description: "What comes next" }, { name: "Review", description: "How it ends" },
    ],
  },
  {
    id: "stack", type: "stack", title: { command: "cat package.json", label: "Tech stack" },
    groups: [
      { name: "Front-end", items: ["TypeScript", "React", "Next.js", "Tailwind CSS"] },
      { name: "Back-end", items: ["Node.js", "Go", "PostgreSQL"] },
    ],
  },
  { id: "footer", type: "footer", message: "exit 0 · thanks for stopping by" },
];

const configFor = (username: string, theme: ThemeName, blocks: Block[]): Config => ({
  version: 1, username, theme, prompt: { user: "you", host: "github" }, blocks,
});

export const sampleHeader = (username: string, loading: boolean): Block => ({
  id: "header", type: "header", name: username || "your-name", headline: "WHAT YOU DO, FROM YOUR BIO", tagline: "TYPESCRIPT · GO · PYTHON · RUST",
  phrases: loading ? ["reading your repositories"] : ["type your username to start"],
  facts: [
    { label: "user", value: username || "your-name" }, { label: "from", value: "your city" },
    { label: "stack", value: "{languages}" }, { label: "repos", value: "{repos}" }, { label: "since", value: "2020" },
  ],
});

/** Everything below the header. It does not depend on the username, so typing only redraws the header. */
export const sampleRest = (theme: ThemeName): Section[] => render(configFor("your-name", theme, rest), sampleData).sections;

export function sampleTop(username: string, theme: ThemeName, loading: boolean): Section {
  const login = username || "your-name";
  return render(configFor(login, theme, [sampleHeader(username, loading)]), dataFor(login)).sections[0]!;
}
