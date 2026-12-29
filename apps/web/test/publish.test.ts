import { createBlock, type GitHubData, terminalPreset } from "@readme-studio/engine";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as callback } from "@/app/api/github/callback/route";
import { GET as connect } from "@/app/api/github/connect/route";
import { POST as post } from "@/app/api/github/publish/route";
import { DELETE as signOut } from "@/app/api/github/session/route";
import { buildFiles } from "@/lib/export";
import { seal, SESSION, unseal } from "@/lib/server/app";
import { blobId, isPlaceholder, publishReadme, RefusedError, SignedOutError } from "@/lib/server/publish";
import { FakeGitHub } from "./fake-github";

const data: GitHubData = {
  login: "ada-example", name: "Ada", bio: "Engineer", location: null, company: null, website: null, socials: [], since: 2020,
  featured: [{ name: "compass", url: "https://github.com/ada/compass", description: "", language: "Go", topics: [], stars: 1 }],
  contributions: { total: 1, lastYear: 1 }, repos: 1, includesPrivate: false, stars: 1,
  languages: [{ name: "Go", color: "#00ADD8", percent: 100 }], weeks: [[{ date: "2026-01-04", count: 1 }]], profileRepo: null,
};
const config = terminalPreset(data);
const site = "http://localhost:3000";
let github: FakeGitHub;

beforeEach(() => {
  github = new FakeGitHub();
  vi.stubEnv("GITHUB_APP_SLUG", github.app.slug);
  vi.stubEnv("GITHUB_APP_CLIENT_ID", github.app.clientId);
  vi.stubEnv("GITHUB_APP_CLIENT_SECRET", github.app.clientSecret);
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const answer = await github.handle(new Request(url, init));
    if (!answer) throw new Error(`Unexpected request to ${url}`);
    return answer;
  });
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** A browser that keeps cookies between the steps. */
class Browser {
  jar = new Map<string, string>();
  request(path: string, init: RequestInit = {}) {
    const cookie = [...this.jar].map(([name, value]) => `${name}=${value}`).join("; ");
    return new Request(new URL(path, site), { ...init, headers: { cookie, ...init.headers } });
  }
  keep(response: Response) {
    for (const line of response.headers.getSetCookie()) {
      expect(line).toMatch(/; HttpOnly; SameSite=Lax/);
      const [, name, value] = line.match(/^(\w+)=([^;]*)/)!;
      if (line.includes("Max-Age=0")) this.jar.delete(name!);
      else this.jar.set(name!, value!);
    }
    return response.headers.get("location");
  }
  /** Leaves through /connect, lets GitHub answer, and follows the way back until the site takes over. */
  async connect(mode?: string) {
    let next = this.keep(await connect(this.request(`/api/github/connect?username=ada-example${mode ? `&mode=${mode}` : ""}`)))!;
    const visited = [next];
    for (let i = 0; i < 6 && next !== "/" && !next.startsWith("/?"); i++) {
      const route = next.includes("/api/github/callback") ? callback : next.startsWith("/api/github/connect") ? connect : null;
      next = route ? this.keep(await route(this.request(next)))! : (await github.handle(new Request(next)))!.headers.get("location")!;
      visited.push(next);
    }
    return visited;
  }
  publish(body: unknown, origin = site) {
    return post(this.request("/api/github/publish", { method: "POST", body: JSON.stringify(body), headers: { origin } }));
  }
}

