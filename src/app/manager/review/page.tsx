import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/dashboard-shell";
import { ReviewActions } from "./review-actions";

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

const UOM_LABEL: Record<string, string> = {
  Numeric: "#", Percentage: "%", Timeline: "Date", Zero: "0/1",
};

export default async function ReviewQueuePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("users").select("full_name").eq("id", user.id).single();
  const userName = profile?.full_name ?? user.email ?? "Manager";

  // Fetch pending sheets from direct reports
  const { data: sheets } = await supabase
    .from("goal_sheets")
    .select(`
      id, state, is_locked, rework_note, submitted_at,
      employee:users!goal_sheets_employee_id_fkey(full_name, email, department),
      cycle:cycles(name, phase),
      goals(id, thrust_area, title, uom, direction, target_value, target_date, weightage, status)
    `)
    .eq("state", "Pending Approval")
    .order("submitted_at", { ascending: true });

  const pending = sheets ?? [];

  return (
    <DashboardShell role="Manager" userName={userName} navItems={navItems}>
      <div className="p-8 max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>Review Queue</h1>
            <p className="text-sm mt-1" style={{ color: "var(--muted-fg)" }}>Goal sheets awaiting your approval</p>
          </div>
          <span className="text-sm px-3 py-1 rounded-full font-semibold"
            style={{ background: pending.length ? "#eab30820" : "#22c55e20", color: pending.length ? "#eab308" : "#22c55e" }}>
            {pending.length} pending
          </span>
        </div>

        {pending.length === 0 ? (
          <div className="rounded-xl border p-12 text-center" style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
            <p className="text-4xl mb-3">✅</p>
            <p className="font-semibold mb-1" style={{ color: "var(--foreground)" }}>All caught up!</p>
            <p className="text-sm" style={{ color: "var(--muted-fg)" }}>No goal sheets are awaiting review.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {pending.map((sheet: any) => {
              const emp = sheet.employee;
              const goals = sheet.goals ?? [];
              const total = goals.reduce((s: number, g: any) => s + g.weightage, 0);

              return (
                <div key={sheet.id} className="rounded-xl border overflow-hidden"
                  style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>

                  {/* Sheet header */}
                  <div className="px-6 py-4 flex flex-wrap items-start justify-between gap-4"
                    style={{ borderBottom: "1px solid var(--card-border)" }}>
                    <div>
                      <p className="font-semibold" style={{ color: "var(--foreground)" }}>{emp?.full_name ?? emp?.email}</p>
                      <p className="text-xs mt-0.5" style={{ color: "var(--muted-fg)" }}>
                        {emp?.department} · {sheet.cycle?.name} ·
                        Submitted {sheet.submitted_at ? new Date(sheet.submitted_at).toLocaleDateString() : "—"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold px-2 py-1 rounded"
                        style={{ background: total === 100 ? "#22c55e20" : "#ef444420", color: total === 100 ? "#22c55e" : "#ef4444" }}>
                        {total}% weightage
                      </span>
                      <span className="text-xs" style={{ color: "var(--muted-fg)" }}>{goals.length} goal{goals.length !== 1 ? "s" : ""}</span>
                    </div>
                  </div>

                  {/* Goals */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr style={{ borderBottom: "1px solid var(--card-border)" }}>
                          {["Thrust Area", "Title", "UoM", "Target", "Weight", "Status"].map(h => (
                            <th key={h} className="px-4 py-2 text-left text-xs font-medium uppercase tracking-wider" style={{ color: "var(--muted-fg)" }}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {goals.map((g: any, i: number) => (
                          <tr key={g.id} style={{ borderTop: i > 0 ? "1px solid var(--card-border)" : undefined }}>
                            <td className="px-4 py-2.5 font-medium text-xs" style={{ color: "var(--muted-fg)" }}>{g.thrust_area}</td>
                            <td className="px-4 py-2.5" style={{ color: "var(--foreground)" }}>{g.title}</td>
                            <td className="px-4 py-2.5 font-mono text-xs" style={{ color: "var(--muted-fg)" }}>
                              {UOM_LABEL[g.uom]}{g.direction ? ` ${g.direction === "HigherBetter" ? "↑" : "↓"}` : ""}
                            </td>
                            <td className="px-4 py-2.5 font-mono text-xs" style={{ color: "var(--foreground)" }}>
                              {g.uom === "Timeline" ? g.target_date : g.target_value}
                            </td>
                            <td className="px-4 py-2.5 font-bold text-xs" style={{ color: "#6366f1" }}>{g.weightage}%</td>
                            <td className="px-4 py-2.5">
                              <span className="text-xs px-2 py-0.5 rounded" style={{ background: "#94a3b820", color: "#94a3b8" }}>{g.status}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Actions */}
                  <div className="px-6 py-4" style={{ borderTop: "1px solid var(--card-border)" }}>
                    <ReviewActions sheetId={sheet.id} />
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
