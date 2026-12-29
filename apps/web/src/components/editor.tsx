"use client";

import {
  closestCenter, type CollisionDetection, DndContext, type DragEndEvent, type DragMoveEvent, DragOverlay,
  KeyboardSensor, type KeyboardCoordinateGetter, type Modifier, PointerSensor, pointerWithin, useSensor, useSensors,
} from "@dnd-kit/core";
import { createBlock, render, type RenderCache } from "@readme-studio/engine";
import { DownloadIcon, RedoIcon, UndoIcon } from "@primer/octicons-react";
import { useEffect, useMemo, useState } from "react";
import { cn } from "cn";
import { Avatar } from "@/components/avatar";
import { Miniature, sheetClass } from "@/components/block-images";
import { PanelSection } from "@/components/box";
import { Canvas } from "@/components/canvas";
import { ExportDialog, ProblemsDialog } from "@/components/export-dialog";
import { Gallery } from "@/components/gallery";
import { BlockPanel, PagePanel, PageTheme } from "@/components/inspector";
import { Logo } from "@/components/logo";
import { Publish } from "@/components/publish";
import { Rail } from "@/components/rail";
import { StarButton } from "@/components/star-button";
import { Button } from "@/components/ui/button";
import { blockInfo, type BlockType } from "@/lib/blocks";
import { type Drop, parseDragId, planDrop } from "@/lib/drop";
import { downloadZip, findProblems } from "@/lib/export";
import { loadProfile } from "@/lib/profile";
import { useStudio } from "@/lib/store";
import { useStudioTheme } from "@/lib/theme";

const STALE_AFTER = 60 * 60 * 1000;
const blockIds = () => useStudio.getState().config?.blocks.map((b) => b.id) ?? [];

/** Where the pointer was at the last check. Null while dragging with the keyboard. */
let pointerY: number | null = null;

/**
 * The block under the pointer wins. Between blocks the closest one is used, and
 * a new block dropped outside both the page and its miniature is not added.
 */
const findTarget: CollisionDetection = (args) => {
  const active = parseDragId(args.active.id);
  const pointer = args.pointerCoordinates;
  pointerY = pointer?.y ?? null;
  const inGroup = (...groups: string[]) =>
    args.droppableContainers.filter((c) => groups.includes(parseDragId(c.id).group));

  if (pointer) {
    const hits = pointerWithin({ ...args, droppableContainers: inGroup("list", "page") });
    if (hits.length) return hits;
  }
  const free = pointer ? pointerWithin({ ...args, droppableContainers: inGroup("end") }) : [];
  if (active.group === "new" && !free.length) return [];

  const group = free.length ? "page" : active.group;
  const distance = (id: string | number) => {
    const rect = args.droppableRects.get(id);
    if (!rect) return Infinity;
    if (!pointer) return Math.abs(rect.top - args.collisionRect.top);
    return Math.max(rect.top - pointer.y, pointer.y - rect.bottom, 0);
  };
  const [closest] = inGroup(group).map((c) => ({ id: c.id, value: distance(c.id) })).sort((a, b) => a.value - b.value);
  return closest ? [{ id: closest.id }] : free.length ? free : closestCenter(args);
};

/** Arrow keys jump from block to block instead of moving a few pixels. */
const keyboardStep: KeyboardCoordinateGetter = (event, { currentCoordinates, context: { active, over, droppableRects } }) => {
  const step = event.code === "ArrowDown" ? 1 : event.code === "ArrowUp" ? -1 : 0;
  if (!step || !active) return;
  event.preventDefault();
  const { group } = parseDragId(active.id);
  const ids = blockIds();
  const next = ids[ids.indexOf(parseDragId(over?.id ?? active.id).key) + step];
  const rect = next && droppableRects.get(`${group}:${next}`);
  return rect ? { x: currentCoordinates.x, y: rect.top } : undefined;
};
// Space picks a card up, so Enter is free to open it
const keyboardCodes = { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] };

