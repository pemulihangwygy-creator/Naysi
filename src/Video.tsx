import React from "react";
import { AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import timings from "./timings.json";
import { C, FONT, Caption, Chip, Counter, Dot, Graticule, Header, LabelPin, MiniMap, PaperBG, Pop, Sfx, StageCard, Watermark, clamp01, easeInOut, easeOut, fmtId, prog, type Cue } from "./components";
import { IDS, PRESETS, bboxProj, centeredProj, landPath, pathForIds } from "./map";

const FPS = 60;
const VO_OFF = 30; // 0.5s visual beat before VO in scene 1 (global shift applied to starts)
const startsFrame = (timings.startsSec as number[]).map((s) => Math.round(s * FPS) - VO_OFF);
const sceneDurFrames = (timings.sceneDurationsSec as number[]).map((s) => Math.round(s * FPS));
const voFrames = (timings.durations as number[]).map((s) => Math.round(s * FPS));
export const TOTAL_FRAMES = timings.totalFrames - VO_OFF;

const JAPAN_AREA = 377930;
const UK_AREA = 242495;
const COMBINED = JAPAN_AREA + UK_AREA;
const BORNEO_AREA = 748168;

function SceneWrap({ children, durFrames }: { children: React.ReactNode; durFrames: number }) {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 8, durFrames - 8, durFrames], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const ty = (1 - prog(frame, 0, 16)) * 26;
  return (
    <AbsoluteFill style={{ opacity, transform: `translateY(${ty}px)` }}>
      {children}
    </AbsoluteFill>
  );
}

function GhostBorneo({ left, top, size, rotate = -14, opacity = 0.1 }: { left: number; top: number; size: number; rotate?: number; opacity?: number }) {
  return (
    <div style={{ position: "absolute", left, top, width: size, height: size * 0.92, opacity, transform: `rotate(${rotate}deg)`, pointerEvents: "none" }}>
      <MiniMap {...PRESETS.borneoAll} w={size} h={size * 0.92} fill="rgba(22,35,63,0.55)" stroke={C.ink} strokeWidth={2} />
    </div>
  );
}

/* ---------------------------------- S1 HOOK ---------------------------------- */
const cues1: Cue[] = [
  { until: 0.34, parts: [["Kalimantan", true], ["lebih besar dari"], ["Jepang"], ["dan"], ["Inggris digabung?"]] },
  { until: 0.66, parts: [["Kedengarannya mustahil. Tapi tunggu —"], ["angka luasnya"], ["akan membalik tebakanmu."]] },
  { until: 1, parts: [["Kita bedah pelan-pelan, pakai"], ["peta dengan skala yang sama."]] },
];
function Scene1({ vo }: { vo: number }) {
  const frame = useCurrentFrame();
  const F = (f: number) => Math.round(VO_OFF + f * vo);
  const pulse = 1 + 0.05 * Math.sin(frame / 9);
  return (
    <SceneWrap durFrames={vo + VO_OFF + 24}>
      <Header kicker="FAKTA YANG MENIPU" kickerColor={C.red}>
        Lebih besar dari<br />gabungan <span style={{ color: C.red }}>keduanya?</span>
      </Header>
      <GhostBorneo left={-320} top={1180} size={760} rotate={-18} opacity={0.08} />
      <StageCard top={405} height={785}>
        <Graticule w={984} h={785} />
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, padding: "0 18px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6, opacity: prog(frame, F(0.02), F(0.14)) }}>
            <div style={{ textAlign: "center" }}>
              <MiniMap {...PRESETS.japan} w={225} h={270} fill={C.teal} stroke={C.ink} strokeWidth={3.5} />
              <div style={{ fontSize: 27, fontWeight: 800, color: C.teal, marginTop: 6 }}>Jepang</div>
            </div>
            <div style={{ fontSize: 64, fontWeight: 800, color: C.ink, paddingBottom: 44 }}>+</div>
            <div style={{ textAlign: "center" }}>
              <MiniMap {...PRESETS.uk} w={195} h={270} fill={C.slate} stroke={C.ink} strokeWidth={3.5} />
              <div style={{ fontSize: 27, fontWeight: 800, color: C.slate, marginTop: 6 }}>Inggris</div>
            </div>
          </div>
          <div style={{ fontSize: 68, fontWeight: 800, color: C.ink, opacity: prog(frame, F(0.2), F(0.3)) }}>=</div>
          <div style={{ position: "relative", textAlign: "center", opacity: prog(frame, F(0.14), F(0.28)), transform: `scale(${pulse})` }}>
            <MiniMap {...PRESETS.borneoAll} w={395} h={440} fill={C.red} stroke={C.ink} strokeWidth={4} />
            <div style={{ fontSize: 30, fontWeight: 800, color: C.red }}>Kalimantan</div>
            <Pop frame={frame} at={F(0.3)} absolute>
              <div style={{ position: "absolute", top: -18, right: 6, width: 96, height: 96, borderRadius: 999, background: C.yellow, border: `4px solid ${C.ink}`, color: C.ink, fontSize: 62, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 5px 0 rgba(22,35,63,0.3)" }}>?</div>
            </Pop>
          </div>
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, bottom: 26, display: "flex", justifyContent: "center", gap: 16 }}>
          <Chip color={C.ink} bg={C.paper} frame={frame} at={F(0.62)} size={30}>1 pulau</Chip>
          <Chip color={C.red} bg="#FDECEA" frame={frame} at={F(0.74)} size={30}>vs 2 negara</Chip>
          <Chip color={C.teal} bg={C.tealLight} frame={frame} at={F(0.86)} size={30}>skala sama persis</Chip>
        </div>
      </StageCard>
      <Sfx at={F(0.1)} src="sfx/slide.mp3" volume={0.4} />
      <Sfx at={F(0.3)} src="sfx/pop.mp3" volume={0.55} />
      <Sfx at={F(0.6)} src="sfx/whoosh.mp3" volume={0.35} />
      <Caption cues={cues1} frame={frame - VO_OFF} voDurFrames={vo} />
    </SceneWrap>
  );
}

