import { renderToString } from "react-dom/server";
import { expect, it } from "vitest";
import { Studio } from "@/components/studio";
import { blockInfo, blockTypes } from "@/lib/blocks";
import { gallery, pictureFiles, picturesOf } from "@/lib/gallery";

/** What a search engine gets before any script runs. */
const html = renderToString(<Studio canPublish={false} />);

it("sends the start screen in the HTML, with links to the other pages", () => {
  expect(html).toMatch(/<h1[^>]*>Type your username\./);
  expect(html).toContain("GitHub profile README generator");
  for (const type of blockTypes) expect(html).toContain(blockInfo[type].label);
  expect(html).toContain('href="/cards"');
  expect(html).toContain('href="/guide"');
  expect(html).toMatch(/<a href="https:\/\/github\.com\/lucasadsr\/readme-studio"[^>]*aria-label="Star README Studio on GitHub"/);
});

it("keeps the heavy pictures out of that HTML", () => {
  expect(html.length).toBeLessThan(120_000);
});

it("does not take the form before the page can answer", () => {
  expect(html).toMatch(/<button[^>]*type="submit"[^>]*disabled=""/);
});

it("shows every card in the gallery, each with its pictures", () => {
  expect(gallery.flatMap((group) => group.cards.map((card) => card.type)).sort()).toEqual([...blockTypes].sort());
  for (const type of blockTypes) {
    expect(picturesOf(type).length).toBeGreaterThan(0);
    for (const { file, still } of picturesOf(type)) {
      expect(pictureFiles.get(file)).toContain("<svg");
      expect(pictureFiles.get(still)).not.toContain("<animate");
    }
  }
});
