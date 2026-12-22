import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { invoke } from "@tauri-apps/api/core";
import { RefreshCw, X } from "lucide-react";
import { useScanStore } from "../stores/scanStore";
import { useProjectStore } from "../stores/projectStore";
import { useUiStore } from "../stores/uiStore";
import { useUpdateStore } from "../stores/updateStore";
import type { Project, RecentFile } from "../types/nessus";
import { folderOf, formatBytes, timeAgo } from "../utils/format";
import FileExt from "../components/common/FileExt";
import logo from "../assets/app-icon.svg";

const PROJECTS_SHOWN = 3;
const RECENT_ROWS = 8;
const ROW_H = 49;

// start screen (previously opened files)
export default function Welcome() {
  const recentFiles = useScanStore((s) => s.recentFiles);
  const openFiles = useScanStore((s) => s.openFiles);
  const loadFiles = useScanStore((s) => s.loadFiles);
  const forgetRecent = useScanStore((s) => s.forgetRecent);
  const clearRecent = useScanStore((s) => s.clearRecent);
  const projects = useProjectStore((s) => s.projects);
  const [picked, setPicked] = useState<string[]>([]);
  // size per path; null when the file isn't there any more, missing while unknown
  const [sizes, setSizes] = useState<Record<string, number | null>>({});

  const paths = useMemo(() => recentFiles.map((r) => r.path), [recentFiles]);
  useEffect(() => {
    if (paths.length === 0) {
      return;
    }
    let live = true;
    invoke<(number | null)[]>("file_sizes", { paths })
      .then((found) => live && Array.isArray(found) && setSizes(Object.fromEntries(paths.map((p, i) => [p, found[i] ?? null]))))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [paths]);

  const missing = (p: string) => sizes[p] === null;
  const chosen = picked.filter((p) => paths.includes(p) && !missing(p));
  const toggle = (p: string) => setPicked((now) => (now.includes(p) ? now.filter((x) => x !== p) : [...now, p]));
  const openable = paths.filter((p) => !missing(p));
  const allPicked = openable.length > 0 && openable.every((p) => chosen.includes(p));

  const first = recentFiles.length === 0;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center gap-4">
        <img src={logo} alt="" className="w-10 h-10" />
        <div className="min-w-0">
          <h1 className="text-title font-bold text-ink-900 dark:text-ink-50">{first ? "Scan Insights for Nessus" : "Pick up where you left off"}</h1>
          <p className="mt-0.5 text-small text-ink-600 dark:text-ink-300">
            {first ? "Your scans are never uploaded." : <>Tick files to open them together, or drop new <FileExt /> files anywhere.</>}
          </p>
        </div>
        <span className="flex-1" />
        {first ? (
          <button onClick={openFiles} className="btn-primary h-9">Choose files…</button>
        ) : (
          <>
            <button onClick={openFiles} className="btn-secondary h-9">Choose other files…</button>
            <button onClick={() => loadFiles(chosen)} disabled={chosen.length === 0} className="btn-primary h-9 disabled:opacity-50 disabled:cursor-not-allowed">
              {chosen.length === 0 ? "Open selected" : `Open ${chosen.length} selected`}
            </button>
          </>
        )}
      </header>

      <UpdateQuestion />

      <section className="flex flex-col gap-2.5">
        <div className="flex items-baseline gap-2">
          <h2 className="text-heading font-semibold text-ink-800 dark:text-ink-100">Recent files</h2>
          {!first && <span className="text-caption text-ink-500 dark:text-ink-400">double-click one to open it</span>}
          <span className="flex-1" />
          {!first && <button onClick={clearRecent} className="btn-ghost h-7 text-caption">Clear list</button>}
        </div>
        <div className="card overflow-auto" style={{ maxHeight: 41 + RECENT_ROWS * ROW_H + 2 }}>
          <table className="w-full table-fixed text-small">
            <colgroup>
              <col className="w-11" />
              <col className="w-[34%]" />
              <col className="w-[20%]" />
              <col />
              <col className="w-24" />
              <col className="w-32" />
              <col className="w-12" />
            </colgroup>
            <thead className="sticky top-0 z-10">
              <tr className="text-left text-caption font-semibold text-ink-500 dark:text-ink-400 bg-ink-50 dark:bg-[color-mix(in_srgb,theme(colors.ink.900)_50%,theme(colors.ink.800))] shadow-[inset_0_-1px_0_theme(colors.ink.200)] dark:shadow-[inset_0_-1px_0_theme(colors.ink.700)]">
                <th className="pl-4 py-2.5">
                  <input type="checkbox" checked={allPicked} disabled={first} onChange={() => setPicked(allPicked ? [] : openable)} aria-label="Select every file" className="w-4 h-4 accent-accent-600 align-middle" />
                </th>
                <th className="px-3 py-2.5">File</th>
                <th className="px-3 py-2.5">Scan</th>
                <th className="px-3 py-2.5">Folder</th>
                <th className="px-3 py-2.5 text-right">Size</th>
                <th className="px-3 py-2.5 text-right">Opened</th>
                <th className="pr-3 py-2.5"><span className="sr-only">Remove</span></th>
              </tr>
            </thead>
            <tbody>
              {first ? (
                <tr>
                  <td colSpan={7} className="px-7 pt-7 pb-8">
                    <div className="text-heading font-bold text-ink-900 dark:text-ink-50">Nothing opened yet</div>
                    <p className="mt-1.5 text-body text-ink-700 dark:text-ink-200">
                      Drop <FileExt /> files anywhere in this window, or{" "}
                      <button onClick={openFiles} className="font-semibold text-accent-700 dark:text-accent-400 hover:underline">choose files</button>.
                    </p>
                  </td>
                </tr>
              ) : recentFiles.map((r) => (
                <RecentRow
                  key={r.path}
                  file={r}
                  size={sizes[r.path]}
                  picked={chosen.includes(r.path)}
                  onToggle={() => toggle(r.path)}
                  onOpen={() => loadFiles([r.path])}
                  onRemove={() => forgetRecent(r.path)}
                />
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {projects.length > 0 && <Projects projects={projects} loadFiles={loadFiles} />}
    </div>
  );
}// Welcome

function UpdateQuestion() {
  const checkUpdates = useUiStore((s) => s.checkUpdates);
  const setCheckUpdates = useUiStore((s) => s.setCheckUpdates);
  const check = useUpdateStore((s) => s.check);

  if (checkUpdates !== null) {
    return null;
  }
  return (
    <section aria-label="Update check" className="flex flex-wrap items-center gap-4 px-[18px] py-4 rounded-xl bg-accent-50 dark:bg-accent-900/25 border border-accent-200 dark:border-accent-800">
      <RefreshCw size={20} className="shrink-0 text-accent-700 dark:text-accent-400" />
      <div className="flex-[1_1_380px] min-w-0">
        <h2 className="text-heading font-semibold text-ink-900 dark:text-ink-50">Check for new versions on startup?</h2>
        <p className="mt-0.5 text-small text-ink-700 dark:text-ink-200">
          The app checks GitHub for newer releases. Scans and files are never sent. You can change this later in Settings, at the bottom of the sidebar.
        </p>
      </div>
      <div className="flex gap-2">
        <button onClick={() => setCheckUpdates(false)} className="btn h-9 border border-ink-300 dark:border-ink-600 bg-white dark:bg-ink-800 text-ink-700 dark:text-ink-200 hover:bg-ink-50 dark:hover:bg-ink-700 font-semibold">No</button>
        <button
          onClick={() => {
            setCheckUpdates(true);
            check(true);
          }}
          className="btn-primary h-9 font-semibold"
        >
          Yes, check
        </button>
      </div>
    </section>
  );
}// UpdateQuestion

function RecentRow({ file, size, picked, onToggle, onOpen, onRemove }: {
  file: RecentFile;
  size: number | null | undefined;
  picked: boolean;
  onToggle: () => void;
  onOpen: () => void;
  onRemove: () => void;
}) {
  const gone = size === null;
  const folder = folderOf(file.path);
  return (
    <tr
      onClick={gone ? undefined : onToggle}
      onDoubleClick={gone ? undefined : onOpen}
      className={`group border-t border-ink-100 dark:border-ink-700/50 first:border-t-0 select-none ${
        gone ? "text-ink-400 dark:text-ink-500" : `cursor-pointer ${picked ? "bg-accent-50 dark:bg-accent-900/20" : "hover:bg-ink-50 dark:hover:bg-ink-700/40"}`
      }`}
    >
      <td className="pl-4 py-2">
        <input
          type="checkbox"
          checked={picked}
          disabled={gone}
          onChange={onToggle}
          onClick={(e) => e.stopPropagation()}
          aria-label={`Select ${file.filename}`}
          className="w-4 h-4 accent-accent-600 align-middle"
        />
      </td>
      <td className="px-3 py-2">
        <span className={`block truncate font-semibold ${gone ? "" : "text-ink-800 dark:text-ink-100"}`} title={file.filename}>{file.filename}</span>
      </td>
      <td className={`px-3 py-2 truncate ${gone ? "" : "text-ink-700 dark:text-ink-200"}`} title={gone ? undefined : file.report_name ?? undefined}>
        {gone ? "not found: moved or deleted" : file.report_name ?? <span className="text-ink-400">-</span>}
      </td>
      <td className="px-3 py-2 truncate text-ink-500 dark:text-ink-400" title={folder}>{folder}</td>
      <td className="px-3 py-2 text-right tabular-nums whitespace-nowrap text-ink-600 dark:text-ink-300">{typeof size === "number" ? formatBytes(size) : ""}</td>
      <td className="px-3 py-2 text-right whitespace-nowrap text-ink-600 dark:text-ink-300">{timeAgo(file.last_opened)}</td>
      <td className="pr-3 py-2 text-right">
        <button
          onClick={(e) => { e.stopPropagation(); onRemove(); }}
          onDoubleClick={(e) => e.stopPropagation()}
          title="Remove from the list"
          aria-label={`Remove ${file.filename} from the list`}
          className={`w-7 h-7 inline-flex items-center justify-center rounded-lg text-ink-500 hover:text-ink-700 hover:bg-ink-100 dark:hover:text-ink-100 dark:hover:bg-ink-700 focus-visible:opacity-100 ${gone ? "" : "opacity-0 group-hover:opacity-100"}`}
        >
          <X size={15} />
        </button>
      </td>
    </tr>
  );
}// RecentRow

const lastUsed = (p: Project) => p.last_opened ?? p.created_at;

function Projects({ projects, loadFiles }: { projects: Project[]; loadFiles: (paths: string[]) => Promise<unknown> }) {
  const markOpened = useProjectStore((s) => s.markOpened);
  // the ones used most recently first
  const shown = [...projects].sort((a, b) => lastUsed(b).localeCompare(lastUsed(a))).slice(0, PROJECTS_SHOWN);
  return (
    <section className="flex flex-col gap-2.5">
      <div className="flex items-baseline gap-2">
        <h2 className="text-heading font-semibold text-ink-800 dark:text-ink-100">Projects</h2>
        <span className="flex-1" />
        <Link to="/projects" className="text-small font-semibold text-accent-700 dark:text-accent-400 hover:underline">{projects.length > PROJECTS_SHOWN ? `All ${projects.length} projects` : "Manage projects"}</Link>
      </div>
      <div className="card overflow-hidden">
        <table className="w-full table-fixed text-small">
          <colgroup>
            <col className="w-[30%]" />
            <col />
            <col className="w-40" />
            <col className="w-24" />
          </colgroup>
          <thead>
            <tr className="text-left text-caption font-semibold text-ink-500 dark:text-ink-400 bg-ink-50 dark:bg-[color-mix(in_srgb,theme(colors.ink.900)_50%,theme(colors.ink.800))] shadow-[inset_0_-1px_0_theme(colors.ink.200)] dark:shadow-[inset_0_-1px_0_theme(colors.ink.700)]">
              <th className="px-4 py-2.5">Project</th>
              <th className="px-3 py-2.5">Files</th>
              <th className="px-3 py-2.5 text-right">Opened</th>
              <th className="pr-4 py-2.5"><span className="sr-only">Open</span></th>
            </tr>
          </thead>
          <tbody>
            {shown.map((p) => {
              const names = p.file_paths.map((f) => (f.filename || f.path.split(/[\\/]/).pop() || f.path).replace(/\.nessus$/i, ""));
              const files = names.length > 2 ? `${names.slice(0, 2).join(", ")} and ${names.length - 2} more` : names.join(", ");
              return (
                <tr key={p.id} className="border-t border-ink-100 dark:border-ink-700/50 first:border-t-0">
                  <td className="px-4 py-2 truncate font-semibold text-ink-800 dark:text-ink-100" title={p.name}>{p.name}</td>
                  <td className="px-3 py-2 truncate text-ink-500 dark:text-ink-400" title={names.join(", ")}>{files || "no files"}</td>
                  <td className="px-3 py-2 text-right whitespace-nowrap text-ink-600 dark:text-ink-300">{p.last_opened ? timeAgo(p.last_opened) : `created ${timeAgo(p.created_at)}`}</td>
                  <td className="pr-4 py-2 text-right">
                    <button
                      onClick={() => {
                        markOpened(p.id);
                        loadFiles(p.file_paths.map((f) => f.path));
                      }}
                      disabled={p.file_paths.length === 0}
                      className="btn-ghost h-8 px-3 border border-ink-200 dark:border-ink-600 text-small font-semibold text-accent-700 dark:text-accent-400 disabled:opacity-50"
                    >
                      Open
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}// Projects
