import type { ReactNode } from "react";

/** A titled part of a side panel, with an optional count. */
export function PanelSection({ id, title, count, note, children }: {
  id: string; title: string; count?: number; note?: string; children: ReactNode;
}) {
  return (
    <section aria-labelledby={id}>
      <h2 id={id} className="flex items-center gap-1.5 text-sm font-semibold">
        {title}
        {count !== undefined && <span className="min-w-5 rounded-full bg-control-hover px-1.5 text-center text-xs leading-[1.125rem] font-medium">{count}</span>}
      </h2>
      {note && <p className="text-xs text-muted-foreground">{note}</p>}
      <div className="mt-2">{children}</div>
    </section>
  );
}

/** Rows that share one border, like the lists on GitHub. */
export const boxClass = "divide-y overflow-hidden rounded-md border";
