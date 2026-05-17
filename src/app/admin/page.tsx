import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/dashboard-shell";

export const dynamic = "force-dynamic";

const navItems = [
  {
    label: "Dashboard", href: "/admin",
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>,
  },
  {
    label: "Cycle Management", href: "/admin/cycles",
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>,
  },
  {
    label: "Org Hierarchy", href: "/admin/org",
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>,
  },
  {
    label: "Completion Report", href: "/admin/completion",
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>,
  },
  {
    label: "Audit Trail", href: "/admin/audit",
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" /></svg>,
  },
  {
    label: "Shared KPIs", href: "/admin/kpis",
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" /></svg>,
  },
];


const statCards = [
  { label: "Total Employees", value: "—", sub: "Across all departments", color: "#f59e0b" },
  { label: "Active Cycle", value: "—", sub: "Current window", color: "#6366f1" },
  { label: "Submitted", value: "—%", sub: "Goal sheets this cycle", color: "#22c55e" },
  { label: "Pending Approvals", value: "—", sub: "Awaiting manager review", color: "#ef4444" },
];

export default async function AdminDashboard() {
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

  if (profile?.role !== "Admin") redirect("/login");

  const userName = profile?.full_name ?? user.email ?? "Admin";

  return (
    <DashboardShell role="Admin" userName={userName} navItems={navItems}>
      <div className="p-8">
        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm" style={{ color: "var(--muted-fg)" }}>
            Manage cycles, org structure, shared KPIs, and completion reporting.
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
              <p className="text-xs font-medium uppercase tracking-wider mb-1" style={{ color: "var(--muted-fg)" }}>
                {card.label}
              </p>
              <p className="text-2xl font-bold" style={{ color: card.color }}>
                {card.value}
              </p>
              <p className="text-xs mt-1" style={{ color: "var(--muted-fg)" }}>{card.sub}</p>
            </div>
          ))}
        </div>

        {/* Module panels */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {[
            {
              title: "Cycle Management",
              desc: "Create and manage quarterly goal-setting and check-in windows. Control which windows are currently open.",
              milestone: "M1",
              color: "#6366f1",
            },
            {
              title: "Completion Dashboard",
              desc: "Track who has submitted actuals and which managers have completed check-ins. Tracked independently.",
              milestone: "M5",
              color: "#22c55e",
            },
            {
              title: "Shared KPI Creator",
              desc: "Push company-level KPIs to selected employees or entire departments. Recipients can only edit weightage.",
              milestone: "M3",
              color: "#f59e0b",
            },
            {
              title: "Achievement Report",
              desc: "Export Planned vs Actual data for all employees as CSV. Filter by department, cycle, or employee.",
              milestone: "M5",
              color: "#22c55e",
            },
            {
              title: "Audit Trail Explorer",
              desc: "View a chronological timeline of every post-lock modification with field-level diff and reason.",
              milestone: "M5",
              color: "#ef4444",
            },
            {
              title: "Org Hierarchy Builder",
              desc: "Assign managers to employees, set departments, and configure the reporting structure.",
              milestone: "M1",
              color: "#6366f1",
            },
          ].map((panel) => (
            <div
              key={panel.title}
              className="rounded-xl border p-5"
              style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}
            >
              <div className="flex items-start justify-between mb-3">
                <h3 className="text-sm font-semibold" style={{ color: "var(--foreground)" }}>
                  {panel.title}
                </h3>
                <span
                  className="text-xs px-2 py-0.5 rounded-full font-medium flex-shrink-0 ml-2"
                  style={{ background: `${panel.color}20`, color: panel.color }}
                >
                  {panel.milestone}
                </span>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: "var(--muted-fg)" }}>
                {panel.desc}
              </p>
            </div>
          ))}
        </div>
      </div>
    </DashboardShell>
  );
}
