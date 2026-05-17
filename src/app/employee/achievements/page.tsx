import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/dashboard-shell";
import { computeProgressScore, scoreToLabel } from "@/lib/progress";
import { computeTrajectory, TRAJ_COLORS } from "@/lib/trajectory";
import { AchievementForm } from "./achievement-form";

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

const UOM_LABEL: Record<string, string> = {
  Numeric: "#", Percentage: "%", Timeline: "Date", Zero: "0/1",
};

export default async function AchievementsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("users").select("full_name, role").eq("id", user.id).single();
  const userName = profile?.full_name ?? user.email ?? "Employee";
  const isAdmin  = profile?.role === "Admin";

  // Find the active cycle and its phase
  const now = new Date().toISOString();
  const { data: activeCycle } = await supabase
    .from("cycles")
    .select("id, name, phase, window_open, window_close")
    .lte("window_open", now)
    .gte("window_close", now)
    .limit(1)
    .single();

  const isCheckinPhase = activeCycle && ["Q1", "Q2", "Q3", "Q4"].includes(activeCycle.phase);
  const windowOpen = isAdmin || isCheckinPhase;

  let daysElapsed = 0;
  let totalDays = 90;
  if (activeCycle?.window_open && activeCycle?.window_close) {
    const start = new Date(activeCycle.window_open);
    const end = new Date(activeCycle.window_close);
    totalDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
    daysElapsed = Math.max(0, Math.round((new Date().getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
    if (daysElapsed > totalDays) daysElapsed = totalDays;
  }

  // Fetch approved goal sheets (any cycle) + goals
  const { data: sheets } = await supabase
    .from("goal_sheets")
    .select(`
      id, cycle_id,
      cycle:cycles(name, phase),
      goals(id, thrust_area, title, uom, direction, target_value, target_date,
             actual_achievement, actual_date, weightage, status, created_at)
    `)
    .eq("employee_id", user.id)
    .eq("state", "Approved");

  const approvedSheets = sheets ?? [];

  return (
    <DashboardShell role="Employee" userName={userName} navItems={navItems}>
      <div className="p-8 max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>Achievements</h1>
            <p className="text-sm mt-1" style={{ color: "var(--muted-fg)" }}>
              {activeCycle
                ? `Active window: ${activeCycle.name} (${activeCycle.phase})`
                : "No active window — contact Admin to open a cycle"}
            </p>
          </div>
          {activeCycle && (
            <span className="text-xs px-3 py-1 rounded-full font-semibold"
              style={{ background: windowOpen ? "#22c55e20" : "#ef444420", color: windowOpen ? "#22c55e" : "#ef4444" }}>
              {windowOpen ? "Window Open" : "Window Closed for Actuals"}
            </span>
          )}
        </div>

        {/* Window closed message */}
        {!windowOpen && !isAdmin && (
          <div className="mb-6 px-4 py-4 rounded-xl border text-sm"
            style={{ background: "#eab30810", borderColor: "#eab30840", color: "#eab308" }}>
            <strong>Achievement entry is not available right now.</strong>
            {activeCycle
              ? ` The current window '${activeCycle.name}' is a ${activeCycle.phase} phase — actuals can only be entered during Q1, Q2, Q3, or Q4 check-in windows.`
              : " No active cycle is currently open."}
          </div>
        )}

        {/* No approved sheets */}
        {approvedSheets.length === 0 && (
          <div className="rounded-xl border p-12 text-center" style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
            <p className="text-3xl mb-2">🔒</p>
            <p className="font-semibold mb-1" style={{ color: "var(--foreground)" }}>No approved goals yet</p>
            <p className="text-sm" style={{ color: "var(--muted-fg)" }}>Your manager needs to approve your goal sheet before you can log achievements.</p>
          </div>
        )}

        {/* Goal sheets */}
        {approvedSheets.map((sheet: any) => {
          const goals = sheet.goals ?? [];
          const totalScore = goals.length > 0
            ? goals.reduce((sum: number, g: any) => sum + computeProgressScore(g), 0) / goals.length
            : 0;
          const { color: totalColor } = scoreToLabel(totalScore);

          return (
            <div key={sheet.id} className="mb-8 rounded-xl border overflow-hidden"
              style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>

              {/* Sheet header */}
              <div className="px-6 py-4 flex items-center justify-between"
                style={{ borderBottom: "1px solid var(--card-border)" }}>
                <div>
                  <p className="font-semibold" style={{ color: "var(--foreground)" }}>
                    {sheet.cycle?.name} — {sheet.cycle?.phase}
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: "var(--muted-fg)" }}>{goals.length} approved goal{goals.length !== 1 ? "s" : ""}</p>
                </div>
                <span className="text-sm font-bold" style={{ color: totalColor }}>
                  Avg score: {totalScore.toFixed(1)}%
                </span>
              </div>

              {/* Goals */}
              <div className="divide-y" style={{ borderColor: "var(--card-border)" }}>
                {goals.map((g: any) => {
                  const score = computeProgressScore(g);
                  const { color } = scoreToLabel(score);
                  const traj = computeTrajectory(g, daysElapsed, totalDays);
                  const trajColor = TRAJ_COLORS[traj.confidence];

                  return (
                    <div key={g.id} className="px-6 py-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
                      {/* Left: goal info */}
                      <div>
                        <div className="flex items-start gap-2 mb-1">
                          <span className="text-xs px-2 py-0.5 rounded font-mono shrink-0"
                            style={{ background: "var(--background)", color: "var(--muted-fg)" }}>
                            {UOM_LABEL[g.uom]}{g.direction === "HigherBetter" ? " ↑" : g.direction === "LowerBetter" ? " ↓" : ""}
                          </span>
                          <p className="text-sm font-semibold" style={{ color: "var(--foreground)" }}>{g.title}</p>
                        </div>
                        <p className="text-xs mb-2" style={{ color: "var(--muted-fg)" }}>{g.thrust_area}</p>
                        <div className="flex items-center gap-4 text-xs mb-4">
                          <span style={{ color: "var(--muted-fg)" }}>
                            Target: <strong style={{ color: "var(--foreground)" }}>
                              {g.uom === "Timeline" ? g.target_date : g.target_value}
                            </strong>
                          </span>
                          <span style={{ color: "var(--muted-fg)" }}>Weight: <strong style={{ color: "#6366f1" }}>{g.weightage}%</strong></span>
                          <span className="font-bold" style={{ color }}>{score.toFixed(1)}% Score</span>
                        </div>
                        {/* Trajectory Forecast */}
                        <div className="flex items-start gap-2 p-2.5 rounded-lg border" style={{ background: trajColor.bg, borderColor: "transparent" }}>
                           <span className="text-base leading-none" style={{ color: trajColor.text }}>{trajColor.icon}</span>
                           <div>
                             <p className="text-[10px] font-bold uppercase tracking-wider mb-0.5" style={{ color: trajColor.text }}>
                               {trajColor.label}
                             </p>
                             <p className="text-xs" style={{ color: "var(--foreground)" }}>{traj.message}</p>
                           </div>
                        </div>
                      </div>

                      {/* Right: form */}
                      <div>
                        {windowOpen
                          ? <AchievementForm goal={g} />
                          : (
                            <div className="text-xs p-3 rounded-lg" style={{ background: "var(--background)", color: "var(--muted-fg)" }}>
                              Achievement window is closed. Current actual: <strong style={{ color: "var(--foreground)" }}>
                                {g.uom === "Timeline" ? (g.actual_date ?? "Not recorded") : (g.actual_achievement ?? 0)}
                              </strong>
                            </div>
                          )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </DashboardShell>
  );
}
