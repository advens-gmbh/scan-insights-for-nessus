import { ExternalLink } from "lucide-react";
import { useUpdateStore } from "../../stores/updateStore";
import { openExternal } from "../../utils/openExternal";
import { formatDateShort } from "../../utils/format";

export default function NewVersion() {
  const latest = useUpdateStore((s) => s.latest);
  if (!latest) {
    return null;
  }
  return (
    <div className="px-3 py-2.5 rounded-lg bg-accent-50 dark:bg-accent-900/30 border border-accent-200 dark:border-accent-800 text-small">
      <span className="block text-body font-semibold text-ink-900 dark:text-ink-50">Version {latest.version} is available</span>
      {latest.published && <span className="block text-ink-600 dark:text-ink-300">Released on {formatDateShort(latest.published)}.</span>}
      <button
        onClick={() => openExternal(latest.url)}
        className="mt-1.5 inline-flex items-center gap-1 font-semibold text-accent-700 dark:text-accent-400 hover:underline"
      >
        Open the release page <ExternalLink size={11} />
      </button>
    </div>
  );
}// NewVersion
