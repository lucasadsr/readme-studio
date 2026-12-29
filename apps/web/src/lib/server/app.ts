import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

/** Tests point these at a stand-in for GitHub. */
const WEB = process.env.GITHUB_WEB_URL || "https://github.com";
export const API = process.env.GITHUB_API_URL || "https://api.github.com";

export interface App { slug: string; clientId: string; clientSecret: string }

/** The GitHub App that publishes, or null while it is not set up. */
export function getApp(): App | null {
  const slug = process.env.GITHUB_APP_SLUG?.trim();
  const clientId = process.env.GITHUB_APP_CLIENT_ID?.trim();
  const clientSecret = process.env.GITHUB_APP_CLIENT_SECRET?.trim();
  return slug && clientId && clientSecret ? { slug, clientId, clientSecret } : null;
}

/** The address people use, which a proxy in front of the server may hide. */
export function siteOrigin(request: Request): string {
  const url = new URL(request.url);
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0] ?? url.protocol.slice(0, -1);
  return `${proto}://${request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host}`;
}

// ---- Cookies. What they hold is encrypted, so neither the browser nor a copied cookie jar shows the token

export interface Session { token: string; login: string }
export interface Pending { state: string; username: string; verifier?: string; repositoryId?: number }

const HOUR = 3600;
export const SESSION = "rs_session";
export const PENDING = "rs_pending";
/** Remembers that this browser went through the installation. It holds nothing else. */
export const LINKED = "rs_linked";
export const SESSION_TIME = 8 * HOUR;
export const PENDING_TIME = HOUR / 2;
export const LINKED_TIME = 365 * 24 * HOUR;

const keyFor = (app: App, name: string) => Buffer.from(hkdfSync("sha256", app.clientSecret, "", `readme-studio ${name}`, 32));

export function seal(app: App, name: string, value: object, seconds: number): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", keyFor(app, name), iv);
  const body = Buffer.concat([cipher.update(JSON.stringify({ value, until: Date.now() + seconds * 1000 })), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64url");
}

/** Null when the cookie is missing, too old, or was not made by this server. */
export function unseal<T>(app: App, name: string, request: Request): T | null {
  const sealed = readCookie(request, name);
  if (!sealed) return null;
  try {
    const bytes = Buffer.from(sealed, "base64url");
    const decipher = createDecipheriv("aes-256-gcm", keyFor(app, name), bytes.subarray(0, 12));
    decipher.setAuthTag(bytes.subarray(12, 28));
    const { value, until } = JSON.parse(Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString());
    return until > Date.now() ? value : null;
  } catch {
    return null;
  }
}

export const readCookie = (request: Request, name: string) =>
  request.headers.get("cookie")?.split(/; */).find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1);

/** Scripts cannot read these cookies, and only the publishing routes receive them. */
export function writeCookie(request: Request, name: string, value: string, seconds: number): string {
  const secure = siteOrigin(request).startsWith("https:") ? "; Secure" : "";
  return `${name}=${value}; Path=/api/github; Max-Age=${seconds}; HttpOnly; SameSite=Lax${secure}`;
}

export function redirect(location: string, cookies: string[] = []): Response {
  const headers = new Headers({ Location: location, "Cache-Control": "no-store" });
  for (const cookie of cookies) headers.append("Set-Cookie", cookie);
  return new Response(null, { status: 302, headers });
}

/** Other sites cannot make a browser send this header with their name replaced by ours. */
export const isOwnPage = (request: Request) => request.headers.get("origin") === siteOrigin(request);

// ---- GitHub

export const apiHeaders = (token?: string): Record<string, string> => ({
  Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "User-Agent": "readme-studio",
  ...(token && { Authorization: `Bearer ${token}` }),
});

/** Looks up the public repository whose README shows on a profile. */
export async function findProfileRepository(username: string): Promise<{ id: number; ownerId: number } | null> {
  const res = await fetch(`${API}/repos/${username}/${username}`, { headers: apiHeaders(process.env.GITHUB_TOKEN), cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GitHub answered ${res.status} for the profile repository`);
  const repo = await res.json();
  return { id: repo.id, ownerId: repo.owner.id };
}

export function installUrl(app: App, state: string, repository: { id: number; ownerId: number } | null): string {
  const base = `${WEB}/apps/${encodeURIComponent(app.slug)}/installations/new`;
  if (!repository) return `${base}?${new URLSearchParams({ state })}`;
  // Opens with the profile repository already chosen
  return `${base}/permissions?${new URLSearchParams({
    suggested_target_id: String(repository.ownerId), "repository_ids[]": String(repository.id), state,
  })}`;
}

export const signInUrl = (app: App, params: Record<string, string>) =>
  `${WEB}/login/oauth/authorize?${new URLSearchParams({ client_id: app.clientId, ...params })}`;

export async function exchangeCode(app: App, params: Record<string, string>): Promise<{ token: string; seconds: number }> {
  const res = await fetch(`${WEB}/login/oauth/access_token`, {
    method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json" }, cache: "no-store",
    body: JSON.stringify({ client_id: app.clientId, client_secret: app.clientSecret, ...params }),
  });
  const body = await res.json();
  if (!body.access_token) throw new Error(`GitHub refused the sign-in: ${body.error ?? res.status}`);
  return { token: body.access_token, seconds: Math.min(body.expires_in ?? SESSION_TIME, SESSION_TIME) };
}

export async function fetchLogin(token: string): Promise<string> {
  const res = await fetch(`${API}/user`, { headers: apiHeaders(token), cache: "no-store" });
  if (!res.ok) throw new Error(`GitHub answered ${res.status} for the signed-in user`);
  return (await res.json()).login;
}

export async function revoke(app: App, token: string): Promise<void> {
  const basic = Buffer.from(`${app.clientId}:${app.clientSecret}`).toString("base64");
  await fetch(`${API}/applications/${app.clientId}/token`, {
    method: "DELETE", headers: { ...apiHeaders(), Authorization: `Basic ${basic}`, "Content-Type": "application/json" },
    body: JSON.stringify({ access_token: token }),
  });
}
