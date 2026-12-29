import { createHash } from "node:crypto";
import { ASSET_DIR, type Config, type GitHubData, mergeReadme, usedAssets } from "@readme-studio/engine";
import { buildFiles, CONFIG_FILE } from "@/lib/export";
import type { Existing, PublishStep } from "@/lib/publish";
import { WORKFLOW_FILE } from "@/lib/workflow";
import { API, apiHeaders } from "./app";

const README = "README.md";
const MESSAGE = "Update profile README with README Studio";

/** The token no longer works, so the person has to sign in again. */
export class SignedOutError extends Error {}
/** GitHub said no, for a reason the person should read. */
export class RefusedError extends Error {}
class NoAccessError extends Error {}
class MovedError extends Error {}

interface GraphQLError { type?: string; message: string }
interface Entry { name: string; oid: string }
interface Repository {
  isPrivate: boolean;
  isArchived: boolean;
  defaultBranchRef: { name: string; target: { oid: string } } | null;
  root: { entries: Entry[] } | null;
  assets: { entries: Entry[] } | null;
  workflows: { entries: Entry[] } | null;
}

async function graphql(token: string, query: string, variables: object) {
  const res = await fetch(`${API}/graphql`, {
    method: "POST", headers: { ...apiHeaders(token), "Content-Type": "application/json" }, cache: "no-store",
    body: JSON.stringify({ query, variables }),
  });
  if (res.status === 401) throw new SignedOutError();
  const body = await res.json().catch(() => null);
  if (!body || (!res.ok && !body.errors)) throw new Error(`GitHub answered ${res.status}`);
  return body as { data?: Record<string, any>; errors?: GraphQLError[] };
}

const REPOSITORY = `query ($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    isPrivate isArchived
    defaultBranchRef { name target { oid } }
    root: object(expression: "HEAD:") { ...Files }
    assets: object(expression: "HEAD:${ASSET_DIR}") { ...Files }
    workflows: object(expression: "HEAD:.github/workflows") { ...Files }
  }
}
fragment Files on Tree { entries { name oid } }`;

const README_TEXT = `query ($owner: String!, $name: String!, $file: String!) {
  repository(owner: $owner, name: $name) { object(expression: $file) { ... on Blob { text isTruncated } } }
}`;

const COMMIT = `mutation ($input: CreateCommitOnBranchInput!) { createCommitOnBranch(input: $input) { commit { oid } } }`;

async function readRepository(token: string, login: string): Promise<Repository | null> {
  const { data, errors } = await graphql(token, REPOSITORY, { owner: login, name: login });
  if (data?.repository) return data.repository;
  if (errors?.some((e) => e.type !== "NOT_FOUND")) throw new Error(errors[0]!.message);
  return null;
}

async function readReadme(token: string, login: string, file: string): Promise<string> {
  const { data, errors } = await graphql(token, README_TEXT, { owner: login, name: login, file: `HEAD:${file}` });
  const blob = data?.repository?.object;
  if (typeof blob?.text !== "string") throw new Error(errors?.[0]?.message ?? "The README could not be read");
  // Half a README would be written back without its other half
  if (blob.isTruncated) throw new RefusedError("Your current README is too long to update from here. Download the files instead.");
  return blob.text.replaceAll("\r\n", "\n");
}

/** GitHub cannot commit through GraphQL to a repository without commits, so the first file goes another way. */
async function firstCommit(token: string, login: string, content: string) {
  const res = await fetch(`${API}/repos/${login}/${login}/contents/${CONFIG_FILE}`, {
    method: "PUT", headers: { ...apiHeaders(token), "Content-Type": "application/json" }, cache: "no-store",
    body: JSON.stringify({ message: MESSAGE, content: Buffer.from(content).toString("base64") }),
  });
  if (res.status === 401) throw new SignedOutError();
  if (res.status === 403 || res.status === 404) throw new NoAccessError();
  if (!res.ok) throw new Error(`GitHub answered ${res.status} for the first commit`);
}

/** What GitHub writes in a new repository, which nobody would miss. */
export function isPlaceholder(readme: string, login: string): boolean {
  const text = readme.replace(/<!--[\s\S]*?-->/g, "").trim();
  return !text || /^#+ hi there 👋$/i.test(text) || text.toLowerCase() === `# ${login.toLowerCase()}`;
}

/** Whether the person wrote this README, and so has to say what happens to it. */
export const isTheirs = (readme: string, login: string) =>
  !isPlaceholder(readme, login) && mergeReadme(readme, readme) === null; // Null when it has no markers of ours

