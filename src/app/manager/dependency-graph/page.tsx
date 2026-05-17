import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DashboardShell } from "@/components/dashboard-shell";
import { fetchGraphData } from "@/app/actions/graph";
import { ClientGraph } from "./client-graph";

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

export default async function DependencyGraphPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("users")
    .select("full_name")
    .eq("id", user.id)
    .single();

  const userName = profile?.full_name ?? user.email ?? "Manager";
  const { cycle, goals } = await fetchGraphData();

  return (
    <DashboardShell role="Manager" userName={userName} navItems={navItems}>
      <div className="p-8 pb-4">
        <div className="flex justify-between items-end mb-6">
          <div>
            <h1 className="text-2xl font-bold" style={{ color: "var(--foreground)" }}>
              Goal Dependency Graph
            </h1>
            <p className="mt-1 text-sm" style={{ color: "var(--muted-fg)" }}>
              Visualize how company KPIs cascade down to employee goals.
            </p>
          </div>
          {cycle && (
            <span className="text-xs px-3 py-1 rounded-full font-semibold" style={{ background: "#6366f120", color: "#6366f1" }}>
              Active Cycle: {cycle.name}
            </span>
          )}
        </div>

        {goals.length === 0 ? (
           <div className="rounded-xl border p-12 text-center" style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
             <p className="text-3xl mb-2">🕸️</p>
             <p className="font-semibold mb-1" style={{ color: "var(--foreground)" }}>No goals to visualize</p>
             <p className="text-sm" style={{ color: "var(--muted-fg)" }}>When goals are approved in the active cycle, they will appear here.</p>
           </div>
        ) : (
          <ClientGraph 
            initialGoals={goals} 
            cycleOpen={cycle?.window_open ?? null} 
            cycleClose={cycle?.window_close ?? null} 
          />
        )}
      </div>
    </DashboardShell>
  );
}
