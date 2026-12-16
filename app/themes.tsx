"use client";

import { useId, type CSSProperties, type ReactNode } from "react";
import { IsoCube } from "./iso";
import type { ThemeId } from "@/lib/types";

/* ------------------------------------------------------------------ */
/*  THEMES                                                             */
/*  A new animation style = one entry here (+ optionally a new Decor   */
/*  and a new enter transition in story.tsx).                          */
/* ------------------------------------------------------------------ */

export type Pal = { bg: string; fg: string; a: string; b: string; bands?: string[]; arcs?: boolean };

export type Theme = {
  id: ThemeId;
  name: string;
  blurb: string;
  display: string; // headline font-family
  body: string; // small text font-family
  upper: boolean;
  palettes: Pal[]; // cycled slide by slide
  enter: "circle" | "wipe" | "blur" | "iris" | "slap" | "melt" | "cube" | "draw" | "shine";
  text: "rise" | "glow" | "type";
  spring: { stiffness: number; damping: number };
  decor: "burst" | "grid" | "orbs" | "arcade" | "paper" | "contour" | "iso" | "blueprint" | "holo";
  radius: number;
  heading: (p: Pal) => CSSProperties;
  /** Multiplier for headline sizes (wide pixel fonts need smaller sizes). */
  textScale?: number;
  /** Hero numerals ("type as form"): font, and average glyph width in em, used to fit numbers to the frame width. */
  num: { style: CSSProperties; w: number };
  /** Cards, receipts and panels laid on top of a slide. */
  panel: (p: Pal) => CSSProperties;
};

/** A solid colour that reads on top of the slide's accent (some backgrounds are gradients). */
export const ink = (p: Pal) => (p.bg.startsWith("#") ? p.bg : "#120458");

