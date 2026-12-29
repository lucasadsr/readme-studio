"use client";

import { useDraggable } from "@dnd-kit/core";
import { type Config, createBlock, type GitHubData, render, type Section } from "@readme-studio/engine";
import { PlusIcon } from "@primer/octicons-react";
import { type PointerEventHandler, type ReactElement, useMemo, useState } from "react";
import { cn } from "cn";
import { CardFace } from "@/components/card-face";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { blockInfo, type BlockType, blockTypes } from "@/lib/blocks";
import { useStudio } from "@/lib/store";

/** Each card drawn with the person's own data, so choosing is a matter of looking. */
function useSamples({ theme, prompt }: Config, data: GitHubData) {
  return useMemo(() => {
    const blocks = blockTypes.map((type) => createBlock(type, data, []));
    return new Map(render({ version: 1, username: data.login, theme, prompt, blocks }, data).sections.map((s) => [s.blockId, s]));
  }, [theme, prompt, data]);
}

interface TileProps { type: BlockType; section?: Section; light: boolean; width: number; onAdd: () => void }

function Tile({ type, section, light, width, onAdd, drag }: TileProps & { drag?: ReturnType<typeof useDraggable> }) {
  const { label, hint } = blockInfo[type];
  return (
    <li>
      <button
        type="button" ref={drag?.setNodeRef} onClick={onAdd} aria-label={`Add ${label}: ${hint}`} title={hint}
        // Only the pointer drags from here: on the keyboard, Enter adds the card
        onPointerDown={drag?.listeners?.onPointerDown as PointerEventHandler | undefined}
        className={cn("group block w-full text-left text-[0.8125rem] outline-none", drag && "cursor-grab", drag?.isDragging && "opacity-40")}
      >
        <CardFace
          type={type} section={section} light={light} width={width}
          className={cn("outline-2 outline-transparent group-hover:outline-guide group-focus-visible:outline-guide", width > 120 ? "h-20" : "h-[3.75rem]")}
        />
        <span className="mt-1 flex items-center justify-between gap-1">
          <span className="truncate">{label}</span>
          <PlusIcon size={12} className="shrink-0 text-muted-foreground group-hover:text-guide" />
        </span>
      </button>
    </li>
  );
}

function DraggableTile(props: TileProps) {
  return <Tile {...props} drag={useDraggable({ id: `new:${props.type}` })} />;
}

/** Always at hand: one click adds a card, and dragging puts it in a chosen place. */
export function Gallery({ config, data }: { config: Config; data: GitHubData }) {
  const addBlock = useStudio((s) => s.addBlock);
  const samples = useSamples(config, data);
  return (
    <ul className="grid grid-cols-2 gap-x-2.5 gap-y-2.5">
      {blockTypes.map((type) => (
        <DraggableTile key={type} type={type} section={samples.get(type)} light={config.theme === "light"} width={106} onAdd={() => addBlock(type)} />
      ))}
    </ul>
  );
}

function MenuTiles({ config, data, onAdd }: { config: Config; data: GitHubData; onAdd: (type: BlockType) => void }) {
  const samples = useSamples(config, data);
  return (
    <ul className="grid grid-cols-2 gap-3">
      {blockTypes.map((type) => (
        <Tile key={type} type={type} section={samples.get(type)} light={config.theme === "light"} width={164} onAdd={() => onAdd(type)} />
      ))}
    </ul>
  );
}

/** The same gallery for screens without room for the side panel. */
export function AddMenu({ config, data, children }: { config: Config; data: GitHubData; children: ReactElement }) {
  const [open, setOpen] = useState(false);
  const addBlock = useStudio((s) => s.addBlock);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent
        side="top" sideOffset={10} collisionPadding={12} aria-label="Add a card"
        className="max-h-[min(36rem,var(--radix-popover-content-available-height))] w-[25rem] max-w-[calc(100vw-1.5rem)] overflow-y-auto p-4"
      >
        <MenuTiles config={config} data={data} onAdd={(type) => { addBlock(type); setOpen(false); }} />
      </PopoverContent>
    </Popover>
  );
}
