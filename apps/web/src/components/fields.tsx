"use client";

import type { Theme } from "@readme-studio/engine";
import { ArrowDownIcon, ArrowUpIcon, PlusIcon, TrashIcon } from "@primer/octicons-react";
import { type ReactNode, useState } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { Field } from "@/lib/forms";

type Values = Record<string, unknown>;

interface Shared {
  /** Field path to message, such as "links.items.0.url". */
  errors: Map<string, string>;
  theme: Theme;
}

function Row({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id} className="text-[0.8125rem]">{label}</Label>
      {children}
      {error && <p id={`${id}-error`} className="text-xs text-destructive">{error}</p>}
    </div>
  );
}

const split = {
  lines: (text: string) => text.split("\n"),
  tags: (text: string) => text.split(","),
};
const parseList = (kind: "lines" | "tags", text: string, max: number) =>
  split[kind](text).map((s) => s.trim()).filter(Boolean).slice(0, max);

/** Keeps what was typed (a trailing comma, a blank line) while the config only gets the clean list. */
function ListText({ id, field, value, onChange }: {
  id: string; field: Extract<Field, { kind: "lines" | "tags" }>; value: string[]; onChange: (value: string[]) => void;
}) {
  const joined = value.join(field.kind === "lines" ? "\n" : ", ");
  const [text, setText] = useState(joined);
  const same = parseList(field.kind, text, field.max).join("\n") === value.join("\n");
  if (!same) setText(joined); // Changed from outside, for example by undo
  return (
    <Textarea
      id={id} value={same ? text : joined} rows={field.kind === "lines" ? 4 : 2}
      onChange={(e) => {
        const next = parseList(field.kind, e.target.value, field.max);
        setText(e.target.value);
        if (next.join("\n") !== value.join("\n")) onChange(next);
      }}
    />
  );
}

