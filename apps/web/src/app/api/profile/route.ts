import { configSchema, fetchGitHubData, UserNotFoundError } from "@readme-studio/engine";

export const maxDuration = 60;

const fail = (status: number, error: string) => Response.json({ error }, { status });

export async function GET(request: Request) {
  const username = configSchema.shape.username.safeParse(new URL(request.url).searchParams.get("username")?.trim());
  if (!username.success) return fail(400, "That does not look like a GitHub username.");

  const token = process.env.GITHUB_TOKEN;
  if (!token) return fail(500, "The server has no GITHUB_TOKEN. See apps/web/.env.example.");

  try {
    // Never pass includePrivate here: the token belongs to the site, not to the visitor
    const data = await fetchGitHubData(username.data, { token });
    return Response.json(data, {
      headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch (error) {
    if (error instanceof UserNotFoundError) return fail(404, `There is no GitHub user called ${username.data}.`);
    console.error(error);
    return fail(502, "GitHub did not answer. Try again in a moment.");
  }
}