export function planReadme(current: string | null, generated: string, login: string, existing: Existing = "keep"): string {
  if (current === null || isPlaceholder(current, login)) return generated;
  return mergeReadme(current, generated) ?? (existing === "replace" ? generated : `${generated.trimEnd()}\n\n${current}`);
}

/** The name Git gives to a file with this content. */
export const blobId = (content: string) =>
  createHash("sha1").update(`blob ${Buffer.byteLength(content)}\0`).update(content).digest("hex");

async function attempt(token: string, login: string, config: Config, loadData: () => Promise<GitHubData>, existing?: Existing): Promise<PublishStep> {
  let repo = await readRepository(token, login);
  if (!repo) return { step: "repository" };
  if (repo.isArchived) throw new RefusedError(`${login}/${login} is archived. Unarchive it on GitHub, then try again.`);

  // Two files may differ only in case. The Action updates README.md, so any other spelling is renamed to it
  const oldNames = (repo.root?.entries ?? []).map((e) => e.name).filter((n) => n.toLowerCase() === "readme.md");
  const readmeName = oldNames.includes(README) ? README : oldNames[0];
  const current = readmeName ? await readReadme(token, login, readmeName) : null;
  if (current !== null && !existing && isTheirs(current, login)) return { step: "readme" };

  const files = buildFiles(config, await loadData());
  files[README] = planReadme(current, files[README]!, login, existing);

  if (!repo.defaultBranchRef) {
    await firstCommit(token, login, files[CONFIG_FILE]!);
    for (let i = 0; i < 5 && !repo?.defaultBranchRef; i++) {
      if (i) await new Promise((r) => setTimeout(r, 400));
      repo = await readRepository(token, login);
    }
    if (!repo?.defaultBranchRef) throw new Error("The first commit did not show up");
  }

  const onGitHub = new Map([
    ...(repo.root?.entries ?? []).map((e) => [e.name, e.oid] as const),
    ...(repo.assets?.entries ?? []).map((e) => [`${ASSET_DIR}/${e.name}`, e.oid] as const),
    ...(repo.workflows?.entries ?? []).map((e) => [`${WORKFLOW_FILE.slice(0, WORKFLOW_FILE.lastIndexOf("/"))}/${e.name}`, e.oid] as const),
  ]);
  const additions = Object.entries(files)
    .filter(([path, content]) => onGitHub.get(path) !== blobId(content))
    .map(([path, content]) => ({ path, contents: Buffer.from(content).toString("base64") }));
  // Cards that left the page. Only files the old README itself used are deleted
  const deletions = [
    ...(current ? usedAssets(current) : []).filter((path) => !(path in files) && onGitHub.has(path)),
    ...(readmeName && readmeName !== README ? [readmeName] : []),
  ].map((path) => ({ path }));
  const { isPrivate } = repo;
  if (!additions.length && !deletions.length) return { step: "done", changed: false, isPrivate };

  const { data, errors } = await graphql(token, COMMIT, {
    input: {
      branch: { repositoryNameWithOwner: `${login}/${login}`, branchName: repo.defaultBranchRef.name },
      expectedHeadOid: repo.defaultBranchRef.target.oid, message: { headline: MESSAGE }, fileChanges: { additions, deletions },
    },
  });
  if (data?.createCommitOnBranch?.commit) return { step: "done", changed: true, isPrivate };
  const error = errors?.[0];
  if (error?.type === "STALE_DATA") throw new MovedError();
  if (error?.type === "FORBIDDEN" || /not accessible by integration|workflows? permission/i.test(error?.message ?? "")) throw new NoAccessError();
  throw error ? new RefusedError(`GitHub did not accept the changes: ${error.message}`) : new Error("GitHub gave no answer for the commit");
}

/**
 * Writes the README, its cards, the config and the daily workflow in one commit. The files are
 * made here from the config, so a request can never choose what is written to a repository.
 */
export async function publishReadme(token: string, login: string, config: Config, loadData: () => Promise<GitHubData>, existing?: Existing): Promise<PublishStep> {
  try {
    return await attempt(token, login, config, loadData, existing).catch((error) => {
      // Someone committed in between, such as the daily update. Read again and repeat once
      if (error instanceof MovedError) return attempt(token, login, config, loadData, existing);
      throw error;
    });
  } catch (error) {
    if (error instanceof NoAccessError) return { step: "access" };
    throw error;
  }
}
