import type { BlockType } from "./blocks";

/** Describes the edit form of a block. Limits follow the engine's config schema. */
export type Field =
  /** `half` fields sit two to a row. */
  | { kind: "text" | "textarea"; key: string; label: string; max?: number; placeholder?: string; half?: boolean }
  | { kind: "number"; key: string; label: string; min: number; max: number }
  /** A list of strings: "lines" takes one per line, "tags" separates them with commas. */
  | { kind: "lines" | "tags"; key: string; label: string; max: number }
  | { kind: "tone"; key: string; label: string }
  | {
      kind: "list"; key: string; label: string; item: string; titleKey: string;
      /** Shown next to the title while the item is closed. */
      detailKey?: string;
      min?: number; max: number; fields: Field[]; blank: Record<string, unknown>;
    };

const tone: Field = { kind: "tone", key: "tone", label: "Color" };
const factFields: Field[] = [
  { kind: "text", key: "label", label: "Label", half: true }, { kind: "text", key: "value", label: "Value", half: true },
];

export const forms: Record<BlockType, Field[]> = {
  header: [
    { kind: "text", key: "name", label: "Name" },
    { kind: "text", key: "headline", label: "Headline" },
    { kind: "lines", key: "phrases", label: "Typed phrases, one per line", max: 6 },
    { kind: "text", key: "tagline", label: "Small line at the bottom", max: 160 },
    {
      kind: "list", key: "facts", label: "Terminal lines", item: "line", titleKey: "label", detailKey: "value", max: 7,
      fields: factFields, blank: { label: "label", value: "Value" },
    },
  ],
  links: [{
    kind: "list", key: "items", label: "Links", item: "link", titleKey: "label", detailKey: "url", max: 8,
    fields: [
      { kind: "text", key: "label", label: "Label" },
      { kind: "text", key: "url", label: "Address", max: 500, placeholder: "https://" },
    ],
    blank: { label: "New link", url: "https://" },
  }],
  about: [
    { kind: "textarea", key: "bio", label: "Bio", max: 600 },
    {
      kind: "list", key: "facts", label: "Facts", item: "fact", titleKey: "label", detailKey: "value", max: 8,
      fields: [...factFields, tone], blank: { label: "Label", value: "Value" },
    },
  ],
  work: [{
    kind: "list", key: "jobs", label: "Jobs", item: "job", titleKey: "company", detailKey: "role", max: 6,
    fields: [
      { kind: "text", key: "role", label: "Role", half: true },
      { kind: "text", key: "company", label: "Company", half: true },
      { kind: "text", key: "period", label: "Period" },
      { kind: "textarea", key: "description", label: "Description", max: 600 },
      { kind: "tags", key: "stack", label: "Technologies, separated by commas", max: 12 },
      tone,
    ],
    blank: { role: "Your role", company: "Company", period: "2025", description: "What you did there.", stack: [] },
  }],
  steps: [
    { kind: "textarea", key: "intro", label: "Introduction", max: 600 },
    {
      kind: "list", key: "steps", label: "Steps", item: "step", titleKey: "name", detailKey: "description", min: 1, max: 4,
      fields: [
        { kind: "text", key: "name", label: "Name" },
        { kind: "text", key: "description", label: "Description" },
        tone,
      ],
      blank: { name: "Step", description: "What happens here" },
    },
    { kind: "tags", key: "tools", label: "Tools, separated by commas", max: 16 },
  ],
  projects: [{
    kind: "list", key: "items", label: "Projects", item: "project", titleKey: "name", detailKey: "description", max: 8,
    fields: [
      { kind: "text", key: "name", label: "Name" },
      { kind: "text", key: "url", label: "Address", max: 500, placeholder: "https://" },
      { kind: "textarea", key: "description", label: "Description", max: 400 },
      { kind: "text", key: "kicker", label: "Category", max: 60, half: true },
      { kind: "text", key: "status", label: "Badge", max: 24, half: true },
      { kind: "tags", key: "stack", label: "Technologies, separated by commas", max: 8 },
      tone,
    ],
    blank: { name: "New project", url: "https://github.com/", description: "", kicker: "Project", status: "", stack: [] },
  }],
  stack: [{
    kind: "list", key: "groups", label: "Groups", item: "group", titleKey: "name", detailKey: "items", max: 6,
    fields: [
      { kind: "text", key: "name", label: "Name" },
      { kind: "tags", key: "items", label: "Tools, separated by commas", max: 40 },
      tone,
    ],
    blank: { name: "Tools", items: ["Git"] },
  }],
  stats: [],
  languages: [{ kind: "number", key: "limit", label: "Languages before “Other”", min: 1, max: 11 }],
  heatmap: [],
  footer: [{ kind: "text", key: "message", label: "Message" }],
};