export const THEMES: Record<ThemeId, Theme> = {
  contour: {
    id: "contour",
    name: "Contour",
    blurb: "Heat-map contours on charcoal, condensed italic caps",
    display: "var(--font-num)",
    body: "var(--font-swiss)",
    upper: true,
    // Colour bands read from Spotify's 2026 Wrapped press art (base → core). One flat headline accent per slide.
    palettes: [
      { bg: "#1F1F1F", fg: "#FFFFFF", a: "#F4948C", b: "#A0A0F4", bands: ["#262521", "#6A782E", "#F8715F", "#989CFB", "#CFF6FC", "#67CFD6"] },
      { bg: "#1F1F1F", fg: "#FFFFFF", a: "#CCEC74", b: "#A0A0F4", bands: ["#1F1F1F", "#232239", "#3E3A6D", "#4C4A97", "#7293AB", "#A0A0F4"], arcs: true },
      { bg: "#1F1F1F", fg: "#FFFFFF", a: "#A0A0F4", b: "#14D66B", bands: ["#222121", "#643837", "#B16254", "#14D66B", "#48A2DC", "#A4DEF8"] },
      { bg: "#1F1F1F", fg: "#FFFFFF", a: "#CCEC74", b: "#F8715F", bands: ["#302020", "#CC5C4C", "#F8715F", "#D387B0", "#989CFB", "#CFF6FC"] },
      { bg: "#1F1F1F", fg: "#FFFFFF", a: "#F4948C", b: "#CCEC74", bands: ["#1F1F1F", "#3E3A6D", "#4C4A97", "#A0A0F4", "#7FA83A", "#CCEC74"], arcs: true },
      { bg: "#1F1F1F", fg: "#FFFFFF", a: "#A0A0F4", b: "#F2913A", bands: ["#1D1D21", "#E2501E", "#F2913A", "#2F6FE0", "#74C9F2", "#EEF7FF"] },
      { bg: "#1F1F1F", fg: "#FFFFFF", a: "#F4948C", b: "#48A2DC", bands: ["#141414", "#B16254", "#14D66B", "#48A2DC", "#A0A0F4", "#CFF6FC"] },
      { bg: "#1F1F1F", fg: "#FFFFFF", a: "#CCEC74", b: "#F4948C", bands: ["#1F1F1F", "#3B2A29", "#714945", "#CC5C4C", "#F4948C", "#52A280"], arcs: true },
    ],
    enter: "melt",
    text: "rise",
    spring: { stiffness: 170, damping: 22 },
    decor: "contour",
    radius: 18,
    num: { style: { fontFamily: "var(--font-num)", fontStretch: "62%", fontStyle: "italic", fontWeight: 900, letterSpacing: "-0.01em", lineHeight: 0.84 }, w: 0.4 },
    panel: () => ({ background: "rgba(255,255,255,.07)", border: "1px solid rgba(255,255,255,.16)", backdropFilter: "blur(16px)", WebkitBackdropFilter: "blur(16px)", borderRadius: 18, color: "#fff" }),
    heading: (p) => ({ fontStretch: "62%", fontStyle: "italic", fontWeight: 900, letterSpacing: "0em", lineHeight: 0.86, color: p.a }),
  },
  iso: {
    id: "iso",
    name: "Iso",
    blurb: "Isometric skyline of your year, cube-turn transitions",
    display: "var(--font-num)",
    body: "var(--font-swiss)",
    upper: true,
    // bands = iso height levels: floor, then low → high
    palettes: [
      { bg: "#f3e9dc", fg: "#2b2350", a: "#ff6b5b", b: "#5b8cff", bands: ["#e2d5c3", "#9ad1c9", "#5fb3a8", "#2f8f83", "#145c55"] },
      { bg: "#dfe7f5", fg: "#1d2a4d", a: "#ff8a3d", b: "#6c5ce7", bands: ["#cbd6ea", "#b8c6ff", "#8c9eff", "#5b6cf0", "#3a3fb5"] },
      { bg: "#f7e1e6", fg: "#3a1d3a", a: "#2bb3a3", b: "#ff5d8f", bands: ["#ebcdd4", "#ffc2d1", "#ff8fab", "#f05d8b", "#b8336a"] },
      { bg: "#e6f2e0", fg: "#1f3a26", a: "#ff7a59", b: "#3d8bfd", bands: ["#d3e4ca", "#b5e48c", "#76c893", "#34a0a4", "#1a759f"] },
    ],
    enter: "cube",
    text: "rise",
    spring: { stiffness: 260, damping: 22 },
    decor: "iso",
    radius: 10,
    num: { style: { fontFamily: "var(--font-num)", fontStretch: "125%", fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 0.92 }, w: 0.74 },
    panel: (p) => ({ background: "#ffffffd9", color: p.fg, borderRadius: 10, border: `2px solid ${p.fg}`, boxShadow: `6px 6px 0 ${p.fg}` }),
    heading: () => ({ fontStretch: "125%", fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 0.95 }),
  },
  pop: {
    id: "pop",
    name: "Pop",
    blurb: "Bright blocks, bouncy springs, circle wipes",
    display: "var(--font-pop)",
    body: "var(--font-pop)",
    upper: false,
    palettes: [
      { bg: "#ff5f2e", fg: "#1a0b3d", a: "#ffe14d", b: "#2d1bff" },
      { bg: "#c6f432", fg: "#111111", a: "#ff3ea5", b: "#2d1bff" },
      { bg: "#2d1bff", fg: "#ffffff", a: "#c6f432", b: "#ff5f2e" },
      { bg: "#ff3ea5", fg: "#1a0b3d", a: "#fff04d", b: "#2d1bff" },
      { bg: "#ffe14d", fg: "#2d1bff", a: "#ff3ea5", b: "#ff5f2e" },
      { bg: "#7b2bff", fg: "#ffffff", a: "#ff9b26", b: "#c6f432" },
    ],
    enter: "circle",
    text: "rise",
    spring: { stiffness: 380, damping: 18 },
    decor: "burst",
    radius: 28,
    num: { style: { fontFamily: "var(--font-num)", fontStretch: "62%", fontWeight: 900, letterSpacing: "-0.03em", lineHeight: 0.82 }, w: 0.44 },
    panel: (p) => ({ background: p.fg, color: ink(p), borderRadius: 24 }),
    heading: () => ({ fontWeight: 800, letterSpacing: "-0.045em", lineHeight: 0.9 }),
  },
  swiss: {
    id: "swiss",
    name: "Swiss",
    blurb: "Black, white, red. Heavy grotesque, hard wipes",
    display: "var(--font-swiss)",
    body: "var(--font-swiss)",
    upper: true,
    palettes: [
      { bg: "#f2efe8", fg: "#0a0a0a", a: "#e4002b", b: "#0a0a0a" },
      { bg: "#0a0a0a", fg: "#f2efe8", a: "#e4002b", b: "#f2efe8" },
      { bg: "#e4002b", fg: "#f2efe8", a: "#0a0a0a", b: "#f2efe8" },
    ],
    enter: "wipe",
    text: "rise",
    spring: { stiffness: 600, damping: 45 },
    decor: "grid",
    radius: 0,
    num: { style: { fontFamily: "var(--font-num)", fontStretch: "75%", fontWeight: 900, letterSpacing: "-0.05em", lineHeight: 0.8 }, w: 0.47 },
    panel: (p) => ({ background: p.fg, color: ink(p), borderRadius: 0 }),
    heading: () => ({ fontWeight: 900, letterSpacing: "-0.035em", wordSpacing: "0.12em", lineHeight: 0.86 }),
  },
  neon: {
    id: "neon",
    name: "Neon",
    blurb: "Dark ground, glowing type, blur-fade",
    display: "var(--font-neon)",
    body: "var(--font-neon)",
    upper: false,
    palettes: [
      { bg: "#07030f", fg: "#f6f0ff", a: "#ff2bd6", b: "#2bf3ff" },
      { bg: "#020a12", fg: "#e8fbff", a: "#2bf3ff", b: "#b3ff2b" },
      { bg: "#0d0418", fg: "#ffffff", a: "#b3ff2b", b: "#ff2bd6" },
      { bg: "#120208", fg: "#ffffff", a: "#ff5a2b", b: "#ffe92b" },
    ],
    enter: "blur",
    text: "glow",
    spring: { stiffness: 160, damping: 20 },
    decor: "orbs",
    radius: 20,
    num: { style: { fontFamily: "var(--font-neon)", fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 0.9 }, w: 0.78 },
    panel: (p) => ({ background: `${p.fg}0d`, border: `1px solid ${p.a}`, boxShadow: `0 0 24px ${p.a}55, inset 0 0 24px ${p.a}22`, backdropFilter: "blur(10px)", borderRadius: 20 }),
    heading: (p) => ({
      fontWeight: 800,
      letterSpacing: "-0.03em",
      lineHeight: 0.95,
      textShadow: `0 0 6px ${p.a}, 0 0 22px ${p.a}, 0 0 48px ${p.a}88`,
    }),
  },
  arcade: {
    id: "arcade",
    name: "Arcade",
    blurb: "8-bit game screens: pixel type, sprites, iris wipe",
    display: "var(--font-pixel)",
    body: "var(--font-mono)",
    upper: true,
    textScale: 0.6,
    palettes: [
      { bg: "#140c2e", fg: "#ffffff", a: "#ff3d7f", b: "#ffd23f" },
      { bg: "#3b6cff", fg: "#ffffff", a: "#ffd23f", b: "#ff3d7f" },
      { bg: "#0b1a3d", fg: "#ffffff", a: "#3df2ff", b: "#7cff5b" },
      { bg: "#2a0b2e", fg: "#ffffff", a: "#ffd23f", b: "#3df2ff" },
      { bg: "#1b0b33", fg: "#ffffff", a: "#7cff5b", b: "#ff3d7f" },
    ],
    enter: "iris",
    text: "type",
    spring: { stiffness: 520, damping: 26 },
    decor: "arcade",
    radius: 0,
    num: { style: { fontFamily: "var(--font-pixel)", fontWeight: 400, letterSpacing: "-0.04em", lineHeight: 1.05 }, w: 0.82 },
    panel: (p) => ({ background: "rgba(0,0,0,.55)", border: `4px solid ${p.fg}`, boxShadow: "0 0 0 4px #000, 8px 8px 0 4px rgba(0,0,0,.6)", borderRadius: 0, color: p.fg }),
    heading: (p) => ({ fontWeight: 400, letterSpacing: "0", lineHeight: 1.3, textShadow: `0.1em 0.1em 0 ${p.a}` }),
  },
  zine: {
    id: "zine",
    name: "Zine",
    blurb: "Paper, riso ink, cut-out pages slapped down",
    display: "var(--font-zine)",
    body: "var(--font-zine-body)",
    upper: false,
    palettes: [
      { bg: "#f4ecd8", fg: "#1b1b1b", a: "#ff4d6d", b: "#2f6bff" },
      { bg: "#ffd23f", fg: "#1b1b1b", a: "#2f6bff", b: "#ff4d6d" },
      { bg: "#a7e8bd", fg: "#1b1b1b", a: "#ff4d6d", b: "#3d2bff" },
      { bg: "#ffb5c2", fg: "#1b1b1b", a: "#2f6bff", b: "#0d8a5f" },
    ],
    enter: "slap",
    text: "rise",
    spring: { stiffness: 260, damping: 16 },
    decor: "paper",
    radius: 6,
    num: { style: { fontFamily: "var(--font-zine)", fontStyle: "italic", fontWeight: 900, letterSpacing: "-0.04em", lineHeight: 0.85 }, w: 0.6 },
    panel: () => ({ background: "#fffbe8", color: "#1b1b1b", boxShadow: "4px 4px 0 #1b1b1b", borderRadius: 4 }),
    heading: (p) => ({
      fontWeight: 900,
      fontStyle: "italic",
      letterSpacing: "-0.035em",
      lineHeight: 0.92,
      textShadow: `3px 3px 0 ${p.a}, -2px -1px 0 ${p.b}55`,
    }),
  },
  blueprint: {
    id: "blueprint",
    name: "Blueprint",
    blurb: "Technical drawing: grid, self-drawing lines, outlined numbers",
    display: "var(--font-num)",
    body: "var(--font-mono)",
    upper: true,
    palettes: [
      { bg: "#0d3b8c", fg: "#eaf2ff", a: "#ffd84d", b: "#7fc4ff" },
      { bg: "#0a2f6e", fg: "#eaf2ff", a: "#ff8a7a", b: "#9fd3ff" },
      { bg: "#123f7a", fg: "#eaf2ff", a: "#8cffc1", b: "#7fc4ff" },
    ],
    enter: "draw",
    text: "rise",
    spring: { stiffness: 300, damping: 30 },
    decor: "blueprint",
    radius: 0,
    num: { style: { fontFamily: "var(--font-num)", fontStretch: "75%", fontWeight: 700, letterSpacing: "0em", lineHeight: 0.86 }, w: 0.46 },
    panel: (p) => ({ border: `1.5px dashed ${p.fg}`, background: "rgba(255,255,255,.04)", borderRadius: 0 }),
    heading: () => ({ fontStretch: "80%", fontWeight: 800, letterSpacing: "0.01em", lineHeight: 0.92 }),
  },
  holo: {
    id: "holo",
    name: "Holo",
    blurb: "Holographic foil, chrome numbers, sparkles",
    display: "var(--font-neon)",
    body: "var(--font-pop)",
    upper: false,
    palettes: [
      { bg: "linear-gradient(135deg,#ffd6f5 0%,#d6e4ff 35%,#d6fff1 65%,#fff3c4 100%)", fg: "#1b1640", a: "#7b5cff", b: "#ff4fb8" },
      { bg: "linear-gradient(135deg,#d6fff1 0%,#e3d6ff 40%,#ffd6e8 75%,#fff6d6 100%)", fg: "#1b1640", a: "#ff4fb8", b: "#00b3a4" },
      { bg: "linear-gradient(135deg,#fff3c4 0%,#ffd6f5 35%,#d6e4ff 70%,#d6fff1 100%)", fg: "#1b1640", a: "#00a6c7", b: "#7b5cff" },
    ],
    enter: "shine",
    text: "glow",
    spring: { stiffness: 220, damping: 20 },
    decor: "holo",
    radius: 22,
    num: { style: { fontFamily: "var(--font-neon)", fontWeight: 800, letterSpacing: "-0.05em", lineHeight: 0.92 }, w: 0.76 },
    panel: () => ({ background: "rgba(255,255,255,.55)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)", border: "1px solid #fff", borderRadius: 22, boxShadow: "0 10px 30px rgba(123,92,255,.2)", color: "#1b1640" }),
    heading: () => ({ fontWeight: 800, letterSpacing: "-0.04em", lineHeight: 0.95 }),
  },
};

