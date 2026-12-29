import { cn } from "cn";
import type { Drop } from "@/lib/drop";

/** Shows where the dragged block will land, before or after the block with this id. */
export function DropLine({ line, id }: { line: Drop["line"]; id: string }) {
  if (line?.id !== id) return null;
  return (
    <span
      data-slot="drop-line" aria-hidden
      className={cn("pointer-events-none absolute -inset-x-1 z-20 block h-[3px] rounded-full bg-guide", line.side === "before" ? "-top-[1.5px]" : "-bottom-[1.5px]")}
    />
  );
}
