"use client";

import { useState, useTransition } from "react";
import { addCheckinComment } from "@/app/actions/goals";

export function CheckinForm({
  sheetId,
  cycleId,
  existingComments,
}: {
  sheetId: string;
  cycleId: string;
  existingComments: { id: string; comment: string; created_at: string }[];
}) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();

  function handleSave() {
    startTransition(async () => {
      setError(null);
      setSaved(false);
      const err = await addCheckinComment(sheetId, cycleId, text);
      if (err) setError(err);
      else { setSaved(true); setText(""); }
    });
  }

  return (
    <div className="space-y-3">
      {/* Existing comments */}
      {existingComments.length > 0 && (
        <div className="space-y-2 mb-3">
          {existingComments.map((c) => (
            <div key={c.id} className="px-3 py-2 rounded-lg text-sm"
              style={{ background: "var(--background)", color: "var(--foreground)", borderLeft: "3px solid #6366f1" }}>
              <p>{c.comment}</p>
              <p className="text-xs mt-1" style={{ color: "var(--muted-fg)" }}>
                {new Date(c.created_at).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}

      <textarea
        rows={3}
        value={text}
        onChange={(e) => { setText(e.target.value); setSaved(false); }}
        placeholder="Add a structured check-in comment…"
        className="w-full rounded-lg px-3 py-2 text-sm"
        style={{ background: "var(--background)", color: "var(--foreground)", border: "1px solid var(--card-border)" }}
      />

      {error && <p className="text-xs" style={{ color: "#ef4444" }}>{error}</p>}
      {saved && <p className="text-xs" style={{ color: "#22c55e" }}>✓ Comment saved</p>}

      <button
        onClick={handleSave}
        disabled={pending || !text.trim()}
        className="px-4 py-1.5 rounded-lg text-xs font-semibold disabled:opacity-40"
        style={{ background: "#6366f120", color: "#6366f1", border: "1px solid #6366f140" }}
      >
        {pending ? "Saving…" : "Add Comment"}
      </button>
    </div>
  );
}
