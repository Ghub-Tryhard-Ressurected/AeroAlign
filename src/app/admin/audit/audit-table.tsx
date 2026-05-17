"use client";

import { useState } from "react";

export type AuditLog = {
  id: string;
  field_changed: string;
  old_value: string | null;
  new_value: string | null;
  reason: string | null;
  changed_at: string;
  users: { full_name: string } | null;
  goals: { title: string } | null;
};

export function AuditTable({ audits }: { audits: any[] }) {
  const [searchTerm, setSearchTerm] = useState("");

  const filteredAudits = audits.filter((audit) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    const userMatch = audit.users?.full_name?.toLowerCase().includes(term);
    const goalMatch = audit.goals?.title?.toLowerCase().includes(term);
    const fieldMatch = audit.field_changed?.toLowerCase().includes(term);
    return userMatch || goalMatch || fieldMatch;
  });

  return (
    <div className="rounded-xl border overflow-hidden flex flex-col" style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
      {/* Search Bar */}
      <div className="p-4 border-b flex items-center gap-4" style={{ borderColor: "var(--card-border)", background: "var(--background)" }}>
        <input
          type="text"
          placeholder="Search by user, goal, or action..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full max-w-md px-4 py-2 rounded-lg text-sm border outline-none focus:ring-2"
          style={{ background: "var(--card-bg)", color: "var(--foreground)", borderColor: "var(--card-border)" }}
        />
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead style={{ background: "var(--background)", color: "var(--muted-fg)" }}>
            <tr>
              <th className="px-6 py-4 font-semibold uppercase tracking-wider text-xs">Timestamp</th>
              <th className="px-6 py-4 font-semibold uppercase tracking-wider text-xs">User</th>
              <th className="px-6 py-4 font-semibold uppercase tracking-wider text-xs">Action</th>
              <th className="px-6 py-4 font-semibold uppercase tracking-wider text-xs">Entity (Goal)</th>
              <th className="px-6 py-4 font-semibold uppercase tracking-wider text-xs">Change</th>
            </tr>
          </thead>
          <tbody className="divide-y" style={{ borderColor: "var(--card-border)" }}>
            {filteredAudits.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-8 text-center" style={{ color: "var(--muted-fg)" }}>
                  No audit logs found.
                </td>
              </tr>
            ) : (
              filteredAudits.map((audit) => (
                <tr key={audit.id} className="hover:opacity-80 transition-opacity" style={{ color: "var(--foreground)" }}>
                  <td className="px-6 py-4" style={{ color: "var(--muted-fg)" }}>
                    {new Date(audit.changed_at).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 font-medium">
                    {audit.users?.full_name || "Unknown"}
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold" style={{ background: "var(--muted)", color: "var(--foreground)" }}>
                      {audit.field_changed}
                    </span>
                  </td>
                  <td className="px-6 py-4 max-w-[250px] truncate" title={audit.goals?.title || "Unknown"}>
                    {audit.goals?.title || "Unknown"}
                  </td>
                  <td className="px-6 py-4 flex items-center gap-2">
                    <span className="text-xs line-through" style={{ color: "var(--status-red)" }}>{audit.old_value || "—"}</span>
                    <span style={{ color: "var(--muted-fg)" }}>→</span>
                    <span className="text-xs font-bold" style={{ color: "var(--status-green)" }}>{audit.new_value || "—"}</span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
