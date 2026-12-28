import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import timings from "./timings.json";
import { IDS, PRESETS, bboxProj, centeredProj, landPath, pathForIds, type BBox, type Proj } from "./map";

/* ===== Sistem visual "Atlas" — replika referensi Naysi (lembar kertas vintage di atas latar gelap) ===== */
const A = {
  bg: "#0F1113",
  paperHi: "#F2EBD9",
  paperLo: "#E4D9BE",
  ink: "#1B1B17",
  inkSoft: "#3A382E",
  accent: "#D8501E",
  accentDk: "#B93E12",
  kicker: "#C2491D",
  ocean1: "#BED3DB",
  ocean2: "#A9C2CC",
  oceanInk: "rgba(63,84,94,0.55)",
  land: "#EFE7D2",
  landStroke: "#99927C",
  amber: "#F6A21E",
  white: "#EFEAD9",
  greyWord: "#5A5E60",
  footGrey: "#7C8285",
};
const SERIF = "'Playfair Display', Georgia, serif";
const SANS = "'Plus Jakarta Sans', sans-serif";
const FPS = 60;
const VO_OFF = 30;
const SHEET_W = 1008;
const PLATE_W = 928;
const SHEET_H = 1240;

const JAPAN_AREA = 377930;
const UK_AREA = 242495;
const COMBINED = JAPAN_AREA + UK_AREA;
const BORNEO_AREA = 748168;

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const easeOut = (x: number) => 1 - Math.pow(1 - clamp01(x), 4);
function prog(frame: number, a: number, b: number, ease: (x: number) => number = easeOut) {
  return ease((frame - a) / Math.max(1, b - a));
}
const fmtId = (n: number) => Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

const startsFrame = (timings.startsSec as number[]).map((s) => Math.round(s * FPS) - VO_OFF);
const sceneDurFrames = (timings.sceneDurationsSec as number[]).map((s) => Math.round(s * FPS));
const voFrames = (timings.durations as number[]).map((s) => Math.round(s * FPS));
export const TOTAL_FRAMES = timings.totalFrames - VO_OFF;

/* ---------------- karaoke caption (di atas latar gelap, di bawah lembar) ---------------- */
export type CueSeg = [string, boolean?];
export type Cue = { until: number; parts: CueSeg[] };
type SegMeta = { voIdx: number; startLocal: number; dur: number; cues: Cue[] };

function Karaoke({ segs, frame }: { segs: SegMeta[]; frame: number }) {
  let seg = segs[segs.length - 1];
  for (const s of segs) {
    const end = s.startLocal + s.dur + 54;
    if (frame < end) { seg = s; break; }
  }
  const voPos = frame - seg.startLocal;
  const ratio = clamp01(voPos / seg.dur);
  let idx = seg.cues.findIndex((c) => ratio <= c.until);
  if (idx < 0) idx = seg.cues.length - 1;
  const cue = seg.cues[idx];
  const prevUntil = idx === 0 ? 0 : seg.cues[idx - 1].until;
  const cueProg = clamp01((ratio - prevUntil) / Math.max(0.001, cue.until - prevUntil));
  const words: string[] = [];
  for (const [text] of cue.parts) for (const w of text.split(" ").filter(Boolean)) words.push(w);
  const curFloat = cueProg * words.length;
  const cur = Math.min(words.length - 1, Math.floor(curFloat));
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 1386, textAlign: "center", zIndex: 40, pointerEvents: "none" }}>
      <div style={{ fontFamily: SANS, fontSize: 46, fontWeight: 700, lineHeight: 1.34, color: A.greyWord }}>
        {words.map((w, i) => (
          <span
            key={i}
            style={
              i < cur
                ? { color: A.white }
                : i === cur
                  ? { color: A.amber, fontWeight: 800, textShadow: "0 0 22px rgba(246,162,30,0.55)" }
                  : { color: A.greyWord }
            }
          >
            {w}
            {i < words.length - 1 ? " " : ""}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ---------------- lembar (sheet) ---------------- */
function HeaderBar() {
  return (
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 92, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 46px", zIndex: 50, borderBottom: "1px solid rgba(255,255,255,0.07)", background: "linear-gradient(180deg, rgba(10,11,12,0.5), rgba(10,11,12,0))" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <div style={{ width: 12, height: 12, background: A.amber }} />
        <div style={{ fontFamily: SANS, fontSize: 25, fontWeight: 600, letterSpacing: 7, color: "#D9D6CB" }}>NAYSI</div>
      </div>
      <div style={{ fontFamily: SANS, fontSize: 21, fontWeight: 600, letterSpacing: 4, color: "#83898B" }}>@NAYSI-ID · ATLAS</div>
    </div>
  );
}

function Footer({ no, label, idx }: { no: string; label: string; idx: number }) {
  return (
    <div style={{ position: "absolute", left: 46, right: 46, bottom: 26, paddingTop: 16, borderTop: "1px solid rgba(255,255,255,0.09)", display: "flex", alignItems: "flex-end", justifyContent: "space-between", zIndex: 50 }}>
      <div style={{ fontFamily: SANS, fontSize: 21, letterSpacing: 3 }}>
        <span style={{ color: "#D98E2E", fontWeight: 700 }}>{no}</span>
        <span style={{ color: A.footGrey, fontWeight: 600 }}> — {label}</span>
      </div>
      <div style={{ display: "flex", gap: 7, alignItems: "center", paddingBottom: 4 }}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} style={{ width: 24, height: 4, borderRadius: 2, background: i === idx ? "#D98E2E" : "#33373A" }} />
        ))}
      </div>
    </div>
  );
}

function Sheet({ kicker, title, subtitle, children }: { kicker: string; title: React.ReactNode; subtitle?: string; children: React.ReactNode }) {
  return (
    <div
      style={{
        position: "absolute", left: (1080 - SHEET_W) / 2, top: 118, width: SHEET_W, height: SHEET_H,
        background: `linear-gradient(180deg, ${A.paperHi} 0%, #EDE4CC 45%, ${A.paperLo} 100%)`,
        boxShadow: "0 34px 80px rgba(0,0,0,0.68), 0 8px 22px rgba(0,0,0,0.5), 0 0 0 1px rgba(239,232,214,0.06)",
        border: "1px solid #C9BC9C", overflow: "hidden",
        display: "flex", flexDirection: "column",
      }}
    >
      {/* tekstur kertas berlapis + lipatan */}
      <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(circle, rgba(120,100,60,0.09) 1px, transparent 1.3px)", backgroundSize: "13px 13px", opacity: 0.5, pointerEvents: "none" }} />
      <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(circle, rgba(120,100,60,0.12) 1.4px, transparent 2px)", backgroundSize: "47px 47px", backgroundPosition: "9px 17px", opacity: 0.32, pointerEvents: "none" }} />
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 62% 30% at 16% 6%, rgba(176,144,88,0.16), transparent 62%), radial-gradient(ellipse 55% 28% at 90% 94%, rgba(176,144,88,0.14), transparent 62%), radial-gradient(ellipse 40% 18% at 70% 30%, rgba(255,252,240,0.20), transparent 70%)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", inset: 0, boxShadow: "inset 0 0 90px rgba(110,88,48,0.16), inset 0 0 6px rgba(110,88,48,0.10)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", top: 0, bottom: 0, left: "calc(50% - 34px)", right: "calc(50% - 34px)", background: "linear-gradient(90deg, transparent, rgba(95,80,50,0.10) 38%, rgba(95,80,50,0.24) 50%, rgba(255,255,255,0.10) 60%, transparent)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: "calc(47% - 22px)", height: 44, background: "linear-gradient(180deg, transparent, rgba(95,80,50,0.08) 45%, rgba(95,80,50,0.16) 55%, rgba(255,255,255,0.07) 68%, transparent)", pointerEvents: "none" }} />
      <div style={{ position: "absolute", inset: 15, border: "1px solid rgba(27,27,23,0.15)", pointerEvents: "none" }} />
      <div style={{ position: "relative", padding: "36px 42px 0" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ fontFamily: SANS, fontSize: 22, fontWeight: 700, letterSpacing: 5, color: A.kicker }}>{kicker}</div>
          <div style={{ flex: 1, height: 2, background: "rgba(27,27,23,0.28)" }} />
          <div style={{ width: 8, height: 8, transform: "rotate(45deg)", background: A.kicker, opacity: 0.85 }} />
        </div>
        <div style={{ fontFamily: SERIF, fontWeight: 900, fontSize: 63, lineHeight: 1.07, color: "#171713", marginTop: 10, letterSpacing: -0.5 }}>{title}</div>
        {subtitle ? <div style={{ fontFamily: SERIF, fontStyle: "italic", fontWeight: 600, fontSize: 29, color: "#6E6A5C", marginTop: 8 }}>{subtitle}</div> : null}
        <div style={{ position: "relative", marginTop: 16 }}>
          <div style={{ borderTop: "3px solid #1B1B17" }} />
          <div style={{ borderTop: "1px solid #1B1B17", marginTop: 3 }} />
          <div style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%) rotate(45deg)", width: 10, height: 10, background: "#171713", boxShadow: "0 0 0 3px #EDE4CC" }} />
        </div>
      </div>
      <div style={{ position: "relative", flex: 1, display: "flex", flexDirection: "column", padding: "20px 40px 28px" }}>{children}</div>
    </div>
  );
}

