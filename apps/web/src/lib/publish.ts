import type { Config } from "@readme-studio/engine";

/** What to do with a README the person wrote before. */
export type Existing = "replace" | "keep";

/** What the server answers: the README is out, or something only the person can do is missing. */
export type PublishStep =
  /** `returning` people have installed the app before, so GitHub sends them straight back. */
  | { step: "connect"; returning: boolean }
  | { step: "account"; login: string }
  | { step: "repository" }
  | { step: "readme" }
  | { step: "access" }
  | { step: "done"; changed: boolean; isPrivate: boolean };

export type ConnectMode = "install" | "signin" | "switch";

export const connectUrl = (username: string, mode: ConnectMode) =>
  `/api/github/connect?${new URLSearchParams({ username, mode })}`;

export async function publish(config: Config, existing?: Existing): Promise<PublishStep> {
  const res = await fetch("/api/github/publish", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ config, existing }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok || !body) throw new Error(body?.error ?? "Something went wrong. Try again.");
  return body;
}

export const signOut = () => fetch("/api/github/session", { method: "DELETE" });
