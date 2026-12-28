import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BBox, bboxProj, pathForIds } from "./map";

export const C = {
  bg: "#F3EEE2",
  ink: "#16233F",
  inkSoft: "#2A3B5F",
  red: "#D64541",
  redDark: "#B2332E",
  teal: "#177E76",
  tealLight: "#CDEAE4",
  slate: "#5B7DB1",
  slateLight: "#D5E1F2",
  amber: "#D9A441",
  amberLight: "#F5E3BC",
  paper: "#FFFDF6",
  taupe: "#DCD2BC",
  muted: "#75808F",
  yellow: "#FFC94D",
};

export const FONT = "'Plus Jakarta Sans', 'Inter', sans-serif";

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 4);
export const easeInOut = (x: number) => {
  const t = clamp01(x);
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
};

/** progress 0->1 between frames a..b */
export function prog(frame: number, a: number, b: number, ease: (x: number) => number = easeOut) {
  return ease((frame - a) / Math.max(1, b - a));
}

export function Pop({ frame, at, children, stiffness = 180, damping = 14, absolute = false }: { frame: number; at: number; children: React.ReactNode; stiffness?: number; damping?: number; absolute?: boolean }) {
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - at, fps, config: { stiffness, damping, mass: 0.7 } });
  if (frame < at) return null;
  return <div style={{ transform: `scale(${0.6 + 0.4 * s})`, opacity: Math.min(1, s * 1.4), ...(absolute ? { position: "absolute" as const, inset: 0, pointerEvents: "none" as const } : {}) }}>{children}</div>;
}

export const fmtId = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export function Counter({ target, frame, start, dur = 110, size = 84, color = C.ink, suffix = "" }: { target: number; frame: number; start: number; dur?: number; size?: number; color?: string; suffix?: string }) {
  const v = target * prog(frame, start, start + dur);
  return (
    <span style={{ fontSize: size, fontWeight: 800, color, letterSpacing: -1, fontVariantNumeric: "tabular-nums" }}>
      {fmtId(v)}
      {suffix}
    </span>
  );
}

export function Watermark() {
  return (
    <div
      style={{
        position: "absolute", top: 44, left: 44, zIndex: 90,
        display: "flex", alignItems: "center", gap: 12,
        background: "rgba(22,35,63,0.94)", borderRadius: 999, border: "2.5px solid rgba(255,255,255,0.9)",
        padding: "12px 24px 12px 18px", boxShadow: "0 6px 0 rgba(22,35,63,0.25)",
      }}
    >
      <div style={{ width: 16, height: 16, borderRadius: 999, background: C.red, border: "3px solid #fff" }} />
      <div style={{ color: "#fff", fontSize: 31, fontWeight: 800, letterSpacing: 0.2 }}>@Naysi-ID</div>
    </div>
  );
}

export function PaperBG() {
  return (
    <AbsoluteFill style={{ background: C.bg }}>
      <AbsoluteFill
        style={{
          backgroundImage: "radial-gradient(circle, rgba(22,35,63,0.10) 1.6px, transparent 1.7px)",
          backgroundSize: "36px 36px",
          opacity: 0.55,
        }}
      />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 90% 55% at 50% 0%, rgba(255,201,77,0.20), transparent 60%), radial-gradient(ellipse 80% 45% at 50% 115%, rgba(23,126,118,0.12), transparent 60%)" }} />
    </AbsoluteFill>
  );
}

export function Header({ kicker, kickerColor, children, sub }: { kicker: string; kickerColor: string; children: React.ReactNode; sub?: string }) {
  const frame = useCurrentFrame();
  const p = prog(frame, 2, 22);
  return (
    <div style={{ position: "absolute", top: 128, left: 56, right: 56, opacity: p, transform: `translateY(${(1 - p) * 26}px)` }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 16 }}>
        <div style={{ width: 44, height: 8, borderRadius: 99, background: kickerColor }} />
        <div style={{ fontSize: 27, fontWeight: 800, letterSpacing: 4, color: kickerColor }}>{kicker}</div>
      </div>
      <div style={{ fontSize: 80, fontWeight: 800, lineHeight: 1.08, color: C.ink, letterSpacing: -1.5 }}>{children}</div>
      {sub ? <div style={{ fontSize: 36, fontWeight: 600, color: C.muted, marginTop: 12 }}>{sub}</div> : null}
    </div>
  );
}

