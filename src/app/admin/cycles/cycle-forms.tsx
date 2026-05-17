"use client";

import { useState } from "react";
import { createCycle, updateCyclePhase, updateCycleWindow } from "@/app/actions/admin-cycles";

const PHASES = ["Goal Setting", "Q1", "Q2", "Q3", "Q4", "Year End"];

export function CreateCycleForm() {
  const [error, setError] = useState<string | null>(null);

  async function action(fd: FormData) {
    const err = await createCycle(fd);
    if (err) setError(err);
    else setError(null);
  }

  return (
    <form action={action} className="p-4 rounded-xl border mt-6" style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
      <h3 className="font-semibold mb-4" style={{ color: "var(--foreground)" }}>Create New Cycle</h3>
      {error && <div className="text-red-500 text-sm mb-3">{error}</div>}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <div>
          <label className="block text-xs uppercase tracking-wider font-semibold mb-1" style={{ color: "var(--muted-fg)" }}>Cycle Name</label>
          <input name="name" required placeholder="e.g. Goal Setting 2026" className="w-full px-3 py-2 text-sm rounded border bg-transparent" style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }} />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider font-semibold mb-1" style={{ color: "var(--muted-fg)" }}>Initial Phase</label>
          <select name="phase" required className="w-full px-3 py-2 text-sm rounded border" style={{ background: "var(--background)", borderColor: "var(--card-border)", color: "var(--foreground)" }}>
            {PHASES.map(p => <option key={p} value={p}>{p}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider font-semibold mb-1" style={{ color: "var(--muted-fg)" }}>Window Open</label>
          <input type="datetime-local" name="window_open" required className="w-full px-3 py-2 text-sm rounded border bg-transparent" style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }} />
        </div>
        <div>
          <label className="block text-xs uppercase tracking-wider font-semibold mb-1" style={{ color: "var(--muted-fg)" }}>Window Close</label>
          <input type="datetime-local" name="window_close" required className="w-full px-3 py-2 text-sm rounded border bg-transparent" style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }} />
        </div>
      </div>
      <button type="submit" className="w-full py-2 rounded font-semibold text-white" style={{ background: "var(--brand-primary)" }}>
        Create Cycle
      </button>
    </form>
  );
}

export function EditCycleForm({ cycle }: { cycle: any }) {
  const [phase, setPhase] = useState(cycle.phase);
  const [open, setOpen] = useState(new Date(cycle.window_open).toISOString().slice(0, 16));
  const [close, setClose] = useState(new Date(cycle.window_close).toISOString().slice(0, 16));

  async function handlePhaseUpdate() {
    await updateCyclePhase(cycle.id, phase);
    alert("Phase updated.");
  }

  async function handleWindowUpdate() {
    await updateCycleWindow(cycle.id, open, close);
    alert("Window updated.");
  }

  return (
    <div className="mt-4 pt-4 border-t" style={{ borderColor: "var(--card-border)" }}>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div>
          <label className="block text-xs uppercase tracking-wider font-semibold mb-1" style={{ color: "var(--muted-fg)" }}>Active Phase</label>
          <div className="flex gap-2">
            <select value={phase} onChange={e => setPhase(e.target.value)} className="w-full px-3 py-2 text-sm rounded border" style={{ background: "var(--background)", borderColor: "var(--card-border)", color: "var(--foreground)" }}>
              {PHASES.map(p => <option key={p} value={p}>{p}</option>)}
            </select>
            <button onClick={handlePhaseUpdate} className="px-4 py-2 rounded text-sm font-medium text-white" style={{ background: "var(--brand-primary)" }}>Save</button>
          </div>
        </div>
        <div className="space-y-3">
          <div className="flex items-center gap-2">
             <label className="w-16 text-xs uppercase tracking-wider font-semibold" style={{ color: "var(--muted-fg)" }}>Open</label>
             <input type="datetime-local" value={open} onChange={e => setOpen(e.target.value)} className="flex-1 px-3 py-1.5 text-sm rounded border bg-transparent" style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }} />
          </div>
          <div className="flex items-center gap-2">
             <label className="w-16 text-xs uppercase tracking-wider font-semibold" style={{ color: "var(--muted-fg)" }}>Close</label>
             <input type="datetime-local" value={close} onChange={e => setClose(e.target.value)} className="flex-1 px-3 py-1.5 text-sm rounded border bg-transparent" style={{ borderColor: "var(--card-border)", color: "var(--foreground)" }} />
          </div>
          <button onClick={handleWindowUpdate} className="w-full py-1.5 rounded text-sm font-medium border" style={{ borderColor: "var(--brand-primary)", color: "var(--brand-primary)" }}>
            Update Window Dates
          </button>
        </div>
      </div>
    </div>
  );
}
