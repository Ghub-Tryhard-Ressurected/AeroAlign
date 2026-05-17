"use client";

import { useState, useTransition } from "react";
import { syncKPIAchievement } from "@/app/actions/kpis";

export function KPISyncForm({
  goalId,
  uom,
  currentActual,
  currentDate,
}: {
  goalId: string;
  uom: string;
  currentActual: number | null;
  currentDate: string | null;
}) {
  const [actual, setActual] = useState(String(currentActual ?? 0));
  const [date, setDate]     = useState(currentDate ?? "");
  const [error, setError]   = useState<string | null>(null);
  const [saved, setSaved]   = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSync() {
    startTransition(async () => {
      setError(null); setSaved(false);
      const err = await syncKPIAchievement(
        goalId,
        parseFloat(actual) || 0,
        uom === "Timeline" ? date || null : null
      );
      if (err) setError(err);
      else setSaved(true);
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3 mt-2">
      {uom !== "Timeline" && (
        <input
          type="number"
          step="0.01"
          value={actual}
          onChange={(e) => { setActual(e.target.value); setSaved(false); }}
          className="input-base w-32"
          placeholder="Actual"
        />
      )}
      {uom === "Timeline" && (
        <input
          type="date"
          value={date}
          onChange={(e) => { setDate(e.target.value); setSaved(false); }}
          className="input-base w-44"
        />
      )}
      <button
        onClick={handleSync}
        disabled={pending}
        className="px-4 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-40"
        style={{ background: "#6366f120", color: "#6366f1", border: "1px solid #6366f140" }}>
        {pending ? "Syncing…" : "Sync to All"}
      </button>
      {saved  && <span className="text-xs" style={{ color: "#22c55e" }}>✓ Synced to all recipients</span>}
      {error  && <span className="text-xs" style={{ color: "#ef4444" }}>{error}</span>}
    </div>
  );
}
