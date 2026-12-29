"use client";

import { configSchema, type GitHubData, render, terminalPreset, type ThemeName } from "@readme-studio/engine";
import { LinkIcon, LocationIcon, OrganizationIcon } from "@primer/octicons-react";
import { LoaderCircle } from "lucide-react";
import { type ChangeEvent, type FormEvent, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Avatar } from "@/components/avatar";
import { BlockImages } from "@/components/block-images";
import { PanelSection } from "@/components/box";
import { CardFace } from "@/components/card-face";
import { Logo } from "@/components/logo";
import { ReadmeBox } from "@/components/readme-box";
import { SiteLinks } from "@/components/site-links";
import { StarButton } from "@/components/star-button";
import { ThemePicker, useThemePreviews } from "@/components/theme-picker";
import { Button } from "@/components/ui/button";
import { blockInfo, type BlockType, blockTypes } from "@/lib/blocks";
import { CONFIG_FILE } from "@/lib/export";
import { loadProfile } from "@/lib/profile";
import { sampleData, sampleHeader, sampleRest, sampleTop } from "@/lib/sample";
import { useStudio } from "@/lib/store";
import { useStudioTheme } from "@/lib/theme";
import { withTransition } from "@/lib/transition";

const previewConfig = { username: "your-name", prompt: { user: "you", host: "github" } };
const previewHeader = sampleHeader("", false);

