import type { Section } from "@readme-studio/engine";
import { cn } from "cn";
import { Miniature, quietClass, sheetClass } from "@/components/block-images";
import { blockInfo, type BlockType } from "@/lib/blocks";

/** Cards with little in them are shown larger and cut off, so that they can be told apart. */
const closeUp: Partial<Record<BlockType, number>> = {
  links: 400, about: 290, work: 300, steps: 270, projects: 336, stack: 330, stats: 340, languages: 270,
};
const BASE = 164;

/** A small picture of a card, for choosing by look. `width` is the space inside its frame. */
export function CardFace({ type, section, light, width, className }: {
  type: BlockType; section?: Section; light: boolean; width: number; className?: string;
}) {
  return (
    <span className={cn("flex items-center-safe overflow-hidden rounded-[4px] border p-1", type === "links" && "justify-center", sheetClass(light), className)}>
      {section
        ? <Miniature section={{ ...section, title: undefined }} light={light} width={((closeUp[type] ?? BASE) * width) / BASE} />
        : <span className={cn("w-full border-0 text-center text-[0.6875rem] leading-tight", quietClass(light))}>{blockInfo[type].hint}</span>}
    </span>
  );
}
