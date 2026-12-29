import { configSchema, fetchGitHubData, UserNotFoundError } from "@readme-studio/engine";
import type { PublishStep } from "@/lib/publish";
import { API, findProfileRepository, getApp, isOwnPage, LINKED, readCookie, type Session, SESSION, unseal } from "@/lib/server/app";
import { publishReadme, RefusedError, SignedOutError } from "@/lib/server/publish";

export const maxDuration = 60;

const fail = (status: number, error: string) => Response.json({ error }, { status });
const answer = (step: PublishStep) => Response.json(step, { headers: { "Cache-Control": "no-store" } });

export async function POST(request: Request) {
  const app = getApp();
  if (!app) return fail(501, "Publishing is not set up on this server. See apps/web/.env.example.");
  if (!isOwnPage(request)) return fail(403, "Publish from README Studio itself.");

  const body = await request.json().catch(() => null);
  const config = configSchema.safeParse(body?.config);
  if (!config.success) return fail(400, "This page has a problem. Check the marked fields.");
  const existing = body.existing === "replace" || body.existing === "keep" ? body.existing : undefined;
  const { username } = config.data;
  const connect = { step: "connect", returning: Boolean(readCookie(request, LINKED)) } as const;

  try {
    const session = unseal<Session>(app, SESSION, request);
    if (!session) {
      // The repository comes first, so that the installation can open with it already chosen
      return answer(connect.returning || (await findProfileRepository(username)) ? connect : { step: "repository" });
    }
    if (session.login.toLowerCase() !== username.toLowerCase()) return answer({ step: "account", login: session.login });

    const token = process.env.GITHUB_TOKEN || session.token;
    const loadData = () => fetchGitHubData(username, {
      token, fetch: (url, init) => fetch(String(url).replace("https://api.github.com", API), init),
    });
    return answer(await publishReadme(session.token, session.login, config.data, loadData, existing));
  } catch (error) {
    if (error instanceof SignedOutError) return answer(connect);
    if (error instanceof RefusedError) return fail(422, error.message);
    if (error instanceof UserNotFoundError) return fail(404, `There is no GitHub user called ${username}.`);
    console.error(error);
    return fail(502, "GitHub did not answer. Try again in a moment.");
  }
}
