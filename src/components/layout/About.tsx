import { useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, ExternalLink, Loader2 } from "lucide-react";
import appIcon from "../../assets/app-icon.svg";
import CompanyLogo, { COMPANY_NAME, COMPANY_URL } from "../common/CompanyLogo";
import { openExternal } from "../../utils/openExternal";
import { APP_VERSION } from "../../utils/updates";
import { formatDateShort } from "../../utils/format";
import { useUiStore } from "../../stores/uiStore";
import { useUpdateStore } from "../../stores/updateStore";

export default function About({ collapsed }: { collapsed: boolean }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const latest = useUpdateStore((s) => s.latest);

  useEffect(() => {
    if (!open) {
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopImmediatePropagation(); // closes only the About box, not an open panel too
        setOpen(false);
      }
    };
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!box.current?.contains(target) && !button.current?.contains(target)) {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("mousedown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  const label = `Built by ${COMPANY_NAME}${APP_VERSION ? `, version ${APP_VERSION}` : ""}${latest ? `. Version ${latest.version} is available` : ""}`;

  return (
    <>
      <button
        ref={button}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label={`About Scan Insights. ${label}`}
        title={collapsed ? label : undefined}
        className={`flex items-center h-11 shrink-0 overflow-hidden whitespace-nowrap border-t border-ink-700/50 text-white hover:bg-white/[0.04] transition-colors ${collapsed ? "justify-center" : "gap-2.5 px-4"}`}
      >
        {collapsed ? (
          <span className="relative">
            <CompanyLogo mark className="h-[15px]" />
            {latest && <span className="absolute -top-1.5 -right-2 w-[7px] h-[7px] rounded-full bg-accent-400" />}
          </span>
        ) : (
          <>
            {!latest && <span className="text-tiny font-semibold text-ink-400">Built by</span>}
            <CompanyLogo className="h-[14px] shrink-0" />
            {latest ? (
              <span className="ml-auto inline-flex items-center gap-1.5 h-6 px-2 rounded-full bg-accent-900 text-tiny font-semibold text-accent-200 tabular-nums">
                <span className="w-1.5 h-1.5 rounded-full bg-accent-400" />
                {latest.version} available
              </span>
            ) : (
              APP_VERSION && <span className="ml-auto text-tiny text-ink-400 tabular-nums">v{APP_VERSION}</span>
            )}
          </>
        )}
      </button>

      {open && (
        <div
          ref={box}
          role="dialog"
          aria-label="About Scan Insights for Nessus"
          className="fixed left-3 bottom-[92px] z-50 w-[340px] rounded-lg border border-ink-200 dark:border-ink-700 bg-white dark:bg-ink-800 text-ink-800 dark:text-ink-100 shadow-xl p-4"
        >
          <div className="flex items-center gap-3">
            <img src={appIcon} alt="" className="w-10 h-10" />
            <div>
              <p className="text-heading font-semibold text-ink-900 dark:text-ink-50">Scan Insights for Nessus</p>
              {APP_VERSION && <p className="text-caption text-ink-500 dark:text-ink-400">Version {APP_VERSION}</p>}
            </div>
          </div>
          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 gap-y-1.5 my-3.5 text-small">
            <dt className="text-ink-500 dark:text-ink-400">Built by</dt>
            <dd className="flex flex-col items-start gap-1">
              <CompanyLogo className="h-[15px] text-ink-900 dark:text-white" />
              <button
                onClick={() => openExternal(COMPANY_URL)}
                title={COMPANY_URL}
                className="inline-flex items-center gap-1 font-medium text-accent-700 dark:text-accent-400 hover:underline"
              >
                {COMPANY_URL.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")} <ExternalLink size={11} />
              </button>
            </dd>
            <dt className="text-ink-500 dark:text-ink-400">Your data</dt>
            <dd>Scans never leave this computer. The app contacts GitHub only for the update check, which you control below.</dd>
            <dt className="text-ink-500 dark:text-ink-400">Updates</dt>
            <dd><Updates /></dd>
          </dl>
          <p className="pt-3 border-t border-ink-200 dark:border-ink-700 text-caption text-ink-500 dark:text-ink-400">
            © 2026 Advens GmbH. Apache License 2.0.
            <br />
            Not affiliated with Tenable. Nessus is a trademark of Tenable, Inc.
          </p>
        </div>
      )}
    </>
  );
}// About

function Updates() {
  const checkUpdates = useUiStore((s) => s.checkUpdates);
  const setCheckUpdates = useUiStore((s) => s.setCheckUpdates);
  const { status, latest, check } = useUpdateStore();

  return (
    <div className="flex flex-col items-start gap-2">
      <label className="flex items-start gap-2 cursor-pointer">
        <input
          type="checkbox"
          checked={checkUpdates === true}
          onChange={(e) => setCheckUpdates(e.target.checked)}
          className="mt-0.5 w-4 h-4 accent-accent-600"
        />
        <span>Check on startup</span>
      </label>
      <button onClick={() => check()} disabled={status === "checking"} className="btn-secondary h-8 px-3 text-small disabled:opacity-70">
        {status === "checking" && <Loader2 size={14} className="animate-spin motion-reduce:animate-none" />}
        {status === "checking" ? "Checking…" : "Check now"}
      </button>
      <div role="status" className="w-full">
        {status === "never" && <span className="text-caption text-ink-500 dark:text-ink-400">Not checked yet.</span>}
        {status === "current" && (
          <span className="flex items-start gap-1.5 text-caption text-good-700 dark:text-good-400">
            <Check size={14} className="shrink-0 mt-px" /> You have the latest version.
          </span>
        )}
        {status === "failed" && (
          <span className="flex items-start gap-1.5 text-caption text-warn-800 dark:text-warn-300">
            <AlertTriangle size={14} className="shrink-0 mt-px" /> Couldn’t reach GitHub. Without internet access the app works as before, it just can’t check for updates.
          </span>
        )}
        {status === "newer" && latest && (
          <span className="block w-full px-2.5 py-2 rounded-lg bg-accent-50 dark:bg-accent-900/30 border border-accent-200 dark:border-accent-800">
            <span className="block font-semibold text-ink-900 dark:text-ink-50">Version {latest.version} is available</span>
            {latest.published && <span className="block text-caption text-ink-600 dark:text-ink-300">Released on {formatDateShort(latest.published)}.</span>}
            <button
              onClick={() => openExternal(latest.url)}
              className="mt-1.5 inline-flex items-center gap-1 font-semibold text-accent-700 dark:text-accent-400 hover:underline"
            >
              Open the release page <ExternalLink size={11} />
            </button>
          </span>
        )}
      </div>
    </div>
  );
}// Updates