describe("connecting", () => {
  it("installs with the profile repository chosen, and keeps the token out of reach", async () => {
    github.create({ "README.md": "# ada-example" });
    const browser = new Browser();
    const visited = await browser.connect();
    expect(visited[0]).toContain("/apps/studio-test/installations/new/permissions?suggested_target_id=7&repository_ids%5B%5D=42&state=");
    expect(visited.at(-1)).toBe("/?github=connected");
    const [token] = github.tokens;
    expect([...browser.jar.values()].join()).not.toContain(token);
    expect(Buffer.from(browser.jar.get(SESSION)!, "base64url").toString("latin1")).not.toContain(token);
    expect(unseal(github.app, SESSION, browser.request("/"))).toEqual({ token, login: "ada-example" });
    expect(github.requests.find((r) => r.path.endsWith("access_token"))!.body.repository_id).toBe("42");
    // The second time it is only a sign-in
    expect((await browser.connect())[0]).toContain("/login/oauth/authorize?");
  });

  it("signs in again by itself when GitHub drops the state of the installation", async () => {
    github.create({ "README.md": "x" });
    github.losesState = true;
    const visited = await new Browser().connect("install");
    expect(visited.some((url) => url.includes("/login/oauth/authorize?"))).toBe(true);
    expect(visited.at(-1)).toBe("/?github=connected");
    expect(github.requests.filter((r) => r.path.endsWith("access_token"))).toHaveLength(1);
  });

  it("does not trust a code that it did not ask for", async () => {
    const browser = new Browser();
    expect(browser.keep(await callback(browser.request("/api/github/callback?code=stolen&state=guess")))).toBe("/?github=expired");
    expect(browser.keep(await callback(browser.request("/api/github/callback?code=stolen&installation_id=1&setup_action=install")))).toBe("/?github=expired");
    browser.keep(await connect(browser.request("/api/github/connect?username=ada-example&mode=signin")));
    expect(browser.keep(await callback(browser.request("/api/github/callback?code=stolen&state=guess")))).toBe("/?github=expired");
    expect(github.requests.some((r) => r.path.endsWith("access_token"))).toBe(false);
    expect(browser.jar.has(SESSION)).toBe(false);
  });

  it("goes back when the person changes their mind or the username is odd", async () => {
    const browser = new Browser();
    expect(browser.keep(await callback(browser.request("/api/github/callback?error=access_denied")))).toBe("/?github=cancelled");
    expect(browser.keep(await connect(browser.request("/api/github/connect?username=../evil")))).toBe("/");
  });

  it("rejects cookies that are changed, old or meant for something else", () => {
    const { app } = github;
    const open = (value: string, name = SESSION) => unseal(app, name, new Request(site, { headers: { cookie: `${name}=${value}` } }));
    const good = seal(app, SESSION, { login: "ada" }, 60);
    expect(open(good)).toEqual({ login: "ada" });
    expect(open(`${good.slice(0, -4)}AAAA`)).toBeNull();
    expect(open(seal(app, SESSION, { login: "ada" }, -1))).toBeNull();
    expect(open(good, "rs_pending")).toBeNull();
    expect(open("nonsense")).toBeNull();
  });

  it("signs out and makes the token useless", async () => {
    github.create({ "README.md": "x" });
    const browser = new Browser();
    await browser.connect();
    expect((await signOut(browser.request("/api/github/session", { method: "DELETE", headers: { origin: "https://evil.example" } }))).status).toBe(403);
    expect(github.tokens.size).toBe(1);
    browser.keep(await signOut(browser.request("/api/github/session", { method: "DELETE", headers: { origin: site } })));
    expect(github.tokens.size).toBe(0);
    expect(browser.jar.has(SESSION)).toBe(false);
  });
});

describe("the publish request", () => {
  it("asks for the repository first and the connection second", async () => {
    const browser = new Browser();
    expect(await (await browser.publish({ config })).json()).toEqual({ step: "repository" });
    github.create();
    expect(await (await browser.publish({ config })).json()).toEqual({ step: "connect", returning: false });
  });

  it("refuses other sites, broken pages and other people's profiles", async () => {
    github.create({ "README.md": "x" });
    const browser = new Browser();
    await browser.connect();
    expect((await browser.publish({ config }, "https://evil.example")).status).toBe(403);
    expect((await browser.publish({ config: { ...config, blocks: [{ type: "links", items: [{ url: "javascript:alert(1)" }] }] } })).status).toBe(400);
    expect(await (await browser.publish({ config: { ...config, username: "torvalds" } })).json()).toEqual({ step: "account", login: "ada-example" });
    expect(github.repo!.commits).toBe(1);
  });

  it("says so when the server has no app", async () => {
    vi.stubEnv("GITHUB_APP_CLIENT_ID", "");
    expect((await new Browser().publish({ config })).status).toBe(501);
  });
});

