import { z } from "zod";
import { themeNames } from "./theme";

const short = z.string().trim().min(1).max(120);
const long = z.string().trim().min(1).max(600);
/** Links end up in the README, so only safe protocols are accepted. */
const link = z.string().trim().max(500).refine((value) => {
  try {
    return ["https:", "http:", "mailto:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}, "Use a full http(s) or mailto link");
/** Position in the theme's tone list. Without it, items cycle through the tones. */
const tone = z.number().int().min(1).max(5).optional();

const base = {
  /** Also names the generated files, so it is restricted to safe characters. */
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/),
  /** Section heading. It belongs to the block so both move together. */
  title: z.object({ command: short, label: short }).optional(),
};
const fact = z.object({ label: short, value: short, tone });

export const blockSchema = z.discriminatedUnion("type", [
  z.object({
    ...base, type: z.literal("header"),
    name: short, headline: short,
    tagline: z.string().trim().max(160).default(""),
    phrases: z.array(short).max(6).default([]),
    facts: z.array(fact).max(7).default([]),
  }),
  z.object({
    ...base, type: z.literal("links"),
    items: z.array(z.object({ label: short, url: link })).max(8),
  }),
  z.object({
    ...base, type: z.literal("about"),
    bio: z.string().trim().max(600).default(""),
    facts: z.array(fact).max(8).default([]),
  }),
  z.object({
    ...base, type: z.literal("work"),
    jobs: z.array(z.object({
      period: short, role: short, company: short,
      description: long, stack: z.array(short).max(12).default([]), tone,
    })).max(6),
  }),
  z.object({
    ...base, type: z.literal("steps"),
    intro: z.string().trim().max(600).default(""),
    steps: z.array(z.object({ name: short, description: short, tone })).min(1).max(4),
    tools: z.array(short).max(16).default([]),
  }),
  z.object({
    ...base, type: z.literal("projects"),
    items: z.array(z.object({
      name: short, url: link, kicker: z.string().trim().max(60).default(""),
      status: z.string().trim().max(24).default(""),
      description: z.string().trim().max(400).default(""),
      stack: z.array(short).max(8).default([]), tone,
    })).max(8),
  }),
  z.object({
    ...base, type: z.literal("stack"),
    groups: z.array(z.object({ name: short, items: z.array(short).max(40), tone })).max(6),
  }),
  z.object({ ...base, type: z.literal("stats") }),
  z.object({ ...base, type: z.literal("languages"), limit: z.number().int().min(1).max(11).default(7) }),
  z.object({ ...base, type: z.literal("heatmap") }),
  z.object({ ...base, type: z.literal("footer"), message: short }),
]);

export const configSchema = z.object({
  version: z.literal(1),
  username: z.string().regex(/^[a-z\d](?:[a-z\d-]{0,38})$/i, "Invalid GitHub username"),
  theme: z.enum(themeNames),
  /** Shown as user@host in section headings. */
  prompt: z.object({ user: short, host: short }),
  blocks: z.array(blockSchema).max(30),
}).superRefine(({ blocks }, ctx) => {
  const seen = new Set<string>();
  blocks.forEach(({ id }, i) => {
    if (seen.has(id)) ctx.addIssue({ code: "custom", path: ["blocks", i, "id"], message: `Duplicate block id: ${id}` });
    seen.add(id);
  });
});

export type Config = z.infer<typeof configSchema>;
export type ConfigInput = z.input<typeof configSchema>;
export type Block = z.infer<typeof blockSchema>;
export type BlockOf<T extends Block["type"]> = Extract<Block, { type: T }>;