/* ---------------------------------- S2 GUESS ---------------------------------- */
const cues2: Cue[] = [
  { until: 0.36, parts: [["Bayangkan tiga wilayah ini ditampilkan dalam"], ["ukuran sebenarnya."]] },
  { until: 0.7, parts: [["Mana yang paling luas:"], ["Jepang,"], ["Inggris Raya,"], ["atau"], ["Kalimantan?"]] },
  { until: 1, parts: [["Tulis tebakanmu di komentar"], ["sebelum jawabannya muncul."]] },
];
function GuessCard({ name, sub, color, at, frame, children, rotate = 0 }: { name: string; sub: string; color: string; at: number; frame: number; children: React.ReactNode; rotate?: number }) {
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - at, fps, config: { stiffness: 170, damping: 15, mass: 0.8 } });
  return (
    <div style={{ background: C.paper, border: `3px solid ${C.ink}`, borderRadius: 34, boxShadow: "10px 10px 0 rgba(22,35,63,0.13)", height: 228, display: "flex", alignItems: "center", padding: "0 34px", gap: 28, opacity: frame < at ? 0 : Math.min(1, s * 1.5), transform: `translateX(${(1 - s) * 160}px) rotate(${rotate}deg)` }}>
      {children}
      <div style={{ flex: 1 }}>
        <div style={{ fontSize: 54, fontWeight: 800, color: C.ink, lineHeight: 1.05 }}>{name}</div>
        <div style={{ fontSize: 29, fontWeight: 600, color: C.muted, marginTop: 6 }}>{sub}</div>
      </div>
      <div style={{ fontSize: 96, fontWeight: 800, color, width: 90, textAlign: "center" }}>?</div>
    </div>
  );
}
function Scene2({ vo }: { vo: number }) {
  const frame = useCurrentFrame();
  const F = (f: number) => Math.round(VO_OFF + f * vo);
  const dots = Math.floor((frame - F(0.78)) / 22) % 3;
  return (
    <SceneWrap durFrames={vo + VO_OFF + 24}>
      <Header kicker="SEBELUM DIBONGKAR" kickerColor={C.amber} sub="Tiga wilayah · satu pertanyaan">
        Mana yang<br />paling luas?
      </Header>
      <GhostBorneo left={560} top={1120} size={720} rotate={12} opacity={0.07} />
      <div style={{ position: "absolute", left: 48, right: 48, top: 435, display: "flex", flexDirection: "column", gap: 28 }}>
        <GuessCard name="Jepang" sub="Negara kepulauan Asia Timur" color={C.teal} at={F(0.08)} frame={frame} rotate={-0.7}>
          <MiniMap {...PRESETS.japan} w={210} h={168} fill={C.teal} stroke={C.ink} strokeWidth={3} />
        </GuessCard>
        <GuessCard name="Inggris Raya" sub="London · Skotlandia · Wales" color={C.slate} at={F(0.24)} frame={frame} rotate={0.6}>
          <MiniMap {...PRESETS.uk} w={150} h={168} fill={C.slate} stroke={C.ink} strokeWidth={3} />
        </GuessCard>
        <GuessCard name="Kalimantan" sub="Satu pulau, tiga negara" color={C.red} at={F(0.4)} frame={frame} rotate={-0.5}>
          <MiniMap {...PRESETS.borneoAll} w={200} h={168} fill={C.red} stroke={C.ink} strokeWidth={3} />
        </GuessCard>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1210, display: "flex", justifyContent: "center", opacity: prog(frame, F(0.66), F(0.78)) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, background: C.ink, borderRadius: 999, padding: "20px 36px", boxShadow: "0 7px 0 rgba(22,35,63,0.25)" }}>
          <svg width={46} height={46} viewBox="0 0 48 48"><path d="M8 10h32v22H20l-9 8v-8H8z" fill={C.yellow} stroke="#fff" strokeWidth="3" strokeLinejoin="round" /></svg>
          <div style={{ color: "#fff", fontSize: 36, fontWeight: 800 }}>Tulis tebakanmu di komentar{".".repeat(Math.max(0, dots))}</div>
        </div>
      </div>
      <Sfx at={F(0.08)} src="sfx/slide.mp3" volume={0.4} />
      <Sfx at={F(0.24)} src="sfx/slide.mp3" volume={0.4} />
      <Sfx at={F(0.4)} src="sfx/pop.mp3" volume={0.45} />
      <Caption cues={cues2} frame={frame - VO_OFF} voDurFrames={vo} />
    </SceneWrap>
  );
}

