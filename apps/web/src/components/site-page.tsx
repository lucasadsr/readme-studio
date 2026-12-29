import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { SiteLinks } from "@/components/site-links";
import { StarButton } from "@/components/star-button";
import { Button } from "@/components/ui/button";

/** A page to read, with the way back to the studio at both ends. */
export function SitePage({ title, intro, children }: { title: string; intro: ReactNode; children: ReactNode }) {
  const create = (className?: string) => <Button asChild className={className}><Link href="/">Create your README</Link></Button>;
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b bg-inset px-4 sm:px-6">
        <Link href="/" className="rounded-md"><Logo /></Link>
        <div className="flex items-center gap-2">
          <StarButton className="max-sm:px-2 max-[25rem]:hidden" />
          {create()}
        </div>
      </header>
      <main className="mx-auto w-full max-w-[912px] flex-1 px-4 py-8 text-base leading-relaxed sm:px-6 sm:py-12">
        <h1 className="display text-[1.625rem] leading-[1.15] font-extrabold tracking-[-0.025em] sm:text-[2rem]">{title}</h1>
        <p className="mt-3 max-w-[42rem] text-muted-foreground">{intro}</p>
        {children}
        {create("mt-10 h-10 px-4")}
      </main>
      <footer className="border-t px-4 py-6 text-xs text-muted-foreground sm:px-6">
        <SiteLinks />
        <p className="mt-2">Free and open source. Not affiliated with GitHub.</p>
      </footer>
    </div>
  );
}

/** A part of the page, under its own heading. */
export function SiteSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="border-b pb-2 text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}