const Acc = ({ children }: { children: React.ReactNode }) => <span style={{ color: A.accent }}>{children}</span>;

/* ---------------- pelat peta ---------------- */
function Grid({ w, h }: { w: number; h: number }) {
  return (
    <g>
      {Array.from({ length: 7 }).map((_, i) => {
        const x = ((i + 1) * w) / 8;
        return <line key={`v${i}`} x1={x} y1={0} x2={x} y2={h} stroke="rgba(70,90,100,0.30)" strokeWidth={1.5} />;
      })}
      {Array.from({ length: 6 }).map((_, i) => {
        const y = ((i + 1) * h) / 7;
        return <line key={`h${i}`} x1={0} y1={y} x2={w} y2={y} stroke="rgba(70,90,100,0.30)" strokeWidth={1.5} />;
      })}
      <line x1={w / 2} y1={0} x2={w / 2} y2={h} stroke="rgba(80,65,40,0.20)" strokeWidth={3} />
      <line x1={0} y1={h * 0.44} x2={w} y2={h * 0.44} stroke="rgba(80,65,40,0.16)" strokeWidth={3} />
    </g>
  );
}

function Plate({ h, children }: { h: number; children: React.ReactNode }) {
  const vTicks = Array.from({ length: 7 }).map((_, i) => ((i + 1) * PLATE_W) / 8);
  const hTicks = Array.from({ length: 6 }).map((_, i) => ((i + 1) * h) / 7);
  return (
    <div style={{ position: "relative", width: PLATE_W, height: h, background: `linear-gradient(180deg, ${A.ocean1}, ${A.ocean2})`, border: "1px solid #8FA5AD", overflow: "hidden", flexShrink: 0 }}>
      {children}
      <div style={{ position: "absolute", inset: 0, boxShadow: "inset 0 0 64px rgba(43,62,72,0.26), inset 0 0 10px rgba(43,62,72,0.16)", pointerEvents: "none", zIndex: 7 }} />
      <svg width={PLATE_W} height={h} viewBox={`0 0 ${PLATE_W} ${h}`} style={{ position: "absolute", inset: 0, pointerEvents: "none" }}>
        <rect x={7} y={7} width={PLATE_W - 14} height={h - 14} fill="none" stroke="#141414" strokeWidth={5} strokeDasharray="22 13" />
        <rect x={13} y={13} width={PLATE_W - 26} height={h - 26} fill="none" stroke="rgba(20,20,20,0.30)" strokeWidth={1.5} />
        <rect x={1.5} y={1.5} width={PLATE_W - 3} height={h - 3} fill="none" stroke="rgba(20,20,20,0.4)" strokeWidth={2} />
        {vTicks.map((x) => (
          <g key={`vt${x}`} stroke="#141414" strokeWidth={2.5} opacity={0.6}>
            <line x1={x} y1={7} x2={x} y2={20} />
            <line x1={x} y1={h - 20} x2={x} y2={h - 7} />
          </g>
        ))}
        {hTicks.map((y) => (
          <g key={`ht${y}`} stroke="#141414" strokeWidth={2.5} opacity={0.6}>
            <line x1={7} y1={y} x2={20} y2={y} />
            <line x1={PLATE_W - 20} y1={y} x2={PLATE_W - 7} y2={y} />
          </g>
        ))}
      </svg>
    </div>
  );
}

function BoxLabel({ x, y, text, frame, at, small = false }: { x: number; y: number; text: string; frame: number; at: number; small?: boolean }) {
  if (frame < at) return null;
  const p = prog(frame, at, at + 13);
  return (
    <div
      style={{
        position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) translateY(${(1 - p) * 7}px) scale(${0.97 + 0.03 * p})`, opacity: p, filter: `blur(${(1 - p) * 5}px)`, zIndex: 6,
        background: "#EFE8D6", border: "2px solid #2A2A24", color: "#1B1B17", fontFamily: SANS,
        fontSize: small ? 19 : 22, fontWeight: 700, letterSpacing: 2, padding: small ? "4px 10px" : "6px 13px", whiteSpace: "nowrap",
        boxShadow: "2px 2px 0 rgba(27,27,23,0.25)",
      }}
    >
      {text}
    </div>
  );
}

function Leader({ x1, y1, x2, y2, frame, at, w, h }: { x1: number; y1: number; x2: number; y2: number; frame: number; at: number; w: number; h: number }) {
  const p = prog(frame, at, at + 14);
  if (p <= 0) return null;
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ position: "absolute", inset: 0, zIndex: 5, pointerEvents: "none", opacity: p }}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#26261F" strokeWidth={2.5} />
      <circle cx={x1} cy={y1} r={7} fill="#1B1B17" stroke="#EFE8D6" strokeWidth={2.5} />
    </svg>
  );
}

function OceanLabel({ x, y, text, rotate = 0, small = false }: { x: number; y: number; text: string; rotate?: number; small?: boolean }) {
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%,-50%) rotate(${rotate}deg)`, fontFamily: SERIF, fontStyle: "italic", fontWeight: 600, fontSize: small ? 25 : 31, letterSpacing: small ? 5 : 7, color: A.oceanInk, whiteSpace: "nowrap", zIndex: 3 }}>
      {text}
    </div>
  );
}

function CompassRose({ size = 120 }: { size?: number }) {
  const pts = [0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
    const long = deg % 90 === 0;
    const r1 = long ? 54 : 35;
    const wh = long ? 7 : 5;
    const a = (deg * Math.PI) / 180;
    const tip: [number, number] = [Math.sin(a) * r1, -Math.cos(a) * r1];
    const base: [number, number] = [Math.sin(a) * 9, -Math.cos(a) * 9];
    const perp: [number, number] = [Math.cos(a), Math.sin(a)];
    const l: [number, number] = [base[0] - perp[0] * wh, base[1] - perp[1] * wh];
    const r: [number, number] = [base[0] + perp[0] * wh, base[1] + perp[1] * wh];
    const f = (pt: [number, number]) => `${pt[0].toFixed(1)},${pt[1].toFixed(1)}`;
    return { left: `0,0 ${f(l)} ${f(tip)}`, right: `0,0 ${f(tip)} ${f(r)}` };
  });
  return (
    <svg width={size} height={size} viewBox="-72 -72 144 144" style={{ display: "block" }}>
      <circle r={60} fill="none" stroke="#3A382E" strokeWidth={2} opacity={0.75} />
      <circle r={44} fill="none" stroke="#3A382E" strokeWidth={1.2} opacity={0.5} />
      {pts.map((pt, i) => (
        <g key={i}>
          <polygon points={pt.left} fill="#2A2A24" stroke="#2A2A24" strokeWidth={0.8} strokeLinejoin="round" />
          <polygon points={pt.right} fill="#EFE8D6" stroke="#2A2A24" strokeWidth={0.8} strokeLinejoin="round" />
        </g>
      ))}
      <circle r={8} fill="#EFE8D6" stroke="#2A2A24" strokeWidth={2} />
      <circle r={3.2} fill="#B93E12" />
      <text y={-63} textAnchor="middle" fontFamily={SERIF} fontWeight={900} fontSize={21} fill="#2A2A24">U</text>
    </svg>
  );
}

function FigCaption({ text, frame, at, pos = "br" }: { text: string; frame: number; at: number; pos?: "br" | "bl" | "tr" }) {
  const p = prog(frame, at, at + 18);
  if (p <= 0) return null;
  const style: React.CSSProperties = { position: "absolute", zIndex: 4, fontFamily: SERIF, fontStyle: "italic", fontWeight: 600, fontSize: 21, letterSpacing: 0.4, color: "rgba(63,84,94,0.85)", opacity: p, pointerEvents: "none", whiteSpace: "nowrap" };
  if (pos === "br") { style.right = 26; style.bottom = 15; }
  if (pos === "bl") { style.left = 26; style.bottom = 15; }
  if (pos === "tr") { style.right = 26; style.top = 15; }
  return <div style={style}>{text}</div>;
}

function LandLabel({ x, y, text, small = false }: { x: number; y: number; text: string; small?: boolean }) {
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: "translate(-50%,-50%)", fontFamily: SERIF, fontWeight: 600, fontSize: small ? 19 : 23, letterSpacing: small ? 4 : 6, color: "rgba(96,90,68,0.80)", whiteSpace: "nowrap", zIndex: 2, pointerEvents: "none" }}>
      {text}
    </div>
  );
}

function SerifCounter({ target, frame, start, dur = 100, size = 58, color = A.ink, suffix = "" }: { target: number; frame: number; start: number; dur?: number; size?: number; color?: string; suffix?: string }) {
  const v = target * prog(frame, start, start + dur);
  return (
    <span style={{ fontFamily: SERIF, fontWeight: 900, fontSize: size, color, fontVariantNumeric: "tabular-nums", letterSpacing: -0.5 }}>
      {fmtId(v)}
      {suffix}
    </span>
  );
}

