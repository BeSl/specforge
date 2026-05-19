"use client";

import { ReactNode } from "react";

/* ── Tone helper (same as page.tsx) ─────────────────── */

export function stageTone(status: string) {
  switch (status) {
    case "done":    return "tone-done";
    case "active":  return "tone-active";
    case "stale":   return "tone-stale";
    case "blocked": return "tone-blocked";
    default:        return "tone-default";
  }
}

/* ── Stage data shape ───────────────────────────────── */

export type StageItem = {
  id: string;
  name: string;
  status: string;
  artifactCount: number;
  staleCount: number;
  staleReason?: string;
  requiredArtifacts: string[];
  blockingIssues: string[];
  lastUpdated: string;
};

/* ── StageB_Pipeline — horizontal pipeline with arrows ─ */

function ArrowRight() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" style={{ flexShrink: 0 }}>
      <path d="M9 6l6 6-6 6" stroke="var(--hairline)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function StagePipeline({
  stages,
  onStageClick,
}: {
  stages: StageItem[];
  onStageClick?: (id: string) => void;
}) {
  const activeIdx = stages.findIndex((s) => s.status === "active" || s.status === "done");
  const completedCount = stages.filter((s) => s.status === "done").length;
  const pct = stages.length ? Math.round((completedCount / stages.length) * 100) : 0;

  return (
    <div className="card" style={{ padding: "14px 20px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
        {stages.map((stage, i) => (
          <div key={stage.id} style={{ display: "flex", alignItems: "center", flex: 1, minWidth: 0 }}>
            <div
              onClick={() => onStageClick?.(stage.id)}
              className={`card ${stageTone(stage.status)}`}
              style={{
                flex: 1,
                padding: "10px 14px",
                cursor: onStageClick ? "pointer" : undefined,
                borderWidth: stage.status === "active" ? 2 : 1,
              }}
            >
              <div style={{ fontSize: 13, fontWeight: 600 }}>{stage.name}</div>
              <div style={{ fontSize: 11, marginTop: 4, display: "flex", gap: 8 }}>
                <span>{stage.artifactCount} artifact{stage.artifactCount === 1 ? "" : "s"}</span>
                {stage.staleCount > 0 && (
                  <span style={{ color: "var(--stale)" }}>{stage.staleCount} stale</span>
                )}
              </div>
            </div>
            {i < stages.length - 1 && <ArrowRight />}
          </div>
        ))}
      </div>

      {/* Progress strip */}
      <div style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ flex: 1, height: 6, borderRadius: 3, background: "var(--hairline-2)", overflow: "hidden" }}>
          <div
            style={{
              width: `${pct}%`,
              height: "100%",
              borderRadius: 3,
              background: "var(--accent)",
              transition: "width 0.3s ease",
            }}
          />
        </div>
        <span style={{ fontSize: 11, fontWeight: 600, color: "var(--ink-3)" }}>~{pct}% complete</span>
      </div>
    </div>
  );
}

/* ── StageC_Timeline — vertical timeline ────────────── */

export function StageTimeline({
  stages,
  onStageClick,
}: {
  stages: StageItem[];
  onStageClick?: (id: string) => void;
}) {
  return (
    <div className="card" style={{ padding: "16px 20px" }}>
      {stages.map((stage, i) => {
        const isLast = i === stages.length - 1;
        return (
          <div key={stage.id} style={{ display: "flex", gap: 14 }}>
            {/* Left rail */}
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 28, flexShrink: 0 }}>
              <div
                className={stageTone(stage.status)}
                style={{
                  width: 28, height: 28, borderRadius: "50%",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  fontSize: 12, fontWeight: 700,
                  border: stage.status === "done" ? "none" : "2px solid var(--hairline)",
                  background: stage.status === "done" ? "var(--done)" :
                              stage.status === "active" ? "var(--active)" : "var(--surface)",
                  color: stage.status === "done" || stage.status === "active" ? "#fff" : "var(--ink-3)",
                }}
              >
                {stage.status === "done" ? "✓" : stage.status === "active" ? "●" : i + 1}
              </div>
              {!isLast && (
                <div style={{ width: 2, flex: 1, minHeight: 24, background: "var(--hairline)" }} />
              )}
            </div>

            {/* Stage card */}
            <div
              onClick={() => onStageClick?.(stage.id)}
              style={{
                flex: 1, marginBottom: isLast ? 0 : 4, cursor: onStageClick ? "pointer" : undefined,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{stage.name}</div>
                <span className={`sk-pill ${stageTone(stage.status)}`} style={{ fontSize: 10, borderColor: "currentColor" }}>
                  {stage.status}
                </span>
              </div>
              <div style={{ fontSize: 11, color: "var(--ink-3)", marginTop: 3, display: "flex", gap: 12 }}>
                <span>{stage.artifactCount} artifact{stage.artifactCount === 1 ? "" : "s"}</span>
                {stage.staleCount > 0 && (
                  <span style={{ color: "var(--stale)" }}>{stage.staleCount} stale{stage.staleReason ? ` · ${stage.staleReason}` : ""}</span>
                )}
                {stage.lastUpdated && (
                  <span>updated {stage.lastUpdated}</span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ── VizSwitcher — dropdown to switch stage viz type ── */

export function VizSwitcher({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="sk-input"
      style={{ fontSize: 11, padding: "3px 8px", width: "auto", minWidth: 120 }}
    >
      <option value="grid">Grid (4-column)</option>
      <option value="pipeline">Pipeline</option>
      <option value="timeline">Timeline</option>
    </select>
  );
}