/* ------------------------------------------------------------------ */
/*  Decor: the always-moving background layer of each style            */
/* ------------------------------------------------------------------ */

export function Marquee({ text, style, rev, speed = 18 }: { text: string; style?: CSSProperties; rev?: boolean; speed?: number }) {
  const chunk = Array.from({ length: 8 }, () => text).join("  ✦  ") + "  ✦  ";
  return (
    <div className="pointer-events-none overflow-hidden whitespace-nowrap" style={style}>
      <div className={`marquee-track ${rev ? "rev" : ""}`} style={{ ["--marquee-speed" as string]: `${speed}s` }}>
        <span className="px-2">{chunk}</span>
        <span className="px-2">{chunk}</span>
      </div>
    </div>
  );
}

function Burst({ color, size, className, style }: { color: string; size: number; className?: string; style?: CSSProperties }) {
  const pts: string[] = [];
  const n = 14;
  for (let i = 0; i < n * 2; i++) {
    const r = i % 2 ? 0.62 : 1;
    const a = (i / (n * 2)) * Math.PI * 2;
    pts.push(`${50 + Math.cos(a) * 50 * r},${50 + Math.sin(a) * 50 * r}`);
  }
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} style={style} aria-hidden>
      <polygon points={pts.join(" ")} fill={color} />
    </svg>
  );
}

