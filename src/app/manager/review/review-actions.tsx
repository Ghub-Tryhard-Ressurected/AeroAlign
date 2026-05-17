"use client";

import { useState, useTransition } from "react";
import { approveSheet, returnSheet } from "@/app/actions/goals";

export function ReviewActions({ sheetId }: { sheetId: string }) {
  const [mode, setMode] = useState<"idle" | "returning">("idle");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const [pending, startTransition] = useTransition();

  function handleApprove() {
    startTransition(async () => {
      const err = await approveSheet(sheetId);
      setMsg(err ? { text: err, ok: false } : { text: "✓ Approved & locked", ok: true });
    });
  }

  function handleReturn() {
    startTransition(async () => {
      const err = await returnSheet(sheetId, note);
      if (err) setMsg({ text: err, ok: false });
      else { setMsg({ text: "Returned for rework", ok: true }); setMode("idle"); }
    });
  }

  if (msg?.ok) {
    return (
      <div className="px-3 py-2 rounded-lg text-sm font-medium" style={{ background: msg.text.includes("Approved") ? "#22c55e20" : "#eab30820", color: msg.text.includes("Approved") ? "#22c55e" : "#eab308" }}>
        {msg.text}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {msg && <p className="text-xs" style={{ color: "#ef4444" }}>{msg.text}</p>}

      {mode === "idle" && (
        <div className="flex gap-2">
          <button onClick={handleApprove} disabled={pending}
            className="px-4 py-1.5 rounded-lg text-sm font-semibold transition-opacity disabled:opacity-40"
            style={{ background: "#22c55e20", color: "#22c55e", border: "1px solid #22c55e40" }}>
            {pending ? "…" : "Approve"}
          </button>
          <button onClick={() => setMode("returning")} disabled={pending}
            className="px-4 py-1.5 rounded-lg text-sm font-semibold"
            style={{ background: "#ef444420", color: "#ef4444", border: "1px solid #ef444440" }}>
            Return for Rework
          </button>
        </div>
      )}

      {mode === "returning" && (
        <div className="space-y-2">
          <textarea
            value={note}
            onChange={e => setNote(e.target.value)}
            rows={3}
            placeholder="Explain what the employee should fix…"
            className="w-full rounded-lg px-3 py-2 text-sm"
            style={{ background: "var(--background)", color: "var(--foreground)", border: "1px solid var(--card-border)" }}
          />
          <div className="flex gap-2">
            <button onClick={handleReturn} disabled={pending || !note.trim()}
              className="px-4 py-1.5 rounded-lg text-sm font-semibold disabled:opacity-40"
              style={{ background: "#ef444420", color: "#ef4444", border: "1px solid #ef444440" }}>
              {pending ? "Returning…" : "Confirm Return"}
            </button>
            <button onClick={() => setMode("idle")}
              className="px-4 py-1.5 rounded-lg text-sm"
              style={{ color: "var(--muted-fg)" }}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
