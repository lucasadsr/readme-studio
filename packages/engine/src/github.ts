export interface Repo {
  name: string;
  url: string;
  description: string;
  language: string | null;
  topics: string[];
  stars: number;
}

export interface GitHubData {
  login: string;
  name: string | null;
  bio: string | null;
  location: string | null;
  company: string | null;
  website: string | null;
  socials: { label: string; url: string }[];
  since: number;
  /** Pinned repositories, or the most starred ones when nothing is pinned. */
  featured: Repo[];
  contributions: { total: number; lastYear: number };
  repos: number;
  /** Whether private repositories are part of the numbers. */
  includesPrivate: boolean;
  stars: number;
  languages: { name: string; color: string | null; percent: number }[];
  weeks: { date: string; count: number }[][];
  /** The public repository named after the user, whose README GitHub shows on the profile. */
  profileRepo: { branch: string } | null;
}

export class UserNotFoundError extends Error {
  constructor(login: string) {
    super(`GitHub user not found: ${login}`);
    this.name = "UserNotFoundError";
  }
}

// Markup, styling and config are left out of the language chart
const IGNORED = new Set([
  "HTML", "CSS", "SCSS", "MDX", "Dockerfile", "Shell", "Makefile", "PLpgSQL", "Jupyter Notebook", "Procfile",
]);
/** How many repositories, by stars, count towards the language chart. */
export const LANGUAGE_REPOS = 100;
/** GitHub gives up after about 10 s, and old accounts need that long for all years at once. */
const YEARS_PER_QUERY = 3;
const RETRIES = 2;

const REPO_FIELDS = `name url description stargazerCount isPrivate primaryLanguage{name}
  repositoryTopics(first:6){nodes{topic{name}}}`;

interface RawRepo {
  name: string; url: string; description: string | null; stargazerCount: number; isPrivate: boolean;
  primaryLanguage: { name: string } | null;
  repositoryTopics: { nodes: { topic: { name: string } }[] };
}
interface RawRepoWithLanguages extends RawRepo {
  languages: { edges: { size: number; node: { name: string; color: string | null } }[] };
}
interface RawCalendar {
  contributionCalendar: {
    totalContributions: number;
    weeks: { contributionDays: { date: string; contributionCount: number }[] }[];
  };
}

export interface FetchOptions {
  token: string;
  /** Only the user's own Action should turn this on, never a shared server. */
  includePrivate?: boolean;
  /**
   * Pinned repositories and social accounts. Only a new page needs them, so the
   * Action skips them and asks less from its limited token.
   */
  details?: boolean;
  fetch?: typeof fetch;
  now?: Date;
  /** Wait before the first retry; it doubles each time. */
  retryDelay?: number;
}

