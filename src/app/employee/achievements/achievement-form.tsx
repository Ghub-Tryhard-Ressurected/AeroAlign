"use client";

import { useEffect, useState, useTransition } from "react";
import { createClient } from "@/lib/supabase/client";
import { updateAchievement } from "@/app/actions/goals";
import { computeProgressScore, scoreToLabel } from "@/lib/progress";
import type { GoalRow } from "@/app/actions/goals";

const STATUS_OPTIONS = ["Not Started", "On Track", "Completed"] as const;

export function AchievementForm({ goal }: { goal: GoalRow }) {
  const [actual, setActual] = useState<string>(String(goal.actual_achievement ?? 0));
  const [actualDate, setActualDate] = useState<string>(goal.actual_date ?? "");
  const [status, setStatus]         = useState<(typeof STATUS_OPTIONS)[number]>(goal.status);
  const [saved, setSaved]           = useState(false);
  const [error, setError]           = useState<string | null>(null);
  const [pending, startTransition]  = useTransition();

  const isShared = goal.is_shared_kpi;

  // ── Realtime: listen for admin sync on shared KPI copies ──────────────────
  useEffect(() => {
    if (!isShared) return;
    const supabase = createClient();
    const channel  = supabase
      .channel(`kpi-goal-${goal.id}`)
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "goals", filter: `id=eq.${goal.id}` },
        (payload: any) => {
          setActual(String(payload.new.actual_achievement ?? 0));
          if (payload.new.actual_date) setActualDate(payload.new.actual_date);
          setSaved(false);
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [goal.id, isShared]);

  // Live score preview (uses current state, not DB)
  const previewScore = computeProgressScore({
    ...goal,
    actual_achievement: parseFloat(actual) || 0,
    actual_date: actualDate || null,
  });
  const { color, label } = scoreToLabel(previewScore);

  function handleSave() {
    startTransition(async () => {
      setSaved(false); setError(null);
      const err = await updateAchievement(
        goal.id,
        parseFloat(actual) || 0,
        goal.uom === "Timeline" ? actualDate || null : null,
        status
      );
      if (err) setError(err);
      else setSaved(true);
    });
  }

  return (
    <div className="space-y-3">
      {/* Shared KPI badge + read-only actual */}
      {isShared && (
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs px-2 py-0.5 rounded font-medium"
            style={{ background: "#6366f120", color: "#6366f1" }}>
            🔗 Shared KPI
          </span>
          <span className="text-xs" style={{ color: "var(--muted-fg)" }}>
            Actual synced by Admin — live via Realtime
          </span>
        </div>
      )}

      {/* Actual input — read-only for shared KPI */}
      {goal.uom !== "Zero" && goal.uom !== "Timeline" && (
        <div className="flex items-center gap-3">
          <label className="text-xs font-medium w-24 shrink-0" style={{ color: "var(--muted-fg)" }}>
            Actual {goal.uom === "Percentage" ? "%" : ""}
          </label>
          <input
            type="number" step="0.01" value={actual}
            onChange={(e) => { if (!isShared) { setActual(e.target.value); setSaved(false); } }}
            readOnly={isShared}
            className="input-base w-32"
            style={isShared ? { opacity: 0.6, cursor: "not-allowed" } : undefined}
          />
          {isShared && <span className="text-xs" style={{ color: "#6366f1" }}>← Admin controls</span>}
        </div>
      )}

      {goal.uom === "Zero" && (
        <div className="flex items-center gap-3">
          <label className="text-xs font-medium w-24 shrink-0" style={{ color: "var(--muted-fg)" }}>Incidents</label>
          <input type="number" min={0} step={1} value={actual}
            onChange={(e) => { if (!isShared) { setActual(e.target.value); setSaved(false); } }}
            readOnly={isShared} className="input-base w-32"
            style={isShared ? { opacity: 0.6, cursor: "not-allowed" } : undefined}
          />
        </div>
      )}

      {goal.uom === "Timeline" && (
        <div className="flex items-center gap-3">
          <label className="text-xs font-medium w-24 shrink-0" style={{ color: "var(--muted-fg)" }}>Completed On</label>
          <input type="date" value={actualDate}
            onChange={(e) => { if (!isShared) { setActualDate(e.target.value); setSaved(false); } }}
            readOnly={isShared} className="input-base w-44"
            style={isShared ? { opacity: 0.6, cursor: "not-allowed" } : undefined}
          />
        </div>
      )}

      {/* Status — always editable */}
      <div className="flex items-center gap-3">
        <label className="text-xs font-medium w-24 shrink-0" style={{ color: "var(--muted-fg)" }}>Status</label>
        <select value={status}
          onChange={(e) => { setStatus(e.target.value as typeof status); setSaved(false); }}
          className="input-base w-44">
          {STATUS_OPTIONS.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>

      {/* Live score */}
      <div className="flex items-center gap-3">
        <span className="text-xs font-medium w-24 shrink-0" style={{ color: "var(--muted-fg)" }}>Score</span>
        <span className="text-sm font-bold" style={{ color }}>
          {previewScore.toFixed(1)}% — {label}
        </span>
      </div>

      {error && <p className="text-xs" style={{ color: "#ef4444" }}>{error}</p>}
      {saved && <p className="text-xs" style={{ color: "#22c55e" }}>✓ Saved</p>}

      <button onClick={handleSave} disabled={pending}
        className="px-4 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-40"
        style={{ background: "var(--brand-primary)", color: "#fff" }}>
        {pending ? "Saving…" : isShared ? "Save Status" : "Save"}
      </button>
    </div>
  );
}
