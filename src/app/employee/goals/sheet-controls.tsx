"use client";

import { useState, useTransition } from "react";
import { deleteGoal, submitSheet } from "@/app/actions/goals";

// ── Delete button ─────────────────────────────────────────────────────────────
export function DeleteGoalButton({ goalId }: { goalId: string }) {
  const [pending, startTransition] = useTransition();
  const [err, setErr] = useState<string | null>(null);

  function handleDelete() {
    startTransition(async () => {
      const e = await deleteGoal(goalId);
      if (e) setErr(e);
    });
  }

  return (
    <div>
      {err && <p className="text-xs" style={{ color: "#ef4444" }}>{err}</p>}
      <button
        onClick={handleDelete}
        disabled={pending}
        className="text-xs px-2 py-1 rounded transition-opacity disabled:opacity-40"
        style={{ background: "#ef444420", color: "#ef4444" }}
      >
        {pending ? "…" : "Delete"}
      </button>
    </div>
  );
}

// ── Submit sheet button ────────────────────────────────────────────────────────
export function SubmitSheetButton({
  sheetId,
  total,
  canSubmit,
}: {
  sheetId: string;
  total: number;
  canSubmit: boolean;
}) {
  const [pending, startTransition] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  function handleSubmit() {
    startTransition(async () => {
      const e = await submitSheet(sheetId);
      if (e) setErr(e);
      else setSuccess(true);
    });
  }

  if (success) {
    return (
      <div className="px-4 py-2 rounded-lg text-sm font-medium" style={{ background: "#22c55e20", color: "#22c55e" }}>
        ✓ Submitted for review
      </div>
    );
  }

  return (
    <div className="flex flex-col items-end gap-1">
      {err && <p className="text-xs" style={{ color: "#ef4444" }}>{err}</p>}
      <button
        onClick={handleSubmit}
        disabled={pending || !canSubmit}
        title={!canSubmit ? `Total weightage is ${total}% — must be 100%` : "Submit for manager review"}
        className="px-5 py-2 rounded-lg text-sm font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed"
        style={{ background: "var(--brand-primary)", color: "#fff" }}
      >
        {pending ? "Submitting…" : "Submit for Review"}
      </button>
    </div>
  );
}
