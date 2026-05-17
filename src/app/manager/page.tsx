import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/dashboard-shell";
import { computeTrajectory } from "@/lib/trajectory";

export const dynamic = "force-dynamic";

const navItems = [
  {
    label: "Dashboard",
    href: "/manager",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
  },
  {
    label: "Team Overview",
    href: "/manager/overview",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
      </svg>
    ),
  },
  {
    label: "Review Queue",
    href: "/manager/review",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    label: "Dependency Graph",
    href: "/manager/dependency-graph",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
      </svg>
    ),
  },
  {
    label: "Check-ins",
    href: "/manager/checkins",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
      </svg>
    ),
  },
];

export default async function ManagerDashboard() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("users")
    .select("full_name, role, department")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "Manager" && profile?.role !== "Admin") redirect("/login");

  const userName = profile?.full_name ?? user.email ?? "Manager";

  // Find active cycle
  const now = new Date().toISOString();
  const { data: activeCycle } = await supabase
    .from("cycles")
    .select("id, name, phase, window_open, window_close")
    .lte("window_open", now)
    .gte("window_close", now)
    .limit(1)
    .single();

  let daysElapsed = 0;
  let totalDays = 90;
  if (activeCycle?.window_open && activeCycle?.window_close) {
    const start = new Date(activeCycle.window_open);
    const end = new Date(activeCycle.window_close);
    totalDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
    daysElapsed = Math.max(0, Math.round((new Date().getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
    if (daysElapsed > totalDays) daysElapsed = totalDays;
  }

  // Fetch team
  const { data: team } = await supabase
    .from("users")
    .select("id, full_name")
    .eq("manager_id", user.id);
  const teamIds = team?.map((t) => t.id) || [];
  const teamMap = new Map(team?.map((t) => [t.id, t.full_name]) || []);

  // Calculate risk statistics
  let green = 0, yellow = 0, red = 0;
  const riskEmployees = new Set<string>();

  let empOnTrack = 0, empAtRisk = 0, empBehind = 0;
  const activities: { id: string; title: string; date: string }[] = [];

  if (activeCycle && teamIds.length > 0) {
    const { data: sheets } = await supabase
      .from("goal_sheets")
      .select(`
        employee_id,
        submitted_at,
        goals (
          id, title, uom, direction, target_value, target_date, actual_achievement, actual_date, created_at
        )
      `)
      .eq("cycle_id", activeCycle.id)
      .in("employee_id", teamIds);

    for (const sheet of sheets || []) {
      if (sheet.submitted_at) {
        activities.push({
          id: `s-${sheet.employee_id}`,
          title: `${teamMap.get(sheet.employee_id)} submitted their goals`,
          date: sheet.submitted_at
        });
      }

      let sGreen = 0, sYellow = 0, sRed = 0;
      for (const g of sheet.goals || []) {
        const traj = computeTrajectory(g as any, daysElapsed, totalDays);
        if (traj.confidence === "green") { green++; sGreen++; }
        else if (traj.confidence === "yellow") { yellow++; sYellow++; }
        else if (traj.confidence === "red") { red++; sRed++; }
        
        activities.push({
          id: `g-${g.id}`,
          title: `${teamMap.get(sheet.employee_id)} added KPI: ${g.title}`,
          date: g.created_at
        });
      }

      if (sRed > 0) empBehind++;
      else if (sYellow > 0) empAtRisk++;
      else if (sGreen > 0) empOnTrack++;
    }

    const { data: checkins } = await supabase
      .from("checkin_comments")
      .select("id, created_at, sheet_id, goal_sheets!inner(employee_id)")
      .in("goal_sheets.employee_id", teamIds)
      .order("created_at", { ascending: false })
      .limit(10);
      
    for (const c of checkins || []) {
      activities.push({
        id: `c-${c.id}`,
        title: `Manager check-in added for ${teamMap.get((c.goal_sheets as any).employee_id)}`,
        date: c.created_at
      });
    }

    activities.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    activities.splice(5);
  }

  return (
    <DashboardShell role="Manager" userName={userName} navItems={navItems}>
      <div className="p-8">
        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>
            Manager Dashboard
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--muted-fg)" }}>
            {activeCycle ? `Active cycle: ${activeCycle.name}` : "No active cycle"}
          </p>
        </div>

        {/* Intelligence / Risk Dashboard */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          
          {/* Team Overview */}
          <div className="rounded-xl border p-6 flex flex-col justify-center"
            style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <h2 className="text-base font-semibold" style={{ color: "var(--foreground)" }}>Team Risk Overview</h2>
                <p className="text-sm" style={{ color: "var(--muted-fg)" }}>Trajectory forecasting of direct reports</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold" style={{ color: "var(--brand-primary)" }}>{teamIds.length}</p>
                <p className="text-xs uppercase tracking-wider" style={{ color: "var(--muted-fg)" }}>Direct Reports</p>
              </div>
            </div>
            
            <div className="flex items-center gap-4 p-4 rounded-lg border mb-4" style={{ background: "var(--background)", borderColor: "var(--card-border)" }}>
              <div className="flex-1 text-center">
                <p className="text-3xl font-bold" style={{ color: "#22c55e" }}>{green}</p>
                <p className="text-xs uppercase tracking-wider mt-1" style={{ color: "var(--muted-fg)" }}>Green Goals</p>
              </div>
              <div className="w-px h-10" style={{ background: "var(--card-border)" }}></div>
              <div className="flex-1 text-center">
                <p className="text-3xl font-bold" style={{ color: "#eab308" }}>{yellow}</p>
                <p className="text-xs uppercase tracking-wider mt-1" style={{ color: "var(--muted-fg)" }}>Yellow Goals</p>
              </div>
              <div className="w-px h-10" style={{ background: "var(--card-border)" }}></div>
              <div className="flex-1 text-center">
                <p className="text-3xl font-bold" style={{ color: "#ef4444" }}>{red}</p>
                <p className="text-xs uppercase tracking-wider mt-1" style={{ color: "var(--muted-fg)" }}>Red Goals</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="p-3 rounded-lg flex flex-col items-center justify-center border" style={{ background: "#22c55e10", borderColor: "#22c55e30" }}>
                <p className="text-xl font-bold" style={{ color: "#22c55e" }}>{empOnTrack}</p>
                <p className="text-xs font-medium text-center mt-1" style={{ color: "#22c55e" }}>Emp. On Track</p>
              </div>
              <div className="p-3 rounded-lg flex flex-col items-center justify-center border" style={{ background: "#eab30810", borderColor: "#eab30830" }}>
                <p className="text-xl font-bold" style={{ color: "#eab308" }}>{empAtRisk}</p>
                <p className="text-xs font-medium text-center mt-1" style={{ color: "#eab308" }}>Emp. At Risk</p>
              </div>
              <div className="p-3 rounded-lg flex flex-col items-center justify-center border" style={{ background: "#ef444410", borderColor: "#ef444430" }}>
                <p className="text-xl font-bold" style={{ color: "#ef4444" }}>{empBehind}</p>
                <p className="text-xs font-medium text-center mt-1" style={{ color: "#ef4444" }}>Emp. Behind</p>
              </div>
            </div>
          </div>

          {/* Activity Feed */}
          <div className="rounded-xl border flex flex-col"
            style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
            <div className="p-6 border-b" style={{ borderColor: "var(--card-border)" }}>
              <h2 className="text-base font-semibold" style={{ color: "var(--foreground)" }}>
                Recent Activity
              </h2>
            </div>
            <div className="p-6 flex-1 overflow-y-auto max-h-[350px]">
              {activities.length > 0 ? (
                <div className="space-y-4">
                  {activities.map((act) => (
                    <div key={act.id} className="flex gap-4">
                      <div className="w-2 h-2 rounded-full mt-1.5 shrink-0" style={{ background: "var(--brand-primary)" }} />
                      <div>
                        <p className="text-sm font-medium" style={{ color: "var(--foreground)" }}>{act.title}</p>
                        <p className="text-xs mt-0.5" style={{ color: "var(--muted-fg)" }}>
                          {new Date(act.date).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-sm" style={{ color: "var(--muted-fg)" }}>
                  No recent activity found.
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </DashboardShell>
  );
}
