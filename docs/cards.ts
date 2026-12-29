import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { sampleData, sampleRest } from "../apps/web/src/lib/sample";
import { type Block, render, type ThemeName, themeNames } from "../packages/engine/src/index";

/** Draws the pictures of README.md with the engine itself. Run it with `pnpm build:docs`. */
const data = { ...sampleData, login: "readme-studio" };
const out = join(import.meta.dirname, "cards");

const header: Block = {
  id: "header", type: "header", name: "README Studio", headline: "ANIMATED GITHUB PROFILES", tagline: "TYPE YOUR USERNAME AND PUBLISH",
  phrases: ["type your username", "drag the cards you like", "publish in one click"],
  facts: [
    { label: "makes", value: "your profile README" }, { label: "cards", value: "11 to choose from" }, { label: "themes", value: String(themeNames.length) },
    { label: "updates", value: "every day, by itself" }, { label: "price", value: "free, open source" },
  ],
};
/** The green button of the site. It reads well on both light and dark pages. */
const button = `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="46" viewBox="0 0 220 46" role="img" aria-label="Create your README">
<rect width="220" height="46" rx="8" fill="#238636"/>
<text x="110" y="29" text-anchor="middle" fill="#fff" font-family="-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif" font-size="17" font-weight="600">Create your README</text>
</svg>
`;

rmSync(out, { recursive: true, force: true });
mkdirSync(out);
writeFileSync(join(out, "button.svg"), button);
const save = (name: string, theme: ThemeName, svg: string) => writeFileSync(join(out, `${name}-${theme}.svg`), svg);

for (const theme of themeNames) {
  const own = render({ version: 1, username: "readme-studio", theme, prompt: { user: "you", host: "github" }, blocks: [header] }, data);
  for (const { blockId, images } of own.sections) save(blockId, theme, images[0]!.svg);
  // Dark and light are enough for the gallery: GitHub shows the one that matches the reader
  if (theme !== "emerald" && theme !== "light") continue;
  for (const { blockId, images } of sampleRest(theme)) {
    if (!["links", "about", "footer"].includes(blockId)) images.forEach((image, i) => save(images.length > 1 ? `${blockId}-${i + 1}` : blockId, theme, image.svg));
  }
}
