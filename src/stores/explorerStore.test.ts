import { beforeEach, describe, expect, it, vi } from "vitest";

const invoke = vi.fn().mockResolvedValue(null);
vi.mock("@tauri-apps/api/core", () => ({ invoke: (cmd: string, args?: unknown) => invoke(cmd, args) }));
vi.mock("@tauri-apps/plugin-dialog", () => ({ open: vi.fn() }));
vi.mock("@tauri-apps/api/event", () => ({ listen: async () => () => {} }));

const { useExplorerStore } = await import("./explorerStore");
const { useScanStore } = await import("./scanStore");
const { useUiStore } = await import("./uiStore");
import type { ScanFile } from "../types/nessus";

const open = (path: string) => ({ id: `id-${path}`, path, filename: path.split("/").pop() }) as ScanFile;
const loadFiles = vi.fn(async () => []);
const unloadFile = vi.fn(async (id: string) => useScanStore.setState((s) => ({ files: s.files.filter((f) => f.id !== id) })));
const unloadAll = vi.fn(async () => useScanStore.setState({ files: [] }));

function window(...paths: string[]) {
  useScanStore.setState({ files: paths.map(open), loadFiles, unloadFile, unloadAll });
}

describe("files opened from Explorer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useExplorerStore.setState({ asking: null });
    useUiStore.setState({ openMode: "ask", saveSettings: async () => {} });
  });

  it("open right away in an empty window, and when they're all open already", () => {
    window();
    useExplorerStore.getState().receive(["C:/a.nessus"]);
    window("C:/a.nessus");
    useExplorerStore.getState().receive(["c:/A.nessus"]);

    expect(loadFiles.mock.calls).toEqual([[["C:/a.nessus"]], [["c:/A.nessus"]]]);
    expect(useExplorerStore.getState().asking).toBeNull();
  });

  it("ask when files are open, and gather files that come while asking", () => {
    window("C:/old.nessus");
    useExplorerStore.getState().receive(["C:/a.nessus"]);
    useExplorerStore.getState().receive(["C:/a.nessus", "C:/b.nessus"]);

    expect(useExplorerStore.getState().asking).toEqual(["C:/a.nessus", "C:/b.nessus"]);
    expect(loadFiles).not.toHaveBeenCalled();
  });

  it("add the new files, or unload the others first but keep picked ones that are open", async () => {
    window("C:/old.nessus", "C:/b.nessus");
    useExplorerStore.setState({ asking: ["C:/a.nessus", "C:/b.nessus"] });
    await useExplorerStore.getState().choose("add");
    expect(loadFiles).toHaveBeenLastCalledWith(["C:/a.nessus"]);
    expect(unloadFile).not.toHaveBeenCalled();

    useExplorerStore.setState({ asking: ["C:/a.nessus", "C:/b.nessus"] });
    await useExplorerStore.getState().choose("replace");
    expect(unloadFile.mock.calls).toEqual([["id-C:/old.nessus"]]);
    expect(useScanStore.getState().files.map((f) => f.path)).toEqual(["C:/b.nessus"]);
    expect(loadFiles).toHaveBeenLastCalledWith(["C:/a.nessus"]);
  });

  it("start a new window with every picked file, and remember the choice when asked to", async () => {
    window("C:/old.nessus");
    useExplorerStore.setState({ asking: ["C:/a.nessus", "C:/old.nessus"] });
    await useExplorerStore.getState().choose("new_window", true);

    expect(invoke).toHaveBeenCalledWith("open_in_new_window", { paths: ["C:/a.nessus", "C:/old.nessus"] });
    expect(loadFiles).not.toHaveBeenCalled();
    expect(useUiStore.getState().openMode).toBe("new_window");

    useExplorerStore.getState().receive(["C:/c.nessus"]);
    expect(useExplorerStore.getState().asking).toBeNull();
    expect(invoke).toHaveBeenLastCalledWith("open_in_new_window", { paths: ["C:/c.nessus"] });
  });

  it("open nothing on Cancel", async () => {
    window("C:/old.nessus");
    useExplorerStore.setState({ asking: ["C:/a.nessus"] });
    await useExplorerStore.getState().choose(null, true);

    expect(loadFiles).not.toHaveBeenCalled();
    expect(useUiStore.getState().openMode).toBe("ask");
  });
});
