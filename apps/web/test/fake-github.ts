import { createHash } from "node:crypto";

const sha1 = (content: Buffer) => createHash("sha1").update(`blob ${content.length}\0`).update(content).digest("hex");
const json = (body: unknown, status = 200) => Response.json(body, { status });

/** The parts of GitHub that publishing uses, in memory. Anything else is answered with null. */
export class FakeGitHub {
  login = "ada-example";
  site = "http://localhost:3000";
  app = { slug: "studio-test", clientId: "Iv1.test", clientSecret: "test-secret" };
  repo: { files: Map<string, Buffer>; commits: number; isPrivate: boolean; isArchived: boolean } | null = null;
  installed = false;
  /** Whether the installation reaches the profile repository. */
  access = false;
  /** GitHub documents `state` for the plain installation address only. */
  losesState = false;
  /** Runs before a commit is accepted, to play the part of someone else committing. */
  beforeCommit: (() => void) | null = null;
  tokens = new Set<string>();
  requests: { method: string; path: string; body: any }[] = [];
  private codes = new Map<string, { challenge: string | null }>();
  private count = 0;

  create(files: Record<string, string> = {}, options: { isPrivate?: boolean; isArchived?: boolean } = {}) {
    const entries = Object.entries(files).map(([path, text]) => [path, Buffer.from(text)] as const);
    this.repo = { files: new Map(entries), commits: entries.length ? 1 : 0, isPrivate: false, isArchived: false, ...options };
  }
  read = (path: string) => this.repo?.files.get(path)?.toString() ?? null;
  paths = () => [...(this.repo?.files.keys() ?? [])].sort();
  signIn() {
    const token = `ghu_test_${++this.count}`;
    this.tokens.add(token);
    return token;
  }

  private back(url: URL, extra: Record<string, string>, challenge: string | null = null) {
    const code = `code-${++this.count}`;
    this.codes.set(code, { challenge });
    const state = url.searchParams.get("state");
    return new Response(null, { status: 302, headers: { Location: `${this.site}/api/github/callback?${new URLSearchParams({ code, ...extra, ...(state && { state }) })}` } });
  }
  private tree(folder: string) {
    if (!this.repo?.commits) return null;
    const inside = [...this.repo.files].filter(([path]) => path.startsWith(folder) && !path.slice(folder.length).includes("/"));
    return inside.length ? { entries: inside.map(([path, content]) => ({ name: path.slice(folder.length), oid: sha1(content) })) } : null;
  }

  async handle(request: Request): Promise<Response | null> {
    const url = new URL(request.url);
    const text = await request.clone().text();
    let body: any = null;
    try { body = JSON.parse(text); } catch { /* Not every request has a body */ }
    this.requests.push({ method: request.method, path: url.pathname, body });
    const token = request.headers.get("authorization")?.replace("Bearer ", "") ?? "";
    const own = `/repos/${this.login}/${this.login}`;

    if (url.pathname.startsWith(`/apps/${this.app.slug}/installations/new`)) {
      this.installed = true;
      this.access = url.searchParams.has("repository_ids[]");
      if (this.losesState) url.searchParams.delete("state");
      return this.back(url, { installation_id: "1", setup_action: "install" });
    }
    if (url.pathname === "/login/oauth/authorize") {
      if (url.searchParams.get("redirect_uri") !== `${this.site}/api/github/callback`) return new Response("redirect_uri mismatch", { status: 400 });
      return this.back(url, {}, url.searchParams.get("code_challenge"));
    }
    if (url.pathname === "/login/oauth/access_token") {
      const code = this.codes.get(body.code);
      this.codes.delete(body.code);
      const proof = body.code_verifier ? createHash("sha256").update(body.code_verifier).digest("base64url") : null;
      if (body.client_secret !== this.app.clientSecret) return json({ error: "incorrect_client_credentials" });
      if (!code || proof !== code.challenge) return json({ error: "bad_verification_code" });
      return json({ access_token: this.signIn(), expires_in: 28800, token_type: "bearer" });
    }
    if (url.pathname === `/applications/${this.app.clientId}/token`) {
      this.tokens.delete(body.access_token);
      return new Response(null, { status: 204 });
    }
    if (url.pathname === "/user") return this.tokens.has(token) ? json({ login: this.login }) : json({ message: "Bad credentials" }, 401);
    if (url.pathname.toLowerCase() === own.toLowerCase()) {
      return this.repo && !this.repo.isPrivate ? json({ id: 42, owner: { id: 7 } }) : json({ message: "Not Found" }, 404);
    }
    if (url.pathname.startsWith(`${own}/contents/`) && request.method === "PUT") {
      if (!this.access) return json({ message: "Resource not accessible by integration" }, 403);
      this.repo!.files.set(url.pathname.slice(`${own}/contents/`.length), Buffer.from(body.content, "base64"));
      this.repo!.commits++;
      return json({}, 201);
    }
    if (url.pathname === "/graphql") return this.graphql(token, body);
    return null;
  }

  private graphql(token: string, { query, variables }: { query: string; variables: any }): Response | null {
    const isCommit = query.includes("createCommitOnBranch");
    if (!isCommit && !query.includes("isArchived") && !query.includes("isTruncated")) return null;
    if (!this.tokens.has(token)) return json({ message: "Bad credentials" }, 401);
    const { repo } = this;
    if (query.includes("isTruncated")) {
      return json({ data: { repository: { object: { text: this.read(variables.file.replace("HEAD:", "")), isTruncated: false } } } });
    }
    if (!isCommit) {
      if (!repo) return json({ data: { repository: null }, errors: [{ type: "NOT_FOUND", message: "Could not resolve to a Repository" }] });
      return json({
        data: {
          repository: {
            isPrivate: repo.isPrivate, isArchived: repo.isArchived,
            defaultBranchRef: repo.commits ? { name: "main", target: { oid: `head-${repo.commits}` } } : null,
            root: this.tree(""), assets: this.tree("readme-studio/"), workflows: this.tree(".github/workflows/"),
          },
        },
      });
    }
    const { branch, expectedHeadOid, fileChanges } = variables.input;
    if (!this.access) return json({ data: { createCommitOnBranch: null }, errors: [{ type: "FORBIDDEN", message: "Resource not accessible by integration" }] });
    this.beforeCommit?.();
    if (branch.repositoryNameWithOwner !== `${this.login}/${this.login}` || branch.branchName !== "main") throw new Error("Wrong branch");
    if (expectedHeadOid !== `head-${repo!.commits}`) {
      return json({ data: { createCommitOnBranch: null }, errors: [{ type: "STALE_DATA", message: "Expected branch to point to another commit" }] });
    }
    for (const { path } of fileChanges.deletions) if (!repo!.files.delete(path)) throw new Error(`${path} does not exist`);
    for (const { path, contents } of fileChanges.additions) repo!.files.set(path, Buffer.from(contents, "base64"));
    repo!.commits++;
    return json({ data: { createCommitOnBranch: { commit: { oid: `head-${repo!.commits}` } } } });
  }
}