/* ---------------------------------- S3 JAPAN ---------------------------------- */
const cues3: Cue[] = [
  { until: 0.34, parts: [["Kita mulai dari"], ["Jepang."], ["Negara kepulauan dengan"], ["14.000+ pulau."]] },
  { until: 0.62, parts: [["Pulau utamanya,"], ["Honshu,"], ["memanjang dari utara ke selatan."]] },
  { until: 1, parts: [["Total luasnya:"], ["377.930 km²."]] },
];
function Scene3({ vo }: { vo: number }) {
  const frame = useCurrentFrame();
  const F = (f: number) => Math.round(VO_OFF + f * vo);
  const W = 880, H = 700;
  const proj = React.useMemo(() => bboxProj(PRESETS.japan.bbox, W, H, PRESETS.japan.lonScale), []);
  const honshu = proj(138.9, 37.3);
  const hokkaido = proj(142.8, 43.6);
  const draw = prog(frame, F(0.03), F(0.42));
  return (
    <SceneWrap durFrames={vo + VO_OFF + 24}>
      <Header kicker="01 · JEPANG" kickerColor={C.teal} sub="Negara kepulauan di Asia Timur">Jepang</Header>
      <StageCard top={390} height={790}>
        <Graticule w={984} h={790} lonLabels={["130°BT", "138°BT", "146°BT"]} latLabels={["45°LU", "38°LU", "31°LU"]} />
        <div style={{ position: "absolute", left: (984 - W) / 2, top: 34 }}>
          <MiniMap {...PRESETS.japan} w={W} h={H} fill={C.teal} stroke={C.ink} strokeWidth={3.5} fillOpacity={0.25 + 0.65 * prog(frame, F(0.3), F(0.5))} draw={draw} />
        </div>
        <Dot x={(984 - W) / 2 + honshu[0]} y={34 + honshu[1]} color={C.teal} frame={frame} at={F(0.4)} />
        <LabelPin x={(984 - W) / 2 + honshu[0] + 26} y={34 + honshu[1] - 26} text="Honshu — pulau utama" color={C.teal} frame={frame} at={F(0.44)} />
        <Dot x={(984 - W) / 2 + hokkaido[0]} y={34 + hokkaido[1]} color={C.teal} frame={frame} at={F(0.5)} />
        <LabelPin x={(984 - W) / 2 + hokkaido[0] - 30} y={34 + hokkaido[1] - 58} text="Hokkaido" color={C.ink} frame={frame} at={F(0.54)} anchor="right" />
        <div style={{ position: "absolute", left: 34, bottom: 24, display: "flex", gap: 14 }}>
          <Chip color={C.teal} bg={C.tealLight} frame={frame} at={F(0.16)} size={29}>14.000+ pulau</Chip>
          <Chip color={C.ink} bg={C.amberLight} frame={frame} at={F(0.4)} size={29}>Honshu ±1.300 km</Chip>
        </div>
      </StageCard>
      <div style={{ position: "absolute", left: 48, right: 48, top: 1222, textAlign: "center", opacity: prog(frame, F(0.58), F(0.66)) }}>
        <Counter target={JAPAN_AREA} frame={frame} start={F(0.62)} dur={95} size={92} color={C.teal} suffix=" km²" />
        <div style={{ fontSize: 30, fontWeight: 700, color: C.muted, letterSpacing: 3, marginTop: 2 }}>TOTAL LUAS WILAYAH</div>
      </div>
      <Sfx at={F(0.05)} src="sfx/whoosh.mp3" volume={0.4} />
      <Sfx at={F(0.16)} src="sfx/pop.mp3" volume={0.45} />
      <Sfx at={F(0.62)} src="sfx/tick.mp3" volume={0.35} />
      <Sfx at={F(0.86)} src="sfx/chime.mp3" volume={0.4} />
      <Caption cues={cues3} frame={frame - VO_OFF} voDurFrames={vo} />
    </SceneWrap>
  );
}

/* ---------------------------------- S4 UK ---------------------------------- */
const cues4: Cue[] = [
  { until: 0.34, parts: [["Sekarang"], ["Inggris Raya:"], ["242.495 km²."]] },
  { until: 0.66, parts: [["Kedengarannya sangat besar, apalagi saat kita membayangkan"], ["London,"]] },
  { until: 1, parts: [["kastil, dan perbukitan hijau"], ["Skotlandia"], ["dalam satu negara."]] },
];
function Scene4({ vo }: { vo: number }) {
  const frame = useCurrentFrame();
  const F = (f: number) => Math.round(VO_OFF + f * vo);
  const W = 560, H = 700;
  const proj = React.useMemo(() => bboxProj(PRESETS.uk.bbox, W, H, PRESETS.uk.lonScale), []);
  const london = proj(-0.12, 51.5);
  const scot = proj(-4.2, 57.6);
  const draw = prog(frame, F(0.03), F(0.34));
  return (
    <SceneWrap durFrames={vo + VO_OFF + 24}>
      <Header kicker="02 · INGGRIS RAYA" kickerColor={C.slate} sub="Satu negara · empat negeri">Inggris Raya</Header>
      <StageCard top={390} height={790}>
        <Graticule w={984} h={790} lonLabels={["8°BB", "3°BB", "2°BT"]} latLabels={["60°LU", "55°LU", "50°LU"]} />
        <div style={{ position: "absolute", left: (984 - W) / 2, top: 34 }}>
          <MiniMap {...PRESETS.uk} w={W} h={H} fill={C.slate} stroke={C.ink} strokeWidth={3.5} fillOpacity={0.25 + 0.65 * prog(frame, F(0.24), F(0.42))} draw={draw} />
        </div>
        <Dot x={(984 - W) / 2 + london[0]} y={34 + london[1]} color={C.red} frame={frame} at={F(0.6)} />
        <LabelPin x={(984 - W) / 2 + london[0] + 24} y={34 + london[1] - 24} text="London" color={C.red} frame={frame} at={F(0.64)} />
        <Dot x={(984 - W) / 2 + scot[0]} y={34 + scot[1]} color={C.teal} frame={frame} at={F(0.76)} />
        <LabelPin x={(984 - W) / 2 + scot[0] - 24} y={34 + scot[1] + 22} text="Skotlandia" color={C.teal} frame={frame} at={F(0.8)} anchor="right" />
        <div style={{ position: "absolute", left: 34, bottom: 24, display: "flex", gap: 14 }}>
          <Chip color={C.slate} bg={C.slateLight} frame={frame} at={F(0.3)} size={29}>Ibu kota: London</Chip>
          <Chip color={C.ink} bg={C.paper} frame={frame} at={F(0.5)} size={29}>Inggris · Skotlandia · Wales</Chip>
        </div>
      </StageCard>
      <div style={{ position: "absolute", left: 48, right: 48, top: 1222, textAlign: "center", opacity: prog(frame, F(0.2), F(0.28)) }}>
        <Counter target={UK_AREA} frame={frame} start={F(0.24)} dur={85} size={92} color={C.slate} suffix=" km²" />
        <div style={{ fontSize: 30, fontWeight: 700, color: C.muted, letterSpacing: 3, marginTop: 2 }}>TOTAL LUAS WILAYAH</div>
      </div>
      <Sfx at={F(0.05)} src="sfx/whoosh.mp3" volume={0.4} />
      <Sfx at={F(0.24)} src="sfx/tick.mp3" volume={0.35} />
      <Sfx at={F(0.6)} src="sfx/pop.mp3" volume={0.4} />
      <Caption cues={cues4} frame={frame - VO_OFF} voDurFrames={vo} />
    </SceneWrap>
  );
}

