"use client";

export function ExportButtons() {
  const handleExport = (type: string) => {
    window.location.href = `/api/export?type=${type}`;
  };

  return (
    <div className="flex flex-wrap gap-3">
      <button 
        onClick={() => handleExport('goals')}
        className="px-4 py-2 rounded text-sm font-semibold border shadow-sm transition-colors"
        style={{ background: "var(--card-bg)", borderColor: "var(--card-border)", color: "var(--foreground)" }}
      >
        Export All Goals (CSV)
      </button>
      <button 
        onClick={() => handleExport('achievements')}
        className="px-4 py-2 rounded text-sm font-semibold border shadow-sm transition-colors"
        style={{ background: "var(--card-bg)", borderColor: "var(--card-border)", color: "var(--foreground)" }}
      >
        Export Achievements (CSV)
      </button>
      <button 
        onClick={() => handleExport('completion')}
        className="px-4 py-2 rounded text-sm font-semibold text-white shadow-sm hover:opacity-90 transition-opacity"
        style={{ background: "var(--brand-primary)" }}
      >
        Export Completion Report (CSV)
      </button>
    </div>
  );
}
