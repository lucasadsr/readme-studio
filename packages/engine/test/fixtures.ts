import type { GitHubData } from "../src";

function calendar(count: (day: number) => number): GitHubData["weeks"] {
  const start = Date.UTC(2026, 0, 4); // a Sunday
  return Array.from({ length: 53 }, (_, w) =>
    Array.from({ length: 7 }, (_, d) => ({
      date: new Date(start + (w * 7 + d) * 86_400_000).toISOString().slice(0, 10),
      count: count(w * 7 + d),
    })));
}

const repo = (name: string, over: Partial<GitHubData["featured"][number]> = {}) => ({
  name, url: `https://github.com/ada/${name}`, description: `What ${name} does`, language: "TypeScript",
  topics: ["react", "nextjs"], stars: 12, ...over,
});

export const typical: GitHubData = {
  login: "ada-example", name: "Ada Example", bio: "Software Engineer. I like small tools.",
  location: "Lisbon, Portugal", company: "@example", website: "ada.example.com",
  socials: [{ label: "Linkedin", url: "https://www.linkedin.com/in/ada-example" }],
  since: 2019, featured: [repo("compass"), repo("lantern"), repo("harbor")],
  contributions: { total: 4321, lastYear: 1234 }, repos: 42, includesPrivate: false, stars: 87,
  languages: [
    { name: "TypeScript", color: "#3178c6", percent: 61.2 },
    { name: "Go", color: "#00ADD8", percent: 28.8 },
    { name: "Python", color: "#3572A5", percent: 10 },
  ],
  weeks: calendar((d) => (d % 3 ? d % 11 : 0)), profileRepo: { branch: "main" },
};

/** A brand new account with nothing filled in. */
export const empty: GitHubData = {
  login: "new-user", name: null, bio: null, location: null, company: null, website: null, socials: [],
  since: 2026, featured: [], contributions: { total: 0, lastYear: 0 }, repos: 0, includesPrivate: false,
  stars: 0, languages: [], weeks: calendar(() => 0), profileRepo: null,
};

/** Everything that tends to break a layout or the markup. */
export const hostile: GitHubData = {
  ...typical,
  login: "a".repeat(39),
  name: 'Wolfeschlegelsteinhausenbergerdorff <script>alert("x")</script> & \u0007Sons',
  bio: `👩‍👩‍👧‍👦 日本語のプロフィール "quotes" & <b>tags</b>\r\n\r\n${"Supercalifragilisticexpialidocious".repeat(6)} ${"word ".repeat(80)}`,
  location: "Llanfairpwllgwyngyllgogerychwyrndrobwllllantysiliogogogoch, Wales, United Kingdom",
  company: "W".repeat(200),
  website: "javascript:alert(1)",
  socials: [
    { label: '"><img src=x>', url: 'https://example.com/?q="><script>' },
    { label: "Bad", url: "javascript:alert(1)" },
  ],
  featured: [
    repo("W".repeat(100), { description: "M".repeat(500), topics: ["a-very-long-topic-name-that-does-not-fit-anywhere", "x"], stars: 1_234_567 }),
    repo("empty", { description: "", language: null, topics: [], stars: 0 }),
  ],
  contributions: { total: 123_456_789, lastYear: 98_765_432 }, repos: 99_999, stars: 987_654_321,
  languages: Array.from({ length: 30 }, (_, i) => ({
    name: `Very Long Language Name ${i}`, color: i ? null : '"/><script>', percent: 100 / 30,
  })),
  weeks: calendar((d) => (d === 100 ? 100_000 : 1)),
};