export function Decor({ theme, pal, word, still }: { theme: Theme; pal: Pal; word: string; still?: boolean }) {
  const anim = still ? "" : undefined;
  switch (theme.decor) {
    case "contour":
      return <ContourField pal={pal} still={still} />;
    case "iso":
      return <IsoDecor pal={pal} still={still} />;
    case "blueprint":
      return <BlueprintDecor pal={pal} still={still} word={word} />;
    case "holo":
      return <HoloDecor pal={pal} still={still} />;
    case "burst":
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <Burst color={pal.a} size={440} className={anim ?? "animate-spin-slow"} style={{ position: "absolute", right: -230, bottom: -250 }} />
          <Burst color={pal.b} size={170} className={anim ?? "animate-spin-rev"} style={{ position: "absolute", left: -80, top: 70, opacity: 0.9 }} />
          <Burst color={pal.b} size={120} className={anim ?? "animate-spin-slow"} style={{ position: "absolute", right: -40, top: "38%", opacity: 0.55 }} />
          {!still && (
            <Marquee
              text={word}
              speed={14}
              style={{ position: "absolute", left: -40, right: -40, bottom: 26, transform: "rotate(-5deg)", background: pal.fg, color: pal.bg.startsWith("#") ? pal.bg : "#fff", fontFamily: theme.display, fontWeight: 800, fontSize: 26, padding: "8px 0" }}
            />
          )}
        </div>
      );
    case "grid":
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `linear-gradient(${pal.fg}18 1px, transparent 1px), linear-gradient(90deg, ${pal.fg}18 1px, transparent 1px)`,
              backgroundSize: "calc(100% / 6) calc(100% / 12)",
            }}
          />
          <div className="absolute" style={{ right: -90, top: 70, width: 260, height: 260, borderRadius: "50%", background: pal.a }} />
          <div className="absolute left-0 right-0" style={{ top: 64, height: 10, background: pal.fg }} />
          {!still && (
            <Marquee
              text={word.toUpperCase()}
              speed={22}
              style={{ position: "absolute", left: 0, right: 0, bottom: 0, background: pal.fg, color: pal.bg, fontFamily: theme.display, fontWeight: 900, fontSize: 22, padding: "10px 0", letterSpacing: "-0.02em" }}
            />
          )}
        </div>
      );
    case "orbs":
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <div className="absolute rounded-full" style={{ width: 420, height: 420, left: -160, top: -120, background: pal.a, filter: "blur(90px)", opacity: 0.34, animation: still ? undefined : "breathe 6s ease-in-out infinite" }} />
          <div className="absolute rounded-full" style={{ width: 380, height: 380, right: -170, bottom: -80, background: pal.b, filter: "blur(100px)", opacity: 0.26, animation: still ? undefined : "breathe 7s ease-in-out infinite 1s" }} />
          {!still && (
            <Marquee
              text={word}
              speed={30}
              rev
              style={{ position: "absolute", left: 0, right: 0, bottom: 40, color: "transparent", WebkitTextStroke: `1px ${pal.b}`, fontFamily: theme.display, fontWeight: 800, fontSize: 54, textShadow: `0 0 18px ${pal.b}66`, opacity: 0.8 }}
            />
          )}
        </div>
      );
    case "arcade":
      return <ArcadeDecor pal={pal} still={still} word={word} />;
    case "paper":
      return (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <div className="absolute" style={{ right: -70, top: 40, width: 260, height: 260, borderRadius: "50%", backgroundImage: `radial-gradient(${pal.b} 32%, transparent 34%)`, backgroundSize: "12px 12px", opacity: 0.7 }} />
          <div className="absolute" style={{ left: -30, bottom: 150, width: 200, height: 120, background: pal.a, transform: "rotate(-12deg)", mixBlendMode: "multiply", opacity: 0.8 }} />
          <div className="absolute" style={{ ["--r" as string]: "8deg", left: "38%", top: 18, width: 110, height: 30, background: "#fffbe8cc", boxShadow: "0 1px 2px #0002", animation: still ? undefined : "float 5s ease-in-out infinite", transform: "rotate(8deg)" }} />
          {!still && (
            <Marquee
              text={word}
              speed={20}
              style={{ position: "absolute", left: -30, right: -30, bottom: 20, transform: "rotate(2deg)", background: "#fffbe8", color: pal.fg, fontFamily: "var(--font-zine-body)", fontWeight: 700, fontSize: 16, padding: "6px 0", boxShadow: "0 2px 0 #0003" }}
            />
          )}
          <svg className="absolute inset-0 h-full w-full" style={{ opacity: 0.22, mixBlendMode: "multiply" }}>
            <filter id="grain">
              <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch" />
              <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .9 0" />
            </filter>
            <rect width="100%" height="100%" filter="url(#grain)" />
          </svg>
        </div>
      );
  }
}