/* ---------------------------------- S5 COMBINED ---------------------------------- */
const cues5: Cue[] = [
  { until: 0.42, parts: [["Jepang + Inggris Raya digabung:"], ["620.425 km²."]] },
  { until: 0.72, parts: [["Angka itu sudah"], ["sangat besar."]] },
  { until: 1, parts: [["Tapi"], ["kejutan sesungguhnya belum dimulai."]] },
];
function Scene5({ vo }: { vo: number }) {
  const frame = useCurrentFrame();
  const F = (f: number) => Math.round(VO_OFF + f * vo);
  const barW = 860;
  const tealW = (barW * JAPAN_AREA) / COMBINED;
  const slateW = barW - tealW;
  const p1 = prog(frame, F(0.1), F(0.34));
  const p2 = prog(frame, F(0.3), F(0.52));
  return (
    <SceneWrap durFrames={vo + VO_OFF + 24}>
      <Header kicker="DIGABUNGKAN" kickerColor={C.ink} sub="Dua negara pulau, satu jumlah raksasa">
        Jepang + Inggris<br />Raya = ?
      </Header>
      <StageCard top={410} height={600}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 36, display: "flex", justifyContent: "center", alignItems: "center", gap: 22 }}>
          <div style={{ textAlign: "center", opacity: prog(frame, F(0.02), F(0.12)), transform: `translateY(${(1 - prog(frame, F(0.02), F(0.12))) * 30}px)` }}>
            <MiniMap {...PRESETS.japan} w={300} h={255} fill={C.teal} stroke={C.ink} strokeWidth={3} />
            <div style={{ fontSize: 30, fontWeight: 800, color: C.teal }}>Jepang</div>
          </div>
          <Pop frame={frame} at={F(0.14)}>
            <div style={{ fontSize: 76, fontWeight: 800, color: C.ink, width: 70, textAlign: "center" }}>+</div>
          </Pop>
          <div style={{ textAlign: "center", opacity: prog(frame, F(0.18), F(0.28)), transform: `translateY(${(1 - prog(frame, F(0.18), F(0.28))) * 30}px)` }}>
            <MiniMap {...PRESETS.uk} w={210} h={255} fill={C.slate} stroke={C.ink} strokeWidth={3} />
            <div style={{ fontSize: 30, fontWeight: 800, color: C.slate }}>Inggris Raya</div>
          </div>
        </div>
        <div style={{ position: "absolute", left: 62, right: 62, top: 400 }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: 29, fontWeight: 800, marginBottom: 12 }}>
            <span style={{ color: C.teal, opacity: p1 }}>377.930 km²</span>
            <span style={{ color: C.slate, opacity: p2 }}>+ 242.495 km²</span>
          </div>
          <div style={{ position: "relative", height: 64, borderRadius: 20, border: `3px solid ${C.ink}`, background: "#EDE7D8", overflow: "hidden" }}>
            <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: tealW * p1, background: C.teal }} />
            <div style={{ position: "absolute", left: tealW * p1, top: 0, bottom: 0, width: Math.max(0, slateW * p2 - (tealW * (1 - p1))), background: C.slate }} />
          </div>
        </div>
      </StageCard>
      <div style={{ position: "absolute", left: 48, right: 48, top: 1050, textAlign: "center" }}>
        <div style={{ opacity: prog(frame, F(0.34), F(0.44)) }}>
          <Counter target={COMBINED} frame={frame} start={F(0.36)} dur={105} size={98} color={C.ink} suffix=" km²" />
        </div>
        <Pop frame={frame} at={F(0.78)}>
          <div style={{ display: "inline-block", marginTop: 14, background: C.yellow, border: `3px solid ${C.ink}`, borderRadius: 999, padding: "12px 30px", fontSize: 32, fontWeight: 800, color: C.ink, boxShadow: "0 5px 0 rgba(22,35,63,0.25)" }}>
            Tapi… kejutan sesungguhnya belum dimulai
          </div>
        </Pop>
      </div>
      <Sfx at={F(0.02)} src="sfx/slide.mp3" volume={0.4} />
      <Sfx at={F(0.18)} src="sfx/slide.mp3" volume={0.4} />
      <Sfx at={F(0.36)} src="sfx/tick.mp3" volume={0.3} />
      <Sfx at={F(0.72)} src="sfx/riser.mp3" volume={0.45} />
      <Caption cues={cues5} frame={frame - VO_OFF} voDurFrames={vo} />
    </SceneWrap>
  );
}

