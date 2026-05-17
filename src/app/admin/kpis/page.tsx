import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/dashboard-shell";
import { listParentKPIs, listAllEmployees } from "@/app/actions/kpis";
import { CreateKPIForm } from "./create-kpi-form";
import { KPISyncForm } from "./kpi-sync-form";

export const dynamic = "force-dynamic";

const navItems = [
  {
    label: "Dashboard", href: "/admin",
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" /></svg>,
  },
  {
    label: "Cycle Management", href: "/admin/cycles", disabled: true,
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>,
  },
  {
    label: "Org Hierarchy", href: "/admin/org",
    icon: <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>,
  },
  {
    label: "Completion Report", href: "/admin/completion", disabled: true,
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

const UOM_LABEL: Record<string, string> = {
  Numeric: "#", Percentage: "%", Timeline: "Date", Zero: "0/1",
};

export default async function SharedKPIsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("users").select("full_name").eq("id", user.id).single();
  const userName = profile?.full_name ?? user.email ?? "Admin";

  const [kpis, employees] = await Promise.all([
    listParentKPIs(),
    listAllEmployees(),
  ]);

  return (
    <DashboardShell role="Admin" userName={userName} navItems={navItems}>
      <div className="p-8 max-w-5xl mx-auto">

        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>Shared KPIs</h1>
            <p className="text-sm mt-1" style={{ color: "var(--muted-fg)" }}>
              Push company-level KPIs to employees. Recipients can only edit their weightage.
            </p>
          </div>
          <span className="text-sm px-3 py-1 rounded-full font-semibold"
            style={{ background: "#6366f120", color: "#6366f1" }}>
            {kpis.length} KPI{kpis.length !== 1 ? "s" : ""} created
          </span>
        </div>

        {/* KPI list */}
        {kpis.length > 0 && (
          <div className="space-y-4 mb-6">
            {kpis.map((kpi: any) => (
              <div key={kpi.id} className="rounded-xl border p-5"
                style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs px-2 py-0.5 rounded font-medium"
                        style={{ background: "#6366f120", color: "#6366f1" }}>Shared KPI</span>
                      <span className="text-xs" style={{ color: "var(--muted-fg)" }}>{kpi.thrust_area}</span>
                    </div>
                    <p className="font-semibold" style={{ color: "var(--foreground)" }}>{kpi.title}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs" style={{ color: "var(--muted-fg)" }}>
                      {UOM_LABEL[kpi.uom]}
                      {kpi.direction === "HigherBetter" ? " ↑" : kpi.direction === "LowerBetter" ? " ↓" : ""}
                    </p>
                    <p className="text-xs font-semibold" style={{ color: "#22c55e" }}>
                      {kpi.linked_count} recipient{kpi.linked_count !== 1 ? "s" : ""}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 text-xs mb-3">
                  <div>
                    <p style={{ color: "var(--muted-fg)" }}>Target</p>
                    <p className="font-semibold" style={{ color: "var(--foreground)" }}>
                      {kpi.uom === "Timeline" ? kpi.target_date : kpi.target_value}
                    </p>
                  </div>
                  <div>
                    <p style={{ color: "var(--muted-fg)" }}>Current Actual</p>
                    <p className="font-semibold" style={{ color: "var(--foreground)" }}>
                      {kpi.uom === "Timeline" ? (kpi.actual_date ?? "—") : (kpi.actual_achievement ?? 0)}
                    </p>
                  </div>
                  <div>
                    <p style={{ color: "var(--muted-fg)" }}>Cycle</p>
                    <p className="font-semibold" style={{ color: "var(--foreground)" }}>
                      {kpi.sheet?.cycle?.name ?? "—"}
                    </p>
                  </div>
                </div>

                {/* Sync form */}
                <div style={{ borderTop: "1px solid var(--card-border)", paddingTop: "0.75rem" }}>
                  <p className="text-xs font-medium mb-1" style={{ color: "var(--muted-fg)" }}>
                    Update actual → syncs to all {kpi.linked_count} recipients
                  </p>
                  <KPISyncForm
                    goalId={kpi.id}
                    uom={kpi.uom}
                    currentActual={kpi.actual_achievement}
                    currentDate={kpi.actual_date}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        {kpis.length === 0 && (
          <div className="rounded-xl border p-10 text-center mb-6"
            style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
            <p className="text-3xl mb-2">📊</p>
            <p className="font-semibold mb-1" style={{ color: "var(--foreground)" }}>No shared KPIs yet</p>
            <p className="text-sm" style={{ color: "var(--muted-fg)" }}>Create a company-level KPI and push it to employees.</p>
          </div>
        )}

        <CreateKPIForm employees={employees} />
      </div>
    </DashboardShell>
  );
}