export async function fetchGitHubData(login: string, options: FetchOptions): Promise<GitHubData> {
  const { token, includePrivate = false, details = true, fetch: request = fetch, now = new Date(), retryDelay = 500 } = options;

  async function send(url: string, body?: unknown): Promise<Response> {
    for (let attempt = 0; ; attempt++) {
      const res = await request(url, {
        method: body ? "POST" : "GET",
        headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "readme-studio" },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(20_000),
      });
      if (res.ok) return res;
      if (res.status === 401) throw new Error("GitHub refused the token. It may be wrong or expired.");
      if (res.status < 500 || attempt === RETRIES) throw new Error(`GitHub API answered ${res.status}`);
      await new Promise((resolve) => setTimeout(resolve, retryDelay * 2 ** attempt));
    }
  }

  async function gql<T>(query: string, variables: Record<string, unknown>): Promise<T> {
    const res = await send("https://api.github.com/graphql", { query, variables });
    const body = (await res.json()) as { data?: T; errors?: { type?: string; message: string }[] };
    if (body.errors?.some((e) => e.type === "NOT_FOUND")) throw new UserNotFoundError(login);
    if (body.errors?.length || !body.data) throw new Error(body.errors?.[0]?.message ?? "Empty GitHub API response");
    return body.data;
  }

  /** The most starred repositories, with everything the cards need. */
  async function topRepos() {
    type Result = { user: { all: { totalCount: number }; repositories: { totalCount: number; nodes: RawRepoWithLanguages[] } } };
    const { user } = await gql<Result>(
      `query($u:String!,$p:RepositoryPrivacy){user(login:$u){
        all:repositories(privacy:PUBLIC,ownerAffiliations:OWNER){totalCount}
        repositories(first:${LANGUAGE_REPOS},privacy:$p,ownerAffiliations:OWNER,isFork:false,orderBy:{field:STARGAZERS,direction:DESC}){
          totalCount
          nodes{${REPO_FIELDS} languages(first:12,orderBy:{field:SIZE,direction:DESC}){edges{size node{name color}}}}}}}`,
      { u: login, p: includePrivate ? null : "PUBLIC" },
    );
    const { nodes, totalCount: count } = user.repositories;
    const stars = count > nodes.length
      ? await allStars(user.all.totalCount)
      : nodes.reduce((sum, r) => sum + r.stargazerCount, 0);
    return { nodes, count, stars };
  }

  /** GraphQL pages only load one after the other. REST pages are numbered, so they can load together. */
  async function allStars(publicRepos: number): Promise<number> {
    const pages = await Promise.all(Array.from({ length: Math.ceil(publicRepos / 100) }, async (_, i) => {
      const res = await send(`https://api.github.com/users/${login}/repos?type=owner&per_page=100&page=${i + 1}`);
      return (await res.json()) as { fork: boolean; stargazers_count: number }[];
    }));
    return pages.flat().reduce((sum, r) => sum + (r.fork ? 0 : r.stargazers_count), 0);
  }

  async function findProfileRepo(): Promise<GitHubData["profileRepo"]> {
    if (!details) return null;
    try {
      const res = await send(`https://api.github.com/repos/${login}/${login}`);
      const repo = (await res.json()) as { private: boolean; default_branch: string };
      return repo.private ? null : { branch: repo.default_branch };
    } catch {
      return null; // Most often it does not exist yet. It only changes a link, so other errors do not matter either
    }
  }

  type Profile = { user: {
    login: string; name: string | null; bio: string | null; location: string | null; company: string | null;
    websiteUrl: string | null; createdAt: string;
    socialAccounts?: { nodes: { provider: string; displayName: string; url: string }[] };
    pinnedItems?: { nodes: Partial<RawRepo>[] };
    last: RawCalendar;
  } };
  const [{ user }, repos, ownRepo] = await Promise.all([
    gql<Profile>(
      `query($u:String!,$from:DateTime!,$to:DateTime!,$details:Boolean!){user(login:$u){
        login name bio location company websiteUrl createdAt
        socialAccounts(first:6)@include(if:$details){nodes{provider displayName url}}
        pinnedItems(first:6,types:REPOSITORY)@include(if:$details){nodes{... on Repository{${REPO_FIELDS}}}}
        last:contributionsCollection(from:$from,to:$to){contributionCalendar{totalContributions
          weeks{contributionDays{date contributionCount}}}}}}`,
      { u: login, from: new Date(now.getTime() - 364 * 86_400_000).toISOString(), to: now.toISOString(), details },
    ),
    topRepos(),
    findProfileRepo(),
  ]);

  const since = new Date(user.createdAt).getUTCFullYear();
  const years = Array.from({ length: now.getUTCFullYear() - since + 1 }, (_, i) => since + i);
  const groups = Array.from({ length: Math.ceil(years.length / YEARS_PER_QUERY) }, (_, i) =>
    years.slice(i * YEARS_PER_QUERY, (i + 1) * YEARS_PER_QUERY));
  const perYear = (await Promise.all(groups.map((group) =>
    gql<{ user: Record<string, RawCalendar> }>(
      `query($u:String!){user(login:$u){${group.map((y) =>
        `y${y}:contributionsCollection(from:"${y}-01-01T00:00:00Z",to:"${y}-12-31T23:59:59Z"){contributionCalendar{totalContributions}}`,
      ).join(" ")}}}`,
      { u: login },
    )))).flatMap((r) => Object.values(r.user));

  const pinned = (user.pinnedItems?.nodes ?? []).filter((r): r is RawRepo => Boolean(r.name) && (includePrivate || !r.isPrivate));
  const profileRepo = user.login.toLowerCase();
  const featured = pinned.length ? pinned : repos.nodes.filter((r) => !r.isPrivate && r.name.toLowerCase() !== profileRepo);

  return {
    login: user.login,
    name: user.name?.trim() || null,
    bio: user.bio?.trim() || null,
    location: user.location?.trim() || null,
    company: user.company?.trim() || null,
    website: user.websiteUrl?.trim() || null,
    socials: (user.socialAccounts?.nodes ?? []).map((s) => ({
      label: s.provider === "GENERIC" ? s.displayName : s.provider.charAt(0) + s.provider.slice(1).toLowerCase(),
      url: s.url,
    })),
    since,
    featured: featured.slice(0, 6).map((r) => ({
      name: r.name, url: r.url, description: r.description ?? "", language: r.primaryLanguage?.name ?? null,
      topics: r.repositoryTopics.nodes.map((n) => n.topic.name), stars: r.stargazerCount,
    })),
    contributions: {
      total: perYear.reduce((sum, y) => sum + y.contributionCalendar.totalContributions, 0),
      lastYear: user.last.contributionCalendar.totalContributions,
    },
    repos: repos.count,
    includesPrivate: includePrivate,
    stars: repos.stars,
    languages: languageShare(repos.nodes),
    weeks: user.last.contributionCalendar.weeks.map((w) =>
      w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount }))),
    profileRepo: ownRepo,
  };
}

/** Every repository weighs the same, so one huge project does not dominate the chart. */
export function languageShare(repos: Pick<RawRepoWithLanguages, "languages">[]): GitHubData["languages"] {
  const share = new Map<string, { color: string | null; value: number }>();
  for (const repo of repos) {
    const edges = repo.languages.edges.filter((e) => !IGNORED.has(e.node.name));
    const size = edges.reduce((sum, e) => sum + e.size, 0);
    if (!size) continue;
    for (const e of edges) {
      const entry = share.get(e.node.name) ?? { color: e.node.color, value: 0 };
      entry.value += e.size / size;
      share.set(e.node.name, entry);
    }
  }
  const total = [...share.values()].reduce((sum, e) => sum + e.value, 0);
  return [...share]
    .map(([name, e]) => ({ name, color: e.color, percent: (e.value * 100) / total }))
    .sort((a, b) => b.percent - a.percent);
}
