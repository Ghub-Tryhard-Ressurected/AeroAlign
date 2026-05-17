"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { ReactNode } from "react";

interface NavItem {
  label: string;
  href: string;
  icon: ReactNode;
  disabled?: boolean;
}

interface DashboardShellProps {
  role: "Employee" | "Manager" | "Admin";
  userName: string;
  navItems: NavItem[];
  children: ReactNode;
}

export function DashboardShell({
  role,
  userName,
  navItems,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();

  const roleColors: Record<string, string> = {
    Employee: "#6366f1",
    Manager: "#22c55e",
    Admin: "#f59e0b",
  };

  async function handleSignOut() {
    // Clear both role-cache cookies so proxy re-resolves on next login
    document.cookie = "aeroalign-role=; max-age=0; path=/";
    document.cookie = "aeroalign-uid=; max-age=0; path=/";
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex h-full" style={{ background: "var(--background)" }}>
      {/* Sidebar */}
      <aside
        className="w-64 flex flex-col border-r"
        style={{
          background: "var(--sidebar-bg)",
          borderColor: "var(--sidebar-border)",
        }}
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-6 py-5 border-b" style={{ borderColor: "var(--sidebar-border)" }}>
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: "var(--brand-primary)" }}
          >
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <p className="text-sm font-bold" style={{ color: "var(--foreground)" }}>AeroAlign</p>
            <p className="text-xs" style={{ color: "var(--muted-fg)" }}>Objective Engine</p>
          </div>
        </div>

        {/* Role badge */}
        <div className="px-6 py-3 border-b" style={{ borderColor: "var(--sidebar-border)" }}>
          <span
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full"
            style={{
              background: `${roleColors[role]}20`,
              color: roleColors[role],
            }}
          >
            <span className="w-1.5 h-1.5 rounded-full" style={{ background: roleColors[role] }} />
            {role}
          </span>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const active = pathname === item.href;
            if (item.disabled) {
              return (
                <div
                  key={item.href}
                  className="flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-sm font-medium cursor-not-allowed"
                  style={{ color: "var(--muted)", opacity: 0.5 }}
                >
                  <span className="flex items-center gap-3">
                    {item.icon}
                    {item.label}
                  </span>
                  <span className="text-xs px-1.5 py-0.5 rounded" style={{ background: "var(--background)", color: "var(--muted-fg)", fontSize: "10px" }}>
                    M2+
                  </span>
                </div>
              );
            }
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all",
                  active ? "text-white" : "hover:opacity-80"
                )}
                style={
                  active
                    ? { background: "var(--brand-primary)", color: "#fff" }
                    : { color: "var(--muted-fg)" }
                }
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* User section */}
        <div className="border-t px-4 py-4" style={{ borderColor: "var(--sidebar-border)" }}>
          <div className="flex items-center gap-3 mb-3">
            <div
              className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-semibold flex-shrink-0"
              style={{ background: "var(--brand-primary)" }}
            >
              {userName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <p className="text-sm font-medium truncate" style={{ color: "var(--foreground)" }}>{userName}</p>
              <p className="text-xs" style={{ color: "var(--muted-fg)" }}>{role}</p>
            </div>
          </div>
          <button
            id="signout-button"
            onClick={handleSignOut}
            className="w-full text-left text-xs px-3 py-2 rounded-lg transition-all hover:opacity-80"
            style={{ color: "var(--status-red)", background: "#450a0a20" }}
          >
            Sign out
          </button>
        </div>
      </aside>

      {/* Main content */}
      <main className="flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
