import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/dashboard-shell";
import { computeProgressScore, scoreToLabel } from "@/lib/progress";
import { CheckinForm } from "./checkin-form";

export const dynamic = "force-dynamic";

const navItems = [
  {
    label: "Dashboard", href: "/manager",
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>,
  },
  {
    label: "Team Overview", href: "/manager/overview",
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" /></svg>,
  },
  {
    label: "Review Queue", href: "/manager/review",
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>,
  },
  {
    label: "Check-ins", href: "/manager/checkins",
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" /></svg>,
  },
];

const UOM_LABEL: Record<string, string> = {
  Numeric: "#", Percentage: "%", Timeline: "Date", Zero: "0/1",
};

export default async function CheckinsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("users").select("full_name").eq("id", user.id).single();
  const userName = profile?.full_name ?? user.email ?? "Manager";

  // Active cycle info
  const now = new Date().toISOString();
  const { data: activeCycle } = await supabase
    .from("cycles")
    .select("id, name, phase")
    .lte("window_open", now)
    .gte("window_close", now)
    .limit(1)
    .single();

  const isCheckinPhase = activeCycle && ["Q1", "Q2", "Q3", "Q4"].includes(activeCycle.phase);

  // Fetch approved sheets from direct reports + goals + comments
  const { data: sheets } = await supabase
    .from("goal_sheets")
    .select(`
      id, cycle_id,
      cycle:cycles(id, name, phase),
      employee:users!goal_sheets_employee_id_fkey(full_name, department),
      goals(id, thrust_area, title, uom, direction, target_value, target_date,
             actual_achievement, actual_date, weightage, status, created_at),
      checkin_comments(id, comment, created_at)
    `)
    .eq("state", "Approved");

  const approvedSheets = sheets ?? [];

  return (
    <DashboardShell role="Manager" userName={userName} navItems={navItems}>
      <div className="p-8 max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>Check-ins</h1>
            <p className="text-sm mt-1" style={{ color: "var(--muted-fg)" }}>
              {activeCycle ? `${activeCycle.name} · ${activeCycle.phase}` : "No active window"}
            </p>
          </div>
          <span className="text-xs px-3 py-1 rounded-full font-semibold"
            style={{ background: isCheckinPhase ? "#22c55e20" : "#ef444420", color: isCheckinPhase ? "#22c55e" : "#ef4444" }}>
            {isCheckinPhase ? "Comments Open" : "Comment Window Closed"}
          </span>
        </div>

        {/* Window closed notice */}
        {!isCheckinPhase && activeCycle && (
          <div className="mb-6 px-4 py-3 rounded-lg border text-sm"
            style={{ background: "#eab30810", borderColor: "#eab30840", color: "#eab308" }}>
            Check-in comments can only be submitted during Q1–Q4 windows. Current phase: <strong>{activeCycle.phase}</strong>.
          </div>
        )}

        {approvedSheets.length === 0 ? (
          <div className="rounded-xl border p-12 text-center" style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
            <p className="text-3xl mb-2">📋</p>
            <p className="font-semibold mb-1" style={{ color: "var(--foreground)" }}>No approved goal sheets</p>
            <p className="text-sm" style={{ color: "var(--muted-fg)" }}>Approve team members' goal sheets first.</p>
          </div>
        ) : (
          <div className="space-y-8">
            {approvedSheets.map((sheet: any) => {
              const goals = sheet.goals ?? [];
              const comments = sheet.checkin_comments ?? [];
              const avgScore = goals.length > 0
                ? goals.reduce((s: number, g: any) => s + computeProgressScore(g), 0) / goals.length
                : 0;
              const { color: avgColor, label: avgLabel } = scoreToLabel(avgScore);

              return (
                <div key={sheet.id} className="rounded-xl border overflow-hidden"
                  style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>

                  {/* Sheet header */}
                  <div className="px-6 py-4 flex flex-wrap items-start justify-between gap-3"
                    style={{ borderBottom: "1px solid var(--card-border)" }}>
                    <div>
                      <p className="font-semibold" style={{ color: "var(--foreground)" }}>
                        {sheet.employee?.full_name}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: "var(--muted-fg)" }}>
                        {sheet.employee?.department} · {sheet.cycle?.name}
                      </p>
                    </div>
                    <span className="text-sm font-bold" style={{ color: avgColor }}>
                      {avgScore.toFixed(1)}% avg — {avgLabel}
                    </span>
                  </div>

                  {/* Planned vs Actual table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr style={{ borderBottom: "1px solid var(--card-border)" }}>
                          {["Goal", "UoM", "Planned", "Actual", "Weight", "Score", "Status"].map(h => (
                            <th key={h} className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wider"
                              style={{ color: "var(--muted-fg)" }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {goals.map((g: any, i: number) => {
                          const score = computeProgressScore(g);
                          const { color } = scoreToLabel(score);
                          const actual = g.uom === "Timeline"
                            ? (g.actual_date ?? "—")
                            : (g.actual_achievement ?? 0);
                          const planned = g.uom === "Timeline" ? g.target_date : g.target_value;

                          return (
                            <tr key={g.id} style={{ borderTop: i > 0 ? "1px solid var(--card-border)" : undefined }}>
                              <td className="px-4 py-2.5" style={{ color: "var(--foreground)", maxWidth: 160 }}>
                                <div className="font-medium truncate text-xs">{g.title}</div>
                                <div className="text-xs truncate" style={{ color: "var(--muted-fg)" }}>{g.thrust_area}</div>
                              </td>
                              <td className="px-4 py-2.5 font-mono text-xs" style={{ color: "var(--muted-fg)" }}>
                                {UOM_LABEL[g.uom]}{g.direction === "HigherBetter" ? " ↑" : g.direction === "LowerBetter" ? " ↓" : ""}
                              </td>
                              <td className="px-4 py-2.5 font-mono text-xs" style={{ color: "var(--foreground)" }}>{planned}</td>
                              <td className="px-4 py-2.5 font-mono text-xs font-semibold" style={{ color: "var(--foreground)" }}>{actual}</td>
                              <td className="px-4 py-2.5 text-xs font-bold" style={{ color: "#6366f1" }}>{g.weightage}%</td>
                              <td className="px-4 py-2.5 text-xs font-bold" style={{ color }}>{score.toFixed(1)}%</td>
                              <td className="px-4 py-2.5">
                                <span className="text-xs px-2 py-0.5 rounded" style={{
                                  background: g.status === "Completed" ? "#22c55e20" : g.status === "On Track" ? "#6366f120" : "#94a3b820",
                                  color: g.status === "Completed" ? "#22c55e" : g.status === "On Track" ? "#6366f1" : "#94a3b8",
                                }}>{g.status}</span>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Check-in comment section */}
                  <div className="px-6 py-4" style={{ borderTop: "1px solid var(--card-border)" }}>
                    <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--muted-fg)" }}>
                      Check-in Comment
                    </p>
                    <CheckinForm
                      sheetId={sheet.id}
                      cycleId={sheet.cycle?.id ?? sheet.cycle_id}
                      existingComments={comments}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
