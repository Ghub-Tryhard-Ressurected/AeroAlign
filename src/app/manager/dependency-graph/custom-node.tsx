import { Handle, Position } from "@xyflow/react";

export function GoalNode({ data }: { data: any }) {
  const isParent = !data.is_shared_kpi && data.hasChildren;
  
  return (
    <div 
      className="p-4 rounded-xl bg-white shadow-sm w-[260px] relative transition-shadow hover:shadow-md cursor-pointer"
      style={{ border: `2px solid ${data.color}` }}
    >
      <Handle 
        type="target" 
        position={Position.Top} 
        style={{ background: data.color, width: '10px', height: '10px' }} 
      />
      
      {/* Type badge */}
      <div className="absolute -top-3 -right-2">
        {isParent ? (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm text-white" style={{ background: data.color }}>
            Parent KPI
          </span>
        ) : data.is_shared_kpi ? (
          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm" style={{ background: "#6366f120", color: "#6366f1" }}>
            🔗 Child Goal
          </span>
        ) : null}
      </div>

      <div className="mb-3">
        <p className="text-xs uppercase tracking-wider font-semibold mb-1" style={{ color: "var(--muted-fg)" }}>
          {data.owner_name}
        </p>
        <h3 className="font-bold text-sm leading-snug" style={{ color: "var(--foreground)" }}>
          {data.title}
        </h3>
      </div>
      
      <div className="flex items-center justify-between mt-auto">
        <div className="flex items-center gap-1.5 px-2 py-1 rounded text-xs font-bold" style={{ background: data.bg, color: data.color }}>
          <span>{data.icon}</span>
          <span>{data.label}</span>
        </div>
        <div className="text-sm font-black" style={{ color: data.color }}>
          {data.score}%
        </div>
      </div>

      <Handle 
        type="source" 
        position={Position.Bottom} 
        style={{ background: data.color, width: '10px', height: '10px' }} 
      />
    </div>
  );
}
