"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { ReactFlow, Controls, Background, Node, Edge, MarkerType } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { createClient } from "@/lib/supabase/client";
import { GoalNode } from "./custom-node";
import { getLayoutedElements } from "./layout-utils";
import { computeProgressScore } from "@/lib/progress";
import { computeTrajectory, TRAJ_COLORS } from "@/lib/trajectory";
import type { GraphGoalNode } from "@/app/actions/graph";

const nodeTypes = {
  goal: GoalNode,
};

export function ClientGraph({
  initialGoals,
  cycleOpen,
  cycleClose,
}: {
  initialGoals: GraphGoalNode[];
  cycleOpen: string | null;
  cycleClose: string | null;
}) {
  const [goals, setGoals] = useState<GraphGoalNode[]>(initialGoals);
  const [selectedNodeData, setSelectedNodeData] = useState<any | null>(null);

  // Math for trajectory
  const { totalDays, daysElapsed } = useMemo(() => {
    let tDays = 90;
    let dElapsed = 0;
    if (cycleOpen && cycleClose) {
      const start = new Date(cycleOpen);
      const end = new Date(cycleClose);
      tDays = Math.max(1, Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
      dElapsed = Math.max(0, Math.round((new Date().getTime() - start.getTime()) / (1000 * 60 * 60 * 24)));
      if (dElapsed > tDays) dElapsed = tDays;
    }
    return { totalDays: tDays, daysElapsed: dElapsed };
  }, [cycleOpen, cycleClose]);

  // Realtime subscription
  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel("dependency-graph-changes")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "goals" },
        (payload: any) => {
          setGoals((prev) => {
            const index = prev.findIndex((g) => g.id === payload.new.id);
            if (index === -1) return prev; // Ignore goals not in active cycle
            const next = [...prev];
            next[index] = { ...next[index], ...payload.new };
            return next;
          });
          
          // Also update selected panel if it is the one being mutated
          if (selectedNodeData?.id === payload.new.id) {
            setSelectedNodeData((prev: any) => ({ ...prev, ...payload.new }));
          }
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [selectedNodeData?.id]);

  // Compute Nodes and Edges
  const { nodes, edges } = useMemo(() => {
    const rawNodes: Node[] = goals.map((g) => {
      const score = computeProgressScore(g);
      const traj = computeTrajectory(g, daysElapsed, totalDays);
      const tc = TRAJ_COLORS[traj.confidence];
      
      // Calculate if this node has children (makes it a Parent KPI)
      const hasChildren = goals.some((child) => child.parent_kpi_id === g.id);

      return {
        id: g.id,
        type: "goal",
        position: { x: 0, y: 0 }, // Assigned by layout utility
        data: {
          id: g.id,
          title: g.title,
          thrust_area: g.thrust_area,
          description: g.description,
          owner_name: g.owner_name,
          score: score.toFixed(1),
          bg: tc.bg,
          color: tc.text,
          icon: tc.icon,
          label: tc.label,
          is_shared_kpi: g.is_shared_kpi,
          hasChildren,
          actual_achievement: g.actual_achievement,
          actual_date: g.actual_date,
          target_value: g.target_value,
          target_date: g.target_date,
          uom: g.uom,
          weightage: g.weightage,
          trajectoryMessage: traj.message
        },
      };
    });

    const rawEdges: Edge[] = goals
      .filter((g) => g.parent_kpi_id)
      .map((g) => ({
        id: `e-${g.parent_kpi_id}-${g.id}`,
        source: g.parent_kpi_id!,
        target: g.id,
        type: "smoothstep",
        animated: true,
        markerEnd: { type: MarkerType.ArrowClosed, color: "#94a3b8" },
        style: { stroke: "#94a3b8", strokeWidth: 2 },
      }));

    return getLayoutedElements(rawNodes, rawEdges);
  }, [goals, daysElapsed, totalDays]);

  const onNodeClick = useCallback((_: any, node: Node) => {
    setSelectedNodeData(node.data);
  }, []);

  return (
    <div className="flex w-full h-[calc(100vh-140px)] border rounded-xl overflow-hidden" style={{ borderColor: "var(--card-border)", background: "var(--background)" }}>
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
            <h3 className="font-bold text-lg leading-tight" style={{ color: "var(--foreground)" }}>{selectedNodeData.title}</h3>
            <button onClick={() => setSelectedNodeData(null)} className="text-gray-400 hover:text-gray-700">✕</button>
          </div>
          
          <div className="space-y-4 text-sm flex-1">
            <div>
              <p className="text-xs uppercase font-semibold mb-1" style={{ color: "var(--muted-fg)" }}>Owner</p>
              <p className="font-medium" style={{ color: "var(--foreground)" }}>{selectedNodeData.owner_name}</p>
            </div>
            
            <div>
              <p className="text-xs uppercase font-semibold mb-1" style={{ color: "var(--muted-fg)" }}>Thrust Area</p>
              <p style={{ color: "var(--foreground)" }}>{selectedNodeData.thrust_area}</p>
            </div>

            {selectedNodeData.description && (
              <div>
                <p className="text-xs uppercase font-semibold mb-1" style={{ color: "var(--muted-fg)" }}>Description</p>
                <p style={{ color: "var(--foreground)" }}>{selectedNodeData.description}</p>
              </div>
            )}
            
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div>
                <p className="text-xs uppercase font-semibold mb-1" style={{ color: "var(--muted-fg)" }}>Target</p>
                <p className="font-bold font-mono text-base" style={{ color: "var(--foreground)" }}>
                  {selectedNodeData.uom === "Timeline" ? selectedNodeData.target_date : selectedNodeData.target_value}
                </p>
              </div>
              <div>
                <p className="text-xs uppercase font-semibold mb-1" style={{ color: "var(--muted-fg)" }}>Actual</p>
                <p className="font-bold font-mono text-base" style={{ color: "var(--foreground)" }}>
                  {selectedNodeData.uom === "Timeline" ? (selectedNodeData.actual_date ?? "—") : (selectedNodeData.actual_achievement ?? 0)}
                </p>
              </div>
            </div>

            <div className="pt-2">
              <p className="text-xs uppercase font-semibold mb-1" style={{ color: "var(--muted-fg)" }}>Trajectory</p>
              <div className="p-3 rounded-lg border" style={{ background: selectedNodeData.bg, borderColor: "transparent" }}>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-bold" style={{ color: selectedNodeData.color }}>{selectedNodeData.icon} {selectedNodeData.label}</span>
                </div>
                <p className="text-xs font-medium" style={{ color: selectedNodeData.color }}>{selectedNodeData.trajectoryMessage}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
