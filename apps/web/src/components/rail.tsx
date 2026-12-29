"use client";

import { SortableContext, useSortable } from "@dnd-kit/sortable";
import type { Block, Config, Section } from "@readme-studio/engine";
import { cn } from "cn";
import { Miniature, quietClass, sheetClass } from "@/components/block-images";
import { DropLine } from "@/components/drop-line";
import { blockName } from "@/lib/blocks";
import type { Drop } from "@/lib/drop";

/** Blocks stay in place while dragging. A line shows where the block will land. */
export const noShift = () => null;

function RailItem({ block, section, light, selected, drop, onSelect }: {
  block: Block; section?: Section; light: boolean; selected: boolean; drop: Drop | null; onSelect: (id: string) => void;
}) {
  const { setNodeRef, attributes, listeners, isDragging } = useSortable({ id: `list:${block.id}` });
  const name = blockName(block);
  return (
    <li ref={setNodeRef} className="relative">
      <DropLine line={drop?.line} id={block.id} />
      <button
        type="button" {...attributes} {...listeners} onClick={() => onSelect(block.id)}
        aria-label={name} aria-current={selected || undefined}
        className={cn(
          "flex w-full cursor-grab touch-none items-center gap-2.5 rounded-md p-1 pl-2 text-left text-[0.8125rem] outline-none hover:bg-control-hover focus-visible:ring-2 focus-visible:ring-guide",
          // The blue bar GitHub puts beside the current item of a list
          selected && "bg-control-hover font-semibold before:absolute before:inset-y-1.5 before:left-0 before:w-1 before:rounded-full before:bg-guide", isDragging && "opacity-30",
        )}
      >
        <span className={cn("flex max-h-14 min-h-6 w-[7.25rem] shrink-0 items-center-safe overflow-hidden rounded-[3px] border p-1", sheetClass(light))}>
          {section
            ? <Miniature section={{ ...section, title: undefined }} light={light} width={106} />
            : <span className={cn("w-full border-0 text-center text-[0.625rem]", quietClass(light))}>Empty</span>}
        </span>
        <span className="truncate">{name}</span>
      </button>
    </li>
  );
}

/** The whole page at a glance, which is also the place to reorder it. */
export function Rail({ config, sections, selectedId, drop, onSelect }: {
  config: Config; sections: Map<string, Section>; selectedId: string | null; drop: Drop | null; onSelect: (id: string) => void;
}) {
  return (
    <nav aria-label="Page overview">
      <SortableContext items={config.blocks.map((b) => `list:${b.id}`)} strategy={noShift}>
        <ol className="flex flex-col gap-px">
          {config.blocks.map((block) => (
            <RailItem
              key={block.id} block={block} section={sections.get(block.id)} light={config.theme === "light"}
              selected={block.id === selectedId} drop={drop} onSelect={onSelect}
            />
          ))}
        </ol>
      </SortableContext>
      {!config.blocks.length && <p className="text-sm text-muted-foreground">Nothing here yet. Add a card below.</p>}
    </nav>
  );
}
