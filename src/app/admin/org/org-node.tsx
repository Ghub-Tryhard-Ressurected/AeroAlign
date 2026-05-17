"use client";

import { Handle, Position } from "@xyflow/react";

export function OrgNode({ data }: { data: any }) {
  return (
    <div className="rounded-xl border p-4 w-[260px] shadow-sm relative overflow-hidden" style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
      {/* Top Handle for incoming edge */}
      <Handle type="target" position={Position.Top} className="w-3 h-3 border-2" style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }} />
      
      <div className="flex flex-col gap-1">
        <p className="font-bold text-base" style={{ color: "var(--foreground)" }}>{data.name}</p>
        <p className="text-sm font-medium" style={{ color: "var(--muted-fg)" }}>{data.role}</p>
      </div>
      
      <div className="mt-3 pt-3 border-t flex justify-between items-center" style={{ borderColor: "var(--card-border)" }}>
        <p className="text-xs uppercase font-bold" style={{ color: "var(--muted-fg)" }}>Direct Reports</p>
        <p className="text-sm font-bold px-2 py-0.5 rounded" style={{ background: "var(--background)", color: "var(--foreground)" }}>{data.reportCount}</p>
      </div>

      {/* Bottom Handle for outgoing edge */}
      {data.hasReports && (
        <Handle type="source" position={Position.Bottom} className="w-3 h-3 border-2" style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }} />
      )}
    </div>
  );
}
