"use client";

import { useActionState, useState } from "react";
import { createSharedKPI } from "@/app/actions/kpis";

const UOM_OPTIONS = ["Numeric", "Percentage", "Timeline", "Zero"] as const;
const DIR_OPTIONS = ["HigherBetter", "LowerBetter"] as const;

type Employee = { id: string; full_name: string; email: string; department: string };

export function CreateKPIForm({ employees }: { employees: Employee[] }) {
  const [open, setOpen] = useState(false);
  const [uom, setUom] = useState("Numeric");
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const [error, action, pending] = useActionState(
    async (_prev: string | null, fd: FormData) => {
      // Inject selected employee IDs
      selected.forEach((id) => fd.append("employee_ids", id));
      const err = await createSharedKPI(_prev, fd);
      if (!err) { setOpen(false); setSelected(new Set()); }
      return err;
    },
    null
  );

  function toggleEmployee(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  if (!open) {
    return (
      <button onClick={() => setOpen(true)}
        className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium"
        style={{ background: "var(--brand-primary)", color: "#fff" }}>
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
        </svg>
        Create Shared KPI
      </button>
    );
  }

  return (
    <div className="rounded-xl border p-6 mt-4" style={{ background: "var(--card-bg)", borderColor: "var(--brand-primary)" }}>
      <div className="flex items-center justify-between mb-5">
        <h3 className="font-semibold" style={{ color: "var(--foreground)" }}>New Shared KPI</h3>
        <button onClick={() => setOpen(false)} style={{ color: "var(--muted-fg)" }}>✕</button>
      </div>

      {error && (
        <div className="mb-4 px-4 py-2 rounded-lg text-sm" style={{ background: "#ef444420", color: "#ef4444" }}>{error}</div>
      )}

      <form action={action} className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Thrust Area *">
            <input name="thrust_area" required placeholder="e.g. Revenue Growth" className="input-base" />
          </Field>
          <Field label="KPI Title *">
            <input name="title" required placeholder="e.g. Achieve ₹10Cr Revenue" className="input-base" />
          </Field>
        </div>

        <Field label="Description">
          <textarea name="description" rows={2} placeholder="Optional context…" className="input-base" />
        </Field>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Unit of Measure *">
            <select name="uom" value={uom} onChange={(e) => setUom(e.target.value)} className="input-base">
              {UOM_OPTIONS.map((o) => <option key={o}>{o}</option>)}
            </select>
          </Field>

          {(uom === "Numeric" || uom === "Percentage") && (
            <Field label="Direction *">
              <select name="direction" className="input-base">
                {DIR_OPTIONS.map((o) => (
                  <option key={o} value={o}>{o === "HigherBetter" ? "Higher is Better" : "Lower is Better"}</option>
                ))}
              </select>
            </Field>
          )}

          {(uom === "Numeric" || uom === "Percentage") && (
            <Field label="Target Value *">
              <input name="target_value" type="number" step="0.01" required className="input-base" />
            </Field>
          )}

          {uom === "Zero" && (
            <Field label="Target (auto = 0)">
              <input name="target_value" type="number" readOnly defaultValue={0} className="input-base" />
            </Field>
          )}

          {uom === "Timeline" && (
            <Field label="Target Date *">
              <input name="target_date" type="date" required className="input-base" />
            </Field>
          )}
        </div>

        {/* Employee multi-select */}
        <Field label={`Push to Employees * (${selected.size} selected)`}>
          <div className="rounded-lg border overflow-hidden" style={{ borderColor: "var(--card-border)", maxHeight: 200, overflowY: "auto" }}>
            {employees.length === 0 ? (
              <p className="px-3 py-2 text-sm" style={{ color: "var(--muted-fg)" }}>No employees with approved sheets found.</p>
            ) : (
              employees.map((emp) => (
                <label key={emp.id} className="flex items-center gap-3 px-3 py-2 cursor-pointer hover:opacity-80 transition-opacity"
                  style={{ borderBottom: "1px solid var(--card-border)" }}>
                  <input type="checkbox" checked={selected.has(emp.id)} onChange={() => toggleEmployee(emp.id)}
                    className="w-4 h-4 accent-indigo-500" />
                  <div>
                    <p className="text-sm font-medium" style={{ color: "var(--foreground)" }}>{emp.full_name}</p>
                    <p className="text-xs" style={{ color: "var(--muted-fg)" }}>{emp.department}</p>
                  </div>
                </label>
              ))
            )}
          </div>
        </Field>

        <div className="flex gap-3 justify-end pt-2">
          <button type="button" onClick={() => setOpen(false)}
            className="px-4 py-2 rounded-lg text-sm font-medium"
            style={{ background: "var(--background)", color: "var(--muted-fg)" }}>
            Cancel
          </button>
          <button type="submit" disabled={pending || selected.size === 0}
            className="px-5 py-2 rounded-lg text-sm font-semibold disabled:opacity-50"
            style={{ background: "var(--brand-primary)", color: "#fff" }}>
            {pending ? "Pushing…" : `Push to ${selected.size} Employee${selected.size !== 1 ? "s" : ""}`}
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
