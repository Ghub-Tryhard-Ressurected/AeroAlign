"use client";

import { useState, useTransition } from "react";
import { updateSharedKPIWeightage } from "@/app/actions/kpis";

export function SharedKPIWeightageForm({ goalId, current }: { goalId: string; current: number }) {
  const [value, setValue] = useState(String(current));
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSave() {
    startTransition(async () => {
      setSaved(false); setError(null);
      const err = await updateSharedKPIWeightage(goalId, parseInt(value, 10));
      if (err) setError(err);
      else setSaved(true);
    });
  }

  return (
    <div className="flex items-center gap-2">
      <input
        type="number" min={10} max={100} step={1}
        value={value}
        onChange={(e) => { setValue(e.target.value); setSaved(false); }}
        className="w-16 rounded px-2 py-1 text-xs text-center font-bold"
        style={{ background: "var(--background)", color: "#6366f1", border: "1px solid #6366f140" }}
      />
      <span className="text-xs font-bold" style={{ color: "#6366f1" }}>%</span>
      <button onClick={handleSave} disabled={pending}
        className="text-xs px-2 py-1 rounded disabled:opacity-40"
        style={{ background: "#6366f120", color: "#6366f1" }}>
        {pending ? "…" : "✓"}
      </button>
      {saved  && <span className="text-xs" style={{ color: "#22c55e" }}>Saved</span>}
      {error  && <span className="text-xs" style={{ color: "#ef4444" }}>{error}</span>}
    </div>
  );
}
