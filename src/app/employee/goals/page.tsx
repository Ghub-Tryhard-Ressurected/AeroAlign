import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/dashboard-shell";
import { getActiveCycle, getOrCreateSheet, getGoals } from "@/app/actions/goals";
import { AddGoalForm } from "./add-goal-form";
import { DeleteGoalButton, SubmitSheetButton } from "./sheet-controls";
import { SharedKPIWeightageForm } from "./shared-kpi-weightage-form";

export const dynamic = "force-dynamic";

const navItems = [
  {
    label: "Dashboard", href: "/employee",
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>,
  },
  {
    label: "My Goals", href: "/employee/goals",
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>,
  },
  {
    label: "Achievements", href: "/employee/achievements",
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>,
  },
];

const STATE_COLORS: Record<string, { bg: string; text: string }> = {
  "Draft":               { bg: "#6366f120", text: "#6366f1" },
  "Pending Approval":    { bg: "#eab30820", text: "#eab308" },
  "Approved":            { bg: "#22c55e20", text: "#22c55e" },
  "Returned for Rework": { bg: "#ef444420", text: "#ef4444" },
};

const UOM_LABEL: Record<string, string> = {
  Numeric: "#", Percentage: "%", Timeline: "Date", Zero: "0/1",
};

export default async function GoalsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("users").select("full_name").eq("id", user.id).single();
  const userName = profile?.full_name ?? user.email ?? "Employee";

  // Active cycle
  const cycle = await getActiveCycle();
  if (!cycle) {
    return (
      <DashboardShell role="Employee" userName={userName} navItems={navItems}>
        <div className="p-8 flex items-center justify-center min-h-[60vh]">
          <div className="text-center">
            <p className="text-4xl mb-3">📅</p>
            <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--foreground)" }}>No Active Cycle</h2>
            <p className="text-sm" style={{ color: "var(--muted-fg)" }}>The Admin hasn't opened a goal-setting window yet.</p>
          </div>
        </div>
      </DashboardShell>
    );
  }

  const sheet = await getOrCreateSheet(cycle.id);
  const goals = await getGoals(sheet.id);
  const total = goals.reduce((s, g) => s + g.weightage, 0);
  const canEdit = !sheet.is_locked && ["Draft", "Returned for Rework"].includes(sheet.state);
  const canSubmit = canEdit && total === 100 && goals.length > 0;
  const stateColor = STATE_COLORS[sheet.state] ?? STATE_COLORS["Draft"];

  return (
    <DashboardShell role="Employee" userName={userName} navItems={navItems}>
      <div className="p-8 max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>My Goal Sheet</h1>
            <p className="text-sm mt-1" style={{ color: "var(--muted-fg)" }}>{cycle.name} · {cycle.phase}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs px-3 py-1 rounded-full font-semibold" style={{ background: stateColor.bg, color: stateColor.text }}>{sheet.state}</span>
            {canEdit && <SubmitSheetButton sheetId={sheet.id} total={total} canSubmit={canSubmit} />}
          </div>
        </div>

        {/* Rework note */}
        {sheet.state === "Returned for Rework" && sheet.rework_note && (
          <div className="mb-6 px-4 py-3 rounded-lg border text-sm" style={{ background: "#ef444410", borderColor: "#ef444440", color: "#ef4444" }}>
            <strong>Manager note: </strong>{sheet.rework_note}
          </div>
        )}

        {/* Approved notice */}
        {sheet.state === "Approved" && (
          <div className="mb-6 px-4 py-3 rounded-lg border text-sm" style={{ background: "#22c55e10", borderColor: "#22c55e40", color: "#22c55e" }}>
            ✓ Your goals are approved and locked. Update actuals each quarter in Achievements.
          </div>
        )}

        {/* Weightage bar */}
        <div className="mb-6 p-4 rounded-xl border" style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
          <div className="flex justify-between text-sm mb-2">
            <span style={{ color: "var(--muted-fg)" }}>Total Weightage</span>
            <span className="font-bold" style={{ color: total === 100 ? "#22c55e" : total > 100 ? "#ef4444" : "var(--foreground)" }}>
              {total}% / 100%
            </span>
          </div>
          <div className="h-2 rounded-full overflow-hidden" style={{ background: "var(--background)" }}>
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${Math.min(total, 100)}%`,
                background: total === 100 ? "#22c55e" : total > 100 ? "#ef4444" : "#6366f1",
              }}
            />
          </div>
          {total > 100 && <p className="text-xs mt-1" style={{ color: "#ef4444" }}>Exceeds 100% — remove or reduce goal weightages</p>}
          {total < 100 && goals.length > 0 && canEdit && <p className="text-xs mt-1" style={{ color: "var(--muted-fg)" }}>Remaining: {100 - total}% to allocate</p>}
        </div>

        {/* Goals table */}
        {goals.length > 0 ? (
          <div className="rounded-xl border overflow-hidden mb-4" style={{ borderColor: "var(--card-border)" }}>
            <table className="w-full text-sm">
              <thead>
                <tr style={{ background: "var(--card-bg)", borderBottom: "1px solid var(--card-border)" }}>
                  {["Thrust Area", "Title", "UoM", "Target", "Weightage", "Status", ""].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--muted-fg)" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {goals.map((g, i) => (
                  <tr key={g.id} style={{ borderTop: i > 0 ? "1px solid var(--card-border)" : undefined, background: "var(--card-bg)" }}>
                    <td className="px-4 py-3 font-medium" style={{ color: "var(--foreground)" }}>{g.thrust_area}</td>
                    <td className="px-4 py-3" style={{ color: "var(--foreground)", maxWidth: 200 }}>
                      <div className="flex items-center gap-1.5">
                        {g.is_shared_kpi && (
                          <span className="text-xs px-1.5 py-0.5 rounded shrink-0" style={{ background: "#6366f120", color: "#6366f1" }}>🔗</span>
                        )}
                        <div className="font-medium truncate">{g.title}</div>
                      </div>
                      {g.description && <div className="text-xs truncate mt-0.5" style={{ color: "var(--muted-fg)" }}>{g.description}</div>}
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs px-2 py-0.5 rounded font-mono" style={{ background: "var(--background)", color: "var(--muted-fg)" }}>
                        {UOM_LABEL[g.uom]}
                        {g.direction ? ` ${g.direction === "HigherBetter" ? "↑" : "↓"}` : ""}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-sm" style={{ color: g.is_shared_kpi ? "var(--muted-fg)" : "var(--foreground)" }}>
                      {g.uom === "Timeline" ? g.target_date : g.target_value}
                      {g.is_shared_kpi && <span className="ml-1 text-xs" style={{ color: "#6366f1" }}>🔒</span>}
                    </td>
                    <td className="px-4 py-3">
                      {g.is_shared_kpi
                        ? <SharedKPIWeightageForm goalId={g.id} current={g.weightage} />
                        : <span className="font-bold" style={{ color: "#6366f1" }}>{g.weightage}%</span>
                      }
                    </td>
                    <td className="px-4 py-3">
                      <span className="text-xs px-2 py-0.5 rounded" style={{ background: "#94a3b820", color: "#94a3b8" }}>{g.status}</span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {canEdit && !g.is_shared_kpi && <DeleteGoalButton goalId={g.id} />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="rounded-xl border p-10 text-center mb-4" style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
            <p className="text-3xl mb-2">🎯</p>
            <p className="font-medium mb-1" style={{ color: "var(--foreground)" }}>No goals yet</p>
            <p className="text-sm" style={{ color: "var(--muted-fg)" }}>Add up to 8 goals. Total weightage must equal 100% before submitting.</p>
          </div>
        )}

        {/* Add form */}
        {canEdit && goals.length < 8 && <AddGoalForm sheetId={sheet.id} />}
        {canEdit && goals.length >= 8 && (
          <p className="text-sm text-center" style={{ color: "var(--muted-fg)" }}>Maximum 8 goals reached</p>
        )}
      </div>
    </DashboardShell>
  );
}
