"use client";

import { useActionState, useState } from "react";
import { addGoal } from "@/app/actions/goals";
import { SMARTIndicatorLive } from "./smart-indicator";

const UOM_OPTIONS = ["Numeric", "Percentage", "Timeline", "Zero"] as const;
const DIR_OPTIONS = ["HigherBetter", "LowerBetter"] as const;

export function AddGoalForm({ sheetId }: { sheetId: string }) {
  const [open, setOpen] = useState(false);
  const [uom, setUom] = useState("Numeric");
  const [title, setTitle] = useState("");
  const [desc, setDesc]   = useState("");
  const [error, action, pending] = useActionState(
    async (_prev: string | null, fd: FormData) => {
      const err = await addGoal(_prev, fd);
      if (!err) { setOpen(false); setTitle(""); setDesc(""); }
      return err;
    },
    null
  );

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all"
        style={{ background: "var(--brand-primary)", color: "#fff" }}
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        Add Goal
      </button>
    );
  }

  return (
    <div className="rounded-xl border p-6 mt-4" style={{ background: "var(--card-bg)", borderColor: "var(--brand-primary)" }}>
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-semibold" style={{ color: "var(--foreground)" }}>New Goal</h3>
        <button onClick={() => setOpen(false)} style={{ color: "var(--muted-fg)" }}>✕</button>
      </div>

      {error && (
        <div className="mb-4 px-4 py-2 rounded-lg text-sm" style={{ background: "#ef444420", color: "#ef4444" }}>
          {error}
        </div>
      )}

      <form action={action} className="space-y-4">
        <input type="hidden" name="sheet_id" value={sheetId} />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Thrust Area *">
            <input name="thrust_area" required placeholder="e.g. Revenue Growth" className="input-base" />
          </Field>
          <Field label="Goal Title *">
            <input name="title" required placeholder="e.g. Increase Q1 Sales by 20%" className="input-base"
              value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
        </div>

        <Field label="Description">
          <textarea name="description" rows={2} placeholder="Optional details…" className="input-base"
            value={desc} onChange={(e) => setDesc(e.target.value)} />
        </Field>

        {/* SMART indicator — soft hints, never blocks submission */}
        <SMARTIndicatorLive title={title} description={desc} />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Unit of Measure *">
            <select name="uom" value={uom} onChange={e => setUom(e.target.value)} className="input-base">
              {UOM_OPTIONS.map(o => <option key={o}>{o}</option>)}
            </select>
          </Field>

          {(uom === "Numeric" || uom === "Percentage") && (
            <Field label="Direction *">
              <select name="direction" className="input-base">
                {DIR_OPTIONS.map(o => <option key={o} value={o}>{o === "HigherBetter" ? "Higher is Better" : "Lower is Better"}</option>)}
              </select>
            </Field>
          )}

          <Field label="Weightage (%) *">
            <input name="weightage" type="number" min={10} max={100} required placeholder="Min 10" className="input-base" />
          </Field>
        </div>

        {(uom === "Numeric" || uom === "Percentage" || uom === "Zero") && (
          <Field label={`Target Value${uom === "Zero" ? " (auto-set to 0)" : " *"}`}>
            <input
              name="target_value"
              type="number"
              step="0.01"
              required={uom !== "Zero"}
              readOnly={uom === "Zero"}
              defaultValue={uom === "Zero" ? 0 : undefined}
              placeholder={uom === "Zero" ? "0" : "Enter target"}
              className="input-base"
            />
          </Field>
        )}

        {uom === "Timeline" && (
          <Field label="Target Date *">
            <input name="target_date" type="date" required className="input-base" />
          </Field>
        )}

        <div className="flex gap-3 justify-end pt-2">
          <button type="button" onClick={() => setOpen(false)}
            className="px-4 py-2 rounded-lg text-sm font-medium"
            style={{ background: "var(--background)", color: "var(--muted-fg)" }}>
            Cancel
          </button>
          <button type="submit" disabled={pending}
            className="px-5 py-2 rounded-lg text-sm font-medium transition-opacity disabled:opacity-50"
            style={{ background: "var(--brand-primary)", color: "#fff" }}>
            {pending ? "Adding…" : "Add Goal"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--muted-fg)" }}>{label}</label>
      {children}
    </div>
  );
}
