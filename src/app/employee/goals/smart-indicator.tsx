"use client";

import { useState } from "react";
import { checkGoalQuality, LEVEL_COLORS } from "@/lib/smart-checker";

export function SMARTIndicator() {
  // This component reads title/description via controlled state passed in from AddGoalForm.
  // It's rendered inside the form and receives values via props.
  return null; // Placeholder — see SMARTIndicatorLive below
}

/**
 * Live SMART indicator that reads title + description as the user types.
 * Rendered inside AddGoalForm, receives values as props.
 */
export function SMARTIndicatorLive({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  if (!title && !description) return null;

  const result = checkGoalQuality(title, description);
  const { bg, text, label } = LEVEL_COLORS[result.level];

  return (
    <div className="rounded-lg p-3 mt-1" style={{ background: bg }}>
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: text }}>
          SMART Score
        </span>
        <span className="text-sm font-bold" style={{ color: text }}>
          {result.score}/100 — {label}
        </span>
      </div>

      {/* Score bar */}
      <div className="h-1.5 rounded-full mb-2" style={{ background: "rgba(255,255,255,0.15)" }}>
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{ width: `${result.score}%`, background: text }}
        />
      </div>

      {/* Warnings */}
      {result.warnings.length > 0 && (
        <ul className="space-y-0.5">
          {result.warnings.map((w, i) => (
            <li key={i} className="text-xs flex items-start gap-1.5" style={{ color: text }}>
              <span className="shrink-0 mt-0.5">⚠</span>
              <span>{w}</span>
            </li>
          ))}
        </ul>
      )}

      {result.warnings.length === 0 && (
        <p className="text-xs" style={{ color: text }}>✓ Goal looks well-defined!</p>
      )}
    </div>
  );
}
