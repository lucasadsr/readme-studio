"use client";

import type { Config } from "@readme-studio/engine";
import { LinkExternalIcon, MarkGithubIcon } from "@primer/octicons-react";
import { LoaderCircle } from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { type ConnectMode, connectUrl, type Existing, publish, type PublishStep, signOut } from "@/lib/publish";
import { ACTION_REF } from "@/lib/workflow";

type View = PublishStep | { step: "failed"; message: string };

/** Set before leaving for GitHub, so that only a click made here publishes on the way back. */
const WAITING = "readme-studio:publishing";

const comeback: Record<string, string> = {
  cancelled: "GitHub was not connected, so nothing was published.",
  expired: "The connection took too long. Try again.",
  failed: "GitHub did not finish the connection. Try again.",
};

function leave(username: string, mode: ConnectMode) {
  sessionStorage.setItem(WAITING, "1");
  window.location.assign(connectUrl(username, mode));
}

function NewTab({ href, children }: { href: string; children: string }) {
  return <Button asChild><a href={href} target="_blank" rel="noreferrer">{children} <LinkExternalIcon /></a></Button>;
}

/** The button that puts the page on the person's profile, and the few questions that may come before. */
export function Publish({ config, whenReady }: { config: Config; whenReady: (task: () => void) => void }) {
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<View | null>(null);
  const [open, setOpen] = useState(false);
  const user = config.username;
  const show = (next: View) => { setView(next); setOpen(true); };

  async function run({ existing, resumed = false }: { existing?: Existing; resumed?: boolean } = {}) {
    setBusy(true);
    try {
      const next = await publish(config, existing);
      // Known people only pass through GitHub. If that has just happened, ask instead of going in circles
      if (next.step === "connect" && next.returning && !resumed) return leave(user, "signin");
      show(next);
    } catch (cause) {
      show({ step: "failed", message: cause instanceof Error ? cause.message : "Something went wrong. Try again." });
    }
    setBusy(false);
  }

  useEffect(() => {
    const url = new URL(window.location.href);
    const result = url.searchParams.get("github");
    if (!result) return;
    url.searchParams.delete("github");
    window.history.replaceState(window.history.state, "", url);
    const waiting = sessionStorage.getItem(WAITING);
    sessionStorage.removeItem(WAITING);
    if (!waiting) return;
    if (result === "connected") void run({ resumed: true });
    else show({ step: "failed", message: comeback[result] ?? comeback.failed! });
    // Only on arrival
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const again = (label = "Try again") => (
    <Button variant="outline" disabled={busy} onClick={() => void run()}>{busy ? "Checking" : label}</Button>
  );

  function content(): { title: string; text: ReactNode; actions: ReactNode; note?: ReactNode } | null {
    switch (view?.step) {
      case "connect":
        return {
          title: "Connect GitHub to publish",
          text: <>GitHub opens with your profile repository, <strong>{user}/{user}</strong>, already chosen. Confirm there and you come back with the README published.</>,
          actions: (
            <>
              <Button onClick={() => leave(user, "install")}><MarkGithubIcon /> Continue to GitHub</Button>
              <Button variant="outline" onClick={() => leave(user, "signin")}>I connected before</Button>
            </>
          ),
          note: "README Studio can only write to the repositories you choose, and only when you publish.",
        };
      case "account":
        return {
          title: `This README is for ${user}`,
          text: <>You are signed in to GitHub as <strong>{view.login}</strong>. A README only shows on the profile of its owner.</>,
          actions: <Button onClick={() => leave(user, "switch")}>Use another account</Button>,
        };
      case "repository":
        return {
          title: "Create your profile repository",
          text: <>GitHub shows the README of a public repository called <strong>{user}</strong> on your profile, and you do not have it yet.</>,
          actions: (
            <>
              <NewTab href={`https://github.com/new?${new URLSearchParams({ name: user, visibility: "public" })}`}>Create repository</NewTab>
              {again("I created it")}
            </>
          ),
        };
      case "readme":
        return {
          title: "You already have a README",
          text: "Choose what happens to it. Either way, the current version stays in the history of the repository.",
          actions: (
            <>
              <Button disabled={busy} onClick={() => void run({ existing: "replace" })}>Replace it</Button>
              <Button variant="outline" disabled={busy} onClick={() => void run({ existing: "keep" })}>Put the cards above it</Button>
            </>
          ),
        };
      case "access":
        return {
          title: "Give access to your profile repository",
          text: <>README Studio cannot write to <strong>{user}/{user}</strong> yet. Choose it under “Repository access”, save, and try again.</>,
          actions: <><NewTab href={connectUrl(user, "install")}>Open GitHub settings</NewTab>{again()}</>,
        };
      case "failed":
        return { title: "The README was not published", text: view.message, actions: again() };
      case "done":
        return {
          title: view.changed ? "Your README is on GitHub" : "Your profile is already up to date",
          text: view.isPrivate
            ? "The repository is private, so nobody sees the README yet. Make it public in its settings."
            : ACTION_REF ? "The numbers update every day. Publish again whenever you change the page."
              : "The numbers are from now. Publish again whenever you want to update them.",
          actions: view.isPrivate
            ? <NewTab href={`https://github.com/${user}/${user}/settings#danger-zone`}>Open repository settings</NewTab>
            : <NewTab href={`https://github.com/${user}`}>See your profile</NewTab>,
          note: (
            <button type="button" className="text-guide hover:underline" onClick={() => void signOut().finally(() => setOpen(false))}>
              Sign out of GitHub here
            </button>
          ),
        };
      default:
        return null;
    }
  }
  const shown = content();

  return (
    <>
      <Button onClick={() => whenReady(() => void run())} disabled={busy} className="ml-1 px-4 font-semibold disabled:opacity-100">
        {busy ? <LoaderCircle className="animate-spin" aria-hidden /> : <MarkGithubIcon />}
        {busy ? "Publishing" : <span>Publish<span className="max-lg:hidden"> to GitHub</span></span>}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        {shown && (
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-semibold">{shown.title}</DialogTitle>
              <DialogDescription aria-live="polite">{shown.text}</DialogDescription>
            </DialogHeader>
            <div className="flex flex-wrap gap-2">{shown.actions}</div>
            {shown.note && <p className="text-xs text-muted-foreground">{shown.note}</p>}
          </DialogContent>
        )}
      </Dialog>
    </>
  );
}
