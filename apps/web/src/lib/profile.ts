import type { GitHubData } from "@readme-studio/engine";

export async function loadProfile(username: string): Promise<GitHubData> {
  const res = await fetch(`/api/profile?username=${encodeURIComponent(username)}`);
  const body = await res.json().catch(() => null);
  if (!res.ok || !body) throw new Error(body?.error ?? "Something went wrong. Try again.");
  return body;
}
