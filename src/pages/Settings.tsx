import { AlertTriangle, Check, Loader2 } from "lucide-react";
import { useUiStore } from "../stores/uiStore";
import { useUpdateStore } from "../stores/updateStore";
import NewVersion from "../components/layout/NewVersion";
import type { OpenMode } from "../types/nessus";

const OPEN_MODES: { mode: OpenMode; label: string; text: string }[] = [
  { mode: "ask", label: "Ask every time", text: "The question shows each time, with the three choices below." },
  { mode: "add", label: "Open in this window", text: "The file is loaded in this window additionally." },
  { mode: "replace", label: "Unload the open files first", text: "The open files are unloaded, then the new file is loaded." },
  { mode: "new_window", label: "Open in a new window", text: "Open the selected file in a new window." },
];

export default function Settings() {
  return (
    <div className="flex flex-col gap-4 max-w-3xl">
      <Updates />
      <Opening />
    </div>
  );
}// Settings

function Updates() {
  const checkUpdates = useUiStore((s) => s.checkUpdates);
  const setCheckUpdates = useUiStore((s) => s.setCheckUpdates);
  const { status, latest, check } = useUpdateStore();

  return (
    <section aria-labelledby="settings-updates" className="card p-5 flex flex-col gap-3.5">
      <h2 id="settings-updates" className="text-heading font-semibold text-ink-800 dark:text-ink-100">Updates</h2>
      <label className="flex items-start gap-2.5 cursor-pointer select-none">
        <input
          type="checkbox"
          checked={checkUpdates === true}
          onChange={(e) => setCheckUpdates(e.target.checked)}
          className="mt-0.5 w-4 h-4 rounded accent-accent-600"
        />
        <span>
          <span className="block text-body font-medium text-ink-800 dark:text-ink-100">Check on startup</span>
          <span className="block text-small text-ink-500 dark:text-ink-400">The app checks GitHub for newer releases. Scans and files are never sent.</span>
        </span>
      </label>
      <div className="flex flex-wrap items-center gap-3">
        <button onClick={() => check()} disabled={status === "checking"} className="btn-secondary h-8 px-3 text-small disabled:opacity-70">
          {status === "checking" && <Loader2 size={14} className="animate-spin motion-reduce:animate-none" />}
          {status === "checking" ? "Checking…" : "Check now"}
        </button>
        <div role="status" className="text-small">
          {status === "never" && <span className="text-ink-500 dark:text-ink-400">Not checked yet.</span>}
          {status === "current" && (
            <span className="flex items-start gap-1.5 text-good-700 dark:text-good-400">
              <Check size={14} className="shrink-0 mt-[3px]" /> You have the latest version.
            </span>
          )}
          {status === "failed" && (
            <span className="flex items-start gap-1.5 text-warn-800 dark:text-warn-300">
              <AlertTriangle size={14} className="shrink-0 mt-[3px]" /> Couldn’t reach GitHub. Without internet access the app works as before, it just can’t check for updates.
            </span>
          )}
        </div>
      </div>
      {status === "newer" && latest && <NewVersion />}
    </section>
  );
}// Updates
function Opening() {
  const openMode = useUiStore((s) => s.openMode);
  const setOpenMode = useUiStore((s) => s.setOpenMode);

  return (
    <section aria-labelledby="settings-opening" className="card p-5 flex flex-col gap-3">
      <div>
        <h2 id="settings-opening" className="text-heading font-semibold text-ink-800 dark:text-ink-100">Opening files from Explorer</h2>
        <p className="mt-0.5 text-small text-ink-500 dark:text-ink-400">
          What happens when you double-click a .nessus file or use Open with while files are already open in this window.
        </p>
      </div>
      <fieldset className="flex flex-col gap-0.5">
        <legend className="sr-only">When files are already open</legend>
        {OPEN_MODES.map(({ mode, label, text }) => (
          <label key={mode} className="flex items-start gap-2.5 px-2.5 py-2 rounded-lg cursor-pointer hover:bg-ink-50 dark:hover:bg-ink-700/40">
            <input
              type="radio"
              name="open-mode"
              checked={openMode === mode}
              onChange={() => setOpenMode(mode)}
              className="mt-0.5 w-4 h-4 accent-accent-600"
            />
            <span>
              <span className="block text-body font-medium text-ink-800 dark:text-ink-100">{label}</span>
              <span className="block text-small text-ink-500 dark:text-ink-400">{text}</span>
            </span>
          </label>
        ))}
      </fieldset>
    </section>
  );
}// Opening
