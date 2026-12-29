import { getApp, isOwnPage, revoke, type Session, SESSION, unseal, writeCookie } from "@/lib/server/app";

/** Signs out and makes the token useless. */
export async function DELETE(request: Request) {
  const app = getApp();
  if (!app || !isOwnPage(request)) return new Response(null, { status: 403 });
  const session = unseal<Session>(app, SESSION, request);
  if (session) await revoke(app, session.token).catch(console.error);
  return new Response(null, { status: 204, headers: { "Set-Cookie": writeCookie(request, SESSION, "", 0) } });
}