/* ---------------------------------- S6 BORNEO REVEAL ---------------------------------- */
const cues6: Cue[] = [
  { until: 0.34, parts: [["Sekarang masuk"], ["Kalimantan."], ["Satu daratan utuh, berbagi dengan Malaysia & Brunei."]] },
  { until: 0.68, parts: [["Luasnya"], ["748.168 km²."]] },
  { until: 1, parts: [["Kalimantan mengalahkan"], ["gabungan Jepang + Inggris!"]] },
];
function Scene6({ vo }: { vo: number }) {
  const frame = useCurrentFrame();
  const F = (f: number) => Math.round(VO_OFF + f * vo);
  const wipe = prog(frame, F(0.16), F(0.46));
  const shake = frame > F(0.84) && frame < F(0.84) + 10 ? Math.sin((frame - F(0.84)) * 2.2) * 5 * (1 - (frame - F(0.84)) / 10) : 0;
  return (
    <SceneWrap durFrames={vo + VO_OFF + 24}>
      <Header kicker="03 · KALIMANTAN" kickerColor={C.red} sub="Satu pulau utuh · tiga negara">Satu pulau<br />raksasa</Header>
      <StageCard top={410} height={740} style={{ transform: `translateY(${shake}px)` }}>
        <Graticule w={984} h={740} lonLabels={["110°BT", "115°BT", "119°BT"]} latLabels={["7°LU", "2°LU", "3°LS"]} />
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
          <div style={{ position: "relative", width: 920, height: 660 }}>
            <div style={{ position: "absolute", inset: 0 }}>
              <MiniMap {...PRESETS.borneoAll} w={920} h={660} fill="#E7DFCB" stroke={C.ink} strokeWidth={3} />
            </div>
            <div style={{ position: "absolute", inset: 0, clipPath: `inset(0 ${(1 - wipe) * 100}% 0 0)` }}>
              <MiniMap {...PRESETS.borneoAll} w={920} h={660} fill={C.red} stroke={C.ink} strokeWidth={3.5} />
            </div>
          </div>
        </div>
        <Dot x={664} y={190} color={C.amber} frame={frame} at={F(0.3)} r={11} />
        <LabelPin x={688} y={140} text="Malaysia" color={C.amber} frame={frame} at={F(0.32)} />
        <Dot x={542} y={219} color={C.slate} frame={frame} at={F(0.36)} r={10} />
        <LabelPin x={338} y={196} text="Brunei" color={C.slate} frame={frame} at={F(0.38)} />
        <Dot x={479} y={583} color={C.red} frame={frame} at={F(0.42)} r={11} />
        <LabelPin x={215} y={602} text="Indonesia — Kalimantan" color={C.red} frame={frame} at={F(0.44)} />
        <Pop frame={frame} at={F(0.84)} absolute>
          <div style={{ position: "absolute", right: 64, bottom: 168, transform: "rotate(-11deg)", border: `6px solid ${C.red}`, color: C.red, background: "rgba(255,253,246,0.92)", borderRadius: 18, padding: "14px 28px", fontSize: 46, fontWeight: 800, letterSpacing: 1, boxShadow: "0 6px 0 rgba(178,51,46,0.3)" }}>
            LEBIH BESAR!
          </div>
        </Pop>
      </StageCard>
      <div style={{ position: "absolute", left: 48, right: 48, top: 1190, textAlign: "center", opacity: prog(frame, F(0.5), F(0.58)) }}>
        <Counter target={BORNEO_AREA} frame={frame} start={F(0.46)} dur={120} size={96} color={C.red} suffix=" km²" />
        <div style={{ position: "relative", width: 860, height: 30, margin: "14px auto 0", borderRadius: 99, border: `3px solid ${C.ink}`, background: "#EDE7D8", overflow: "visible" }}>
          <div style={{ height: "100%", width: `${prog(frame, F(0.46), F(0.46) + 120) * 100}%`, background: C.red, borderRadius: 99 }} />
          <div style={{ position: "absolute", left: `${(COMBINED / BORNEO_AREA) * 100}%`, top: -12, bottom: -12, width: 5, background: C.ink, borderRadius: 9 }} />
          <div style={{ position: "absolute", left: `${(COMBINED / BORNEO_AREA) * 100}%`, top: 38, transform: "translateX(-50%)", fontSize: 25, fontWeight: 800, color: C.ink, whiteSpace: "nowrap" }}>▲ gabungan Jepang+Inggris · 620.425</div>
        </div>
      </div>
      <Sfx at={F(0.08)} src="sfx/riser.mp3" volume={0.4} />
      <Sfx at={F(0.16)} src="sfx/whoosh.mp3" volume={0.4} />
      <Sfx at={F(0.46)} src="sfx/tick.mp3" volume={0.35} />
      <Sfx at={F(0.84)} src="sfx/stamp.mp3" volume={0.7} />
      <Caption cues={cues6} frame={frame - VO_OFF} voDurFrames={vo} />
    </SceneWrap>
  );
}

