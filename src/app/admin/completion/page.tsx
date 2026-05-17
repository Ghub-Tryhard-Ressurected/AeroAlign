import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/dashboard-shell";
import { fetchCompletionReport } from "@/app/actions/reports";
import { ExportButtons } from "./export-buttons";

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

export default async function AdminCompletionPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("users")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "Admin") redirect("/login");
  const userName = profile?.full_name ?? user.email ?? "Admin";

  const { cycle, data } = await fetchCompletionReport();

  const totalEmployees = data.length;
  const empCompletedCount = data.filter(r => r.employee_complete).length;
  const mgrCompletedCount = data.filter(r => r.manager_complete).length;

  const empPercentage = totalEmployees > 0 ? Math.round((empCompletedCount / totalEmployees) * 100) : 0;
  const mgrPercentage = totalEmployees > 0 ? Math.round((mgrCompletedCount / totalEmployees) * 100) : 0;

  const pendingUsers = data.filter(r => !r.employee_complete || !r.manager_complete);
  const completedUsers = data.filter(r => r.employee_complete && r.manager_complete);

  return (
    <DashboardShell role="Admin" userName={userName} navItems={navItems}>
      <div className="p-8 max-w-6xl mx-auto">
        
        {/* Header & Export Actions */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>Completion Report</h1>
            <p className="mt-1 text-sm" style={{ color: "var(--muted-fg)" }}>
              {cycle ? `Active cycle: ${cycle.name} (${cycle.phase})` : "No active cycle"}
            </p>
          </div>
          {cycle && <ExportButtons />}
        </div>

        {/* Overview Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-8">
          <div className="p-6 rounded-xl border" style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
            <p className="text-sm font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--muted-fg)" }}>Total Eligible</p>
            <p className="text-4xl font-bold" style={{ color: "var(--foreground)" }}>{totalEmployees}</p>
          </div>
          <div className="p-6 rounded-xl border relative overflow-hidden" style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
            <div className="absolute top-0 left-0 h-1" style={{ width: `${empPercentage}%`, background: "#22c55e", transition: "width 1s" }} />
            <p className="text-sm font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--muted-fg)" }}>Employee Completion</p>
            <div className="flex items-baseline gap-2">
              <p className="text-4xl font-bold" style={{ color: "#22c55e" }}>{empPercentage}%</p>
              <p className="text-sm font-medium" style={{ color: "var(--muted-fg)" }}>{empCompletedCount} / {totalEmployees}</p>
            </div>
            <p className="text-xs mt-1" style={{ color: "var(--muted-fg)" }}>Achievements submitted</p>
          </div>
          <div className="p-6 rounded-xl border relative overflow-hidden" style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
             <div className="absolute top-0 left-0 h-1" style={{ width: `${mgrPercentage}%`, background: "#6366f1", transition: "width 1s" }} />
            <p className="text-sm font-semibold uppercase tracking-wider mb-2" style={{ color: "var(--muted-fg)" }}>Manager Completion</p>
            <div className="flex items-baseline gap-2">
              <p className="text-4xl font-bold" style={{ color: "#6366f1" }}>{mgrPercentage}%</p>
              <p className="text-sm font-medium" style={{ color: "var(--muted-fg)" }}>{mgrCompletedCount} / {totalEmployees}</p>
            </div>
            <p className="text-xs mt-1" style={{ color: "var(--muted-fg)" }}>Check-in comments submitted</p>
          </div>
        </div>

        {/* Data Tables */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          
          {/* Pending List */}
          <div>
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2" style={{ color: "var(--foreground)" }}>
              <span className="w-2 h-2 rounded-full bg-red-500"></span>
              Pending Users ({pendingUsers.length})
            </h2>
            <div className="rounded-xl border overflow-hidden" style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr style={{ background: "var(--background)", borderColor: "var(--card-border)", borderBottomWidth: "1px" }}>
                    <th className="px-4 py-3 font-semibold" style={{ color: "var(--muted-fg)" }}>Employee</th>
                    <th className="px-4 py-3 font-semibold text-center" style={{ color: "var(--muted-fg)" }}>Emp.</th>
                    <th className="px-4 py-3 font-semibold text-center" style={{ color: "var(--muted-fg)" }}>Mgr.</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--card-border)" }}>
                  {pendingUsers.length === 0 ? (
                    <tr><td colSpan={3} className="px-4 py-6 text-center text-gray-500">No pending users.</td></tr>
                  ) : pendingUsers.map(u => (
                    <tr key={u.employee_id}>
                      <td className="px-4 py-3">
                        <p className="font-medium" style={{ color: "var(--foreground)" }}>{u.employee_name}</p>
                        <p className="text-xs" style={{ color: "var(--muted-fg)" }}>Mgr: {u.manager_name}</p>
                      </td>
                      <td className="px-4 py-3 text-center">
                        {u.employee_complete ? <span className="text-green-500">✓</span> : <span className="text-red-500">✗</span>}
                      </td>
                      <td className="px-4 py-3 text-center">
                        {u.manager_complete ? <span className="text-green-500">✓</span> : <span className="text-red-500">✗</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Completed List */}
          <div>
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2" style={{ color: "var(--foreground)" }}>
              <span className="w-2 h-2 rounded-full bg-green-500"></span>
              Completed Users ({completedUsers.length})
            </h2>
            <div className="rounded-xl border overflow-hidden" style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
              <table className="w-full text-left text-sm">
                <thead>
                  <tr style={{ background: "var(--background)", borderColor: "var(--card-border)", borderBottomWidth: "1px" }}>
                    <th className="px-4 py-3 font-semibold" style={{ color: "var(--muted-fg)" }}>Employee</th>
                    <th className="px-4 py-3 font-semibold" style={{ color: "var(--muted-fg)" }}>Department</th>
                  </tr>
                </thead>
                <tbody className="divide-y" style={{ borderColor: "var(--card-border)" }}>
                  {completedUsers.length === 0 ? (
                    <tr><td colSpan={2} className="px-4 py-6 text-center text-gray-500">No completed users yet.</td></tr>
                  ) : completedUsers.map(u => (
                    <tr key={u.employee_id}>
                      <td className="px-4 py-3 font-medium" style={{ color: "var(--foreground)" }}>{u.employee_name}</td>
                      <td className="px-4 py-3 text-xs" style={{ color: "var(--muted-fg)" }}>{u.department}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

        </div>

      </div>
    </DashboardShell>
  );
}
