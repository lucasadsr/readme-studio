import type { ReactNode, Ref } from "react";
import { cn } from "cn";

/** The README as it shows up on a GitHub profile. It follows the person from the start screen into the editor. */
export function ReadmeBox({ ref, label, login, className, children }: {
  ref?: Ref<HTMLElement>; label: string; login: string; className?: string; children: ReactNode;
}) {
  return (
    <section
      ref={ref} aria-label={label} style={{ viewTransitionName: "sheet" }}
      className={cn("mx-auto max-w-[912px] rounded-md border bg-background px-4 pb-4 sm:px-6 sm:pb-6", className)}
    >
      <p className="truncate pt-3 pb-2 font-mono text-xs">
        {login}<span className="text-muted-foreground"> / </span>README<span className="text-muted-foreground">.md</span>
      </p>
      {children}
    </section>
  );
}