/* ---------------------------------- S7 OVERLAY PROOF ---------------------------------- */
const cues7: Cue[] = [
  { until: 0.34, parts: [["Lihat buktinya dalam"], ["skala yang sama."]] },
  { until: 0.72, parts: [["Garis Jepang menyilang, Inggris Raya di tengah,"], ["lalu Kalimantan menutupinya."]] },
  { until: 1, parts: [["Melebihi"], ["jumlah keduanya sekaligus."]] },
];
function Scene7({ vo }: { vo: number }) {
  const frame = useCurrentFrame();
  const F = (f: number) => Math.round(VO_OFF + f * vo);
  const W = 984, H = 822, CX = W / 2, CY = H / 2;
  const jp = React.useMemo(() => centeredProj(138, 38, CX, CY, 44), []);
  const uk = React.useMemo(() => centeredProj(-3.2, 54.8, CX, CY, 44), []);
  const bo = React.useMemo(() => centeredProj(113.8, 1.4, CX, CY, 44), []);
  const dJ = React.useMemo(() => pathForIds(PRESETS.japan.ids, jp, PRESETS.japan.filter), [jp]);
  const dU = React.useMemo(() => pathForIds(PRESETS.uk.ids, uk, PRESETS.uk.filter), [uk]);
  const dB = React.useMemo(() => pathForIds(PRESETS.borneoAll.ids, bo, PRESETS.borneoAll.filter, true), [bo]);
  const pj = prog(frame, F(0.04), F(0.34));
  const pu = prog(frame, F(0.34), F(0.52));
  const pbDraw = prog(frame, F(0.52), F(0.76));
  const pbScale = 1.07 - 0.07 * easeOut(pbDraw);
  const zoom = 1 + 0.035 * prog(frame, F(0), F(1), easeInOut);
  const jpPt = jp(142.2, 44.6);
  const ukPt = uk(-4.4, 58.2);
  const boPt = bo(113.2, -3.2);
  return (
    <SceneWrap durFrames={vo + VO_OFF + 24}>
      <Header kicker="BUKTINYA" kickerColor={C.red}>
        Skala yang sama,
        <br />
        <span style={{ color: C.red }}>tiga siluet</span>
      </Header>
      <StageCard top={375} height={865}>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: "absolute", inset: 0, transform: `scale(${zoom})` }}>
          {Array.from({ length: 7 }).map((_, i) => (
            <line key={i} x1={0} y1={((i + 1) * H) / 8} x2={W} y2={((i + 1) * H) / 8} stroke="rgba(22,35,63,0.08)" strokeWidth={2} strokeDasharray="2 12" />
          ))}
          <path d={dJ} fill={C.teal} fillOpacity={pj * 0.1} stroke={C.teal} strokeWidth={4.5} strokeLinejoin="round" pathLength={100} strokeDasharray={100} strokeDashoffset={100 * (1 - pj)} />
          <g opacity={pu} transform={`translate(${CX * (1 - (0.95 + 0.05 * pu))} ${CY * (1 - (0.95 + 0.05 * pu))}) scale(${0.95 + 0.05 * pu})`}>
            <path d={dU} fill={C.slate} fillOpacity={0.4} stroke={C.ink} strokeWidth={3.5} strokeLinejoin="round" />
          </g>
          <g opacity={clamp01(pbDraw * 1.4)} transform={`translate(${CX * (1 - pbScale)} ${CY * (1 - pbScale)}) scale(${pbScale})`}>
            <path d={dB} fill={C.red} fillOpacity={0.18 + 0.46 * prog(frame, F(0.68), F(0.85))} stroke={C.redDark} strokeWidth={6} strokeLinejoin="round" />
          </g>
        </svg>
        <Dot x={jpPt[0]} y={jpPt[1]} color={C.teal} frame={frame} at={F(0.8)} />
        <LabelPin x={jpPt[0] - 252} y={jpPt[1] + 14} text="Jepang · 377.930" color={C.teal} frame={frame} at={F(0.82)} />
        <Dot x={ukPt[0]} y={ukPt[1]} color={C.slate} frame={frame} at={F(0.86)} />
        <LabelPin x={ukPt[0] - 250} y={ukPt[1] - 40} text="Inggris · 242.495" color={C.slate} frame={frame} at={F(0.88)} anchor="right" />
        <Dot x={boPt[0]} y={boPt[1]} color={C.red} frame={frame} at={F(0.9)} />
        <LabelPin x={boPt[0] + 30} y={boPt[1] + 6} text="Kalimantan · 748.168" color={C.red} frame={frame} at={F(0.92)} />
        <div style={{ position: "absolute", left: 36, bottom: 26, opacity: prog(frame, F(0.06), F(0.16)) }}>
          <svg width={220} height={56}>
            <line x1={2} y1={22} x2={198} y2={22} stroke={C.ink} strokeWidth={6} />
            <line x1={2} y1={8} x2={2} y2={36} stroke={C.ink} strokeWidth={6} />
            <line x1={198} y1={8} x2={198} y2={36} stroke={C.ink} strokeWidth={6} />
            <text x={100} y={54} textAnchor="middle" fontSize={25} fontWeight={800} fill={C.ink}>500 km</text>
          </svg>
        </div>
        <div style={{ position: "absolute", right: 34, top: 24, opacity: prog(frame, F(0.06), F(0.16)) }}>
          <Chip color={C.red} bg="#FDECEA" frame={frame} at={F(0.06)} size={27}>SKALA SAMA</Chip>
        </div>
      </StageCard>
      <div style={{ position: "absolute", left: 48, right: 48, top: 1268, display: "flex", justifyContent: "center", gap: 16 }}>
        <Chip color={C.teal} bg={C.tealLight} frame={frame} at={F(0.82)} size={29}>Jepang 377.930</Chip>
        <Chip color={C.slate} bg={C.slateLight} frame={frame} at={F(0.87)} size={29}>Inggris 242.495</Chip>
        <Chip color={C.red} bg="#FDECEA" frame={frame} at={F(0.92)} size={29}>Kalimantan 748.168</Chip>
      </div>
      <Sfx at={F(0.04)} src="sfx/whoosh.mp3" volume={0.4} />
      <Sfx at={F(0.34)} src="sfx/slide.mp3" volume={0.4} />
      <Sfx at={F(0.52)} src="sfx/whoosh.mp3" volume={0.45} />
      <Sfx at={F(0.8)} src="sfx/pop.mp3" volume={0.4} />
      <Caption cues={cues7} frame={frame - VO_OFF} voDurFrames={vo} />
    </SceneWrap>
  );
}