function TagLabel({ text, frame, at }: { text: string; frame: number; at: number }) {
  const p = frame < at ? 0 : prog(frame, at, at + 13);
  return (
    <span style={{ display: "inline-block", background: "#EFE8D6", border: "2px solid #2A2A24", color: "#1B1B17", fontFamily: SANS, fontSize: 21, fontWeight: 700, letterSpacing: 2, padding: "6px 13px", boxShadow: "2px 2px 0 rgba(27,27,23,0.25)", opacity: p, filter: `blur(${(1 - p) * 5}px)`, transform: `translateY(${(1 - p) * 7}px) scale(${0.97 + 0.03 * p})` }}>
      {text}
    </span>
  );
}

function MiniVintage({ preset, w, h, fill, stroke = A.landStroke }: { preset: any; w: number; h: number; fill: string; stroke?: string }) {
  const proj = React.useMemo(() => bboxProj(preset.bbox, w, h, preset.lonScale || 1), [preset, w, h]);
  const d = React.useMemo(() => pathForIds(preset.ids, proj, preset.filter, !!preset.largest), [preset, proj]);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} style={{ display: "block" }}>
      <defs>
        <linearGradient id="miniSea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#C6D8E0" />
          <stop offset="1" stopColor="#A9C2CC" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={w} height={h} fill="url(#miniSea)" />
      <path d={d} fill={fill} stroke={stroke} strokeWidth={2} strokeLinejoin="round" />
      <rect x={4} y={4} width={w - 8} height={h - 8} fill="none" stroke="#141414" strokeWidth={3.5} strokeDasharray="16 10" />
    </svg>
  );
}

function Hatched({ widthPct, color, height = 34 }: { widthPct: number; color: string; height?: number }) {
  return (
    <div style={{ height, width: `${widthPct}%`, borderRadius: 3, border: "2px solid rgba(27,27,23,0.7)", background: `repeating-linear-gradient(45deg, ${color} 0 5px, transparent 5px 11px)`, backgroundColor: `${color}2E` }} />
  );
}

function SfxSeq({ at, src, volume = 0.45 }: { at: number; src: string; volume?: number }) {
  return (
    <Sequence from={Math.max(0, at)}>
      <Audio src={staticFile(src)} volume={volume} />
    </Sequence>
  );
}

function LembarWrap({ children, durFrames }: { children: React.ReactNode; durFrames: number }) {
  const frame = useCurrentFrame();
  const enter = prog(frame, 0, 20);
  const exitP = prog(frame, durFrames - 12, durFrames);
  const opacity = enter * (1 - exitP);
  const ty = (1 - enter) * 42 - exitP * 16;
  const sc = 0.99 + 0.01 * enter;
  return (
    <AbsoluteFill style={{ opacity, transform: `translateY(${ty}px) scale(${sc})` }}>
      {children}
      <SfxSeq at={3} src="sfx/paper.mp3" volume={0.38} />
    </AbsoluteFill>
  );
}

/* ---------------- data caption ---------------- */
const C1: Cue[] = [
  { until: 0.34, parts: [["Kalimantan lebih besar dari Jepang dan Inggris digabung?"]] },
  { until: 0.66, parts: [["Kedengarannya mustahil. Tapi tunggu — angka luasnya akan membalik tebakanmu."]] },
  { until: 1, parts: [["Kita bedah pelan-pelan, pakai peta dengan skala yang sama."]] },
];
const C2: Cue[] = [
  { until: 0.36, parts: [["Bayangkan tiga wilayah ini ditampilkan dalam ukuran sebenarnya."]] },
  { until: 0.7, parts: [["Mana yang paling luas: Jepang, Inggris Raya, atau Pulau Kalimantan?"]] },
  { until: 1, parts: [["Tulis tebakanmu di komentar sebelum jawabannya muncul."]] },
];
const C3: Cue[] = [
  { until: 0.34, parts: [["Kita mulai dari Jepang. Negara kepulauan ini punya lebih dari empat belas ribu pulau,"]] },
  { until: 0.62, parts: [["dan pulau utamanya, Honshu, memanjang dari utara ke selatan."]] },
  { until: 1, parts: [["Total luasnya tiga ratus tujuh puluh tujuh ribu sembilan ratus tiga puluh kilometer persegi."]] },
];
const C4: Cue[] = [
  { until: 0.34, parts: [["Sekarang Inggris Raya. Luasnya dua ratus empat puluh dua ribu empat ratus sembilan puluh lima kilometer persegi."]] },
  { until: 0.66, parts: [["Kedengarannya sangat besar, apalagi saat kita membayangkan London,"]] },
  { until: 1, parts: [["kastil, dan perbukitan hijau Skotlandia dalam satu negara."]] },
];
const C5: Cue[] = [
  { until: 0.42, parts: [["Kalau Jepang dan Inggris Raya kita gabungkan, luasnya menjadi enam ratus dua puluh ribu empat ratus dua puluh lima kilometer persegi."]] },
  { until: 0.72, parts: [["Angka itu sudah sangat besar."]] },
  { until: 1, parts: [["Tapi kejutan sesungguhnya belum dimulai."]] },
];
const C6: Cue[] = [
  { until: 0.34, parts: [["Sekarang masuk Kalimantan. Pulau ini satu daratan utuh, berbagi dengan Malaysia dan Brunei."]] },
  { until: 0.68, parts: [["Luasnya tujuh ratus empat puluh delapan ribu seratus enam puluh delapan kilometer persegi."]] },
  { until: 1, parts: [["Artinya, Kalimantan mengalahkan gabungan Jepang dan Inggris Raya."]] },
];
const C7: Cue[] = [
  { until: 0.34, parts: [["Lihat buktinya dalam skala yang sama."]] },
  { until: 0.72, parts: [["Garis Jepang membentang menyilang, Inggris Raya berada di tengah, lalu Kalimantan menutupinya."]] },
  { until: 1, parts: [["Perhatikan, pulau ini bukan hanya lebih luas, tetapi juga melebihi jumlah keduanya sekaligus."]] },
];
const C8: Cue[] = [
  { until: 0.32, parts: [["Kenapa selama ini Kalimantan terasa kecil? Karena pada peta dunia, ia hanya secuil di antara kepulauan Indonesia."]] },
  { until: 0.62, parts: [["Padahal, satu pulau ini ditempati tiga negara."]] },
  { until: 1, parts: [["Batas negara membaginya menjadi tiga bagian, sehingga kita jarang melihat bentuk utuhnya."]] },
];
const C9: Cue[] = [
  { until: 0.4, parts: [["Fakta bonusnya, Kalimantan adalah pulau terbesar ketiga di dunia."]] },
  { until: 0.72, parts: [["Di atasnya hanya ada Greenland dan Nugini."]] },
  { until: 1, parts: [["Pulau yang sering kita anggap halaman belakang Asia Tenggara ini, ternyata raksasa sesungguhnya."]] },
];
const C10: Cue[] = [
  { until: 0.36, parts: [["Jadi lain kali melihat peta, jangan percaya kesan pertama. Ukuran bisa menipu, terutama di peta dunia."]] },
  { until: 0.7, parts: [["Pulau apa lagi yang menurutmu ukurannya paling menipu?"]] },
  { until: 1, parts: [["Tulis di komentar, dan ikuti Naysi ID untuk fakta berikutnya."]] },
];
const ALL_CUES = [C1, C2, C3, C4, C5, C6, C7, C8, C9, C10];

/* grouping: lembar -> vo indices */
const LEMBAR_DEFS: { vo: number[]; no: string; label: string }[] = [
  { vo: [0, 1], no: "01", label: "UKURAN ASLI" },
  { vo: [2], no: "02", label: "JEPANG" },
  { vo: [3], no: "03", label: "INGGRIS RAYA" },
  { vo: [4], no: "04", label: "GABUNGAN" },
  { vo: [5, 6], no: "05", label: "UKURAN ASLI" },
  { vo: [7], no: "06", label: "PERSEPSI" },
  { vo: [8], no: "07", label: "PERINGKAT DUNIA" },
  { vo: [9], no: "08", label: "PULAUMU" },
];
function segsFor(li: number, durFrames: number): SegMeta[] {
  const def = LEMBAR_DEFS[li];
  let cursor = VO_OFF;
  return def.vo.map((vi) => {
    const s = { voIdx: vi, startLocal: cursor, dur: voFrames[vi], cues: ALL_CUES[vi] };
    cursor += voFrames[vi] + 54;
    return s;
  });
}
function lembarStartFrame(li: number) {
  return startsFrame[LEMBAR_DEFS[li].vo[0]];
}
function lembarDur(li: number) {
  const next = li === 7 ? TOTAL_FRAMES : lembarStartFrame(li + 1);
  return next - lembarStartFrame(li);
}

