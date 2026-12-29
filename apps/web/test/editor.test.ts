import { configSchema, type GitHubData, terminalPreset } from "@readme-studio/engine";
import { strFromU8, unzipSync } from "fflate";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { blockTypes } from "@/lib/blocks";
import { planDrop } from "@/lib/drop";
import { buildZip, findProblems } from "@/lib/export";
import { forms, type Field } from "@/lib/forms";
import { useStudio } from "@/lib/store";

const data: GitHubData = {
  login: "ada-example", name: "Ada", bio: "Engineer", location: null, company: null, website: null, socials: [], since: 2020,
  featured: [{ name: "compass", url: "https://github.com/ada/compass", description: "", language: "Go", topics: [], stars: 1 }],
  contributions: { total: 1, lastYear: 1 }, repos: 1, includesPrivate: false, stars: 1,
  languages: [{ name: "Go", color: "#00ADD8", percent: 100 }], weeks: [[{ date: "2026-01-04", count: 1 }]], profileRepo: null,
};

const state = () => useStudio.getState();
const ids = () => state().config!.blocks.map((b) => b.id);

beforeEach(() => state().start(data, terminalPreset(data)));

describe("store", () => {
  it("adds, duplicates, moves and removes blocks, and undoes each step", () => {
    const original = ids();
    state().addBlock("work", 1);
    expect(ids()[1]).toBe("work");
    expect(state().selectedId).toBe("work");
    state().duplicateBlock("work");
    expect(ids().slice(1, 3)).toEqual(["work", "work-2"]);
    state().moveBlock("work-2", 0);
    expect(ids()[0]).toBe("work-2");
    state().removeBlock("work-2");
    expect(state().selectedId).toBeNull();
    for (let i = 0; i < 4; i++) state().undo();
    expect(ids()).toEqual(original);
    for (let i = 0; i < 4; i++) state().redo();
    expect(ids()).toEqual([original[0], "work", ...original.slice(1)]);
  });

  it("puts new blocks after the selected one, or above the footer", () => {
    state().addBlock("stack");
    expect(ids().slice(-2)).toEqual(["stack", "footer"]);
    state().select("header");
    state().addBlock("work");
    expect(ids().slice(0, 2)).toEqual(["header", "work"]);
    state().select("footer");
    state().addBlock("steps");
    expect(ids().at(-1)).toBe("steps");
  });

  it("ignores moves that change nothing", () => {
    state().moveBlock("header", 0);
    state().moveBlock("header", -1);
    state().moveBlock("header", 99);
    expect(state().past).toHaveLength(0);
  });

  it("groups typing in one field into a single undo step", () => {
    vi.useFakeTimers();
    const type = (message: string) => state().patchBlock("footer", { message }, "footer.message");
    type("b"); type("by"); type("bye");
    expect(state().past).toHaveLength(1);
    vi.advanceTimersByTime(2000);
    type("bye!");
    expect(state().past).toHaveLength(2);
    state().undo();
    expect(state().config!.blocks.at(-1)).toMatchObject({ message: "bye" });
    vi.useRealTimers();
  });
});

describe("planDrop", () => {
  const order = ["a", "b", "c"];
  it("moves in both directions, from the list or the preview", () => {
    expect(planDrop("list:a", "list:c", order, false)).toMatchObject({ action: "move", id: "a", index: 2, line: { id: "c", side: "after" } });
    expect(planDrop("page:c", "page:a", order, true)).toMatchObject({ index: 0, line: { id: "a", side: "before" } });
    expect(planDrop("list:a", "page:b", order, false)).toMatchObject({ index: 1 });
  });
  it("adds new blocks before, after or at the end", () => {
    expect(planDrop("new:stats", "page:b", order, false)).toMatchObject({ action: "add", type: "stats", index: 1 });
    expect(planDrop("new:stats", "page:b", order, true)).toMatchObject({ index: 2 });
    expect(planDrop("new:stats", "end:page", [], false)).toMatchObject({ index: 0 });
  });
  it("does nothing outside a target or on the block itself", () => {
    expect(planDrop("list:a", undefined, order, false)).toBeNull();
    expect(planDrop("list:a", "list:a", order, true)).toBeNull();
  });
});

describe("forms", () => {
  it.each(blockTypes)("%s: items added through the form are accepted, except for the unfinished link", (type) => {
    state().addBlock(type);
    const block = state().config!.blocks.find((b) => b.id === state().selectedId)!;
    for (const field of forms[type].filter((f): f is Extract<Field, { kind: "list" }> => f.kind === "list")) {
      state().patchBlock(block.id, { [field.key]: [{ ...field.blank }] });
    }
    const paths = findProblems(state().config!).map((p) => p.path);
    expect(paths).toEqual(type === "links" ? [`${block.id}.items.0.url`] : []);
  });
});

describe("export", () => {
  it("creates a zip whose config opens again as the same page", () => {
    const files = unzipSync(buildZip(state().config!, data));
    const read = (path: string) => strFromU8(files[path]!);
    for (const [, src] of read("README.md").matchAll(/src="([^"]+)"/g)) expect(read(src!)).toMatch(/^<svg/);
    expect(configSchema.parse(JSON.parse(read("profile.config.json")))).toEqual(state().config);
  });

  it("adds the daily workflow only when the Action is published", () => {
    const workflow = ".github/workflows/readme-studio.yml";
    expect(unzipSync(buildZip(state().config!, data, null))).not.toHaveProperty([workflow]);
    const files = unzipSync(buildZip(state().config!, data, "owner/readme-studio/packages/action@v1"));
    const text = strFromU8(files[workflow]!);
    expect(text).toContain("- uses: owner/readme-studio/packages/action@v1\n");
    expect(text).toMatch(/cron: "([0-5]?\d) [3-8] \* \* \*"/);
    expect(text).toContain("${{ secrets.METRICS_TOKEN }}");
  });

  it("points at the field with a problem", () => {
    state().patchBlock("header", { name: " " });
    expect(findProblems(state().config!)).toEqual([{ blockId: "header", path: "header.name", message: "Fill this in" }]);
  });
});