/* ---------------------------------- S8 WHY SMALL ---------------------------------- */
const cues8: Cue[] = [
  { until: 0.32, parts: [["Kenapa Kalimantan terasa"], ["kecil?"], ["Di peta dunia, ia hanya secuil."]] },
  { until: 0.62, parts: [["Padahal, satu pulau ini ditempati"], ["tiga negara."]] },
  { until: 1, parts: [["Batas negara membaginya menjadi tiga bagian —"], ["kita jarang melihat bentuk utuhnya."]] },
];
function Scene8({ vo }: { vo: number }) {
  const frame = useCurrentFrame();
  const F = (f: number) => Math.round(VO_OFF + f * vo);
  const worldProj = React.useMemo(() => bboxProj(PRESETS.world.bbox, 984, 360, 1), []);
  const landD = React.useMemo(() => landPath(worldProj), [worldProj]);
  const boWorld = React.useMemo(() => pathForIds(PRESETS.borneoAll.ids, worldProj, PRESETS.borneoAll.filter, true), [worldProj]);
  const borneoPt = worldProj(114.5, 1.2);
  const ringScale = 1 + 0.16 * Math.sin(frame / 8);
  const splitP = prog(frame, F(0.42), F(0.66));
  return (
    <SceneWrap durFrames={vo + VO_OFF + 24}>
      <Header kicker="KENAPA TERASA KECIL?" kickerColor={C.amber}>
        Kecil di peta,
        <br />
        <span style={{ color: C.amber }}>raksasa di nyata</span>
      </Header>
      <StageCard top={410} height={800}>
        <div style={{ position: "relative", height: 360, borderBottom: `3px dashed rgba(22,35,63,0.35)` }}>
          <svg width={984} height={360} viewBox="0 0 984 360" style={{ position: "absolute", inset: 0 }}>
            <path d={landD} fill={C.taupe} stroke={C.ink} strokeWidth={1.6} strokeLinejoin="round" opacity={0.95} />
            <path d={boWorld} fill={C.red} stroke={C.redDark} strokeWidth={1.5} />
          </svg>
          <div style={{ position: "absolute", left: borneoPt[0] - 34, top: borneoPt[1] - 34, width: 68, height: 68, borderRadius: 999, border: `4px solid ${C.red}`, transform: `scale(${ringScale * prog(frame, F(0.14), F(0.26))})`, opacity: prog(frame, F(0.14), F(0.26)) }} />
          <div style={{ position: "absolute", left: 30, top: 22 }}>
            <Chip color={C.ink} bg={C.paper} frame={frame} at={F(0.02)} size={27}>Peta dunia</Chip>
          </div>
          <div style={{ position: "absolute", right: 30, top: 22, opacity: prog(frame, F(0.2), F(0.3)) }}>
            <div style={{ fontSize: 28, fontWeight: 800, color: C.red, background: "#FDECEA", border: `3px solid ${C.red}`, borderRadius: 999, padding: "8px 20px" }}>hanya secuil</div>
          </div>
        </div>
        <div style={{ position: "relative", height: 440 }}>
          <svg width={984} height={440} viewBox="0 0 984 440" style={{ position: "absolute", inset: 0 }}>
            <BorneoSplit splitP={splitP} />
          </svg>
          <LabelPin x={650} y={55} text="Malaysia" color={C.amber} frame={frame} at={F(0.52)} />
          <LabelPin x={375} y={90} text="Brunei" color={C.slate} frame={frame} at={F(0.58)} />
          <LabelPin x={255} y={335} text="Indonesia" color={C.red} frame={frame} at={F(0.64)} />
          <Pop frame={frame} at={F(0.78)} absolute>
            <div style={{ position: "absolute", right: 36, bottom: 12, background: C.ink, color: "#fff", fontSize: 34, fontWeight: 800, borderRadius: 999, padding: "13px 28px" }}>
              1 pulau · 3 negara
            </div>
          </Pop>
        </div>
      </StageCard>
      <Sfx at={F(0.14)} src="sfx/pop.mp3" volume={0.45} />
      <Sfx at={F(0.42)} src="sfx/whoosh.mp3" volume={0.4} />
      <Sfx at={F(0.78)} src="sfx/chime.mp3" volume={0.35} />
      <Caption cues={cues8} frame={frame - VO_OFF} voDurFrames={vo} />
    </SceneWrap>
  );
}
function BorneoSplit({ splitP }: { splitP: number }) {
  const proj = React.useMemo(() => bboxProj(PRESETS.borneoAll.bbox, 984, 440, 1), []);
  const dID = React.useMemo(() => pathForIds(PRESETS.borneoID.ids, proj, PRESETS.borneoID.filter, true), [proj]);
  const dMY = React.useMemo(() => pathForIds(PRESETS.borneoMY.ids, proj, PRESETS.borneoMY.filter, true), [proj]);
  const dBN = React.useMemo(() => pathForIds(PRESETS.borneoBN.ids, proj, PRESETS.borneoBN.filter), [proj]);
  const grey = "#E7DFCB";
  return (
    <>
      <path d={pathForIds(PRESETS.borneoAll.ids, proj, PRESETS.borneoAll.filter, true)} fill={grey} stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
      <path d={dID} fill={C.red} fillOpacity={splitP} stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
      <path d={dMY} fill={C.amber} fillOpacity={splitP} stroke={C.ink} strokeWidth={3} strokeLinejoin="round" />
      <path d={dBN} fill={C.slate} fillOpacity={splitP} stroke={C.ink} strokeWidth={2.5} strokeLinejoin="round" />
    </>
  );
}