/* ================= L01 — hook + tebakan ================= */
function L01({ li }: { li: number }) {
  const frame = useCurrentFrame();
  const segs = segsFor(li, 0);
  const F = (si: number, f: number) => Math.round(segs[si].startLocal + f * segs[si].dur);
  const pulse = 1 + 0.022 * Math.sin(frame / 13);
  const eqOp = prog(frame, F(0, 0.14), F(0, 0.26));
  const guessOp = prog(frame, F(1, 0.02), F(1, 0.1));
  return (
    <LembarWrap durFrames={lembarDur(li)}>
      <Sheet kicker="LEMBAR 01 · UKURAN ASLI" title={<>Kalimantan <Acc>lebih besar</Acc><br />dari Jepang + Inggris</>}>
        <Plate h={920}>
          <svg width={PLATE_W} height={920} viewBox={`0 0 ${PLATE_W} 920`} style={{ position: "absolute", inset: 0 }}>
            <Grid w={PLATE_W} h={920} />
          </svg>
          <OceanLabel x={PLATE_W / 2} y={52} text="PERBANDINGAN SKALA ASLI" />
          <div style={{ position: "absolute", left: 28, top: 24, zIndex: 3, opacity: prog(frame, F(0, 0.04), F(0, 0.14)) }}>
            <CompassRose size={104} />
          </div>
          <FigCaption text="Fig. I — Tiga wilayah pada skala yang sama." frame={frame} at={F(0, 0.4)} />
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 20, padding: "0 34px" }}>
            <div style={{ textAlign: "center", opacity: prog(frame, F(0, 0.02), F(0, 0.12)), transform: `translateY(${(1 - prog(frame, F(0, 0.02), F(0, 0.12))) * 26}px)` }}>
              <MiniVintage preset={PRESETS.japan} w={230} h={310} fill={A.accent} />
              <div style={{ marginTop: 14 }}><TagLabel text="JEPANG" frame={frame} at={F(0, 0.1)} /></div>
            </div>
            <div style={{ fontFamily: SERIF, fontWeight: 900, fontSize: 72, color: A.ink, opacity: eqOp }}>+</div>
            <div style={{ textAlign: "center", opacity: prog(frame, F(0, 0.1), F(0, 0.2)), transform: `translateY(${(1 - prog(frame, F(0, 0.1), F(0, 0.2))) * 26}px)` }}>
              <MiniVintage preset={PRESETS.uk} w={200} h={310} fill="#7E97A3" />
              <div style={{ marginTop: 14 }}><TagLabel text="INGGRIS RAYA" frame={frame} at={F(0, 0.18)} /></div>
            </div>
            <div style={{ fontFamily: SERIF, fontWeight: 900, fontSize: 72, color: A.ink, opacity: eqOp }}>=</div>
            <div style={{ position: "relative", textAlign: "center", opacity: prog(frame, F(0, 0.2), F(0, 0.32)), transform: `scale(${pulse})` }}>
              <MiniVintage preset={PRESETS.borneoAll} w={380} h={430} fill={A.accent} stroke={A.accentDk} />
              <div style={{ marginTop: 14 }}><TagLabel text="KALIMANTAN" frame={frame} at={F(0, 0.26)} /></div>
            </div>
          </div>
          <div style={{ position: "absolute", top: 118, right: 150, opacity: prog(frame, F(0, 0.3), F(0, 0.38)), transform: `scale(${0.8 + 0.2 * prog(frame, F(0, 0.3), F(0, 0.38))})` }}>
            <div style={{ width: 104, height: 104, borderRadius: 999, background: A.amber, border: "4px solid #1B1B17", color: A.ink, fontFamily: SERIF, fontWeight: 900, fontSize: 68, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "4px 5px 0 rgba(27,27,23,0.35)" }}>?</div>
          </div>
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 58, display: "flex", justifyContent: "center", opacity: guessOp }}>
            <div style={{ background: A.accent, color: "#FFF6E8", fontFamily: SANS, fontWeight: 800, fontSize: 27, letterSpacing: 2, padding: "14px 30px", borderRadius: 6, border: "2px solid #7E2A08" }}>
              MANA YANG PALING LUAS? TULIS TEBAKANMU
            </div>
          </div>
        </Plate>
      </Sheet>
      <Karaoke segs={segs} frame={frame} />
      <Footer no="01" label="UKURAN ASLI" idx={0} />
      <SfxSeq at={F(0, 0.05)} src="sfx/whoosh.mp3" volume={0.4} />
      <SfxSeq at={F(0, 0.3)} src="sfx/pop.mp3" volume={0.5} />
      <SfxSeq at={F(1, 0.05)} src="sfx/slide.mp3" volume={0.4} />
    </LembarWrap>
  );
}

/* ================= L02 — Jepang ================= */
function L02({ li }: { li: number }) {
  const frame = useCurrentFrame();
  const segs = segsFor(li, 0);
  const F = (f: number) => Math.round(segs[0].startLocal + f * segs[0].dur);
  const W = PLATE_W, H = 1006;
  const bbox: BBox = [118, 152, 26, 50.5];
  const proj = React.useMemo(() => bboxProj(bbox, W, H, 0.83), []);
  const dLand = React.useMemo(() => pathForIds(["156", "410", "408"], proj), [proj]);
  const dJapan = React.useMemo(() => pathForIds([IDS.japan], proj, [127.5, 147, 29, 46.2]), [proj]);
  const honshu = proj(139.5, 37.8);
  const hokkaido = proj(142.6, 43.7);
  const kyushu = proj(131.2, 32.6);
  return (
    <LembarWrap durFrames={lembarDur(li)}>
      <Sheet kicker="LEMBAR 02 · NEGERI KEPUALAUAN" title={<><Acc>Jepang</Acc>, negeri kepulauan</>}>
        <Plate h={H}>
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
            <Grid w={W} h={H} />
            <path d={dLand} fill={A.land} stroke={A.landStroke} strokeWidth={2} strokeLinejoin="round" />
            <path d={dJapan} fill={A.accent} fillOpacity={0.3 + 0.7 * prog(frame, F(0.03), F(0.3))} stroke={A.accentDk} strokeWidth={2.5} strokeLinejoin="round" />
          </svg>
          <LandLabel x={208} y={208} text="TIONGKOK" />
          <div style={{ position: "absolute", left: 24, top: 78, zIndex: 3, opacity: prog(frame, F(0.06), F(0.16)) }}>
            <CompassRose size={96} />
          </div>
          <OceanLabel x={W - 250} y={H - 140} text="SAMUDRA PASIFIK" small />
          <FigCaption text="Fig. II — Kepulauan Jepang dan tanah tetangganya." frame={frame} at={F(0.7)} />
          <BoxLabel x={104} y={46} text="14.125 PULAU" frame={frame} at={F(0.16)} />
          <Leader x1={honshu[0]} y1={honshu[1]} x2={honshu[0] + 230} y2={honshu[1] - 80} frame={frame} at={F(0.36)} w={W} h={H} />
          <BoxLabel x={Math.min(honshu[0] + 235, W - 120)} y={honshu[1] - 84} text="HONSHU" frame={frame} at={F(0.4)} />
          <Leader x1={hokkaido[0]} y1={hokkaido[1]} x2={hokkaido[0] + 150} y2={hokkaido[1] - 110} frame={frame} at={F(0.5)} w={W} h={H} />
          <BoxLabel x={Math.min(hokkaido[0] + 152, W - 130)} y={hokkaido[1] - 114} text="HOKKAIDO" frame={frame} at={F(0.54)} />
          <Leader x1={kyushu[0]} y1={kyushu[1]} x2={kyushu[0] - 170} y2={kyushu[1] + 90} frame={frame} at={F(0.6)} w={W} h={H} />
          <BoxLabel x={kyushu[0] - 172} y={kyushu[1] + 94} text="KYUSHU" frame={frame} at={F(0.64)} />
          <div style={{ position: "absolute", left: 44, bottom: 40, opacity: prog(frame, F(0.66), F(0.74)) }}>
            <SerifCounter target={JAPAN_AREA} frame={frame} start={F(0.68)} dur={95} size={64} color={A.ink} suffix=" km²" />
            <div style={{ fontFamily: SANS, fontSize: 21, fontWeight: 700, letterSpacing: 4, color: "#5C5643", marginTop: 2 }}>TOTAL LUAS WILAYAH</div>
          </div>
        </Plate>
      </Sheet>
      <Karaoke segs={segs} frame={frame} />
      <Footer no="02" label="JEPANG" idx={1} />
      <SfxSeq at={F(0.05)} src="sfx/whoosh.mp3" volume={0.4} />
      <SfxSeq at={F(0.16)} src="sfx/pop.mp3" volume={0.45} />
      <SfxSeq at={F(0.68)} src="sfx/tick.mp3" volume={0.3} />
    </LembarWrap>
  );
}