export function StageCard({ children, top = 400, height = 780, style }: { children: React.ReactNode; top?: number; height?: number; style?: React.CSSProperties }) {
  return (
    <div
      style={{
        position: "absolute", left: 48, right: 48, top, height,
        background: C.paper, border: `3px solid ${C.ink}`, borderRadius: 40,
        boxShadow: "12px 12px 0 rgba(22,35,63,0.14)",
        overflow: "hidden", ...style,
      }}
    >
      {children}
    </div>
  );
}

export function Chip({ children, color, bg, frame, at, size = 32 }: { children: React.ReactNode; color: string; bg: string; frame: number; at: number; size?: number }) {
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - at, fps, config: { stiffness: 260, damping: 17, mass: 0.6 } });
  if (frame < at) return <div style={{ opacity: 0 }} />;
  return (
    <div
      style={{
        display: "inline-flex", alignItems: "center", gap: 10,
        background: bg, color, border: `3px solid ${color}`, borderRadius: 999,
        padding: "12px 26px", fontSize: size, fontWeight: 800,
        transform: `translateY(${(1 - s) * 18}px) scale(${0.85 + 0.15 * s})`, opacity: Math.min(1, s * 1.6),
      }}
    >
      {children}
    </div>
  );
}

export function Sfx({ at, src, volume = 0.5 }: { at: number; src: string; volume?: number }) {
  return (
    <Sequence from={Math.max(0, at)}>
      <Audio src={staticFile(src)} volume={volume} />
    </Sequence>
  );
}

export type CueSeg = [string, boolean?]; // [text, accent]
export type Cue = { until: number; parts: CueSeg[] };

