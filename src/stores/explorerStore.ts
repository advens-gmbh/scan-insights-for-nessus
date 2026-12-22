import { create } from "zustand";
import { invoke } from "@tauri-apps/api/core";
import type { OpenMode } from "../types/nessus";
import { samePath, useScanStore } from "./scanStore";
import { useUiStore } from "./uiStore";
import { useNotificationStore } from "./notificationStore";

export type OpenChoice = Exclude<OpenMode, "ask">;

interface ExplorerStore {
  asking: string[] | null;
  receive: (paths: string[]) => void;
  choose: (choice: OpenChoice | null, remember?: boolean) => Promise<void>;
}// ExplorerStore

const isOpen = (path: string) => useScanStore.getState().files.some((f) => samePath(f.path, path));

async function apply(choice: OpenChoice, paths: string[]) {
  const scans = useScanStore.getState();
  if (choice === "new_window") {
    await invoke("open_in_new_window", { paths }).catch(() => useNotificationStore.getState().add("Couldn't open a new window.", "error"));
    return;
  }
  if (choice === "replace") {
    const others = scans.files.filter((f) => !paths.some((p) => samePath(p, f.path)));
    if (others.length === scans.files.length) {
      await scans.unloadAll();
    } else {
      for (const f of others) {
        await scans.unloadFile(f.id);
      }
    }
  }
  await useScanStore.getState().loadFiles(paths.filter((p) => !isOpen(p)));
}// apply

export const useExplorerStore = create<ExplorerStore>((set, get) => ({
  asking: null,

  receive: (paths) => {
    const fresh = paths.filter((p) => !isOpen(p));
    const mode = useUiStore.getState().openMode;
    // nothing open yet
    if (useScanStore.getState().files.length === 0 || fresh.length === 0) {
      useScanStore.getState().loadFiles(paths);
    } else if (mode === "ask") {
      const before = get().asking ?? [];
      set({ asking: [...before, ...paths.filter((p) => !before.some((b) => samePath(b, p)))] });
    } else {
      apply(mode, paths);
    }
  },

  choose: async (choice, remember = false) => {
    const paths = get().asking;
    set({ asking: null });
    if (!choice || !paths) {
      return;
    }
    if (remember) {
      useUiStore.getState().setOpenMode(choice);
    }
    await apply(choice, paths);
  },
}));// useExplorerStore