/* ================= L03 — Inggris Raya ================= */
function L03({ li }: { li: number }) {
  const frame = useCurrentFrame();
  const segs = segsFor(li, 0);
  const F = (f: number) => Math.round(segs[0].startLocal + f * segs[0].dur);
  const W = PLATE_W, H = 1006;
  const bbox: BBox = [-14, 7, 46.5, 62.5];
  const proj = React.useMemo(() => bboxProj(bbox, W, H, 0.59), []);
  const dLand = React.useMemo(() => pathForIds(["250", "372", "528", "276", "208", "756"], proj), [proj]);
  const dUK = React.useMemo(() => pathForIds([IDS.uk], proj), [proj]);
  const london = proj(-0.12, 51.5);
  const scot = proj(-4.2, 57.9);
  return (
    <LembarWrap durFrames={lembarDur(li)}>
      <Sheet kicker="LEMBAR 03 · INGGRIS RAYA" title={<><Acc>Inggris Raya</Acc> dalam satu negara</>}>
        <Plate h={H}>
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
            <Grid w={W} h={H} />
            <path d={dLand} fill={A.land} stroke={A.landStroke} strokeWidth={2} strokeLinejoin="round" />
            <path d={dUK} fill={A.accent} fillOpacity={0.3 + 0.7 * prog(frame, F(0.03), F(0.24))} stroke={A.accentDk} strokeWidth={2.5} strokeLinejoin="round" />
          </svg>
          <LandLabel x={302} y={600} text="IRLANDIA" small />
          <LandLabel x={688} y={786} text="PRANCIS" />
          <div style={{ position: "absolute", left: 24, top: 82, zIndex: 3, opacity: prog(frame, F(0.06), F(0.16)) }}>
            <CompassRose size={96} />
          </div>
          <OceanLabel x={268} y={H - 200} text="SAMUDRA ATLANTIK" small />
          <FigCaption text="Fig. III — Inggris Raya dalam satu negara." frame={frame} at={F(0.85)} pos="bl" />
          <BoxLabel x={198} y={46} text="SATU NEGARA · EMPAT NEGERI" frame={frame} at={F(0.2)} />
          <Leader x1={london[0]} y1={london[1]} x2={london[0] + 210} y2={london[1] + 40} frame={frame} at={F(0.58)} w={W} h={H} />
          <BoxLabel x={london[0] + 216} y={london[1] + 44} text="LONDON" frame={frame} at={F(0.62)} />
          <Leader x1={scot[0]} y1={scot[1]} x2={scot[0] - 200} y2={scot[1] - 60} frame={frame} at={F(0.74)} w={W} h={H} />
          <BoxLabel x={scot[0] - 206} y={scot[1] - 64} text="SKOTLANDIA" frame={frame} at={F(0.78)} />
          <div style={{ position: "absolute", right: 44, bottom: 40, textAlign: "right", opacity: prog(frame, F(0.16), F(0.24)) }}>
            <SerifCounter target={UK_AREA} frame={frame} start={F(0.2)} dur={85} size={64} color={A.ink} suffix=" km²" />
            <div style={{ fontFamily: SANS, fontSize: 21, fontWeight: 700, letterSpacing: 4, color: "#5C5643", marginTop: 2 }}>TOTAL LUAS WILAYAH</div>
          </div>
        </Plate>
      </Sheet>
      <Karaoke segs={segs} frame={frame} />
      <Footer no="03" label="INGGRIS RAYA" idx={2} />
      <SfxSeq at={F(0.04)} src="sfx/whoosh.mp3" volume={0.4} />
      <SfxSeq at={F(0.2)} src="sfx/tick.mp3" volume={0.3} />
      <SfxSeq at={F(0.62)} src="sfx/pop.mp3" volume={0.4} />
    </LembarWrap>
  );
}

/* ================= L04 — Gabungan ================= */
function L04({ li }: { li: number }) {
  const frame = useCurrentFrame();
  const segs = segsFor(li, 0);
  const F = (f: number) => Math.round(segs[0].startLocal + f * segs[0].dur);
  const p1 = prog(frame, F(0.08), F(0.34));
  const p2 = prog(frame, F(0.28), F(0.52));
  return (
    <LembarWrap durFrames={lembarDur(li)}>
      <Sheet kicker="LEMBAR 04 · GABUNGAN" title={<>Dua negara, satu <Acc>gabungan</Acc></>}>
        <Plate h={1006}>
          <svg width={PLATE_W} height={1006} viewBox={`0 0 ${PLATE_W} 1006`} style={{ position: "absolute", inset: 0 }}>
            <Grid w={PLATE_W} h={1006} />
          </svg>
          <FigCaption text="Fig. IV — Jumlah luas kedua negara." frame={frame} at={F(0.5)} pos="tr" />
          <div style={{ position: "absolute", left: 0, right: 0, top: 54, display: "flex", justifyContent: "center", alignItems: "center", gap: 24 }}>
            <div style={{ textAlign: "center", opacity: prog(frame, F(0.02), F(0.12)) }}>
              <MiniVintage preset={PRESETS.japan} w={290} h={300} fill={A.accent} />
              <div style={{ fontFamily: SERIF, fontWeight: 900, fontSize: 34, color: "#175E63", marginTop: 10 }}>377.930 km²</div>
            </div>
            <div style={{ fontFamily: SERIF, fontWeight: 900, fontSize: 76, color: A.ink, paddingBottom: 52, opacity: prog(frame, F(0.14), F(0.22)) }}>+</div>
            <div style={{ textAlign: "center", opacity: prog(frame, F(0.18), F(0.28)) }}>
              <MiniVintage preset={PRESETS.uk} w={240} h={300} fill="#7E97A3" />
              <div style={{ fontFamily: SERIF, fontWeight: 900, fontSize: 34, color: "#3E5A78", marginTop: 10 }}>242.495 km²</div>
            </div>
          </div>
          <div style={{ position: "absolute", left: 64, right: 64, top: 505 }}>
            <svg width={800} height={44} viewBox="0 0 800 44">
              <line x1={0} y1={36} x2={800} y2={36} stroke="#2A2A24" strokeWidth={2.5} />
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <g key={i}>
                  <line x1={i * 160} y1={28} x2={i * 160} y2={40} stroke="#2A2A24" strokeWidth={2.5} />
                  <text x={i * 160} y={20} textAnchor={i === 0 ? "start" : i === 5 ? "end" : "middle"} fontFamily={SERIF} fontWeight={700} fontSize={24} fill="#2A2A24">
                    {fmtId((COMBINED / 5) * i)}
                  </text>
                </g>
              ))}
            </svg>
            <div style={{ display: "flex", marginTop: 10 }}>
              <div style={{ width: `${(JAPAN_AREA / COMBINED) * p1 * 100}%`, opacity: p1 > 0 ? 1 : 0 }}>
                <Hatched widthPct={100} color="#177E76" height={46} />
                <div style={{ fontFamily: SANS, fontSize: 20, fontWeight: 700, letterSpacing: 3, color: "#175E63", marginTop: 8 }}>JEPANG</div>
              </div>
              <div style={{ width: `${(UK_AREA / COMBINED) * p2 * 100}%`, opacity: p2 > 0 ? 1 : 0 }}>
                <Hatched widthPct={100} color="#5B7DB1" height={46} />
                <div style={{ fontFamily: SANS, fontSize: 20, fontWeight: 700, letterSpacing: 3, color: "#3E5A78", marginTop: 8 }}>INGGRIS RAYA</div>
              </div>
            </div>
          </div>
          <div style={{ position: "absolute", left: 0, right: 0, bottom: 64, textAlign: "center", opacity: prog(frame, F(0.42), F(0.52)) }}>
            <SerifCounter target={COMBINED} frame={frame} start={F(0.44)} dur={110} size={88} color={A.ink} suffix=" km²" />
            <div style={{ fontFamily: SANS, fontSize: 21, fontWeight: 700, letterSpacing: 4, color: "#5C5643", marginTop: 4 }}>LUAS GABUNGAN KEDUANYA</div>
          </div>
        </Plate>
      </Sheet>
      <Karaoke segs={segs} frame={frame} />
      <Footer no="04" label="GABUNGAN" idx={3} />
      <SfxSeq at={F(0.02)} src="sfx/slide.mp3" volume={0.4} />
      <SfxSeq at={F(0.18)} src="sfx/slide.mp3" volume={0.4} />
      <SfxSeq at={F(0.44)} src="sfx/tick.mp3" volume={0.3} />
      <SfxSeq at={F(0.76)} src="sfx/riser.mp3" volume={0.45} />
    </LembarWrap>
  );
}

