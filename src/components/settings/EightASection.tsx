import { useRef, useState } from "react";
import { countEightAClimbs, importEightAFromFile, removeEightAClimbs } from "../../lib/eightARefresh";
import type { EightACounts } from "../../lib/eightARefresh";
import { useLoad } from "../../hooks/useLoad";
import { useConfirmTap } from "../../hooks/useEditor";

type Props = {
  /** Bumped when another section changes the stored climbs. */
  refreshKey?: number;
  /** Called after an upload or removal changed the stored climbs. */
  onClimbsChanged?: () => void;
};

const plural = (n: number) => `${n} climb${n === 1 ? "" : "s"}`;

export function EightASection({ refreshKey = 0, onClimbsChanged }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [version, setVersion] = useState(0);
  const { data: counts } = useLoad<EightACounts | null>(countEightAClimbs, null, [refreshKey, version]);
  const stored = counts ? counts.shown + counts.hidden : 0;
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const changed = () => {
    setVersion((v) => v + 1);
    onClimbsChanged?.();
  };

  const remove = useConfirmTap(async () => {
    setStatus(null);
    setError(null);
    setBusy(true);
    try {
      await removeEightAClimbs();
      setStatus("Removed your 8a.nu climbs.");
      changed();
    } catch (err) {
      setError(`Remove failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  });

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setStatus(null);
    setError(null);
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    try {
      const { imported, duplicates } = await importEightAFromFile(file);
      setStatus(
        `Imported ${plural(imported)}.` +
          (duplicates > 0 ? ` ${duplicates} more already on Mountain Project ${duplicates === 1 ? "is" : "are"} hidden.` : ""),
      );
      changed();
    } catch (err) {
      setError(`Import failed: ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="py-6 flex flex-col gap-3" data-testid="settings-8a">
      <h2 className="text-white font-semibold text-base">8a.nu</h2>
      <p className="text-gray-400 text-sm leading-relaxed">
        Add your 8a.nu logbook next to your Mountain Project ticks. French and Font
        grades become YDS and V grades. Each upload{" "}
        <strong className="text-gray-300">replaces your 8a.nu climbs</strong>; Mountain
        Project climbs are left alone. An ascent logged on both sites (same day, same
        route) shows once.
      </p>
      <ol className="text-gray-500 text-xs leading-relaxed list-decimal list-inside">
        <li>On 8a.nu, open your profile and tap the edit (pencil) button</li>
        <li>At the bottom, download Logbook export (CSV)</li>
        <li>Upload that file here</li>
      </ol>
      {counts && stored > 0 && (
        <p className="text-gray-400 text-sm" data-testid="settings-8a-count">
          <span className="font-num text-gray-200">{counts.shown}</span> 8a.nu climb
          {counts.shown === 1 ? "" : "s"}
          {counts.hidden > 0 && (
            <>
              , plus <span className="font-num text-gray-200">{counts.hidden}</span> hidden as already on
              Mountain Project
            </>
          )}
          .
        </p>
      )}

      <div className="flex gap-2 pt-1">
        <button
          onClick={() => fileInputRef.current?.click()}
          disabled={busy}
          className="flex-1 py-3 rounded-lg bg-accent-500 active:bg-accent-400 disabled:bg-gray-700 disabled:text-gray-500 text-gray-900 font-semibold text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-300"
          data-testid="settings-8a-file"
        >
          {busy ? "Importing…" : "Upload 8a.nu CSV…"}
        </button>
        <button
          onClick={remove.tap}
          disabled={busy || !stored}
          className={`px-5 py-3 rounded-lg border font-semibold text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-400 disabled:bg-gray-800 disabled:text-gray-600 disabled:border-gray-800 ${
            remove.armed
              ? "bg-red-600 border-red-600 text-white active:bg-red-500"
              : "bg-gray-800 active:bg-gray-700 border-gray-700 text-gray-200"
          }`}
          data-testid="settings-8a-remove"
        >
          {remove.armed ? "Tap to remove" : "Remove"}
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={handleFile}
          className="hidden"
          data-testid="settings-8a-input"
        />
      </div>

      {status && (
        <p className="text-accent-300 text-sm" data-testid="settings-8a-status">{status}</p>
      )}
      {error && (
        <p className="text-red-400 text-sm" data-testid="settings-8a-error">{error}</p>
      )}
    </section>
  );
}
