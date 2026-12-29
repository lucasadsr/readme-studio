import {
  exchangeCode, fetchLogin, getApp, LINKED, LINKED_TIME, type Pending, PENDING, redirect, seal, type Session, SESSION, siteOrigin, unseal, writeCookie,
} from "@/lib/server/app";
import { connectUrl } from "@/lib/publish";

/** Where GitHub sends the person back to. */
export async function GET(request: Request) {
  const app = getApp();
  if (!app) return redirect("/");
  const params = new URL(request.url).searchParams;
  const pending = unseal<Pending>(app, PENDING, request);
  const forget = writeCookie(request, PENDING, "", 0);
  const linked = writeCookie(request, LINKED, "1", LINKED_TIME);

  if (params.get("error")) return redirect("/?github=cancelled", [forget]);
  const code = params.get("code");
  if (!code || !pending || pending.state !== params.get("state")) {
    // This code cannot be trusted. After an installation, a new sign-in needs no click, so it starts by itself
    if (pending && params.has("setup_action")) return redirect(connectUrl(pending.username, "signin"), [linked]);
    return redirect("/?github=expired", [forget]);
  }

  try {
    const { token, seconds } = await exchangeCode(app, {
      code,
      ...(pending.verifier && { code_verifier: pending.verifier, redirect_uri: `${siteOrigin(request)}/api/github/callback` }),
      // The token then reaches the profile repository only, even if the app was given more
      ...(pending.repositoryId && { repository_id: String(pending.repositoryId) }),
    });
    const session: Session = { token, login: await fetchLogin(token) };
    return redirect("/?github=connected", [forget, linked, writeCookie(request, SESSION, seal(app, SESSION, session, seconds), seconds)]);
  } catch (error) {
    console.error(error);
    return redirect("/?github=failed", [forget]);
  }
}