/* ================= L05 — Reveal + overlay skala sama ================= */
function L05({ li }: { li: number }) {
  const frame = useCurrentFrame();
  const segs = segsFor(li, 0);
  const F = (si: number, f: number) => Math.round(segs[si].startLocal + f * segs[si].dur);
  const cross = prog(frame, F(1, -0.04), F(1, 0.06));
  const W = PLATE_W, H = 640;
  // Peta Asia Tenggara (beat A)
  const bboxA: BBox = [95, 125.5, -12, 22];
  const projA = React.useMemo(() => bboxProj(bboxA, W, H, 1), []);
  const dSEAsia = React.useMemo(() => pathForIds(["764", "704", "458", "360", "608", "116"], projA), [projA]);
  const dBorneoA = React.useMemo(() => pathForIds(PRESETS.borneoAll.ids, projA, PRESETS.borneoAll.filter, true), [projA]);
  const dIDall = React.useMemo(() => pathForIds([IDS.indonesia], projA), [projA]);
  const kalPt = projA(114.5, 1.2);
  // Overlay skala sama (beat B)
  const CX = W / 2, CY = H / 2;
  const jpP = React.useMemo(() => centeredProj(138, 38, CX, CY, 33), []);
  const ukP = React.useMemo(() => centeredProj(-3.2, 54.8, CX, CY, 33), []);
  const boP = React.useMemo(() => centeredProj(113.8, 1.4, CX, CY, 33), []);
  const dJ = React.useMemo(() => pathForIds(PRESETS.japan.ids, jpP, PRESETS.japan.filter), [jpP]);
  const dU = React.useMemo(() => pathForIds(PRESETS.uk.ids, ukP, PRESETS.uk.filter), [ukP]);
  const dB = React.useMemo(() => pathForIds(PRESETS.borneoAll.ids, boP, PRESETS.borneoAll.filter, true), [boP]);
  const pJ = prog(frame, F(1, 0.05), F(1, 0.34));
  const pU = prog(frame, F(1, 0.34), F(1, 0.52));
  const pB = prog(frame, F(1, 0.52), F(1, 0.76));
  const jpPt = jpP(142.2, 44.6);
  const ukPt = ukP(-4.4, 58.2);
  const boPt = boP(113.2, -3.2);
  const stampAt = F(0, 0.86);
  return (
    <LembarWrap durFrames={lembarDur(li)}>
      <Sheet kicker="LEMBAR 05 · UKURAN ASLI" title={<>Kalimantan di atas <Acc>keduanya</Acc></>} subtitle="Comparatio Vera Scalae">
        <Plate h={H}>
          {/* Beat A */}
          <div style={{ position: "absolute", inset: 0, opacity: 1 - cross }}>
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
              <Grid w={W} h={H} />
              <path d={dSEAsia} fill={A.land} stroke={A.landStroke} strokeWidth={2} strokeLinejoin="round" opacity={0.85} />
              <path d={dIDall} fill={A.land} stroke={A.landStroke} strokeWidth={2} strokeLinejoin="round" opacity={0.85} />
              <path d={dBorneoA} fill={A.accent} fillOpacity={0.25 + 0.75 * prog(frame, F(0, 0.14), F(0, 0.4))} stroke={A.accentDk} strokeWidth={3} strokeLinejoin="round" />
            </svg>
            <OceanLabel x={170} y={H - 90} text="SAMUDRA HINDIA" />
            <Leader x1={kalPt[0]} y1={kalPt[1]} x2={kalPt[0] + 180} y2={kalPt[1] - 120} frame={frame} at={F(0, 0.42)} w={W} h={H} />
            <BoxLabel x={kalPt[0] + 186} y={kalPt[1] - 124} text="KALIMANTAN · UKURAN ASLI" frame={frame} at={F(0, 0.46)} />
            <div style={{ position: "absolute", right: 52, bottom: 110, transform: `rotate(${-10 + (1 - prog(frame, stampAt, stampAt + 7)) * 4}deg) scale(${1.5 - 0.5 * prog(frame, stampAt, stampAt + 7)})`, opacity: prog(frame, stampAt, stampAt + 3) }}>
              <div style={{ border: `5px solid ${A.accentDk}`, color: A.accentDk, background: "rgba(239,232,214,0.92)", borderRadius: 8, padding: "10px 24px", fontFamily: SERIF, fontWeight: 900, fontSize: 42, letterSpacing: 1, boxShadow: "4px 4px 0 rgba(185,62,18,0.3)" }}>LEBIH BESAR!</div>
            </div>
          </div>
          {/* Beat B */}
          <div style={{ position: "absolute", inset: 0, opacity: cross }}>
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
              <Grid w={W} h={H} />
              <path d={dJ} fill="#2E6E8E" fillOpacity={pJ * 0.12} stroke="#2E6E8E" strokeWidth={4} strokeLinejoin="round" pathLength={100} strokeDasharray={100} strokeDashoffset={100 * (1 - pJ)} />
              <path d={dU} fill="#5B7DB1" fillOpacity={0.4 * pU} stroke="#3E5A78" strokeWidth={3} strokeLinejoin="round" />
              <path d={dB} fill={A.accent} fillOpacity={(0.15 + 0.5 * prog(frame, F(1, 0.68), F(1, 0.85))) * pB} stroke={A.accentDk} strokeWidth={5} strokeLinejoin="round" />
            </svg>
            <BoxLabel x={112} y={44} text="SKALA SAMA" frame={frame} at={F(1, 0.06)} />
            <Leader x1={jpPt[0]} y1={jpPt[1]} x2={jpPt[0] + 34} y2={jpPt[1] - 44} frame={frame} at={F(1, 0.8)} w={W} h={H} />
            <BoxLabel x={jpPt[0] + 118} y={jpPt[1] - 66} text="JEPANG · 377.930" frame={frame} at={F(1, 0.82)} small />
            <Leader x1={ukPt[0]} y1={ukPt[1]} x2={ukPt[0] - 210} y2={ukPt[1] - 30} frame={frame} at={F(1, 0.86)} w={W} h={H} />
            <BoxLabel x={ukPt[0] - 205} y={ukPt[1] - 18} text="INGGRIS · 242.495" frame={frame} at={F(1, 0.88)} small />
            <Leader x1={boPt[0]} y1={boPt[1]} x2={boPt[0] + 230} y2={boPt[1] + 56} frame={frame} at={F(1, 0.9)} w={W} h={H} />
            <BoxLabel x={boPt[0] + 236} y={boPt[1] + 60} text="KALIMANTAN · 748.168" frame={frame} at={F(1, 0.92)} small />
            <div style={{ position: "absolute", left: 34, bottom: 22, opacity: prog(frame, F(1, 0.05), F(1, 0.15)) }}>
              <svg width={330} height={48}>
                <line x1={2} y1={16} x2={298} y2={16} stroke="#1B1B17" strokeWidth={4} />
                {[2, 150, 298].map((x) => (
                  <line key={x} x1={x} y1={6} x2={x} y2={26} stroke="#1B1B17" strokeWidth={4} />
                ))}
                <text x={2} y={44} fontFamily={SERIF} fontWeight={700} fontSize={23} fill="#1B1B17">0</text>
                <text x={150} y={44} textAnchor="middle" fontFamily={SERIF} fontWeight={700} fontSize={23} fill="#1B1B17">500</text>
                <text x={298} y={44} textAnchor="end" fontFamily={SERIF} fontWeight={700} fontSize={23} fill="#1B1B17">1.000 KM</text>
              </svg>
            </div>
          </div>
          <FigCaption text="Fig. V — Comparatio vera scalae." frame={frame} at={F(1, 0.12)} />
        </Plate>
        {/* Panel perbandingan (beat A) */}
        <div style={{ position: "relative", height: 238, marginTop: 18 }}>
        <div style={{ position: "absolute", inset: 0, opacity: 1 - cross }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 26 }}>
            <SerifCounter target={BORNEO_AREA} frame={frame} start={F(0, 0.46)} dur={120} size={76} color={A.accentDk} suffix=" km²" />
            <div style={{ fontFamily: SANS, fontSize: 20, fontWeight: 700, letterSpacing: 3, color: "#5C5643" }}>LUAS PULAU KALIMANTAN</div>
          </div>
          <div style={{ position: "relative", marginTop: 26 }}>
            <div style={{ width: "100%" }}>
              <Hatched widthPct={prog(frame, F(0, 0.46), F(0, 0.46) + 120) * 100} color={A.accent} height={40} />
            </div>
            <div style={{ position: "absolute", left: `${(COMBINED / BORNEO_AREA) * 100}%`, top: -8, bottom: -8, width: 4, background: A.ink }} />
            <div style={{ position: "absolute", left: `${(COMBINED / BORNEO_AREA) * 100}%`, top: 52, transform: "translateX(-80%)", fontFamily: SERIF, fontWeight: 800, fontSize: 26, color: A.ink, whiteSpace: "nowrap" }}>
              gabungan Jepang + Inggris · 620.425 km²
            </div>
          </div>
          <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 26, color: "#6E6A5C", marginTop: 76 }}>
            satu pulau utuh — berbagi Indonesia, Malaysia & Brunei
          </div>
        </div>
        <div style={{ position: "absolute", inset: 0, opacity: cross, paddingTop: 6 }}>
          {[
            { c: "#2E6E8E", t: "Jepang · 377.930 km² — garis putus-putus" },
            { c: "#5B7DB1", t: "Inggris Raya · 242.495 km² — biru di tengah" },
            { c: A.accent, t: "Kalimantan · 748.168 km² — menutup keduanya" },
          ].map((r, i) => (
            <div key={r.t} style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 16, opacity: prog(frame, F(1, 0.14 + i * 0.24), F(1, 0.22 + i * 0.24)) }}>
              <div style={{ width: 34, height: 34, background: r.c, border: "2.5px solid #1B1B17" }} />
              <div style={{ fontFamily: SERIF, fontWeight: 800, fontSize: 33, color: A.ink }}>{r.t}</div>
            </div>
          ))}
          <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 27, color: "#6E6A5C", marginTop: 12, opacity: prog(frame, F(1, 0.78), F(1, 0.86)) }}>
            Ketiga siluet digambar dengan skala yang persis sama.
          </div>
        </div>
        </div>
      </Sheet>
      <Karaoke segs={segs} frame={frame} />
      <Footer no="05" label="UKURAN ASLI" idx={4} />
      <SfxSeq at={F(0, 0.1)} src="sfx/riser.mp3" volume={0.4} />
      <SfxSeq at={F(0, 0.46)} src="sfx/tick.mp3" volume={0.3} />
      <SfxSeq at={F(0, 0.86)} src="sfx/stamp.mp3" volume={0.65} />
      <SfxSeq at={F(1, 0.02)} src="sfx/whoosh.mp3" volume={0.45} />
      <SfxSeq at={F(1, 0.8)} src="sfx/pop.mp3" volume={0.4} />
    </LembarWrap>
  );
}