describe("publishReadme", () => {
  const run = (page = config, existing?: "replace" | "keep") => publishReadme(token, github.login, page, async () => data, existing);
  let token: string;
  beforeEach(() => {
    token = github.signIn();
    github.access = true;
  });

  it("writes everything in one commit, and nothing when nothing changed", async () => {
    github.create({ "README.md": "## Hi there 👋\n\n<!--\n**ada-example/ada-example** is a ✨ _special_ ✨ repository\n-->\n", "LICENSE": "MIT" });
    expect(await run()).toEqual({ step: "done", changed: true, isPrivate: false });
    expect(github.repo!.commits).toBe(2);
    const files = buildFiles(config, data);
    expect(github.paths()).toEqual([...Object.keys(files), "LICENSE"].sort());
    for (const [path, content] of Object.entries(files)) expect(github.read(path)).toBe(content);
    expect(await run()).toEqual({ step: "done", changed: false, isPrivate: false });
    expect(github.repo!.commits).toBe(2);
  });

  it("starts an empty repository", async () => {
    github.create();
    expect(await run()).toMatchObject({ step: "done", changed: true });
    expect(github.paths()).toEqual(Object.keys(buildFiles(config, data)).sort());
  });

  it("asks before touching a README the person wrote", async () => {
    const mine = '# My page\r\n\r\n<img src="profile/stats.svg">\r\n';
    const files = { "README.md": mine, "profile/stats.svg": "<svg>mine</svg>" };
    github.create(files);
    expect(await run()).toEqual({ step: "readme" });
    expect(github.repo!.commits).toBe(1);

    await run(config, "keep");
    expect(github.read("README.md")).toMatch(/^<!-- readme-studio:start -->[\s\S]+<!-- readme-studio:end -->\n\n# My page\n/);
    expect(github.read("profile/stats.svg")).toBe("<svg>mine</svg>");
    // From now on only the part between the markers changes
    await run({ ...config, theme: "violet" });
    expect(github.read("README.md")).toContain("# My page");

    github.create(files);
    await run(config, "replace");
    expect(github.read("README.md")).toBe(buildFiles(config, data)["README.md"]);
    expect(github.read("profile/stats.svg")).toBe("<svg>mine</svg>");
  });

  it("deletes the cards of blocks that left, and only those", async () => {
    github.create({ "README.md": "", "readme-studio/mine.svg": "<svg/>" });
    const work = createBlock("work", data, []);
    await run({ ...config, blocks: [...config.blocks, work] });
    expect(github.read("readme-studio/work.svg")).toContain("<svg");
    await run();
    expect(github.read("readme-studio/work.svg")).toBeNull();
    expect(github.read("readme-studio/mine.svg")).toBe("<svg/>");
  });

  it("does not leave two READMEs that differ in case", async () => {
    github.create({ "readme.md": "# Mine" });
    await run(config, "keep");
    expect(github.paths()).not.toContain("readme.md");
    expect(github.read("README.md")).toContain("# Mine");
  });

  it("reads again when someone commits in between", async () => {
    github.create({ "README.md": "" });
    github.beforeCommit = () => {
      github.beforeCommit = null;
      github.repo!.files.set("notes.md", Buffer.from("new"));
      github.repo!.commits++;
    };
    expect(await run()).toMatchObject({ step: "done", changed: true });
    expect(github.read("notes.md")).toBe("new");
  });

  it("explains what is in the way", async () => {
    expect(await run()).toEqual({ step: "repository" });
    github.create({ "README.md": "" }, { isPrivate: true });
    expect(await run()).toEqual({ step: "done", changed: true, isPrivate: true });
    github.create({ "README.md": "" }, { isArchived: true });
    await expect(run()).rejects.toThrow(RefusedError);
    github.access = false;
    github.create({ "README.md": "" });
    expect(await run()).toEqual({ step: "access" });
    github.create();
    expect(await run()).toEqual({ step: "access" });
    github.tokens.clear();
    await expect(run()).rejects.toThrow(SignedOutError);
  });

  it("knows Git's names for files and GitHub's sample texts", () => {
    expect(blobId("hello\n")).toBe("ce013625030ba8dba906f756967f9e9ca394464a");
    expect(isPlaceholder("# Ada-Example\n", "ada-example")).toBe(true);
    expect(isPlaceholder("### Hi there 👋\nI build compasses", "ada-example")).toBe(false);
  });
});
