"use client";

import { type Block, type Config, type GitHubData, liveValues, type ThemeName, themes } from "@readme-studio/engine";
import { ArrowDownIcon, ArrowUpIcon, CheckIcon, CopyIcon, TrashIcon, XIcon } from "@primer/octicons-react";
import { type ReactNode, useState } from "react";
import { cn } from "cn";
import { boxClass, PanelSection } from "@/components/box";
import { Fields } from "@/components/fields";
import { ThemePicker, useThemePreviews } from "@/components/theme-picker";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { blockInfo, type BlockType } from "@/lib/blocks";
import type { Problem } from "@/lib/export";
import { type Field, forms } from "@/lib/forms";
import { useStudio } from "@/lib/store";

const headingFields: Field[] = [
  { kind: "text", key: "label", label: "Heading", half: true },
  { kind: "text", key: "command", label: "Command", half: true },
];
const promptFields: Field[] = [
  { kind: "text", key: "user", label: "User", half: true },
  { kind: "text", key: "host", label: "Machine", half: true },
];
const errorMap = (problems: Problem[]) => new Map(problems.map((p) => [p.path, p.message]));

/** Themes, shown on the person's own header. */
export function PageTheme({ config, data, rows }: { config: Config; data: GitHubData; rows?: boolean }) {
  const edit = useStudio((s) => s.edit);
  const block = config.blocks.find((b) => b.type === "header") ?? config.blocks[0];
  const previews = useThemePreviews(block, config, data);
  const choose = (theme: ThemeName) => edit((c) => ({ ...c, theme }));
  return <ThemePicker value={config.theme} previews={previews} rows={rows} onChange={choose} />;
}

/** What GitHub cannot tell us, and most profiles are better with. */
const suggestions: [BlockType, string][] = [
  ["work", "GitHub does not know your jobs"],
  ["stack", "Tools that are not languages"],
  ["steps", "How you get things done"],
  ["about", "Your bio, city and website"],
];

function Suggestions({ blocks }: { blocks: Block[] }) {
  const addBlock = useStudio((s) => s.addBlock);
  const missing = suggestions.filter(([type]) => !blocks.some((b) => b.type === type));
  if (!missing.length) return null;
  return (
    <PanelSection id="worth-adding" title="Worth adding" count={missing.length}>
      <ul className={boxClass}>
        {missing.map(([type, reason]) => (
          <li key={type} className="flex items-center gap-3 py-2 pr-2 pl-3">
            <span className="min-w-0 flex-1">
              <span className="block font-semibold">{blockInfo[type].label}</span>
              <span className="block truncate text-xs text-muted-foreground">{reason}</span>
            </span>
            <Button variant="outline" size="sm" onClick={() => addBlock(type)} aria-label={`Add ${blockInfo[type].label}. ${reason}`}>Add</Button>
          </li>
        ))}
      </ul>
    </PanelSection>
  );
}

function LiveNumbers({ data }: { data: GitHubData }) {
  const [copied, setCopied] = useState<string | null>(null);
  return (
    <PanelSection id="live-numbers" title="Live numbers" note="Write these in any text to show the current value.">
      <ul className={boxClass}>
        {Object.entries(liveValues).map(([name, read]) => (
          <li key={name}>
            <button
              type="button" title="Copy" aria-label={`Copy {${name}}, now ${read(data)}`}
              onClick={() => void navigator.clipboard.writeText(`{${name}}`).then(() => setCopied(name), () => {})}
              className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs outline-none hover:bg-muted focus-visible:bg-guide-muted"
            >
              <code className="rounded-md bg-control-hover px-1.5 py-0.5">{`{${name}}`}</code>
              <span className="ml-auto min-w-0 truncate text-muted-foreground">{read(data)}</span>
              {copied === name
                ? <CheckIcon size={12} className="shrink-0 text-success" aria-label="Copied" />
                : <CopyIcon size={12} className="shrink-0 text-muted-foreground" />}
            </button>
          </li>
        ))}
      </ul>
    </PanelSection>
  );
}

/** What applies to the whole page. It gives way to the form when a card is selected. */
export function PagePanel({ config, data, problems }: { config: Config; data: GitHubData; problems: Problem[] }) {
  const edit = useStudio((s) => s.edit);
  return (
    <div className="flex flex-col gap-5">
      <PageTheme config={config} data={data} rows />
      <Suggestions blocks={config.blocks} />
      <LiveNumbers data={data} />
      <PanelSection id="terminal-name" title="Terminal name" note={`Shown as ${config.prompt.user}@${config.prompt.host} in headings.`}>
        <Fields
          fields={promptFields} values={config.prompt} path="prompt" errors={errorMap(problems)} theme={themes[config.theme]}
          onChange={(patch, key) => edit((c) => ({ ...c, prompt: { ...c.prompt, ...patch } }), key)}
        />
      </PanelSection>
    </div>
  );
}

function Tool({ label, onClick, disabled, className, children }: {
  label: string; onClick: () => void; disabled?: boolean; className?: string; children: ReactNode;
}) {
  return (
    <Button variant="ghost" size="icon-sm" onClick={onClick} disabled={disabled} aria-label={label} title={label} className={className}>
      {children}
    </Button>
  );
}

/** The form of the selected card. */
export function BlockPanel({ block, config, problems }: { block: Block; config: Config; problems: Problem[] }) {
  const { patchBlock, select, moveBlock, duplicateBlock, removeBlock } = useStudio.getState();
  const { label, hint } = blockInfo[block.type];
  const index = config.blocks.indexOf(block);
  const shared = { errors: errorMap(problems), theme: themes[config.theme] };
  const fields = forms[block.type];
  const headingId = `${block.id}-heading`;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start">
        <div className="mr-auto">
          <h2 className="text-base leading-tight font-semibold">{label}</h2>
          <p className="text-xs text-muted-foreground">{fields.length ? hint : "These numbers come straight from GitHub"}</p>
        </div>
        <Tool label="Move up" onClick={() => moveBlock(block.id, index - 1)} disabled={index === 0}><ArrowUpIcon /></Tool>
        <Tool label="Move down" onClick={() => moveBlock(block.id, index + 1)} disabled={index === config.blocks.length - 1}><ArrowDownIcon /></Tool>
        <Tool label="Duplicate" onClick={() => duplicateBlock(block.id)}><CopyIcon /></Tool>
        <Tool label="Remove" onClick={() => removeBlock(block.id)}><TrashIcon /></Tool>
        <Tool label="Close" onClick={() => select(null)}><XIcon /></Tool>
      </div>

      <Fields {...shared} fields={fields} values={block} path={block.id} onChange={(patch, key) => patchBlock(block.id, patch, key)} />

      {block.type !== "header" && block.type !== "footer" && (
        <section className={cn("flex flex-col gap-3", fields.length && "border-t pt-4")}>
          <div className="flex items-center justify-between">
            <Label htmlFor={headingId}>Show heading</Label>
            <Switch
              className="data-checked:bg-guide"
              id={headingId} checked={Boolean(block.title)}
              onCheckedChange={(on) => patchBlock(block.id, { title: on ? { label, command: `cat ${block.type}.md` } : undefined })}
            />
          </div>
          {block.title && (
            <Fields
              {...shared} fields={headingFields} values={block.title} path={`${block.id}.title`}
              onChange={(patch, key) => patchBlock(block.id, { title: { ...block.title, ...patch } }, key)}
            />
          )}
        </section>
      )}
    </div>
  );
}
