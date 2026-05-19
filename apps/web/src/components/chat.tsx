"use client";

import { ReactNode } from "react";

/* ── ChatAvatar ─────────────────────────────────────── */

export function ChatAvatar({ role }: { role: "assistant" | "user" }) {
  return (
    <div className="avatar">
      {role === "assistant" ? "SF" : "JR"}
    </div>
  );
}

/* ── ChatMessage ─────────────────────────────────────── */

export function ChatMessage({
  role,
  name,
  time,
  children,
}: {
  role: "assistant" | "user";
  name?: string;
  time?: string;
  children: ReactNode;
}) {
  return (
    <div className={`msg ${role}`}>
      <ChatAvatar role={role} />
      <div className="bubble">
        <div className="meta">
          {name || (role === "assistant" ? "SpecForge" : "You")}
          {time && <span style={{ marginLeft: 6, opacity: 0.7 }}>· {time}</span>}
        </div>
        {children}
      </div>
    </div>
  );
}

/* ── ChatArtifact ────────────────────────────────────── */

type DiffLine =
  | string
  | { type: "add" | "rem"; text: string };

export function ChatArtifact({
  path,
  kind,
  lines,
}: {
  path: string;
  kind: string;
  lines: DiffLine[];
}) {
  return (
    <div className="chat-artifact">
      <div className="h">
        <span className="path">{path}</span>
        <span className="kind">{kind}</span>
      </div>
      <div className="b">
        {lines.map((l, i) => {
          if (typeof l === "string") return <div key={i}>{l}</div>;
          return <div key={i} className={l.type}>{l.text}</div>;
        })}
      </div>
    </div>
  );
}

/* ── ChatActions ─────────────────────────────────────── */

export function ChatActions({
  items,
}: {
  items: { label: string; primary?: boolean; ghost?: boolean }[];
}) {
  return (
    <div className="chat-actions">
      {items.map((it, i) => (
        <span
          key={i}
          className={`chat-chip ${it.primary ? "primary" : it.ghost ? "ghost" : ""}`}
        >
          {it.label}
        </span>
      ))}
    </div>
  );
}

/* ── ChatCtxChip ─────────────────────────────────────── */

export function ChatCtxChip({
  label,
  tone,
}: {
  label: string;
  tone?: string;
}) {
  return (
    <span className="chat-ctx-chip">
      <span className="dot" style={{ color: tone || "var(--ink-3)" }} /> {label}
    </span>
  );
}

/* ── ChatComposer ────────────────────────────────────── */

export function ChatComposer({
  ctx,
  placeholder = "Ask, draft, or run…",
  send = "accent",
}: {
  ctx?: { label: string; tone?: string }[];
  placeholder?: string;
  send?: "accent" | "default";
}) {
  return (
    <>
      {ctx && ctx.length > 0 && (
        <div className="chat-ctx">
          <span className="label">Context</span>
          {ctx.map((c, i) => (
            <ChatCtxChip key={i} label={c.label} tone={c.tone} />
          ))}
        </div>
      )}
      <div className="chat-composer">
        <div className="chat-input" style={{ color: "var(--ink-4)" }}>
          {placeholder}
        </div>
        <button
          type="button"
          className={`chat-send ${send}`}
          disabled
          aria-label="Send message"
        >
          ↑
        </button>
      </div>
    </>
  );
}

/* ── ChatPanel (Right Rail Variant) ──────────────────── */

export function ChatPanel({
  title = "Assistant",
  subtitle = "scoped to current stage",
  status = "active",
  contextChips,
  children,
}: {
  title?: string;
  subtitle?: string;
  status?: string;
  contextChips?: { label: string; tone?: string }[];
  children: ReactNode;
}) {
  return (
    <div className="chat" style={{ height: "100%" }}>
      <div className="chat-head">
        <div>
          <div className="title">{title}</div>
          <div className="sub">{subtitle}</div>
        </div>
        <span className={`sk-pill tone-${status}`} style={{ borderColor: "currentColor" }}>
          {status}
        </span>
      </div>
      <div className="chat-body">{children}</div>
      <ChatComposer ctx={contextChips} />
    </div>
  );
}
