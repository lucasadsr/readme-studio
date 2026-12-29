"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, useSortable } from "@dnd-kit/sortable";
import type { Block, Config, GitHubData, Section } from "@readme-studio/engine";
import { GrabberIcon, PlusIcon } from "@primer/octicons-react";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { cn } from "cn";
import { BlockImages, quietClass } from "@/components/block-images";
import { DropLine } from "@/components/drop-line";
import { AddMenu } from "@/components/gallery";
import { noShift } from "@/components/rail";
import { ReadmeBox } from "@/components/readme-box";
import { Button } from "@/components/ui/button";
import { blockName } from "@/lib/blocks";
import type { Drop } from "@/lib/drop";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
function useReducedMotion() {
  return useSyncExternalStore(
    (notify) => {
      const query = window.matchMedia(REDUCED_MOTION);
      query.addEventListener("change", notify);
      return () => query.removeEventListener("change", notify);
    },
    () => window.matchMedia(REDUCED_MOTION).matches,
    () => false,
  );
}

function PageBlock({ block, section, selected, light, reduced, drop, onSelect }: {
  block: Block; section?: Section; selected: boolean; light: boolean; reduced: boolean; drop: Drop | null;
  onSelect: (id: string) => void;
}) {
  const { setNodeRef, setActivatorNodeRef, listeners, isDragging } = useSortable({ id: `page:${block.id}` });
  const node = useRef<HTMLDivElement | null>(null);
  const name = blockName(block);

  useEffect(() => {
    if (selected) node.current?.scrollIntoView({ block: "nearest", behavior: reduced ? "auto" : "smooth" });
  }, [selected, reduced]);

  return (
    <div
      ref={(el) => { node.current = el; setNodeRef(el); }} data-block={block.id}
      // On small screens the form covers the bottom, so the block scrolls to the space above it
      className={cn("group relative scroll-mt-20 scroll-mb-6 py-2 max-xl:scroll-mb-[62dvh]", isDragging && "opacity-30")}
    >
      <DropLine line={drop?.line} id={block.id} />
      {section ? (
        // Every keystroke redraws the card, and its entrance animation would play again each time
        <BlockImages section={section} light={light} still={selected || reduced} />
      ) : (
        <p className={cn("rounded-md border border-dashed py-8 text-center text-sm", quietClass(light))}>
          {name} is empty, so it stays out of your README. Click to fill it in.
        </p>
      )}
      <button
        type="button" onClick={() => onSelect(block.id)} aria-label={`Edit ${name}`}
        className={cn(
          "absolute -inset-x-1.5 inset-y-0 cursor-pointer rounded-md outline-2 outline-transparent hover:outline-guide/50 focus-visible:outline-guide",
          selected && "outline-guide hover:outline-guide",
        )}
      />
      {/* For the mouse only. The miniature offers the same move on the keyboard */}
      <span
        ref={setActivatorNodeRef} {...listeners} data-slot="grip" title={`Drag to move ${name}`}
        className={cn("absolute top-2 -left-6 hidden h-8 w-4 cursor-grab touch-none items-center justify-center rounded-sm opacity-0 group-hover:opacity-100 text-muted-foreground hover:bg-guide hover:text-white sm:flex")}
      >
        <GrabberIcon />
      </span>
    </div>
  );
}

export function Canvas({ config, data, sections, selectedId, drop, onSelect }: {
  config: Config; data: GitHubData; sections: Map<string, Section>; selectedId: string | null; drop: Drop | null;
  onSelect: (id: string) => void;
}) {
  const { setNodeRef } = useDroppable({ id: "end:page" });
  const reduced = useReducedMotion();
  const light = config.theme === "light";
  return (
    <ReadmeBox ref={setNodeRef} label="Your README" login={config.username}>
      <SortableContext items={config.blocks.map((b) => `page:${b.id}`)} strategy={noShift}>
        {config.blocks.map((block) => (
          <PageBlock
            key={block.id} block={block} section={sections.get(block.id)} selected={block.id === selectedId}
            light={light} reduced={reduced} drop={drop} onSelect={onSelect}
          />
        ))}
      </SortableContext>
      {!config.blocks.length && <p className={cn("py-24 text-center text-sm", quietClass(light))}>Your page is empty. Add a card to start.</p>}
      <div className="pt-4 text-center md:hidden">
        <AddMenu config={config} data={data}><Button><PlusIcon /> Add card</Button></AddMenu>
      </div>
    </ReadmeBox>
  );
}