/* ================= L06 — Persepsi peta dunia ================= */
function L06({ li }: { li: number }) {
  const frame = useCurrentFrame();
  const segs = segsFor(li, 0);
  const F = (f: number) => Math.round(segs[0].startLocal + f * segs[0].dur);
  const W = PLATE_W, H = 1006;
  const cross = prog(frame, F(0.42), F(0.58));
  const worldProj = React.useMemo(() => bboxProj(PRESETS.world.bbox, W, H, 1), []);
  const dLand = React.useMemo(() => landPath(worldProj), [worldProj]);
  const dBorneoW = React.useMemo(() => pathForIds(PRESETS.borneoAll.ids, worldProj, PRESETS.borneoAll.filter, true), [worldProj]);
  const bPt = worldProj(114.5, 1.2);
  const bboxB: BBox = [95, 125.5, -12, 22];
  const projB = React.useMemo(() => bboxProj(bboxB, W, H, 1), []);
  const dSE = React.useMemo(() => pathForIds(["764", "704", "608", "116"], projB), [projB]);
  const dIDcream = React.useMemo(() => pathForIds([IDS.indonesia], projB), [projB]);
  const dID = React.useMemo(() => pathForIds([IDS.indonesia], projB, PRESETS.borneoAll.filter, true), [projB]);
  const dMY = React.useMemo(() => pathForIds([IDS.malaysia], projB, PRESETS.borneoAll.filter, true), [projB]);
  const dBN = React.useMemo(() => pathForIds([IDS.brunei], projB), [projB]);
  const ringScale = 1 + 0.18 * Math.sin(frame / 8);
  return (
    <LembarWrap durFrames={lembarDur(li)}>
      <Sheet kicker="LEMBAR 06 · PERSEPSI" title={<><Acc>Kecil</Acc> di peta dunia</>}>
        <Plate h={H}>
          <div style={{ position: "absolute", inset: 0, opacity: 1 - cross }}>
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
              <Grid w={W} h={H} />
              <path d={dLand} fill={A.land} stroke={A.landStroke} strokeWidth={2} strokeLinejoin="round" />
              <path d={dBorneoW} fill={A.accent} stroke={A.accentDk} strokeWidth={2} />
            </svg>
            <OceanLabel x={165} y={H - 310} text="SAMUDRA PASIFIK" small />
            <OceanLabel x={W - 215} y={H - 310} text="SAMUDRA HINDIA" small />
            <div style={{ position: "absolute", right: 24, top: 20, zIndex: 3 }}>
              <CompassRose size={108} />
            </div>
            <div style={{ position: "absolute", left: bPt[0] - 40, top: bPt[1] - 40, width: 80, height: 80, borderRadius: 999, border: `4px solid ${A.accentDk}`, transform: `scale(${ringScale * prog(frame, F(0.16), F(0.28))})`, opacity: prog(frame, F(0.16), F(0.28)) }} />
            <Leader x1={bPt[0]} y1={bPt[1]} x2={bPt[0] + 170} y2={bPt[1] - 110} frame={frame} at={F(0.24)} w={W} h={H} />
            <BoxLabel x={bPt[0] + 176} y={bPt[1] - 114} text="KALIMANTAN" frame={frame} at={F(0.28)} />
            <BoxLabel x={PLATE_W / 2} y={48} text="HANYA SECUIL DI PETA DUNIA" frame={frame} at={F(0.2)} small />
          </div>
          <div style={{ position: "absolute", inset: 0, opacity: cross }}>
            <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
              <Grid w={W} h={H} />
              <path d={dSE} fill={A.land} stroke={A.landStroke} strokeWidth={2} strokeLinejoin="round" />
              <path d={dIDcream} fill={A.land} stroke={A.landStroke} strokeWidth={2} strokeLinejoin="round" />
              <path d={dID} fill={A.accent} fillOpacity={cross} stroke={A.ink} strokeWidth={2.5} strokeLinejoin="round" />
              <path d={dMY} fill="#C19A4B" fillOpacity={cross} stroke={A.ink} strokeWidth={2.5} strokeLinejoin="round" />
              <path d={dBN} fill="#5B7DB1" fillOpacity={cross} stroke={A.ink} strokeWidth={2} strokeLinejoin="round" />
            </svg>
            <OceanLabel x={218} y={H - 120} text="SAMUDRA HINDIA" small />
            <BoxLabel x={270} y={H - 190} text="INDONESIA" frame={frame} at={F(0.66)} />
            <BoxLabel x={660} y={290} text="MALAYSIA" frame={frame} at={F(0.6)} />
            <BoxLabel x={545} y={415} text="BRUNEI" frame={frame} at={F(0.72)} small />
            <BoxLabel x={PLATE_W / 2} y={H - 56} text="1 PULAU · 3 NEGARA" frame={frame} at={F(0.8)} />
          </div>
          <FigCaption text="Fig. VI — Satu pulau, dua cara pandang." frame={frame} at={F(0.8)} pos="bl" />
        </Plate>
      </Sheet>
      <Karaoke segs={segs} frame={frame} />
      <Footer no="06" label="PERSEPSI" idx={5} />
      <SfxSeq at={F(0.18)} src="sfx/pop.mp3" volume={0.45} />
      <SfxSeq at={F(0.44)} src="sfx/whoosh.mp3" volume={0.45} />
      <SfxSeq at={F(0.8)} src="sfx/chime.mp3" volume={0.35} />
    </LembarWrap>
  );
}

/* ================= L07 — Peringkat dunia ================= */
const RANK = [
  { name: "Greenland", val: 2166086, color: "#7E97A3" },
  { name: "Nugini", val: 785753, color: "#B08D4C" },
  { name: "Kalimantan", val: BORNEO_AREA, color: A.accent },
  { name: "Madagaskar", val: 587041, color: "#8A8F7A" },
  { name: "Baffin", val: 507451, color: "#6E7FA0" },
];
function L07({ li }: { li: number }) {
  const frame = useCurrentFrame();
  const segs = segsFor(li, 0);
  const F = (f: number) => Math.round(segs[0].startLocal + f * segs[0].dur);
  const W = PLATE_W, H = 620;
  const worldProj = React.useMemo(() => bboxProj(PRESETS.world.bbox, W, H, 1), []);
  const dLand = React.useMemo(() => landPath(worldProj), [worldProj]);
  const dGreen = React.useMemo(() => pathForIds([IDS.greenland], worldProj), [worldProj]);
  const dNG = React.useMemo(() => pathForIds([IDS.papuaNG, IDS.indonesia], worldProj, [130.3, 150.5, -9.5, 0.5]), [worldProj]);
  const dBor = React.useMemo(() => pathForIds(PRESETS.borneoAll.ids, worldProj, PRESETS.borneoAll.filter, true), [worldProj]);
  const gPt = worldProj(-41, 72);
  const nPt = worldProj(141, -4);
  const bPt = worldProj(114.5, 1.2);
  const max = RANK[0].val;
  return (
    <LembarWrap durFrames={lembarDur(li)}>
      <Sheet kicker="LEMBAR 07 · PERINGKAT DUNIA" title={<>Pulau terbesar <Acc>ketiga</Acc></>} subtitle="Quinque Insulae Maximae Mundi">
        <Plate h={H}>
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
            <Grid w={W} h={H} />
            <path d={dLand} fill={A.land} stroke={A.landStroke} strokeWidth={2} strokeLinejoin="round" />
            <path d={dGreen} fill="#7E97A3" fillOpacity={prog(frame, F(0.28), F(0.4))} stroke="#3E5A68" strokeWidth={2} strokeLinejoin="round" />
            <path d={dNG} fill="#B08D4C" fillOpacity={prog(frame, F(0.44), F(0.56))} stroke="#6E5525" strokeWidth={2} strokeLinejoin="round" />
            <path d={dBor} fill={A.accent} fillOpacity={prog(frame, F(0.6), F(0.72))} stroke={A.accentDk} strokeWidth={2} strokeLinejoin="round" />
          </svg>
          <div style={{ position: "absolute", right: 22, top: 18, zIndex: 3, opacity: prog(frame, F(0.08), F(0.18)) }}>
            <CompassRose size={100} />
          </div>
          <Leader x1={gPt[0]} y1={gPt[1]} x2={gPt[0] - 160} y2={gPt[1] - 6} frame={frame} at={F(0.32)} w={W} h={H} />
          <BoxLabel x={gPt[0] - 166} y={gPt[1] - 10} text="GREENLAND" frame={frame} at={F(0.36)} small />
          <Leader x1={nPt[0]} y1={nPt[1]} x2={nPt[0] - 105} y2={nPt[1] - 64} frame={frame} at={F(0.48)} w={W} h={H} />
          <BoxLabel x={nPt[0] - 125} y={nPt[1] - 82} text="NUGINI" frame={frame} at={F(0.52)} small />
          <Leader x1={bPt[0]} y1={bPt[1]} x2={bPt[0] - 165} y2={bPt[1] + 105} frame={frame} at={F(0.64)} w={W} h={H} />
          <BoxLabel x={bPt[0] - 185} y={bPt[1] + 128} text="KALIMANTAN" frame={frame} at={F(0.68)} small />
          <FigCaption text="Fig. VII — Lima pulau terbesar di dunia." frame={frame} at={F(0.82)} pos="bl" />
        </Plate>
        <div style={{ position: "relative", marginTop: 22 }}>
          <div style={{ fontFamily: SANS, fontSize: 20, fontWeight: 700, letterSpacing: 4, color: "#5C5643", marginBottom: 12 }}>LIMA PULAU TERBESAR DI DUNIA · KM²</div>
          {RANK.map((r, i) => {
            const at = F(0.06 + i * 0.14);
            const pIn = prog(frame, at, at + 20);
            const pBar = prog(frame, at + 6, at + 52);
            const hot = r.name === "Kalimantan";
            return (
              <div key={r.name} style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 9, opacity: pIn, transform: `translateX(${(1 - pIn) * 60}px)` }}>
                <div style={{ fontFamily: SERIF, fontWeight: 900, fontSize: 34, color: hot ? A.accentDk : "#4A4638", width: 36, textAlign: "center" }}>{i + 1}</div>
                <div style={{ fontFamily: SERIF, fontWeight: hot ? 900 : 800, fontSize: 30, color: hot ? A.accentDk : A.ink, width: 230 }}>{r.name}</div>
                <div style={{ flex: 1 }}>
                  <Hatched widthPct={(r.val / max) * pBar * 100} color={r.color} height={26} />
                </div>
                <div style={{ fontFamily: SERIF, fontWeight: 900, fontSize: 30, color: hot ? A.accentDk : A.ink, width: 210, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>{fmtId(r.val)}</div>
              </div>
            );
          })}
        </div>
      </Sheet>
      <Karaoke segs={segs} frame={frame} />
      <Footer no="07" label="PERINGKAT DUNIA" idx={6} />
      <SfxSeq at={F(0.3)} src="sfx/pop.mp3" volume={0.4} />
      <SfxSeq at={F(0.46)} src="sfx/pop.mp3" volume={0.4} />
      <SfxSeq at={F(0.62)} src="sfx/stamp.mp3" volume={0.55} />
    </LembarWrap>
  );
}