/* ---------------------------------- S9 RANKING ---------------------------------- */
const cues9: Cue[] = [
  { until: 0.4, parts: [["Fakta bonusnya: Kalimantan adalah"], ["pulau terbesar ketiga di dunia."]] },
  { until: 0.72, parts: [["Di atasnya hanya ada"], ["Greenland"], ["dan"], ["Nugini."]] },
  { until: 1, parts: [["Raksasa sesungguhnya"], ["di Asia Tenggara."]] },
];
const RANK = [
  { name: "Greenland", val: 2166086, color: "#8FA8A0", preset: PRESETS.greenland },
  { name: "Nugini", val: 785753, color: C.teal, preset: PRESETS.newGuinea },
  { name: "Kalimantan", val: BORNEO_AREA, color: C.red, preset: PRESETS.borneoAll },
  { name: "Madagaskar", val: 587041, color: C.amber, preset: PRESETS.madagascar },
  { name: "Baffin", val: 507451, color: C.slate, preset: PRESETS.baffin },
];
function Scene9({ vo }: { vo: number }) {
  const frame = useCurrentFrame();
  const F = (f: number) => Math.round(VO_OFF + f * vo);
  const max = RANK[0].val;
  return (
    <SceneWrap durFrames={vo + VO_OFF + 24}>
      <Header kicker="FAKTA BONUS" kickerColor={C.teal} sub="Lima pulau terbesar di dunia">
        Peringkat <span style={{ color: C.red }}>ke-3!</span>
      </Header>
      <GhostBorneo left={600} top={1140} size={700} rotate={16} opacity={0.07} />
      <div style={{ position: "absolute", left: 48, right: 48, top: 410, display: "flex", flexDirection: "column", gap: 20 }}>
        {RANK.map((r, i) => {
          const at = F(0.06 + i * 0.13);
          const pIn = prog(frame, at, at + 22);
          const pBar = prog(frame, at + 8, at + 62);
          const hot = r.name === "Kalimantan";
          const pulse = hot ? 1 + 0.018 * Math.sin(frame / 10) : 1;
          return (
            <div key={r.name} style={{ background: hot ? C.ink : C.paper, border: `3px solid ${hot ? C.red : C.ink}`, borderRadius: 28, padding: "20px 26px", boxShadow: "8px 8px 0 rgba(22,35,63,0.12)", opacity: pIn, transform: `translateX(${(1 - pIn) * 120}px) scale(${pulse})` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
                <div style={{ width: 58, height: 58, borderRadius: 999, background: r.color, border: "3px solid rgba(255,255,255,0.8)", color: "#fff", fontSize: 32, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{i + 1}</div>
                <MiniMap {...r.preset} w={hot ? 150 : 120} h={74} fill={r.color} stroke={hot ? "#fff" : C.ink} strokeWidth={3} />
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                    <span style={{ fontSize: 40, fontWeight: 800, color: hot ? "#fff" : C.ink }}>{r.name}</span>
                    <span style={{ fontSize: 33, fontWeight: 800, color: r.color, fontVariantNumeric: "tabular-nums" }}>{fmtId(r.val)} km²</span>
                  </div>
                  <div style={{ height: 26, borderRadius: 99, background: hot ? "rgba(255,255,255,0.18)" : "#EDE7D8", border: `2.5px solid ${hot ? "rgba(255,255,255,0.5)" : C.ink}`, marginTop: 10, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${(r.val / max) * pBar * 100}%`, background: r.color, borderRadius: 99 }} />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1210, textAlign: "center", opacity: prog(frame, F(0.8), F(0.9)) }}>
        <span style={{ fontSize: 29, fontWeight: 700, color: C.muted }}>Berdasarkan luas daratan pulau · Kalimantan = #3 dunia</span>
      </div>
      <Sfx at={F(0.06)} src="sfx/pop.mp3" volume={0.35} />
      <Sfx at={F(0.19)} src="sfx/pop.mp3" volume={0.35} />
      <Sfx at={F(0.32)} src="sfx/stamp.mp3" volume={0.55} />
      <Sfx at={F(0.45)} src="sfx/pop.mp3" volume={0.3} />
      <Caption cues={cues9} frame={frame - VO_OFF} voDurFrames={vo} />
    </SceneWrap>
  );
}

/* ---------------------------------- S10 CLOSING ---------------------------------- */
const cues10: Cue[] = [
  { until: 0.36, parts: [["Jangan percaya kesan pertama:"], ["ukuran bisa menipu."]] },
  { until: 0.7, parts: [["Pulau apa lagi yang menurutmu"], ["ukurannya paling menipu?"]] },
  { until: 1, parts: [["Tulis di komentar & ikuti"], ["@Naysi-ID"]] },
];
function Scene10({ vo }: { vo: number }) {
  const frame = useCurrentFrame();
  const F = (f: number) => Math.round(VO_OFF + f * vo);
  const { fps } = useVideoConfig();
  const bell = spring({ frame: frame - F(0.82), fps, config: { stiffness: 200, damping: 10, mass: 0.6 } });
  const bellRot = frame > F(0.82) ? Math.sin((frame - F(0.82)) / 3) * 10 * Math.exp(-(frame - F(0.82)) / 18) : 0;
  return (
    <SceneWrap durFrames={vo + VO_OFF + 80}>
      <AbsoluteFill style={{ background: C.ink }}>
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 40% at 50% 18%, rgba(214,69,65,0.35), transparent 65%)" }} />
      </AbsoluteFill>
      <div style={{ position: "absolute", top: 190, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <div style={{ opacity: prog(frame, F(0), F(0.12)), transform: `scale(${1 + 0.02 * Math.sin(frame / 14)})` }}>
          <MiniMap {...PRESETS.borneoAll} w={560} h={520} fill={C.red} stroke="#FFD9D6" strokeWidth={4} />
        </div>
        <div style={{ fontSize: 88, fontWeight: 800, color: "#fff", letterSpacing: -1, textAlign: "center", lineHeight: 1.1, marginTop: 6, opacity: prog(frame, F(0.1), F(0.22)) }}>
          UKURAN BISA <span style={{ color: C.yellow }}>MENIPU</span>
        </div>
        <div style={{ fontSize: 37, fontWeight: 600, color: "rgba(255,255,255,0.75)", marginTop: 12, opacity: prog(frame, F(0.18), F(0.3)) }}>terutama saat melihat peta dunia</div>
      </div>
      <div style={{ position: "absolute", left: 70, right: 70, top: 1175, opacity: prog(frame, F(0.44), F(0.56)) }}>
        <div style={{ background: C.paper, borderRadius: 32, padding: "26px 34px", textAlign: "center", boxShadow: "0 10px 0 rgba(0,0,0,0.35)" }}>
          <div style={{ fontSize: 35, fontWeight: 800, color: C.ink, lineHeight: 1.3 }}>Pulau apa yang ukurannya paling menipu menurutmu?</div>
          <div style={{ fontSize: 30, fontWeight: 700, color: C.red, marginTop: 8 }}>Tulis di komentar ↓</div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 1368, display: "flex", justifyContent: "center", opacity: prog(frame, F(0.74), F(0.84)) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16, background: C.red, border: "3px solid #fff", borderRadius: 999, padding: "18px 38px", transform: `scale(${frame >= F(0.82) ? 0.9 + 0.1 * bell : 1})`, boxShadow: "0 8px 0 rgba(0,0,0,0.35)" }}>
          <svg width={44} height={44} viewBox="0 0 48 48" style={{ transform: `rotate(${bellRot}deg)`, transformOrigin: "24px 8px" }}>
            <path d="M24 6a13 13 0 0 1 13 13v7l4 7H7l4-7v-7a13 13 0 0 1 13-13z" fill="#fff" />
            <circle cx="24" cy="38" r="4.5" fill="#fff" />
          </svg>
          <span style={{ color: "#fff", fontSize: 38, fontWeight: 800 }}>Ikuti @Naysi-ID</span>
        </div>
      </div>
      <Sfx at={F(0.82)} src="sfx/ding.mp3" volume={0.5} />
      <Caption cues={cues10} frame={frame - VO_OFF} voDurFrames={vo} dark />
    </SceneWrap>
  );
}

const SCENES = [Scene1, Scene2, Scene3, Scene4, Scene5, Scene6, Scene7, Scene8, Scene9, Scene10];

export const Video: React.FC = () => {
  return (
    <AbsoluteFill style={{ fontFamily: FONT, background: C.bg }}>
      <PaperBG />
      <Audio src={staticFile("music.mp3")} loop volume={0.1} />
      {SCENES.map((Scene, i) => (
        <Sequence key={i} from={startsFrame[i]} durationInFrames={sceneDurFrames[i] + (i === SCENES.length - 1 ? 60 : 0)} name={`scene-${i + 1}`}>
          <Scene vo={voFrames[i]} />
          {i < 9 ? (
            <Sequence from={VO_OFF}>
              <Audio src={staticFile(`vo-final/scene-${String(i + 1).padStart(2, "0")}.mp3`)} volume={1} />
            </Sequence>
          ) : (
            <Sequence from={VO_OFF}>
              <Audio src={staticFile(`vo-final/scene-${String(i + 1).padStart(2, "0")}.mp3`)} volume={1} />
            </Sequence>
          )}
        </Sequence>
      ))}
      <Watermark />
    </AbsoluteFill>
  );
};
