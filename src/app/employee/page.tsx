import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/dashboard-shell";

export const dynamic = "force-dynamic";

const navItems = [
  {
    label: "Dashboard",
    href: "/employee",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
  },
  {
    label: "My Goals",
    href: "/employee/goals",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
      </svg>
    ),
  },
  {
    label: "Achievements",
    href: "/employee/achievements",
    icon: (
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
];

export default async function EmployeeDashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("users")
    .select("full_name, role, department")
    .eq("id", user.id)
    .single();
  const userName = profile?.full_name ?? user.email ?? "Employee";

  // Active cycle
  const now = new Date().toISOString();
  const { data: cycle } = await supabase
    .from("cycles")
    .select("id, name")
    .lte("window_open", now)
    .gte("window_close", now)
    .limit(1)
    .single();

  // Current goal sheet + goals
  let sheetState = "—";
  let goalCount = 0;
  let totalWeightage = 0;

  if (cycle) {
    const { data: sheet } = await supabase
      .from("goal_sheets")
      .select("id, state")
      .eq("employee_id", user.id)
      .eq("cycle_id", cycle.id)
      .single();

    if (sheet) {
      sheetState = sheet.state;
      const { data: goals } = await supabase
        .from("goals")
        .select("weightage")
        .eq("sheet_id", sheet.id);
      goalCount = goals?.length ?? 0;
      totalWeightage = goals?.reduce((s, g) => s + g.weightage, 0) ?? 0;
    }
  }

  const stateColorMap: Record<string, string> = {
    "Draft": "#eab308",
    "Pending Approval": "#6366f1",
    "Approved": "#22c55e",
    "Returned for Rework": "#ef4444",
  };
  const stateColor = stateColorMap[sheetState] ?? "#94a3b8";
  const weightageColor = totalWeightage === 100 ? "#22c55e" : totalWeightage > 100 ? "#ef4444" : "#6366f1";

  const statCards = [
    { label: "Goals Set", value: String(goalCount), sub: cycle ? `In ${cycle.name}` : "No active cycle", color: "#6366f1" },
    { label: "Total Weightage", value: `${totalWeightage}%`, sub: totalWeightage === 100 ? "Ready to submit ✓" : "Must equal 100%", color: weightageColor },
    { label: "Sheet Status", value: sheetState, sub: sheetState === "Approved" ? "Goals locked" : sheetState === "Pending Approval" ? "With manager" : sheetState === "Returned for Rework" ? "Action needed" : "Not yet submitted", color: stateColor },
    { label: "Progress", value: "—", sub: "Actuals in M2", color: "#94a3b8" },
  ];

  return (
    <DashboardShell role="Employee" userName={userName} navItems={navItems}>
      <div className="p-8">
        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>
            Welcome back, {userName.split(" ")[0]} 👋
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--muted-fg)" }}>
            Here's an overview of your goals for the current cycle.
          </p>
        </div>

        {/* Stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCards.map((card) => (
            <div
              key={card.label}
              className="rounded-xl p-5 border"
              style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: "var(--muted-fg)" }}>
                    {card.label}
                  </p>
                  <p className="text-2xl font-bold" style={{ color: card.color }}>
                    {card.value}
                  </p>
                  <p className="text-xs mt-1" style={{ color: "var(--muted-fg)" }}>{card.sub}</p>
                </div>
                <div
                  className="w-2 h-2 rounded-full mt-1"
                  style={{ background: card.color }}
                />
              </div>
            </div>
          ))}
        </div>

        {/* Coming soon panels */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Goal Sheet */}
          <div
            className="rounded-xl border p-6"
            style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-base font-semibold" style={{ color: "var(--foreground)" }}>
                My Goal Sheet
              </h2>
              <span
                className="text-xs px-2.5 py-1 rounded-full font-medium"
                style={{ background: "#6366f120", color: "#6366f1" }}
              >
                Coming in M1
              </span>
            </div>
            <div
              className="rounded-lg p-4 text-sm text-center"
              style={{ background: "var(--background)", color: "var(--muted-fg)" }}
            >
              Goal creation form will appear here. You'll be able to add up to 8 goals with targets, weightages, and UoM types.
            </div>
          </div>

          {/* Quick actions */}
          <div
            className="rounded-xl border p-6"
            style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
          >
            <h2 className="text-base font-semibold mb-4" style={{ color: "var(--foreground)" }}>
              Quick Actions
            </h2>
            <div className="space-y-3">
              {[
                { label: "Create New Goal", desc: "Add a goal to your current sheet", disabled: true },
                { label: "Submit for Review", desc: "Send sheet to your manager", disabled: true },
                { label: "Log Achievement", desc: "Update actuals for this quarter", disabled: true },
              ].map((action) => (
                <div
                  key={action.label}
                  className="flex items-center justify-between p-3 rounded-lg border"
                  style={{ borderColor: "var(--card-border)", opacity: 0.6 }}
                >
                  <div>
                    <p className="text-sm font-medium" style={{ color: "var(--foreground)" }}>{action.label}</p>
                    <p className="text-xs" style={{ color: "var(--muted-fg)" }}>{action.desc}</p>
                  </div>
                  <span className="text-xs px-2 py-0.5 rounded" style={{ background: "var(--background)", color: "var(--muted-fg)" }}>
                    Soon
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
