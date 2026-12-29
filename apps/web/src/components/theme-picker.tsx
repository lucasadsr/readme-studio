"use client";

import { type Block, type Config, type GitHubData, type Image, render, type ThemeName, themeNames, themes } from "@readme-studio/engine";
import { useMemo } from "react";
import { cn } from "cn";
import { Card, sheetClass } from "@/components/block-images";
import { boxClass } from "@/components/box";

/** The first card of the page in each theme. */
export function useThemePreviews(block: Block | undefined, config: Pick<Config, "username" | "prompt">, data: GitHubData) {
  const { username, prompt } = config;
  return useMemo(
    () => themeNames.map((theme) => (block
      ? render({ version: 1, username, prompt, theme, blocks: [block] }, data).sections[0]?.images[0]
      : undefined)),
    [block, username, prompt, data],
  );
}

/** Themes as in GitHub's appearance settings. The studio turns light or dark along with the README. */
export function ThemePicker({ value, previews, rows = false, onChange }: {
  value: ThemeName; previews: (Image | undefined)[];
  /** One theme per line, for narrow columns. */
  rows?: boolean; onChange: (theme: ThemeName) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 text-sm font-semibold">Theme</legend>
      <div className={rows ? boxClass : "grid grid-cols-3 gap-2"}>
        {themeNames.map((name, i) => {
          const image = previews[i];
          const chosen = value === name;
          return (
            <label
              key={name}
              className={cn(
                "cursor-pointer has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-guide",
                rows ? "flex flex-row-reverse items-center justify-between gap-3 py-1.5 pr-1.5 pl-3" : "block overflow-hidden rounded-md border",
                chosen ? "border-guide bg-guide-muted" : "hover:bg-muted",
                rows && "border-border",
              )}
            >
              <span className={cn("block overflow-hidden", sheetClass(name === "light"), rows ? "h-10 w-36 shrink-0 rounded-sm border" : "border-b p-1")}>
                {image
                  ? <Card image={{ ...image, alt: "", width: "100%" }} still className={cn("block", rows && "w-60 max-w-none")} />
                  : <span className={cn("block", rows ? "h-10" : "aspect-[10/3]")} style={{ background: themes[name].accent }} />}
              </span>
              <span className={cn("flex items-center gap-2", !rows && "px-2 py-1.5 text-[0.8125rem]", chosen && "font-semibold")}>
                <input
                  type="radio" name={rows ? "theme-rows" : "theme"} checked={chosen} onChange={() => onChange(name)}
                  className="size-3.5 accent-[var(--guide)] outline-none"
                />
                {themes[name].label}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
