import { create } from "zustand";
import { APP_VERSION, fetchLatestRelease, isNewer } from "../utils/updates";
import type { Release } from "../utils/updates";
import { formatDateShort } from "../utils/format";
import { openExternal } from "../utils/openExternal";
import { useNotificationStore } from "./notificationStore";
import { useUiStore } from "./uiStore";

export type UpdateStatus = "never" | "checking" | "current" | "newer" | "failed";

interface UpdateStore {
  status: UpdateStatus;
  latest: Release | null;   // set only when it's newer than this version
  check: (startup?: boolean) => Promise<void>;
}// UpdateStore

export const useUpdateStore = create<UpdateStore>((set, get) => ({
  status: "never",
  latest: null,

  check: async (startup = false) => {
    if (get().status === "checking") {
      return;
    }
    const before = get().status;
    set({ status: "checking" });
    try {
      const release = await fetchLatestRelease();
      const newer = isNewer(release.version, APP_VERSION);
      set({ status: newer ? "newer" : "current", latest: newer ? release : null });
      const ui = useUiStore.getState();
      if (newer && startup && ui.updateNotified !== release.version) {
        ui.setUpdateNotified(release.version);
        const released = release.published ? ` Released on ${formatDateShort(release.published)}.` : "";
        useNotificationStore.getState().add(
          `Current version ${APP_VERSION}.${released}`,
          "info",
          { label: "Open the release page", run: () => openExternal(release.url) },
          `Version ${release.version} is available`,
        );
      }
    } catch {
      set({ status: startup ? before : "failed" });
    }
  },
}));// useUpdateStore
