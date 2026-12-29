import { type Block, type Config, createBlock, type GitHubData, uniqueId } from "@readme-studio/engine";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { BlockType } from "./blocks";
import { DRAFT_KEY } from "./draft";

const HISTORY_LIMIT = 100;
/** Typing in the same field within this time counts as one undo step. */
const TYPING_PAUSE = 1000;

interface StudioState {
  data: GitHubData | null;
  fetchedAt: number;
  config: Config | null;
  selectedId: string | null;
  past: Config[];
  future: Config[];
  lastEdit: { key: string; at: number } | null;

  start: (data: GitHubData, config: Config) => void;
  refresh: (data: GitHubData) => void;
  select: (id: string | null) => void;
  /** Every change goes through here. `key` names the field being typed in. */
  edit: (change: (config: Config) => Config, key?: string) => void;
  undo: () => void;
  redo: () => void;
  addBlock: (type: BlockType, index?: number) => void;
  patchBlock: (id: string, patch: Record<string, unknown>, key?: string) => void;
  moveBlock: (id: string, index: number) => void;
  duplicateBlock: (id: string) => void;
  removeBlock: (id: string) => void;
}

const insert = <T>(list: T[], index: number, item: T) => [...list.slice(0, index), item, ...list.slice(index)];

export const useStudio = create<StudioState>()(
  persist(
    (set, get) => ({
      data: null, fetchedAt: 0, config: null, selectedId: null, past: [], future: [], lastEdit: null,

      start: (data, config) =>
        set({ data, config, fetchedAt: Date.now(), selectedId: null, past: [], future: [], lastEdit: null }),
      refresh: (data) => set({ data, fetchedAt: Date.now() }),
      select: (selectedId) => set({ selectedId, lastEdit: null }),

      edit: (change, key) => {
        const { config, past, lastEdit } = get();
        if (!config) return;
        const next = change(config);
        if (next === config) return;
        const now = Date.now();
        const typing = key !== undefined && lastEdit?.key === key && now - lastEdit.at < TYPING_PAUSE;
        set({
          config: next, future: [],
          past: typing ? past : [...past, config].slice(-HISTORY_LIMIT),
          lastEdit: key === undefined ? null : { key, at: now },
        });
      },
      undo: () => {
        const { config, past, future } = get();
        const previous = past.at(-1);
        if (config && previous) set({ config: previous, past: past.slice(0, -1), future: [config, ...future], lastEdit: null });
      },
      redo: () => {
        const { config, past, future } = get();
        const [next, ...rest] = future;
        if (config && next) set({ config: next, past: [...past, config], future: rest, lastEdit: null });
      },

      addBlock: (type, index) => {
        const { config, data, selectedId, edit, select } = get();
        if (!config || !data) return;
        const { blocks } = config;
        const block = createBlock(type, data, blocks.map((b) => b.id));
        // Without a chosen place: after the selected block, or at the end but above the footer
        const selected = blocks.findIndex((b) => b.id === selectedId);
        const end = blocks.at(-1)?.type === "footer" ? blocks.length - 1 : blocks.length;
        edit((c) => ({ ...c, blocks: insert(c.blocks, index ?? (selected < 0 ? end : selected + 1), block) }));
        select(block.id);
      },
      patchBlock: (id, patch, key) =>
        get().edit((c) => ({ ...c, blocks: c.blocks.map((b) => (b.id === id ? ({ ...b, ...patch } as Block) : b)) }), key),
      moveBlock: (id, index) =>
        get().edit((c) => {
          const from = c.blocks.findIndex((b) => b.id === id);
          const block = c.blocks[from];
          if (!block || index === from || index < 0 || index >= c.blocks.length) return c;
          return { ...c, blocks: insert(c.blocks.filter((b) => b.id !== id), index, block) };
        }),
      duplicateBlock: (id) => {
        const { config, edit, select } = get();
        const index = config?.blocks.findIndex((b) => b.id === id) ?? -1;
        const block = config?.blocks[index];
        if (!config || !block) return;
        const copy = { ...block, id: uniqueId(block.type, config.blocks.map((b) => b.id)) };
        edit((c) => ({ ...c, blocks: insert(c.blocks, index + 1, copy) }));
        select(copy.id);
      },
      removeBlock: (id) => {
        get().edit((c) => ({ ...c, blocks: c.blocks.filter((b) => b.id !== id) }));
        if (get().selectedId === id) get().select(null);
      },
    }),
    {
      name: DRAFT_KEY, version: 1,
      partialize: ({ data, fetchedAt, config }) => ({ data, fetchedAt, config }),
      // The server has no localStorage, so the draft is read after the page mounts
      skipHydration: true,
    },
  ),
);
