import { useEffect, useState } from "react";
import { FileText, X } from "lucide-react";
import { fileNameOf, samePath, useScanStore } from "../../stores/scanStore";
import { useExplorerStore } from "../../stores/explorerStore";
import type { OpenChoice } from "../../stores/explorerStore";

const LISTED = 5;
const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export default function OpenFromExplorer() {
  const asking = useExplorerStore((s) => s.asking);
  return asking ? <Question paths={asking} /> : null;
}// OpenFromExplorer

function Question({ paths }: { paths: string[] }) {
  const choose = useExplorerStore((s) => s.choose);
  const files = useScanStore((s) => s.files);
  const [remember, setRemember] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation();
        choose(null);
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [choose]);

  const fresh = paths.filter((p) => !files.some((f) => samePath(f.path, p)));
  const already = paths.length - fresh.length;
  const unload = files.filter((f) => !paths.some((p) => samePath(p, f.path))).length;
  const pick = (choice: OpenChoice) => () => choose(choice, remember);

  const alreadyLine = already === 0
    ? ""
    : already === 1
      ? ` ${fileNameOf(paths.find((p) => !fresh.includes(p))!)} is one of them and stays as it is.`
      : ` ${already} of the picked files are among them and stay as they are.`;

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-ink-950/45 p-4">
      <div role="dialog" aria-modal="true" aria-labelledby="explorer-title" className="w-[460px] max-w-full flex flex-col gap-4 p-5 rounded-xl bg-white dark:bg-ink-800 text-ink-800 dark:text-ink-100 shadow-2xl">
        <div className="flex items-start gap-3">
          <span className="w-9 h-9 shrink-0 rounded-lg bg-accent-50 dark:bg-accent-900/40 flex items-center justify-center text-accent-700 dark:text-accent-400">
            <FileText size={18} />
          </span>
          <div className="flex-1 min-w-0">
            <h2 id="explorer-title" className="text-heading font-semibold text-ink-900 dark:text-ink-50 [overflow-wrap:anywhere]">
              {fresh.length === 1 ? `Open ${fileNameOf(fresh[0])}` : `Open ${fresh.length} files`}
            </h2>
            <p className="mt-0.5 text-small text-ink-500 dark:text-ink-400">
              This window already has {files.length} {plural(files.length, "file", "files")} open.{alreadyLine}
            </p>
          </div>
          <button onClick={() => choose(null)} aria-label="Close" className="btn-ghost h-8 w-8 p-0 justify-center shrink-0">
            <X size={16} />
          </button>
        </div>

        {fresh.length > 1 && (
          <ul className="-mt-1 px-3 py-2 rounded-lg bg-ink-50 dark:bg-ink-900/50 text-caption text-ink-600 dark:text-ink-300 flex flex-col gap-0.5">
            {fresh.slice(0, LISTED).map((p) => <li key={p} className="truncate" title={p}>{fileNameOf(p)}</li>)}
            {fresh.length > LISTED && <li>and {fresh.length - LISTED} more</li>}
          </ul>
        )}

        <div className="flex flex-col gap-2">
          <Choice
            primary
            onClick={pick("add")}
            label="Open in this window"
            text={`The ${plural(fresh.length, "file", "files")} will be loaded in this window additionally.`}
          />
          {unload > 0 && (
            <Choice
              onClick={pick("replace")}
              label="Unload the open files first"
              text={unload === 1 && already === 0 ? "The open file will be unloaded first." : `The ${already > 0 ? "other " : ""}${unload} open ${plural(unload, "file", "files")} will be unloaded first.`}
            />
          )}
          <Choice
            onClick={pick("new_window")}
            label="Open in a new window"
            text={paths.length === 1 ? "Open the selected file in a new window." : `Open the ${paths.length} selected files in a new window.`}
          />
        </div>

        <div className="flex items-center gap-3">
          <label className="flex-1 min-w-0 flex items-start gap-2 cursor-pointer select-none">
            <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="mt-0.5 w-4 h-4 rounded accent-accent-600" />
            <span>
              <span className="block text-body">Don't ask again</span>
              <span className="block text-caption text-ink-500 dark:text-ink-400">You can change this in Settings.</span>
            </span>
          </label>
          <button onClick={() => choose(null)} className="btn-secondary h-9 px-4">Cancel</button>
        </div>
      </div>
    </div>
  );
}// Question

function Choice({ label, text, primary = false, onClick }: {
  label: string;
  text: string;
  primary?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      autoFocus={primary} // Enter picks the highlighted choice
      onClick={onClick}
      className={`flex flex-col items-start gap-0.5 rounded-[10px] text-left transition-colors ${primary
        ? "px-3.5 py-[11px] border-2 border-accent-600 bg-accent-50 hover:bg-accent-100 dark:bg-accent-900/30 dark:hover:bg-accent-900/50"
        : "px-[15px] py-3 border border-ink-300 dark:border-ink-600 hover:bg-ink-50 dark:hover:bg-ink-700/50"}`}
    >
      <span className={`text-body font-semibold ${primary ? "text-accent-900 dark:text-accent-200" : "text-ink-900 dark:text-ink-50"}`}>{label}</span>
      <span className="text-caption text-ink-600 dark:text-ink-300">{text}</span>
    </button>
  );
}// Choice