export function ThemeSwatch({ id, children }: { id: ThemeId; children?: ReactNode }) {
  const t = THEMES[id];
  const p = t.palettes[0];
  return (
    <span
      className="inline-flex items-center gap-2 px-3 py-1.5 text-sm"
      style={{ background: p.bg, color: p.fg, fontFamily: t.display, borderRadius: Math.min(t.radius, 999), border: `2px solid ${p.a}` }}
    >
      {children ?? t.name}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/*  Contour field: the 2026-Wrapped-style background                   */
/*  Colour enters from the edges in hard heat bands, leaving a calm    */
/*  charcoal centre for the headline; blurred a touch, with grain.     */
/* ------------------------------------------------------------------ */

function bandGradient(bands: string[], shape = "circle") {
  const [b0, b1, b2, b3, b4, core] = bands;
  return `radial-gradient(${shape}, ${core} 0 7%, ${b4} 7% 13%, ${b3} 13% 20%, ${b2} 20% 28%, ${b1} 28% 37%, ${b0} 37% 47%, transparent 64%)`;
}

export function ContourField({ pal, still }: { pal: Pal; still?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const warp = `url(#topo-${uid})`;
  const bands = pal.bands ?? ["#262521", "#6A782E", "#F8715F", "#989CFB", "#CFF6FC", "#67CFD6"];
  const anim = (a: string) => (still ? undefined : a);
  const lines = "repeating-radial-gradient(circle, rgba(255,255,255,.13) 0 1px, transparent 1.5px 13px)";
  const lineMask = "radial-gradient(circle, #000 0 30%, transparent 58%)";
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ background: pal.bg, containerType: "size" }} aria-hidden>
      <div className="contour-anim absolute inset-0" style={{ animation: anim("beat 0.48s ease-in-out infinite alternate") }}>
        {/* bottom-left heat blob */}
        <div className="contour-anim absolute" style={{ width: "180cqmin", height: "180cqmin", left: "-86cqmin", bottom: "-90cqmin", animation: anim("morph-a 11s ease-in-out infinite alternate") }}>
          <div className="absolute inset-0" style={{ background: bandGradient(bands), filter: warp, willChange: "transform" }} />
          <div className="absolute inset-0" style={{ backgroundImage: lines, WebkitMaskImage: lineMask, maskImage: lineMask, mixBlendMode: "overlay" }} />
        </div>
        {/* top-right heat blob, or stacked signal arcs */}
        {pal.arcs ? (
          <div className="absolute inset-x-0 top-0" style={{ height: "46%" }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="contour-anim absolute left-1/2"
                style={{
                  top: `${-30 + i * 7}%`,
                  width: `${150 - i * 24}%`,
                  height: `${70 - i * 8}%`,
                  transform: "translateX(-50%)",
                  borderRadius: "50%",
                  border: `${2 + i}px solid ${bands[5 - Math.min(i, 4)]}`,
                  boxShadow: `0 0 ${18 + i * 6}px ${bands[5 - Math.min(i, 4)]}aa, inset 0 0 ${12 + i * 4}px ${bands[5 - Math.min(i, 4)]}66`,
                  background: i === 4 ? `radial-gradient(ellipse at 50% 0%, ${bands[3]}cc, transparent 70%)` : undefined,
                  animation: anim(`arc-glow ${2 + i * 0.4}s ease-in-out infinite`),
                }}
              />
            ))}
          </div>
        ) : (
          <div className="contour-anim absolute" style={{ width: "160cqmin", height: "160cqmin", right: "-78cqmin", top: "-74cqmin", animation: anim("morph-b 13s ease-in-out infinite alternate") }}>
            <div className="absolute inset-0" style={{ background: bandGradient(bands), filter: warp, opacity: 0.95, willChange: "transform" }} />
            <div className="absolute inset-0" style={{ backgroundImage: lines, WebkitMaskImage: lineMask, maskImage: lineMask, mixBlendMode: "overlay" }} />
          </div>
        )}
      </div>
      {/* keep the middle calm */}
      <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse 85% 46% at 45% 50%, ${pal.bg}e6 0%, ${pal.bg}99 50%, transparent 80%)` }} />
      {/* topographic warp: noise displaces the rings into organic contours, then a heavy defocus */}
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <filter id={`topo-${uid}`} x="-20%" y="-20%" width="140%" height="140%">
          <feTurbulence type="fractalNoise" baseFrequency="0.009" numOctaves="2" seed={(pal.bands?.[2]?.charCodeAt(2) ?? 3) % 50} />
          <feDisplacementMap in="SourceGraphic" scale="70" xChannelSelector="R" yChannelSelector="G" />
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </svg>
      {/* grain */}
      <svg className="absolute inset-0 h-full w-full" style={{ opacity: 0.38, mixBlendMode: "overlay" }}>
        <filter id="contour-grain">
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#contour-grain)" />
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Iso, Blueprint and Holo backgrounds                                */
/* ------------------------------------------------------------------ */

function IsoDecor({ pal, still }: { pal: Pal; still?: boolean }) {
  const lv = pal.bands ?? ["#ddd", "#bbb", "#999", "#777", "#555"];
  const grid = `${pal.fg}14`;
  const cubes = [
    { s: 56, x: "82%", y: "84%", c: pal.a, d: 0 },
    { s: 26, x: "84%", y: "9%", c: lv[3], d: 0.8 },
    { s: 30, x: "4%", y: "93%", c: pal.b, d: 1.4 },
    { s: 22, x: "8%", y: "90%", c: lv[2], d: 0.4 },
  ];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ background: pal.bg }} aria-hidden>
      <div className="absolute inset-0" style={{ backgroundImage: `repeating-linear-gradient(30deg, ${grid} 0 1px, transparent 1px 26px), repeating-linear-gradient(150deg, ${grid} 0 1px, transparent 1px 26px)` }} />
      <div className="absolute inset-x-0 bottom-0 h-1/3" style={{ background: `linear-gradient(transparent, ${pal.fg}10)` }} />
      {cubes.map((k, i) => (
        <div key={i} className="fx-anim absolute" style={{ left: k.x, top: k.y, animation: still ? undefined : `bob ${3 + i * 0.7}s ease-in-out ${k.d}s infinite` }}>
          <IsoCube size={k.s} color={k.c} />
          <div style={{ width: k.s * 0.8, height: k.s * 0.18, margin: "6px auto 0", borderRadius: "50%", background: `${pal.fg}22`, filter: "blur(3px)" }} />
        </div>
      ))}
    </div>
  );
}

function BlueprintDecor({ pal, still, word }: { pal: Pal; still?: boolean; word: string }) {
  const line = { fill: "none", stroke: pal.fg, strokeWidth: 1.2, vectorEffect: "non-scaling-stroke" as const };
  const cls = still ? undefined : "bp-draw";
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ background: pal.bg }} aria-hidden>
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: `linear-gradient(${pal.fg}10 1px, transparent 1px), linear-gradient(90deg, ${pal.fg}10 1px, transparent 1px), linear-gradient(${pal.fg}26 1px, transparent 1px), linear-gradient(90deg, ${pal.fg}26 1px, transparent 1px)`,
          backgroundSize: "12px 12px, 12px 12px, 60px 60px, 60px 60px",
        }}
      />
      <svg className="absolute" style={{ right: -60, top: 40, width: 260, height: 260, opacity: 0.55 }} viewBox="0 0 200 200">
        <circle className={cls} pathLength={1000} cx="100" cy="100" r="80" {...line} />
        <circle className={cls} pathLength={1000} cx="100" cy="100" r="52" {...line} strokeDasharray={still ? "4 4" : undefined} />
        {/* a dial that keeps turning after the drawing is done */}
        <g className={still ? undefined : "animate-spin-slow"} style={{ transformOrigin: "100px 100px", transformBox: "view-box" }}>
          <circle cx="100" cy="100" r="66" fill="none" stroke={pal.a} strokeWidth={1.2} strokeDasharray="2 6" vectorEffect="non-scaling-stroke" />
          <path d="M100 34 l-4 -8 h8 z" fill={pal.a} />
        </g>
        <path className={cls} pathLength={1000} d="M100 0 V200 M0 100 H200" {...line} strokeWidth={0.8} />
        <path className={cls} pathLength={1000} d="M20 190 H180 M20 184 V196 M180 184 V196" {...line} />
      </svg>
      <svg className="absolute" style={{ left: -30, bottom: 120, width: 200, height: 140, opacity: 0.45 }} viewBox="0 0 200 140">
        <path className={cls} pathLength={1000} d="M10 130 L60 20 L150 20 L190 130 Z" {...line} />
        <path className={cls} pathLength={1000} d="M60 20 L60 130 M150 20 L150 130" {...line} strokeWidth={0.6} />
      </svg>
      {!still && (
        <div className="fx-anim absolute inset-x-0" style={{ top: "20%", height: 0, borderTop: `1px dashed ${pal.a}`, opacity: 0.55, animation: "measure 9s ease-in-out infinite alternate" }}>
          <span style={{ position: "absolute", right: 8, top: -16, fontFamily: "var(--font-mono)", fontSize: 9, color: pal.a }}>◂ 1 YR ▸</span>
        </div>
      )}
      <div className="absolute" style={{ right: 12, bottom: 12, border: `1.5px solid ${pal.fg}`, fontFamily: "var(--font-mono)", fontSize: 9, color: pal.fg, opacity: 0.8, display: "grid", gridTemplateColumns: "auto auto" }}>
        <span style={{ padding: "3px 6px", borderRight: `1px solid ${pal.fg}`, borderBottom: `1px solid ${pal.fg}` }}>DWG</span>
        <span style={{ padding: "3px 6px", borderBottom: `1px solid ${pal.fg}`, textTransform: "uppercase", maxWidth: 140, overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>{word || "GITHUB WRAPPED"}</span>
        <span style={{ padding: "3px 6px", borderRight: `1px solid ${pal.fg}` }}>SCALE</span>
        <span style={{ padding: "3px 6px" }}>1 : 1 YEAR</span>
      </div>
    </div>
  );
}

function HoloDecor({ pal, still }: { pal: Pal; still?: boolean }) {
  const sparks = [
    [12, 14, 0],
    [82, 22, 0.6],
    [70, 62, 1.2],
    [18, 70, 0.3],
    [50, 8, 1.8],
    [90, 86, 0.9],
    [30, 90, 1.5],
  ];
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ background: pal.bg }} aria-hidden>
      <div
        className="fx-anim absolute"
        style={{ width: "140%", height: "70%", left: "-20%", top: "15%", background: "conic-gradient(from 0deg, #ff9de6, #a5b4ff, #8ff5d8, #fff59e, #ffb38a, #ff9de6)", filter: "blur(30px)", opacity: 0.55, borderRadius: "50%", animation: still ? undefined : "hue 9s linear infinite" }}
      />
      {!still && (
        <div className="fx-anim absolute top-[-20%] h-[140%] w-[35%]" style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,.75), transparent)", animation: "sheen 4.5s ease-in-out infinite", mixBlendMode: "soft-light" }} />
      )}
      {sparks.map(([x, y, d], i) => (
        <svg
          key={i}
          viewBox="0 0 24 24"
          className="fx-anim absolute"
          style={{ left: `${x}%`, top: `${y}%`, width: 18 + (i % 3) * 8, height: 18 + (i % 3) * 8, animation: still ? undefined : `twinkle ${2.4 + (i % 3) * 0.5}s ease-in-out ${d}s infinite`, opacity: still ? 0.8 : undefined }}
        >
          <path d="M12 0 C13 8 16 11 24 12 C16 13 13 16 12 24 C11 16 8 13 0 12 C8 11 11 8 12 0 Z" fill="#fff" />
        </svg>
      ))}
      <div className="absolute inset-0" style={{ background: "repeating-linear-gradient(115deg, rgba(255,255,255,.0) 0 18px, rgba(255,255,255,.18) 18px 20px)" }} />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Arcade background: starfield, pixel sprites, brick ground           */
/* ------------------------------------------------------------------ */

/** Draw a pixel sprite from rows of characters; each character maps to a colour ("." = empty). */
function Sprite({ rows, colors, px, style, className }: { rows: string[]; colors: Record<string, string>; px: number; style?: CSSProperties; className?: string }) {
  const w = rows[0].length;
  return (
    <svg width={w * px} height={rows.length * px} viewBox={`0 0 ${w} ${rows.length}`} shapeRendering="crispEdges" style={style} className={className} aria-hidden>
      {rows.flatMap((r, y) => [...r].map((ch, x) => (ch === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={colors[ch]} />)))}
    </svg>
  );
}

const INVADER = ["..a.....a..", "...a...a...", "..aaaaaaa..", ".aa.aaa.aa.", "aaaaaaaaaaa", "a.aaaaaaa.a", "a.a.....a.a", "...aa.aa..."];
const COIN = ["..kkkk..", ".kyyyyk.", "kyywyyyk", "kyywyyyk", "kyywyyyk", "kyyyyyyk", ".kyyyyk.", "..kkkk.."];
const HEART = [".kk.kk.", "kppkppk", "kpwpppk", "kpppppk", ".kpppk.", "..kpk..", "...k..."];
const BLOCK = ["kkkkkkkk", "kyyyyyyk", "kyykkyyk", "kyyyykyk", "kyyykyyk", "kyyyyyyk", "kyyykyyk", "kkkkkkkk"];

function ArcadeDecor({ pal, still, word }: { pal: Pal; still?: boolean; word: string }) {
  // fixed pseudo-random starfield
  const stars = Array.from({ length: 34 }, (_, i) => ({ x: (i * 37) % 100, y: (i * 53) % 78, s: i % 5 === 0 ? 4 : 2, d: (i % 7) * 0.3 }));
  const sky = pal.bg === "#3b6cff";
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" style={{ background: pal.bg }} aria-hidden>
      {!sky &&
        stars.map((st, i) => (
          <div key={i} className="fx-anim absolute" style={{ left: `${st.x}%`, top: `${st.y}%`, width: st.s, height: st.s, background: i % 3 ? "#fff" : pal.b, animation: still ? undefined : `blink ${1.2 + (i % 4) * 0.4}s steps(1) ${st.d}s infinite` }} />
        ))}
      {sky && (
        <>
          <Sprite rows={["...wwww.....", ".wwwwwwww...", "wwwwwwwwwww.", ".wwwwwwwwwww"]} colors={{ w: "#ffffff" }} px={8} style={{ position: "absolute", left: "8%", top: "16%", opacity: 0.9 }} />
          <Sprite rows={["..wwww...", "wwwwwwww.", ".wwwwwwww"]} colors={{ w: "#ffffff" }} px={7} style={{ position: "absolute", right: "6%", top: "46%", opacity: 0.85 }} />
        </>
      )}
      {!still && (
        <>
          <Sprite rows={INVADER} colors={{ a: pal.a }} px={5} className="fx-anim" style={{ position: "absolute", right: "7%", top: "11%", animation: "bob 1.6s steps(2) infinite" }} />
          <Sprite rows={BLOCK} colors={{ k: "#000", y: "#ffb000" }} px={4} style={{ position: "absolute", right: "5%", bottom: "calc(9% + 6px)" }} />
          <Sprite rows={COIN} colors={{ k: "#000", y: "#ffd23f", w: "#fff7b0" }} px={3} className="fx-anim" style={{ position: "absolute", right: "calc(5% + 4px)", bottom: "calc(9% + 46px)", animation: "coin 0.8s steps(4) infinite" }} />
          <Sprite rows={HEART} colors={{ k: "#000", p: "#ff3d7f", w: "#ffc1d6" }} px={3} style={{ position: "absolute", left: "5%", bottom: "calc(9% + 8px)" }} />
        </>
      )}
      {/* ground: grass line + bricks */}
      <div
        className="absolute inset-x-0 bottom-0"
        style={{
          height: "9%",
          borderTop: "6px solid #7cff5b",
          boxShadow: "0 -6px 0 #000",
          backgroundColor: "#c84c0c",
          backgroundImage: "linear-gradient(#000 2px, transparent 2px), linear-gradient(90deg, #000 2px, transparent 2px), linear-gradient(90deg, #000 2px, transparent 2px)",
          backgroundSize: "100% 16px, 32px 32px, 32px 32px",
          backgroundPosition: "0 0, 0 0, 16px 16px",
        }}
      />
      {!still && (
        <Marquee
          text={`${word.toUpperCase()} ✦ INSERT COIN`}
          speed={20}
          style={{ position: "absolute", left: 0, right: 0, bottom: "calc(9% - 40px)", color: "#ffd23f", background: "rgba(0,0,0,.72)", padding: "6px 0", fontFamily: "var(--font-pixel)", fontSize: 10, textShadow: "2px 2px 0 #000" }}
        />
      )}
    </div>
  );
}