function TonePicker({ id, label, value, theme, onChange }: {
  id: string; label: string; value: number | undefined; theme: Theme; onChange: (value: number | undefined) => void;
}) {
  const options = [undefined, 1, 2, 3, 4, 5];
  return (
    <fieldset className="relative flex min-w-0 flex-col gap-1.5">
      <legend className="mb-1.5 text-[0.8125rem] font-medium">{label}</legend>
      <div className="flex items-center gap-1.5">
        {options.map((option) => (
          <label key={option ?? "auto"} className="cursor-pointer">
            <input type="radio" name={id} checked={value === option} onChange={() => onChange(option)} className="peer sr-only" />
            <span
              className="flex h-6 min-w-6 items-center justify-center rounded-full border border-transparent px-1.5 text-xs ring-offset-2 ring-offset-background peer-checked:ring-2 peer-checked:ring-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-ring"
              style={option ? { background: theme.tones[option - 1] } : { borderColor: "var(--input)" }}
            >
              {option ? <span className="sr-only">Color {option}</span> : "Auto"}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function ListField({ alone, field, items, path, onChange, ...shared }: Shared & {
  /** The only list of a form says the same as the title above it. */
  alone: boolean;
  field: Extract<Field, { kind: "list" }>; items: Values[]; path: string; onChange: (items: Values[], key?: string) => void;
}) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const replace = (index: number, patch: Values, key?: string) =>
    onChange(items.map((item, i) => (i === index ? { ...item, ...patch } : item)), key);
  const move = (index: number, to: number) => {
    const next = [...items];
    next.splice(to, 0, ...next.splice(index, 1));
    onChange(next);
    setOpenIndex(to);
  };
  return (
    <div className="flex flex-col gap-2">
      <h3 className={cn("text-sm font-medium", alone && "sr-only")}>{field.label}</h3>
      {items.map((item, i) => {
        const open = openIndex === i;
        const itemPath = `${path}.${i}`;
        const broken = [...shared.errors.keys()].some((key) => key.startsWith(`${itemPath}.`));
        const name = String(item[field.titleKey] || `Untitled ${field.item}`);
        const detail = field.detailKey ? [item[field.detailKey]].flat().join(", ") : "";
        return (
          <div key={i} className={cn("rounded-md border bg-card", open && "border-strong")}>
            <button
              type="button" aria-expanded={open} onClick={() => setOpenIndex(open ? null : i)}
              className="flex w-full items-baseline gap-2 rounded-md px-2.5 py-1.5 text-left text-sm hover:bg-muted"
            >
              <span className="max-w-[60%] shrink-0 truncate font-medium">{name}</span>
              {broken
                ? <span className="ml-auto shrink-0 text-xs text-destructive">Needs attention</span>
                : !open && <span className="truncate text-xs text-muted-foreground">{detail}</span>}
            </button>
            {open && (
              <div className="flex flex-col gap-3 border-t p-2.5">
                <Fields {...shared} fields={field.fields} values={item} path={itemPath} onChange={(patch, key) => replace(i, patch, key)} />
                <div className="flex items-center gap-1">
                  <Button type="button" variant="ghost" size="icon-sm" disabled={i === 0} onClick={() => move(i, i - 1)} aria-label={`Move ${name} up`}><ArrowUpIcon /></Button>
                  <Button type="button" variant="ghost" size="icon-sm" disabled={i === items.length - 1} onClick={() => move(i, i + 1)} aria-label={`Move ${name} down`}><ArrowDownIcon /></Button>
                  <Button
                    type="button" variant="ghost" size="sm" className="ml-auto text-destructive" disabled={items.length <= (field.min ?? 0)}
                    onClick={() => { onChange(items.filter((_, j) => j !== i)); setOpenIndex(null); }}
                  >
                    <TrashIcon /> Remove
                  </Button>
                </div>
              </div>
            )}
          </div>
        );
      })}
      <Button
        type="button" variant="outline" size="sm" disabled={items.length >= field.max}
        onClick={() => { onChange([...items, { ...field.blank }]); setOpenIndex(items.length); }}
      >
        <PlusIcon /> Add {field.item}
      </Button>
    </div>
  );
}

export function Fields({ fields, values, path, onChange, ...shared }: Shared & {
  fields: Field[]; values: Values; path: string; onChange: (patch: Values, key?: string) => void;
}) {
  const controls = fields.map((field) => {
    const id = `${path}.${field.key}`;
    const value = values[field.key];
    const error = shared.errors.get(id);
    const set = (next: unknown) => onChange({ [field.key]: next }, id);
    const invalid = { "aria-invalid": Boolean(error), "aria-describedby": error ? `${id}-error` : undefined };
    switch (field.kind) {
      case "list":
        return <ListField key={id} {...shared} alone={fields.length === 1} field={field} items={(value as Values[]) ?? []} path={id} onChange={(items, key) => onChange({ [field.key]: items }, key)} />;
      case "tone":
        return <TonePicker key={id} id={id} label={field.label} value={value as number | undefined} theme={shared.theme} onChange={(tone) => onChange({ [field.key]: tone })} />;
      case "lines":
      case "tags":
        return <Row key={id} id={id} label={field.label} error={error}><ListText id={id} field={field} value={(value as string[]) ?? []} onChange={set} /></Row>;
      case "number":
        return (
          <Row key={id} id={id} label={field.label} error={error}>
            <Input
              id={id} type="number" min={field.min} max={field.max} value={String(value)} {...invalid}
              onChange={(e) => {
                const next = Math.round(e.target.valueAsNumber);
                if (Number.isFinite(next)) set(Math.min(field.max, Math.max(field.min, next)));
              }}
            />
          </Row>
        );
      case "text":
      case "textarea": {
        const props = {
          id, value: String(value ?? ""), maxLength: field.max ?? 120, placeholder: field.placeholder, ...invalid,
          onChange: (e: { target: { value: string } }) => set(e.target.value),
        };
        return (
          <Row key={id} id={id} label={field.label} error={error}>
            {field.kind === "text" ? <Input {...props} className={cn("h-8", field.key === "url" && "font-mono text-xs md:text-xs")} /> : <Textarea {...props} rows={3} />}
          </Row>
        );
      }
    }
  });
  return (
    <div className="grid grid-cols-2 gap-3">
      {controls.map((control, i) => {
        const field = fields[i]!;
        return <div key={field.key} className={cn("min-w-0", !("half" in field && field.half) && "col-span-2")}>{control}</div>;
      })}
    </div>
  );
}