/** The column beside the README on a GitHub profile. */
function ProfileColumn({ login, photo, data }: { login: string; photo: string | null; data: GitHubData | null }) {
  const details = [
    [OrganizationIcon, data ? data.company : "Your company"],
    [LocationIcon, data ? data.location : "Your city"],
    [LinkIcon, data ? data.website : "your-site.com"],
  ] as const;
  return (
    <div className="flex min-w-0 items-center gap-4 self-start @3xl:sticky @3xl:top-0 @3xl:block">
      <Avatar login={photo} className="aspect-square w-20 shrink-0 @3xl:w-full" />
      <div className="min-w-0 @3xl:mt-3">
        <p className="truncate text-xl leading-tight font-semibold">{data ? data.name ?? login : "Your name"}</p>
        <p className="truncate text-base font-light text-muted-foreground">{login}</p>
        <p className="mt-2 text-[0.8125rem]">{data ? data.bio : "Your bio, as it is on GitHub."}</p>
        <ul className="mt-3 space-y-1 text-[0.8125rem] @max-3xl:hidden">
          {details.map(([Icon, text]) => text && (
            <li key={text} className="flex items-center gap-2">
              <Icon className="shrink-0 text-muted-foreground" /> <span className="truncate">{text.replace(/^https?:\/\/|\/$/g, "")}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function StartScreen({ ready, onDone }: {
  /** False in the HTML from the server, which leaves out most pictures: all of them would weigh over half a megabyte. */
  ready: boolean; onDone: () => void;
}) {
  const draft = useStudio((s) => s.config);
  const draftData = useStudio((s) => s.data);
  const start = useStudio((s) => s.start);
  const [username, setUsername] = useState("");
  const [theme, setTheme] = useState<ThemeName>(draft?.theme ?? "emerald");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [settled, setSettled] = useState("");
  const [asked, setAsked] = useState<{ type: BlockType } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const preview = useRef<HTMLElement>(null);
  const typed = username.trim();
  const light = theme === "light";
  useStudioTheme(theme);

  const rest = useMemo(() => (ready ? sampleRest(theme) : []), [theme, ready]);
  const top = useMemo(() => sampleTop(typed, theme, loading), [typed, theme, loading]);
  // A saved draft waits here until the person starts something else or asks for the example
  const saved = useMemo(
    () => (draft && draftData && !typed && !asked && theme === draft.theme ? render(draft, draftData).sections : null),
    [draft, draftData, typed, asked, theme],
  );
  const sections = saved ?? [top, ...rest];
  const shownLogin = saved ? draft!.username : typed || "your-name";
  // The picture confirms whose username it is. It waits for a pause in the typing
  const photo = saved ? draft!.username : typed === settled && configSchema.shape.username.safeParse(typed).success ? typed : null;
  const themePreviews = useThemePreviews(ready ? previewHeader : undefined, previewConfig, sampleData);

  // Someone may type before the page starts to listen
  useLayoutEffect(() => {
    if (nameInput.current?.value) setUsername(nameInput.current.value);
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setSettled(typed), 500);
    return () => clearTimeout(timer);
  }, [typed]);

  useEffect(() => {
    if (!asked) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    preview.current?.querySelector(`[data-sample="${asked.type}"]`)?.scrollIntoView({ block: "center", behavior: reduced ? "auto" : "smooth" });
  }, [asked]);

  async function run(task: () => Promise<() => void>) {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const open = await task();
      withTransition(() => { open(); onDone(); });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Something went wrong. Try again.");
      setLoading(false);
    }
  }

  function create(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const data = await loadProfile(typed);
      return () => start(data, terminalPreset(data, theme));
    });
  }

  function open(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // Lets the same file be chosen again
    if (!file) return;
    void run(async () => {
      const parsed = configSchema.safeParse(await file.text().then(JSON.parse).catch(() => null));
      if (!parsed.success) throw new Error(`${file.name} is not a valid ${CONFIG_FILE}.`);
      const data = await loadProfile(parsed.data.username);
      return () => start(data, parsed.data);
    });
  }

  return (
    <div data-start className="flex min-h-dvh flex-col lg:h-dvh">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-inset px-4 sm:px-6">
        <Logo />
        <div className="flex items-center gap-2">
          <StarButton className="max-sm:px-2 max-[24.25rem]:hidden" />
          <Button variant="outline" onClick={() => fileInput.current?.click()} disabled={loading}>Open a saved page</Button>
        </div>
        <input ref={fileInput} type="file" accept=".json,application/json" onChange={open} className="hidden" aria-label={`Saved page, ${CONFIG_FILE}`} />
      </header>

      <main className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] lg:grid-cols-[28rem_minmax(0,1fr)]">
        <div className="flex flex-col gap-6 p-4 sm:p-6 lg:overflow-y-auto lg:border-r">
          <h1 className="display text-[1.625rem] leading-[1.15] font-extrabold tracking-[-0.025em]">
            Type your username.<br />Get a finished README.
          </h1>
          <p className="-mt-3 text-muted-foreground">
            A free GitHub profile README generator. It turns your public data into animated cards that you can edit, rearrange and publish.
          </p>

          <form onSubmit={create}>
            <label htmlFor="username" className="mb-1.5 block font-semibold">GitHub username</label>
            <div className="flex gap-2 max-sm:flex-col">
              <div className="flex h-10 min-w-0 overflow-hidden rounded-md border bg-background sm:flex-1 focus-within:border-guide focus-within:ring-1 focus-within:ring-guide has-aria-invalid:border-destructive">
                <span aria-hidden className="flex items-center border-r bg-muted px-3 text-muted-foreground">github.com/</span>
                <input
                  ref={nameInput} id="username" value={username} onChange={(e) => setUsername(e.target.value)} required autoFocus
                  autoComplete="off" autoCapitalize="none" spellCheck={false} maxLength={39} placeholder="your-name"
                  aria-invalid={error ? true : undefined} aria-describedby="start-error"
                  className="min-w-0 flex-1 bg-transparent px-3 outline-none placeholder:text-muted-foreground max-sm:text-base"
                />
              </div>
              <Button type="submit" disabled={loading || !ready} className="h-10 px-4 disabled:opacity-100">
                {loading && <LoaderCircle className="animate-spin" aria-hidden />}
                {loading ? "Creating" : "Create README"}
              </Button>
            </div>
            <p id="start-error" role="alert" className="pt-2 text-destructive empty:hidden">{error}</p>
            {draft && (
              <Button type="button" variant="outline" className="mt-2 w-full" onClick={() => withTransition(onDone)} disabled={loading}>
                <Avatar login={draft.username} className="size-4" /> Continue with {draft.username}
              </Button>
            )}
          </form>

          <ThemePicker value={theme} previews={themePreviews} onChange={setTheme} />

          <PanelSection id="cards" title="Cards you can use" count={blockTypes.length} note="Click one to see it in the example.">
            <ul className="grid grid-cols-3 gap-2.5">
              {blockTypes.map((type) => (
                <li key={type}>
                  <button type="button" onClick={() => setAsked({ type })} aria-label={`Show ${blockInfo[type].label} in the example`} className="group block w-full text-left text-[0.8125rem] outline-none">
                    <CardFace
                      type={type} section={type === "header" ? (ready ? top : undefined) : rest.find((s) => s.blockId === type)} light={light} width={112}
                      className="h-16 outline-2 outline-transparent group-hover:outline-guide group-focus-visible:outline-guide"
                    />
                    <span className="mt-1 block truncate">{blockInfo[type].label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </PanelSection>

          <footer className="mt-auto text-xs text-muted-foreground">
            <SiteLinks />
            <p className="mt-2">Reads public GitHub data only. Not affiliated with GitHub.</p>
          </footer>
        </div>

        {/* The example scrolls on its own, and its README becomes the page of the editor */}
        <section ref={preview} aria-label={saved ? "Your draft" : "Example profile"} tabIndex={0} className="@container p-4 outline-none sm:p-6 lg:overflow-y-auto">
          <div className="mx-auto grid max-w-[1160px] grid-cols-[minmax(0,1fr)] gap-6 @3xl:grid-cols-[14rem_minmax(0,1fr)]">
            <ProfileColumn login={shownLogin} photo={photo} data={saved ? draftData : null} />
            <div className="min-w-0">
              <ReadmeBox label="README" login={shownLogin}>
                {sections.map((section) => (
                  <div key={section.blockId} data-sample={section.blockId} className="py-2">
                    {/* Typing redraws the header, so it holds still until the wait begins */}
                    <BlockImages section={section} light={light} still={section.blockId === "header" && Boolean(typed) && !loading} />
                  </div>
                ))}
              </ReadmeBox>
              {!saved && <p className="mt-2 text-center text-xs text-muted-foreground">Example with sample numbers. Yours come from GitHub.</p>}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
