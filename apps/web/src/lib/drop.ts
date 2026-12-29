import type { BlockType } from "./blocks";

/**
 * Drag ids carry where they come from: "list:about" (block list), "page:about"
 * (preview), "new:stats" (block to add) and "end:page" (free space in the preview).
 */
export type DragGroup = "list" | "page" | "new" | "end";

export function parseDragId(id: string | number): { group: DragGroup; key: string } {
  const [group, ...key] = String(id).split(":");
  return { group: group as DragGroup, key: key.join(":") };
}

export type Drop = { index: number; line?: { id: string; side: "before" | "after" } } & (
  | { action: "add"; type: BlockType }
  | { action: "move"; id: string }
);

/** What happens if the drag ends now. `below` says if the pointer passed the middle of the target. */
export function planDrop(activeId: string | number, overId: string | number | undefined, ids: string[], below: boolean): Drop | null {
  if (overId === undefined) return null;
  const active = parseDragId(activeId);
  const over = parseDragId(overId);
  const to = ids.indexOf(over.key);
  if (active.group === "new") {
    const type = active.key as BlockType;
    if (to < 0) return { action: "add", type, index: ids.length };
    return { action: "add", type, index: to + (below ? 1 : 0), line: { id: over.key, side: below ? "after" : "before" } };
  }
  const from = ids.indexOf(active.key);
  if (from < 0 || to < 0 || from === to) return null;
  return { action: "move", id: active.key, index: to, line: { id: over.key, side: from < to ? "after" : "before" } };
}