/** Holds the dragged miniature next to the pointer, however large the original is. */
const besidePointer: Modifier = ({ activatorEvent, activeNodeRect, transform }) => {
  if (!activeNodeRect || !(activatorEvent instanceof PointerEvent)) return transform;
  return {
    ...transform,
    x: transform.x + activatorEvent.clientX - activeNodeRect.left + 12,
    y: transform.y + activatorEvent.clientY - activeNodeRect.top + 12,
  };
};

function dropFor({ active, over }: DragMoveEvent | DragEndEvent): Drop | null {
  const below = Boolean(over && pointerY !== null && pointerY > over.rect.top + over.rect.height / 2);
  return planDrop(active.id, over?.id, blockIds(), below);
}

export function Editor({ canPublish, onNew }: { canPublish: boolean; onNew: () => void }) {
  const config = useStudio((s) => s.config)!;
  const data = useStudio((s) => s.data)!;
  const selectedId = useStudio((s) => s.selectedId);
  const { undo, redo, addBlock, moveBlock, select, refresh } = useStudio.getState();
  const canUndo = useStudio((s) => s.past.length > 0);
  const canRedo = useStudio((s) => s.future.length > 0);

  const [dragging, setDragging] = useState<string | null>(null);
  const [drop, setDrop] = useState<Drop | null>(null);
  const [exporting, setExporting] = useState(false);
  const [fixing, setFixing] = useState(false);
  const [cache] = useState<RenderCache>(() => new WeakMap());

  const problems = useMemo(() => findProblems(config), [config]);
  const sections = useMemo(
    () => new Map(render(config, data, cache).sections.map((s) => [s.blockId, s])),
    [config, data, cache],
  );
  const selected = config.blocks.find((b) => b.id === selectedId);
  const light = config.theme === "light";
  useStudioTheme(config.theme);

  const sensors = useSensors(
    // The small distance keeps clicks working on things that can also be dragged
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: keyboardStep, keyboardCodes }),
  );

  // A draft from another day still shows current numbers
  useEffect(() => {
    const { fetchedAt } = useStudio.getState();
    if (Date.now() - fetchedAt < STALE_AFTER) return;
    let current = true;
    loadProfile(config.username).then((fresh) => current && refresh(fresh)).catch(() => {}); // The saved numbers stay
    return () => { current = false; };
  }, [config.username, refresh]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape" && !event.defaultPrevented) return select(null);
      if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
      // Text fields keep the browser's own undo
      if (event.target instanceof HTMLElement && event.target.closest("input, textarea")) return;
      const key = event.key.toLowerCase();
      if (key !== "z" && key !== "y") return;
      event.preventDefault();
      if (key === "y" || event.shiftKey) redo();
      else undo();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo, select]);

  function endDrag() {
    setDragging(null);
    setDrop(null);
  }

  function onDragEnd(event: DragEndEvent) {
    const result = dropFor(event);
    endDrag();
    if (result?.action === "add") addBlock(result.type, result.index);
    if (result?.action === "move") moveBlock(result.id, result.index);
  }

  /** Runs only on a page that is ready to leave the studio. */
  function whenReady(task: () => void) {
    if (problems.length) setFixing(true);
    else task();
  }

  const download = () => whenReady(() => {
    downloadZip(config, data);
    setExporting(true);
  });

  const dragged = useMemo(() => {
    if (!dragging) return null;
    const { group, key } = parseDragId(dragging);
    if (group !== "new") return { section: sections.get(key), name: blockInfo[config.blocks.find((b) => b.id === key)?.type ?? "header"].label };
    const block = createBlock(key as BlockType, data, []);
    return { section: render({ ...config, blocks: [block] }, data).sections[0], name: blockInfo[key as BlockType].label };
  }, [dragging, sections, config, data]);

  return (
    <DndContext
      id="studio" sensors={sensors} collisionDetection={findTarget}
      onDragStart={({ active }) => setDragging(String(active.id))}
      onDragMove={(event) => {
        const next = dropFor(event);
        setDrop((now) => (JSON.stringify(now) === JSON.stringify(next) ? now : next));
      }}
      onDragEnd={onDragEnd} onDragCancel={endDrag}
    >
      <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-inset px-4">
        <h1 className="max-sm:sr-only"><Logo /></h1>
        <Button variant="ghost" onClick={onNew} title="Use another username" className="min-w-0 shrink px-2 font-semibold">
          <Avatar login={config.username} className="size-5 shrink-0" /> <span className="truncate">{config.username}</span>
        </Button>
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <StarButton className="mr-2 max-md:hidden" />
          <Button variant="ghost" size="icon" onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)">
            <UndoIcon />
          </Button>
          <Button variant="ghost" size="icon" onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)">
            <RedoIcon />
          </Button>
          <Button
            variant={canPublish ? "outline" : "default"} onClick={download} aria-label="Download"
            className={cn("ml-2 font-semibold", canPublish ? "max-sm:px-2" : "px-4")}
          >
            <DownloadIcon /> <span className={cn(canPublish && "max-sm:hidden")}>Download</span>
          </Button>
          {canPublish && <Publish config={config} whenReady={whenReady} />}
        </div>
      </header>

      <div className="grid md:grid-cols-[17.5rem_minmax(0,1fr)] xl:grid-cols-[17.5rem_minmax(0,1fr)_21rem]">
        <div className="sticky top-14 flex h-[calc(100dvh-3.5rem)] flex-col gap-4 overflow-y-auto border-r p-4 max-md:hidden">
          <PanelSection id="your-page" title="Your page" count={config.blocks.length} note="Drag to reorder, click to edit.">
            <Rail config={config} sections={sections} selectedId={selectedId} drop={drop} onSelect={select} />
          </PanelSection>
          <hr />
          <PanelSection id="add-cards" title="Add a card" note="Click, or drag it to a place on the page.">
            <Gallery config={config} data={data} />
          </PanelSection>
        </div>

        <main className={cn("min-w-0 p-4 sm:p-6", selected && "max-xl:pb-[65dvh]")}>
          <div className="mb-4 xl:hidden"><PageTheme config={config} data={data} /></div>
          <Canvas config={config} data={data} sections={sections} selectedId={selectedId} drop={drop} onSelect={select} />
        </main>

        <aside
          aria-label={selected ? "Edit card" : "Page"}
          className={cn(
            "bg-background p-4 xl:sticky xl:top-14 xl:h-[calc(100dvh-3.5rem)] xl:overflow-x-hidden xl:overflow-y-auto xl:border-l",
            selected
              ? "max-xl:fixed max-xl:inset-x-0 max-xl:bottom-0 max-xl:z-40 max-xl:max-h-[60dvh] max-xl:overflow-y-auto max-xl:rounded-t-xl max-xl:border max-xl:sm:right-4 max-xl:sm:left-auto max-xl:sm:w-96"
              : "max-xl:hidden",
          )}
        >
          {selected
            // The key gives each card its own form, so open items and typed text do not leak between them
            ? <BlockPanel key={selected.id} block={selected} config={config} problems={problems} />
            : <PagePanel config={config} data={data} problems={problems} />}
        </aside>
      </div>

      <DragOverlay dropAnimation={null} modifiers={[besidePointer]} style={{ width: "auto", height: "auto" }}>
        {dragged && (
          <span className={cn("inline-block cursor-grabbing rounded-md border-2 p-2", sheetClass(light), "border-guide")}>
            {dragged.section
              ? <Miniature section={dragged.section} light={light} width={220} />
              : <span className={cn("block px-2 text-sm", light ? "text-black" : "text-white")}>{dragged.name}</span>}
          </span>
        )}
      </DragOverlay>

      <ExportDialog open={exporting} onOpenChange={setExporting} config={config} data={data} />
      <ProblemsDialog
        open={fixing} onOpenChange={setFixing} config={config} problems={problems}
        onFix={(id) => { setFixing(false); select(id); }}
      />
    </DndContext>
  );
}
