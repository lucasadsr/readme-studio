import { createHash, randomBytes } from "node:crypto";
import { configSchema } from "@readme-studio/engine";
import {
  findProfileRepository, getApp, installUrl, LINKED, type Pending, PENDING, PENDING_TIME, readCookie, redirect, seal, signInUrl, siteOrigin, writeCookie,
} from "@/lib/server/app";

/** Sends the person to GitHub, to install the app the first time and only to sign in after that. */
export async function GET(request: Request) {
  const app = getApp();
  const params = new URL(request.url).searchParams;
  const username = configSchema.shape.username.safeParse(params.get("username"));
  if (!app || !username.success) return redirect("/");

  const mode = params.get("mode") ?? (readCookie(request, LINKED) ? "signin" : "install");
  const repository = await findProfileRepository(username.data).catch(() => null);
  const pending: Pending = { state: randomBytes(24).toString("base64url"), username: username.data, repositoryId: repository?.id };

  let location: string;
  if (mode === "install") {
    location = installUrl(app, pending.state, repository);
  } else {
    pending.verifier = randomBytes(32).toString("base64url");
    location = signInUrl(app, {
      state: pending.state, redirect_uri: `${siteOrigin(request)}/api/github/callback`,
      code_challenge: createHash("sha256").update(pending.verifier).digest("base64url"), code_challenge_method: "S256",
      ...(mode === "switch" ? { prompt: "select_account" } : { login: username.data }),
    });
  }
  return redirect(location, [writeCookie(request, PENDING, seal(app, PENDING, pending, PENDING_TIME), PENDING_TIME)]);
}