/* ================= L08 — Penutup + formulir balasan ================= */
function L08({ li }: { li: number }) {
  const frame = useCurrentFrame();
  const segs = segsFor(li, 0);
  const F = (f: number) => Math.round(segs[0].startLocal + f * segs[0].dur);
  const W = PLATE_W, H = 620;
  const bbox: BBox = [95, 141.5, -11.5, 21];
  const proj = React.useMemo(() => bboxProj(bbox, W, H, 1), []);
  const dNeigh = React.useMemo(() => pathForIds(["764", "704", "458", "608", "116", "626", "887", "598"], proj), [proj]);
  const dID = React.useMemo(() => pathForIds([IDS.indonesia], proj), [proj]);
  const dBorneo = React.useMemo(() => pathForIds(PRESETS.borneoAll.ids, proj, PRESETS.borneoAll.filter, true), [proj]);
  const pins: { lon: number; lat: number; name: string; at: number; dx: number; dy: number }[] = [
    { lon: 109.3, lat: 0.1, name: "PONTIANAK", at: 0.3, dx: -100, dy: -42 },
    { lon: 114.4, lat: -2.4, name: "PALANGKARAYA", at: 0.42, dx: -112, dy: 56 },
    { lon: 117.1, lat: 0.5, name: "SAMARINDA", at: 0.54, dx: 100, dy: -48 },
    { lon: 116.8, lat: -1.3, name: "BALIKPAPAN", at: 0.66, dx: 104, dy: 52 },
  ];
  const caretOn = Math.floor(frame / 26) % 2 === 0;
  return (
    <LembarWrap durFrames={lembarDur(li)}>
      <Sheet kicker="LEMBAR 08 · PULAUMU" title={<>Tidak <Acc>sekecil</Acc><br />yang kamu kira</>}>
        <Plate h={H}>
          <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0 }}>
            <Grid w={W} h={H} />
            <path d={dNeigh} fill={A.land} stroke={A.landStroke} strokeWidth={2} strokeLinejoin="round" />
            <path d={dID} fill={A.accent} fillOpacity={0.35 + 0.5 * prog(frame, F(0.04), F(0.24))} stroke={A.accentDk} strokeWidth={2} strokeLinejoin="round" />
            <path d={dBorneo} fill={A.accentDk} fillOpacity={0.55 + 0.45 * prog(frame, F(0.1), F(0.3))} stroke="#7E2A08" strokeWidth={2.5} strokeLinejoin="round" />
          </svg>
          <div style={{ position: "absolute", right: 20, top: 14, zIndex: 3, opacity: prog(frame, F(0.06), F(0.16)) }}>
            <CompassRose size={84} />
          </div>
          <OceanLabel x={W - 235} y={120} text="SAMUDRA PASIFIK" small />
          <OceanLabel x={220} y={H - 70} text="SAMUDRA HINDIA" />
          <BoxLabel x={proj(114.5, 1.2)[0] - 38} y={proj(114.5, 1.2)[1] - 48} text="KALIMANTAN" frame={frame} at={F(0.2)} />
          {pins.map((p) => {
            const pt = proj(p.lon, p.lat);
            const s = spring({ frame: frame - F(p.at), fps: FPS, config: { stiffness: 300, damping: 12, mass: 0.5 } });
            if (frame < F(p.at)) return null;
            return (
              <div key={p.name}>
                <div style={{ position: "absolute", left: pt[0] - 13, top: pt[1] - 13 - (1 - s) * 26, width: 26, height: 26, borderRadius: 999, background: A.amber, border: "3.5px solid #1B1B17", zIndex: 6, opacity: Math.min(1, s * 1.6) }} />
                <BoxLabel x={pt[0] + p.dx} y={pt[1] + p.dy} text={p.name} frame={frame} at={F(p.at) + 8} small />
              </div>
            );
          })}
          <BoxLabel x={252} y={46} text="INDONESIA · UKURAN ASLI" frame={frame} at={F(0.08)} small />
          <FigCaption text="Fig. VIII — Indonesia pada skala aslinya." frame={frame} at={F(0.85)} />
        </Plate>
        {/* Formulir balasan seperti referensi */}
        <div style={{ position: "relative", marginTop: 20, border: "2.5px solid #2A2A24", outline: "1px solid rgba(27,27,23,0.5)", outlineOffset: 4, padding: "20px 28px 18px", opacity: prog(frame, F(0.5), F(0.62)) }}>
          <div style={{ fontFamily: SANS, fontSize: 20, fontWeight: 700, letterSpacing: 4, color: A.kicker }}>BALASAN</div>
          <div style={{ fontFamily: SERIF, fontWeight: 800, fontSize: 35, color: A.ink, marginTop: 8 }}>Pulau apa yang ukurannya paling menipu bagimu?</div>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 16, marginTop: 16 }}>
            <div style={{ fontFamily: SANS, fontSize: 21, fontWeight: 700, letterSpacing: 3, color: "#5C5643" }}>PULAU:</div>
            <div style={{ flex: 1, borderBottom: "2.5px dotted #8A8271", height: 34, position: "relative" }}>
              <div style={{ position: "absolute", left: 6, bottom: 4, width: 9, height: 30, background: A.accent, opacity: caretOn ? 1 : 0.25 }} />
            </div>
            <div style={{ background: A.accent, color: "#FFF6E8", fontFamily: SANS, fontWeight: 800, fontSize: 21, letterSpacing: 2, padding: "11px 22px", borderRadius: 6, transform: `scale(${frame >= F(0.72) ? 0.85 + 0.15 * spring({ frame: frame - F(0.72), fps: FPS, config: { stiffness: 260, damping: 15 } }) : 1})`, opacity: prog(frame, F(0.72), F(0.8)) }}>
              TULIS DI KOMENTAR
            </div>
          </div>
        </div>
      </Sheet>
      <Karaoke segs={segs} frame={frame} />
      <Footer no="08" label="PULAUMU" idx={7} />
      <SfxSeq at={F(0.3)} src="sfx/pop.mp3" volume={0.4} />
      <SfxSeq at={F(0.5)} src="sfx/slide.mp3" volume={0.4} />
      <SfxSeq at={F(0.74)} src="sfx/ding.mp3" volume={0.5} />
    </LembarWrap>
  );
}

const LEMBARS = [L01, L02, L03, L04, L05, L06, L07, L08];

export const Video: React.FC = () => {
  return (
    <AbsoluteFill style={{ fontFamily: SANS, background: A.bg }}>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 95% 60% at 50% 38%, #1C1F21 0%, #101214 62%, #0A0B0C 100%)" }} />
      <Audio src={staticFile("music.mp3")} loop volume={0.1} />
      <HeaderBar />
      {LEMBARS.map((Lembar, li) => {
        const segs = segsFor(li, 0);
        return (
          <Sequence key={li} from={lembarStartFrame(li)} durationInFrames={lembarDur(li)} name={`lembar-${li + 1}`}>
            <Lembar li={li} />
            {segs.map((s) => (
              <Sequence key={s.voIdx} from={s.startLocal}>
                <Audio src={staticFile(`vo-final/scene-${String(s.voIdx + 1).padStart(2, "0")}.mp3`)} volume={1} />
              </Sequence>
            ))}
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

