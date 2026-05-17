"use client";

import { useState, useMemo, useCallback } from "react";
import { ReactFlow, Controls, Background, Node, Edge, MarkerType } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { getLayoutedElements } from "@/app/manager/dependency-graph/layout-utils";
import { OrgNode } from "./org-node";

export type OrgUser = {
  id: string;
  name: string;
  role: string;
  department: string;
  manager_id: string | null;
  reportCount: number;
};

const nodeTypes = {
  org: OrgNode,
};

export function OrgGraph({ users }: { users: OrgUser[] }) {
  const [selectedNodeData, setSelectedNodeData] = useState<OrgUser | null>(null);

  const { nodes, edges } = useMemo(() => {
    const rawNodes: Node[] = users.map((u) => {
      const hasReports = u.reportCount > 0;
      return {
        id: u.id,
        type: "org",
        position: { x: 0, y: 0 },
        data: {
          ...u,
          hasReports
        },
      };
    });

    const rawEdges: Edge[] = users
      .filter((u) => u.manager_id)
      .map((u) => ({
        id: `e-${u.manager_id}-${u.id}`,
        source: u.manager_id!,
        target: u.id,
        type: "smoothstep",
        animated: false,
        markerEnd: { type: MarkerType.ArrowClosed, color: "#94a3b8" },
        style: { stroke: "#94a3b8", strokeWidth: 2 },
      }));

    return getLayoutedElements(rawNodes, rawEdges);
  }, [users]);

  const onNodeClick = useCallback((_: any, node: Node) => {
    setSelectedNodeData(node.data as OrgUser);
  }, []);

  const managerName = selectedNodeData?.manager_id 
    ? users.find(u => u.id === selectedNodeData.manager_id)?.name 
    : "None";

  return (
    <div className="flex w-full h-[calc(100vh-200px)] border rounded-xl overflow-hidden mt-6" style={{ borderColor: "var(--card-border)", background: "var(--background)" }}>
      {/* Graph Area */}
      <div className="flex-1 relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodeClick={onNodeClick}
          fitView
          attributionPosition="bottom-left"
        >
          <Background color="#ccc" gap={16} />
          <Controls />
        </ReactFlow>
      </div>

      {/* Details Panel */}
      {selectedNodeData && (
        <div className="w-80 border-l p-6 shadow-xl z-10 flex flex-col" style={{ background: "var(--card-bg)", borderColor: "var(--card-border)" }}>
          <div className="flex justify-between items-start mb-4">
            <h3 className="font-bold text-lg leading-tight" style={{ color: "var(--foreground)" }}>{selectedNodeData.name}</h3>
            <button onClick={() => setSelectedNodeData(null)} className="text-gray-400 hover:text-gray-700">✕</button>
          </div>
          
          <div className="space-y-4 text-sm flex-1">
            <div>
              <p className="text-xs uppercase font-semibold mb-1" style={{ color: "var(--muted-fg)" }}>Role</p>
              <p className="font-medium" style={{ color: "var(--foreground)" }}>{selectedNodeData.role}</p>
            </div>
            <div>
              <p className="text-xs uppercase font-semibold mb-1" style={{ color: "var(--muted-fg)" }}>Department</p>
              <p className="font-medium" style={{ color: "var(--foreground)" }}>{selectedNodeData.department}</p>
            </div>
            <div>
              <p className="text-xs uppercase font-semibold mb-1" style={{ color: "var(--muted-fg)" }}>Manager</p>
              <p className="font-medium" style={{ color: "var(--foreground)" }}>{managerName}</p>
            </div>
            <div>
              <p className="text-xs uppercase font-semibold mb-1" style={{ color: "var(--muted-fg)" }}>Direct Reports</p>
              <p className="font-medium" style={{ color: "var(--foreground)" }}>{selectedNodeData.reportCount}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