export function Caption({ cues, frame, voDurFrames, dark = false }: { cues: Cue[]; frame: number; voDurFrames: number; dark?: boolean }) {
  const ratio = clamp01(frame / Math.max(1, voDurFrames));
  let idx = cues.findIndex((c) => ratio <= c.until);
  if (idx < 0) idx = cues.length - 1;
  const cue = cues[idx];
  const prevUntil = idx === 0 ? 0 : cues[idx - 1].until;
  const cueProg = clamp01((ratio - prevUntil) / Math.max(0.001, cue.until - prevUntil));
  // flatten words
  const words: { w: string; accent: boolean }[] = [];
  for (const [text, accent] of cue.parts) {
    for (const w of text.split(" ").filter(Boolean)) words.push({ w, accent: !!accent });
  }
  const key = idx;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 238, display: "flex", justifyContent: "center", zIndex: 60, pointerEvents: "none" }}>
      <div
        key={`${key}-${frame > 0 ? 0 : 0}`}
        style={{
          maxWidth: 950, background: dark ? "rgba(255,253,246,0.96)" : "rgba(22,35,63,0.93)",
          border: dark ? `3px solid ${C.ink}` : "3px solid rgba(255,255,255,0.25)",
          borderRadius: 30, padding: "24px 34px", boxShadow: "0 10px 0 rgba(22,35,63,0.20)",
          textAlign: "center",
        }}
      >
        <div style={{ fontSize: 43, fontWeight: 700, lineHeight: 1.28, color: dark ? C.ink : "#fff" }}>
          {words.map((entry, i) => {
            const on = cueProg * words.length > i - 0.4;
            const local = interpolate(cueProg * words.length, [i - 0.4, i + 0.6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            return (
              <span key={i} style={{ opacity: on ? 1 : 0.28, color: entry.accent ? (dark ? C.red : C.yellow) : undefined, display: "inline-block", transform: `translateY(${(1 - local) * 8}px)` }}>
                {entry.w}
                {i < words.length - 1 ? "\u00A0" : ""}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function MiniMap({
  ids, bbox, lonScale = 1, filter, largest = false, w, h, fill, stroke = C.ink, strokeWidth = 3, fillOpacity = 1, draw = 1, style,
}: {
  ids: string[]; bbox: BBox; lonScale?: number; filter?: BBox; largest?: boolean; w: number; h: number;
  fill: string; stroke?: string; strokeWidth?: number; fillOpacity?: number; draw?: number; style?: React.CSSProperties;
}) {
  const proj = React.useMemo(() => bboxProj(bbox, w, h, lonScale), [bbox, w, h, lonScale]);
  const d = React.useMemo(() => pathForIds(ids, proj, filter, largest), [ids, proj, filter, largest]);
  const dash = 100 * (1 - clamp01(draw));
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={style}>
      <path d={d} fill={fill} fillOpacity={fillOpacity} stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" strokeDasharray={draw < 1 ? 100 : undefined} strokeDashoffset={draw < 1 ? dash : undefined} pathLength={draw < 1 ? 100 : undefined} />
    </svg>
  );
}

export function Graticule({ w, h, lonLines = 6, latLines = 5, lonLabels, latLabels }: { w: number; h: number; lonLines?: number; latLines?: number; lonLabels?: string[]; latLabels?: string[] }) {
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", inset: 0 }}>
      {Array.from({ length: lonLines - 1 }).map((_, i) => {
        const x = ((i + 1) * w) / lonLines;
        return <line key={`v${i}`} x1={x} y1={0} x2={x} y2={h} stroke="rgba(22,35,63,0.10)" strokeWidth={2} strokeDasharray="2 10" />;
      })}
      {Array.from({ length: latLines - 1 }).map((_, i) => {
        const y = ((i + 1) * h) / latLines;
        return <line key={`h${i}`} x1={0} y1={y} x2={w} y2={y} stroke="rgba(22,35,63,0.10)" strokeWidth={2} strokeDasharray="2 10" />;
      })}
      {lonLabels?.map((t, i) => (
        <text key={`l${i}`} x={((i + 0.5) * w) / lonLabels.length} y={28} textAnchor="middle" fontSize={21} fontWeight={700} fill="rgba(22,35,63,0.35)">{t}</text>
      ))}
      {latLabels?.map((t, i) => (
        <text key={`la${i}`} x={16} y={((i + 0.5) * h) / latLabels.length} fontSize={21} fontWeight={700} fill="rgba(22,35,63,0.35)">{t}</text>
      ))}
    </svg>
  );
}

export function LabelPin({ x, y, text, color, frame, at, anchor = "left" }: { x: number; y: number; text: string; color: string; frame: number; at: number; anchor?: "left" | "right" }) {
  const p = prog(frame, at, at + 16);
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: p, transform: `translate(${anchor === "right" ? "-" : ""}0%, ${(1 - p) * 10}px) scale(${0.85 + 0.15 * p})`, transformOrigin: anchor === "right" ? "right center" : "left center" }}>
      <div style={{ background: color, color: "#fff", fontSize: 29, fontWeight: 800, borderRadius: 999, padding: "9px 20px", boxShadow: "0 4px 0 rgba(22,35,63,0.25)", border: "2px solid rgba(255,255,255,0.85)", whiteSpace: "nowrap" }}>{text}</div>
    </div>
  );
}

export function Dot({ x, y, color, frame, at, r = 13 }: { x: number; y: number; color: string; frame: number; at: number; r?: number }) {
  const p = prog(frame, at, at + 10);
  return (
    <div style={{ position: "absolute", left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: 999, background: "#fff", border: `5px solid ${color}`, boxShadow: "0 2px 8px rgba(22,35,63,0.45)", opacity: p, transform: `scale(${0.4 + 0.6 * p})` }} />
  );
}
