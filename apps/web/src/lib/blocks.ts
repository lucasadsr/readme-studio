import type { Block } from "@readme-studio/engine";

export type BlockType = Block["type"];

export const blockInfo: Record<BlockType, { label: string; hint: string }> = {
  header: { label: "Header", hint: "Banner with your name" },
  links: { label: "Links", hint: "Buttons to your pages" },
  about: { label: "About", hint: "Bio and quick facts" },
  work: { label: "Experience", hint: "Jobs on a timeline" },
  steps: { label: "Workflow", hint: "How you work, in steps" },
  projects: { label: "Projects", hint: "Cards for repositories" },
  stack: { label: "Tech stack", hint: "Tools in groups" },
  stats: { label: "Stats", hint: "Contributions and stars" },
  languages: { label: "Languages", hint: "Most used languages" },
  heatmap: { label: "Heatmap", hint: "Last year in 3D" },
  footer: { label: "Footer", hint: "Closing line" },
};

export const blockTypes = Object.keys(blockInfo) as BlockType[];

/** What the person called this block, or its type. */
export const blockName = (block: Block) => block.title?.label || blockInfo[block.type].label;
