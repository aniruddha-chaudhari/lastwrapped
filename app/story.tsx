"use client";

import { AnimatePresence, animate, motion, useMotionValue, type Variants } from "motion/react";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { toBlob } from "html-to-image";
import type { ThemeId, Wrapped } from "@/lib/types";
import { THEME_IDS } from "@/lib/types";
import { Decor, THEMES, ink, type Pal, type Theme } from "./themes";
import { IsoGrid, yearCells } from "./iso";

// A new style is one entry in THEMES (app/themes.tsx). Re-exported here for convenience.
export { THEMES };

const DURATION = 7000; // ms per slide
const HOLD_MS = 180; // press longer than this = pause, not tap

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MON = MONTHS.map((m) => m.slice(0, 3));
const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const fmtShort = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const nf = (n: number) => n.toLocaleString("en-US");
const dateParts = (d: string) => {
  const dt = new Date(d + "T00:00:00Z");
  return { mon: MON[dt.getUTCMonth()], day: dt.getUTCDate(), wd: WEEKDAYS[dt.getUTCDay()] };
};

/** GitHub avatars accept a size; asking for a tiny one and scaling it up gives a pixel-art portrait. */
function pixelAvatar(url: string) {
  if (!url.includes("githubusercontent.com")) return url;
  return url + (url.includes("?") ? "&" : "?") + "s=24";
}

/** Relative luminance 0..1 of a #rrggbb colour. */
function lum(hex: string) {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/* ------------------------------------------------------------------ */
/*  Slide context + animated primitives                                */
/* ------------------------------------------------------------------ */

type Ctx = { theme: Theme; pal: Pal; w: Wrapped; n: number; count: number };
const SlideCtx = createContext<Ctx>(null as unknown as Ctx);
const useSlide = () => useContext(SlideCtx);
const spring = (t: Theme, delay = 0) => ({ type: "spring" as const, ...t.spring, delay });

/** Shrinks type until the widest string fits its box. Measures hidden copies, so animation state can't skew it. */
function useShrink(strings: string[]) {
  const box = useRef<HTMLDivElement>(null);
  const ghost = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  const key = strings.join("\n");
  useEffect(() => {
    let live = true;
    const measure = () => {
      if (!live || !box.current || !ghost.current) return;
      const widest = Math.max(...Array.from(ghost.current.children, (c) => (c as HTMLElement).offsetWidth));
      if (widest) setK(Math.min(1, box.current.clientWidth / widest));
    };
    measure();
    document.fonts.ready.then(measure);
    return () => {
      live = false;
    };
  }, [key]);
  const copies = (style: CSSProperties) => (
    <div ref={ghost} aria-hidden style={{ ...style, position: "absolute", left: 0, top: 0, visibility: "hidden", pointerEvents: "none" }}>
      {strings.map((s, i) => (
        <span key={i} style={{ position: "absolute", whiteSpace: "nowrap" }}>
          {s}
        </span>
      ))}
    </div>
  );
  return { box, k, copies };
}

/** Headline text that enters line by line in the style's own way. */
function Reveal({ lines, size, delay = 0, style }: { lines: ReactNode[]; size: string; delay?: number; style?: CSSProperties }) {
  const { theme, pal } = useSlide();
  const full: CSSProperties = { fontFamily: theme.display, fontSize: theme.textScale ? `calc(${size} * ${theme.textScale})` : size, textTransform: theme.upper ? "uppercase" : undefined, ...theme.heading(pal), ...style };
  const { box, k, copies } = useShrink(lines.filter((l): l is string => typeof l === "string"));
  const base: CSSProperties = { ...full, fontSize: `calc(${full.fontSize} * ${k})`, position: "relative" };
  return (
    <div ref={box} style={base}>
      {copies({ fontSize: full.fontSize })}
      {lines.map((line, i) => {
        const d = delay + i * 0.12;
        if (theme.text === "type" && typeof line === "string") return <TypeLine key={i} text={line} delay={d + i * 0.25} last={i === lines.length - 1} />;
        if (theme.text === "glow")
          return (
            <motion.div key={i} initial={{ opacity: 0, filter: "blur(14px)" }} animate={{ opacity: 1, filter: "blur(0px)" }} transition={{ duration: 0.9, delay: d, ease: [0.16, 1, 0.3, 1] as const }}>
              {line}
            </motion.div>
          );
        return (
          <div key={i} style={{ overflow: "hidden", paddingBottom: "0.1em", marginBottom: "-0.1em" }}>
            <motion.div
              initial={{ y: "110%", rotate: theme.id === "zine" ? 4 : 0 }}
              animate={{ y: "0%", rotate: 0 }}
              transition={theme.id === "swiss" ? { duration: 0.55, delay: d, ease: [0.85, 0, 0.15, 1] as const } : spring(theme, d)}
            >
              {line}
            </motion.div>
          </div>
        );
      })}
    </div>
  );
}

function TypeLine({ text, delay, last }: { text: string; delay: number; last: boolean }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let id: ReturnType<typeof setInterval>;
    const t = setTimeout(() => {
      id = setInterval(() => setN((x) => (x >= text.length ? (clearInterval(id), x) : x + 1)), 32);
    }, delay * 1000);
    return () => {
      clearTimeout(t);
      clearInterval(id);
    };
  }, [text, delay]);
  const typing = n > 0 && n < text.length;
  return (
    <div style={{ minHeight: "1em" }}>
      {text.slice(0, n)}
      {(typing || (last && n >= text.length)) && <span className="blink">▌</span>}
    </div>
  );
}

function useCount(to: number, delay = 0.2, duration = 1.6) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const c = animate(0, to, { duration, delay, ease: [0.16, 1, 0.3, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [to, delay, duration]);
  return v;
}

/** Fit a string to the frame width given the theme's glyph width. */
function fit(theme: Theme, text: string, max: number, width = 86) {
  const w = theme.num.w * (theme.upper ? 1.18 : 1) * (theme.num.style.fontStyle === "italic" ? 1.08 : 1);
  return `${Math.min(max, width / (Math.max(text.length, 1) * w)).toFixed(2)}cqw`;
}

/** The fill used for hero numerals in each style. */
function heroFill(theme: Theme, pal: Pal): CSSProperties {
  switch (theme.id) {
    case "iso": {
      const ext = Array.from({ length: 7 }, (_, i) => `${(i + 1) * 0.012}em ${(i + 1) * 0.012}em 0 ${pal.a}`).join(", ");
      return { color: pal.fg, textShadow: ext };
    }
    case "blueprint":
      return { color: "transparent", WebkitTextStroke: `2px ${pal.fg}` };
    case "holo":
      return { letterSpacing: "0em", backgroundImage: `linear-gradient(180deg, #ffffff 0%, #c9c2ff 28%, ${pal.a} 50%, ${pal.b} 72%, #ffffff 100%)`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextStroke: `1.5px ${pal.fg}`, filter: `drop-shadow(0 3px 0 ${pal.fg})` };
    case "contour":
      return { backgroundImage: `linear-gradient(180deg, #ffffff 0%, #ffffff 55%, ${pal.b} 100%)`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" };
    case "neon":
      return { color: pal.fg, textShadow: `0 0 10px ${pal.a}, 0 0 30px ${pal.a}, 0 0 60px ${pal.a}aa` };
    case "arcade":
      return { color: pal.fg, textShadow: `0.07em 0.07em 0 ${pal.a}, 0.14em 0.14em 0 #000` };
    case "zine":
      return { color: pal.fg, textShadow: `0.05em 0.05em 0 ${pal.a}, -0.02em -0.01em 0 ${pal.b}66` };
    case "pop":
      return { color: pal.fg, textShadow: `0.035em 0.035em 0 ${pal.a}` };
    default:
      return { color: pal.fg };
  }
}

/** An oversized hero number or word. */
function Hero({ value, text, max = 46, delay = 0.25, suffix = "", width = 86 }: { value?: number; text?: string; max?: number; delay?: number; suffix?: string; width?: number }) {
  const { theme, pal } = useSlide();
  const counted = useCount(value ?? 0, delay);
  const final = value !== undefined ? nf(value) + suffix : text ?? "";
  const shown = value !== undefined ? nf(counted) + suffix : final;
  const size = fit(theme, final, max, width);
  const type: CSSProperties = { ...theme.num.style, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums", textTransform: theme.upper ? "uppercase" : undefined };
  const { box, k, copies } = useShrink([final]);
  return (
    <div ref={box} className="relative w-full">
      {copies({ ...type, fontSize: size })}
      {/* padding keeps descenders and the offset shadow clear of the next line */}
      <motion.div
        style={{ ...type, fontSize: `calc(${size} * ${k * 0.96})`, paddingBottom: "0.14em", transformOrigin: "left bottom", ...heroFill(theme, pal) }}
        initial={theme.id === "neon" ? { opacity: 0, filter: "blur(18px)" } : { scale: 0.5, opacity: 0, y: "20%" }}
        animate={theme.id === "neon" ? { opacity: 1, filter: "blur(0px)" } : { scale: 1, opacity: 1, y: "0%" }}
        transition={spring(theme, delay)}
      >
        {shown}
      </motion.div>
    </div>
  );
}

/** Small label at the top of every slide: "03 / BIGGEST DAY". */
function Kicker({ label }: { label: string }) {
  const { theme, pal, n, count } = useSlide();
  const num = `${String(n + 1).padStart(2, "0")}/${String(count).padStart(2, "0")}`;
  const base: CSSProperties = { fontFamily: theme.id === "zine" ? "var(--font-zine-body)" : "var(--font-mono)", fontSize: "3.1cqw", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", display: "inline-flex", gap: "2.4cqw", alignItems: "center", alignSelf: "flex-start" };
  const look: Record<ThemeId, CSSProperties> = {
    contour: { color: pal.a, border: `1px solid ${pal.a}66`, background: "rgba(0,0,0,.25)", padding: "1.4cqw 3.4cqw", borderRadius: 999, backdropFilter: "blur(8px)" },
    iso: { background: pal.fg, color: pal.bg, padding: "1.6cqw 3.2cqw", borderRadius: 6, boxShadow: `3px 3px 0 ${pal.a}` },
    blueprint: { color: pal.fg, border: `1px solid ${pal.fg}`, padding: "1.4cqw 3cqw", background: `${pal.bg}cc` },
    holo: { background: "rgba(255,255,255,.65)", color: pal.fg, border: "1px solid #fff", padding: "1.4cqw 3.4cqw", borderRadius: 999, boxShadow: "0 4px 14px rgba(123,92,255,.2)" },
    pop: { background: pal.fg, color: ink(pal), padding: "1.6cqw 3.4cqw", borderRadius: 999 },
    swiss: { background: pal.a, color: pal.a === "#0a0a0a" ? "#f2efe8" : "#fff", padding: "1.6cqw 3cqw" },
    neon: { color: "#fff", background: "rgba(0,0,0,.45)", border: `1px solid ${pal.a}`, padding: "1.4cqw 3.2cqw", borderRadius: 999, boxShadow: `0 0 14px ${pal.a}88, inset 0 0 10px ${pal.a}44`, textShadow: `0 0 8px ${pal.a}` },
    arcade: { background: pal.fg, color: "#000", padding: "1.8cqw 2.6cqw", boxShadow: `4px 4px 0 ${pal.a}`, fontFamily: "var(--font-pixel)", fontSize: "2.3cqw", letterSpacing: "0.04em" },
    zine: { background: "#fffbe8", color: "#1b1b1b", padding: "1.4cqw 3.4cqw", boxShadow: "2px 2px 0 #1b1b1b", transform: "rotate(-2deg)" },
  };
  return (
    <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={spring(theme, 0.05)} style={{ ...base, ...look[theme.id] }}>
      {theme.id === "arcade" ? (
        <>
          <span style={{ opacity: 0.55 }}>LV {String(n + 1).padStart(2, "0")}</span>
          <span>{label}</span>
        </>
      ) : (
        <>
          <span style={{ opacity: 0.7 }}>{num}</span>
          <span>{label}</span>
        </>
      )}
    </motion.div>
  );
}

/** A rotated badge, slapped on with a spring. */
function Sticker({ children, delay = 1.2, rotate = -6, style }: { children: ReactNode; delay?: number; rotate?: number; style?: CSSProperties }) {
  const { theme, pal } = useSlide();
  const look: Record<ThemeId, CSSProperties> = {
    contour: { background: pal.a, color: "#1F1F1F", borderRadius: 999, fontFamily: "var(--font-swiss)" },
    iso: { background: pal.a, color: "#fff", borderRadius: 8, boxShadow: `4px 4px 0 ${pal.fg}` },
    blueprint: { background: pal.a, color: pal.bg, borderRadius: 0, fontFamily: "var(--font-mono)" },
    holo: { backgroundImage: `linear-gradient(90deg, ${pal.a}, ${pal.b})`, color: "#fff", borderRadius: 999, boxShadow: `0 6px 18px ${pal.a}55` },
    pop: { background: pal.a, color: pal.a === "#1a0b3d" ? "#fff" : "#1a0b3d", borderRadius: 999, boxShadow: `3px 3px 0 ${pal.fg}` },
    swiss: { background: pal.fg, color: ink(pal), borderRadius: 0 },
    neon: { background: pal.b, color: "#000", borderRadius: 999, boxShadow: `0 0 20px ${pal.b}` },
    arcade: { background: pal.b, color: "#000", borderRadius: 0, boxShadow: "4px 4px 0 #000", fontFamily: "var(--font-pixel)", fontSize: "2.6cqw", lineHeight: 1.5 },
    zine: { background: pal.a, color: "#1b1b1b", borderRadius: 2, boxShadow: "3px 3px 0 #1b1b1b" },
  };
  return (
    <motion.div
      initial={{ scale: 0, rotate: rotate * 3 }}
      animate={{ scale: 1, rotate: theme.id === "swiss" || theme.id === "arcade" ? 0 : rotate }}
      transition={{ type: "spring", stiffness: 420, damping: 14, delay }}
      style={{ display: "inline-block", alignSelf: "flex-start", fontFamily: theme.id === "arcade" ? "var(--font-mono)" : theme.body, fontWeight: 800, fontSize: "3.8cqw", padding: "2.2cqw 4cqw", textTransform: theme.upper ? "uppercase" : undefined, ...look[theme.id], ...style }}
    >
      {children}
    </motion.div>
  );
}

function Small({ children, delay = 0.6, style }: { children: ReactNode; delay?: number; style?: CSSProperties }) {
  const { theme } = useSlide();
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      style={{ fontFamily: theme.id === "arcade" ? "var(--font-mono)" : theme.body, fontSize: "4.3cqw", lineHeight: 1.35, fontWeight: 500, opacity: 0.92, ...style }}
    >
      {children}
    </motion.div>
  );
}

function Bars({ values, labels, hi, height = 150, delay = 0.5, showHi }: { values: number[]; labels: string[]; hi: number; height?: number; delay?: number; showHi?: boolean }) {
  const { theme, pal } = useSlide();
  const max = Math.max(1, ...values);
  return (
    <div className="flex items-end gap-[1.5%]" style={{ height }}>
      {values.map((v, i) => (
        <div key={i} className="relative flex h-full flex-1 flex-col items-center justify-end gap-1">
          {showHi && i === hi && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: delay + 0.8 }} style={{ fontFamily: "var(--font-mono)", fontSize: "2.8cqw", fontWeight: 700, whiteSpace: "nowrap" }}>
              {nf(v)}
            </motion.div>
          )}
          <motion.div
            initial={{ scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={spring(theme, delay + i * 0.05)}
            style={{
              originY: 1,
              width: "100%",
              height: `${Math.max(3, (v / max) * (showHi ? 84 : 100))}%`,
              background: i === hi ? pal.a : `${pal.fg}${theme.id === "arcade" ? "66" : "38"}`,
              borderRadius: theme.id === "pop" ? "999px 999px 6px 6px" : theme.radius / 5,
              boxShadow: theme.id === "neon" && i === hi ? `0 0 18px ${pal.a}` : theme.id === "zine" ? `2px 2px 0 ${pal.fg}` : undefined,
            }}
          />
          <div style={{ fontFamily: "var(--font-mono)", fontSize: "2.5cqw", fontWeight: i === hi ? 800 : 500, opacity: i === hi ? 1 : 0.65 }}>{labels[i]}</div>
        </div>
      ))}
    </div>
  );
}

/** One bar split by real share of your code, with a legend under it. */
function LanguageMix({ items, delay = 0.5 }: { items: { name: string; share: number; color: string }[]; delay?: number }) {
  const { theme, pal } = useSlide();
  const pct = (x: number) => (x < 0.01 ? "<1%" : `${Math.round(x * 100)}%`);
  return (
    <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={spring(theme, delay)} style={{ ...theme.panel(pal), padding: "5cqw", fontFamily: theme.id === "arcade" ? "var(--font-mono)" : theme.body }}>
      <motion.div className="flex overflow-hidden" initial={{ clipPath: "inset(0 100% 0 0)" }} animate={{ clipPath: "inset(0 0% 0 0)" }} transition={{ duration: 0.9, delay: delay + 0.2 }} style={{ height: "5cqw", gap: "0.6cqw", borderRadius: theme.radius ? 99 : 0, background: "rgba(128,128,128,.25)" }}>
        {items.map((l) => (
          <div key={l.name} style={{ width: `${l.share * 100}%`, minWidth: "1.4cqw", background: l.color }} />
        ))}
      </motion.div>
      <div className="flex flex-col" style={{ marginTop: "4cqw", gap: "2cqw", fontSize: "3.6cqw", fontWeight: 700 }}>
        {items.map((l) => (
          <div key={l.name} className="flex min-w-0 items-center gap-[2cqw]">
            <span style={{ width: "3cqw", height: "3cqw", flexShrink: 0, borderRadius: theme.radius ? 99 : 0, background: l.color }} />
            <span className="truncate">{l.name}</span>
            <span className="ml-auto" style={{ opacity: 0.7 }}>{pct(l.share)}</span>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

function StreakTiles({ length }: { length: number }) {
  const { theme, pal } = useSlide();
  const shown = Math.min(length, 84);
  const stagger = Math.min(0.06, 2.2 / Math.max(shown, 1));
  return (
    <div>
      <div className="grid gap-[1.2cqw]" style={{ gridTemplateColumns: "repeat(12, 1fr)" }}>
        {Array.from({ length: shown }, (_, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0.1, scale: 0.3 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={spring(theme, 0.7 + i * stagger)}
            style={{ aspectRatio: "1", background: pal.a, borderRadius: theme.id === "pop" ? "30%" : theme.radius / 6, boxShadow: theme.id === "neon" ? `0 0 8px ${pal.a}` : theme.id === "zine" ? `1px 1px 0 ${pal.fg}` : undefined }}
          />
        ))}
      </div>
      {length > shown && <Small delay={0.7 + shown * stagger}>+ {length - shown} more days</Small>}
    </div>
  );
}

/** Tear-off calendar page for the biggest day. */
function CalendarPage({ date }: { date: string }) {
  const { theme, pal } = useSlide();
  const p = dateParts(date);
  const panel = theme.panel(pal);
  return (
    <motion.div
      initial={{ rotateX: -90, y: -30, opacity: 0 }}
      animate={{ rotateX: 0, y: 0, opacity: 1, rotate: theme.id === "swiss" || theme.id === "arcade" ? 0 : -4 }}
      transition={{ type: "spring", stiffness: 200, damping: 14, delay: 0.3 }}
      style={{ ...panel, width: "40cqw", overflow: "hidden", transformOrigin: "top center", textAlign: "center", flexShrink: 0 }}
    >
      <div style={{ background: pal.a, color: theme.id === "arcade" ? "#000" : ink(pal) === pal.a ? pal.fg : theme.id === "zine" ? "#1b1b1b" : ink(pal), fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: "4cqw", letterSpacing: "0.2em", padding: "1.6cqw 0", textTransform: "uppercase" }}>
        {p.mon}
      </div>
      <div style={{ ...theme.num.style, fontSize: theme.id === "arcade" ? "15cqw" : `${Math.min(24, 30 / (String(p.day).length * theme.num.w)).toFixed(1)}cqw`, lineHeight: 1, padding: theme.id === "arcade" ? "3.5cqw 0 1.5cqw" : "2cqw 0 0", ...(theme.id === "neon" ? heroFill(theme, pal) : {}) }}>{p.day}</div>
      <div style={{ fontFamily: "var(--font-mono)", fontSize: "3cqw", fontWeight: 700, paddingBottom: "2.4cqw", textTransform: "uppercase", opacity: 0.8 }}>{p.wd}</div>
    </motion.div>
  );
}

/** Repo trading cards that flip over one by one, #1 last: one wide card, two below. */
function RepoCards({ items }: { items: { name: string; metric: string; lang: string | null }[] }) {
  const { theme, pal } = useSlide();
  const panel = theme.panel(pal);
  const back: CSSProperties =
    theme.id === "arcade"
      ? { background: pal.a, border: "4px solid #000", backgroundImage: `repeating-conic-gradient(${pal.b} 0 25%, transparent 0 50%)`, backgroundSize: "4cqw 4cqw" }
      : { background: pal.a, backgroundImage: `radial-gradient(${pal.b} 22%, transparent 24%)`, backgroundSize: "3.4cqw 3.4cqw", border: `0.8cqw solid ${theme.id === "zine" ? "#fffbe8" : pal.fg}` };
  const tilt = theme.id === "swiss" || theme.id === "arcade" ? [0, 0, 0] : [-2, -3, 3];
  const slots: CSSProperties[] = [
    { gridColumn: "1 / span 2", height: "30cqw" },
    { height: "36cqw" },
    { height: "36cqw" },
  ];
  return (
    <div className="grid grid-cols-2 gap-[3cqw]" style={{ perspective: 900 }}>
      {items.slice(0, 3).map((it, i) => {
        const flipAt = 0.6 + (2 - Math.min(i, items.length - 1)) * 0.4 + (i === 0 ? 0.3 : 0);
        const wide = i === 0;
        return (
          <motion.div key={it.name} initial={{ y: 120, opacity: 0 }} animate={{ y: 0, opacity: 1, rotate: tilt[i] }} transition={spring(theme, 0.15 + i * 0.08)} className="relative" style={slots[i]}>
            <motion.div initial={{ rotateY: 180 }} animate={{ rotateY: 0 }} transition={{ type: "spring", stiffness: 160, damping: 16, delay: flipAt }} style={{ position: "absolute", inset: 0, transformStyle: "preserve-3d" }}>
              <div className={`absolute inset-0 flex p-[3.6cqw] ${wide ? "flex-row items-center gap-[4cqw]" : "flex-col"}`} style={{ ...panel, backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden", boxShadow: `${panel.boxShadow ? `${panel.boxShadow}, ` : ""}0 10px 30px #0004` }}>
                <div style={{ ...theme.num.style, fontSize: wide ? "20cqw" : "13cqw", lineHeight: 0.9, ...(theme.id === "neon" || theme.id === "arcade" ? heroFill(theme, pal) : { color: pal.a === ink(pal) ? undefined : pal.a }) }}>#{i + 1}</div>
                <div className={`min-w-0 ${wide ? "" : "mt-auto"}`}>
                  <div style={{ fontFamily: theme.id === "arcade" ? "var(--font-mono)" : theme.display, fontWeight: 800, fontStyle: theme.id === "zine" ? "italic" : undefined, textTransform: theme.upper ? "uppercase" : undefined, fontSize: wide ? (it.name.length > 14 ? "5.6cqw" : "7cqw") : it.name.length > 12 ? "4cqw" : "5cqw", lineHeight: 1.05, wordBreak: "break-word", letterSpacing: "-0.02em" }}>
                    {it.name}
                  </div>
                  <div style={{ fontFamily: "var(--font-mono)", fontSize: "3cqw", marginTop: "1.4cqw", opacity: 0.8 }}>
                    {it.metric}
                    {it.lang ? ` · ${it.lang}` : ""}
                  </div>
                </div>
              </div>
              <div className="absolute inset-0 flex items-center justify-center" style={{ ...back, borderRadius: panel.borderRadius, transform: "rotateY(180deg)", backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}>
                <div style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: "3.4cqw", color: pal.fg, background: theme.id === "arcade" ? "#000" : ink(pal), padding: "1cqw 2cqw" }}>{`#${i + 1} ?`}</div>
              </div>
            </motion.div>
          </motion.div>
        );
      })}
    </div>
  );
}

/** Receipt-style breakdown, printed top to bottom. */
function Receipt() {
  const { theme, pal, w } = useSlide();
  const m = w.mix!;
  const dark = theme.id === "arcade" || theme.id === "neon";
  const paper: CSSProperties = dark
    ? { background: theme.id === "arcade" ? "#000" : "#0b0614", color: pal.fg, border: `1px solid ${theme.id === "arcade" ? pal.fg : pal.a}`, boxShadow: theme.id === "neon" ? `0 0 24px ${pal.a}55` : undefined }
    : { background: theme.id === "zine" ? "#fffbe8" : "#fbfaf4", color: "#141414", boxShadow: "0 16px 40px #0005" };
  const rows: [string, number][] = [
    ["Commits", m.commits],
    ["Pull requests", m.prs],
    ["Code reviews", m.reviews],
    ["Issues opened", m.issues],
  ];
  if (m.private > 0) rows.push(["Private (hidden)", m.private]);
  const zig = Array.from({ length: 26 }, (_, i) => `${100 - i * 4}% ${i % 2 ? 100 : 97.5}%`).join(", ");
  const seed = [...w.user.login].reduce((s, c) => s + c.charCodeAt(0), 0);
  const line = <div style={{ borderTop: `1.5px dashed ${dark ? pal.fg : "#141414"}`, opacity: 0.5, margin: "2.4cqw 0" }} />;
  return (
    <motion.div
      initial={{ clipPath: "inset(0% 0% 100% 0%)", y: -40 }}
      animate={{ clipPath: "inset(0% 0% 0% 0%)", y: 0 }}
      transition={{ duration: 1.6, delay: 0.3, ease: (t: number) => Math.round(t * 16) / 16 }}
      style={{ alignSelf: "center", width: "78cqw", rotate: theme.id === "swiss" || theme.id === "arcade" ? "0deg" : "-1.5deg" }}
    >
      <div style={{ ...paper, fontFamily: "var(--font-mono)", fontSize: "3.3cqw", padding: "5cqw 5cqw 7cqw", clipPath: `polygon(0 0, 100% 0, ${zig})` }}>
        <div style={{ textAlign: "center", fontWeight: 700, letterSpacing: "0.2em", fontSize: "4cqw" }}>GITHUB WRAPPED</div>
        <div style={{ textAlign: "center", opacity: 0.7, fontSize: "2.8cqw", marginTop: "1cqw" }}>
          RECEIPT #{w.year} · @{w.user.login.toUpperCase()}
        </div>
        {line}
        {rows.map(([k, v]) => (
          <div key={k} className="flex items-baseline gap-2" style={{ margin: "1.2cqw 0" }}>
            <span style={{ textTransform: "uppercase" }}>{k}</span>
            <span className="flex-1" style={{ borderBottom: `1.5px dotted ${dark ? pal.fg : "#141414"}`, opacity: 0.4, transform: "translateY(-0.3em)" }} />
            <span style={{ fontWeight: 700 }}>{nf(v)}</span>
          </div>
        ))}
        {line}
        <div className="flex justify-between" style={{ fontWeight: 700, fontSize: "4.4cqw" }}>
          <span>TOTAL</span>
          <span>{nf(w.total)}</span>
        </div>
        <div className="flex justify-between" style={{ opacity: 0.75, marginTop: "1cqw" }}>
          <span>ACTIVE DAYS</span>
          <span>{w.activeDays}</span>
        </div>
        <div className="flex justify-between" style={{ opacity: 0.75 }}>
          <span>BEST STREAK</span>
          <span>{w.longestStreak.length}D</span>
        </div>
        <div className="mt-[4cqw] flex h-[9cqw] items-stretch justify-center gap-[0.5cqw]">
          {Array.from({ length: 34 }, (_, i) => (
            <div key={i} style={{ width: `${(((seed * (i + 3)) % 3) + 1) * 0.35}cqw`, background: dark ? pal.fg : "#141414" }} />
          ))}
        </div>
        <div style={{ textAlign: "center", fontSize: "2.7cqw", marginTop: "2cqw", letterSpacing: "0.15em" }}>THANK YOU FOR SHIPPING</div>
      </div>
    </motion.div>
  );
}

/** Avatar inside a spinning ring of text. */
function AvatarRing() {
  const { theme, pal, w } = useSlide();
  const ringText = `GITHUB WRAPPED ✦ ${w.year} ✦ @${w.user.login.toUpperCase()} ✦ `;
  const avatarRound = theme.id === "swiss" || theme.id === "arcade" ? 0 : theme.id === "zine" ? 6 : "50%";
  return (
    <motion.div initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={spring(theme, 0.1)} className="relative" style={{ width: "54cqw", height: "54cqw", alignSelf: "flex-start" }}>
      <svg viewBox="0 0 100 100" className="animate-spin-slow absolute inset-0 h-full w-full" aria-hidden>
        <defs>
          <path id="ring" d="M50,50 m-44,0 a44,44 0 1,1 88,0 a44,44 0 1,1 -88,0" />
        </defs>
        <text style={{ fontFamily: "var(--font-mono)", fontWeight: 700, fontSize: 6.4, letterSpacing: 1.2, fill: pal.fg }}>
          <textPath href="#ring" textLength={274}>
            {ringText.repeat(Math.max(1, Math.floor(60 / ringText.length)))}
          </textPath>
        </text>
      </svg>
      <img
        src={theme.id === "arcade" ? pixelAvatar(w.user.avatarUrl) : w.user.avatarUrl}
        alt=""
        crossOrigin="anonymous"
        className="absolute"
        style={{
          inset: "17%",
          width: "66%",
          height: "66%",
          objectFit: "cover",
          borderRadius: avatarRound,
          border: `1.2cqw solid ${pal.a}`,
          boxShadow: theme.id === "neon" ? `0 0 30px ${pal.a}` : theme.id === "zine" ? `4px 4px 0 ${pal.fg}` : undefined,
          imageRendering: theme.id === "arcade" ? "pixelated" : undefined,
        }}
      />
    </motion.div>
  );
}

/** Iso towers for a short series (weekdays, months); the highlight uses the accent. */
function IsoBars({ values, labels, hi, tile = 18, maxH = 80, delay = 0.6 }: { values: number[]; labels: string[]; hi: number; tile?: number; maxH?: number; delay?: number }) {
  const { pal } = useSlide();
  const lv = pal.bands ?? ["#ddd", "#bbb", "#999", "#777", "#555"];
  return (
    <div>
      <IsoGrid cells={values.map((v, c) => ({ c, r: 0, v: Math.max(v, 0.0001), color: c === hi ? pal.a : lv[2] }))} cols={values.length} rows={1} levels={lv} tile={tile} maxH={maxH} delay={delay} step={0.07} outline={`${pal.fg}55`} />
      <div className="flex justify-between" style={{ fontFamily: "var(--font-mono)", fontSize: "2.6cqw", marginTop: "1cqw", opacity: 0.75 }}>
        <span>{labels[0]}</span>
        <span style={{ fontWeight: 800, opacity: 1, color: pal.fg }}>▲ {labels[hi]}</span>
        <span>{labels[labels.length - 1]}</span>
      </div>
    </div>
  );
}

function IsoStreak({ length }: { length: number }) {
  const { pal } = useSlide();
  const n = Math.min(length, 42);
  const cells = Array.from({ length: n }, (_, i) => ({ c: i % 7, r: Math.floor(i / 7), v: 1, color: i % 7 === 6 ? pal.b : pal.a }));
  return (
    <div>
      <div style={{ width: "62%", margin: "0 auto" }}>
        <IsoGrid cells={cells} cols={7} rows={Math.max(1, Math.ceil(n / 7))} levels={pal.bands ?? []} tile={20} maxH={12} delay={0.7} step={0.06} outline={`${pal.fg}66`} />
      </div>
      {length > n && <Small delay={1.6}>+ {length - n} more days stacked out of frame</Small>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Copy                                                               */
/* ------------------------------------------------------------------ */

function totalQuip(n: number) {
  if (n === 0) return "A clean slate. Next year's going to be big.";
  if (n < 100) return "Every single one of them counted.";
  if (n < 500) return "A solid year of showing up.";
  if (n < 1500) return "Your green squares are doing great.";
  if (n < 3000) return "Your keyboard would like a word.";
  return "Okay, we're a little scared of you.";
}

/* ------------------------------------------------------------------ */
/*  Slides                                                             */
/* ------------------------------------------------------------------ */

type SlideId = "intro" | "total" | "day" | "month" | "streak" | "langs" | "repos" | "mix" | "persona" | "share";

function slideList(w: Wrapped): SlideId[] {
  const s: SlideId[] = ["intro", "total", "day", "month", "streak"];
  if (w.languages?.length) s.push("langs");
  if (w.repos?.length) s.push("repos");
  if (w.mix && w.mix.commits + w.mix.prs + w.mix.reviews + w.mix.issues > 0) s.push("mix");
  s.push("persona", "share");
  return s;
}

const MARQUEE: Record<SlideId, (w: Wrapped) => string> = {
  intro: (w) => `${w.year} wrapped`,
  total: () => "contributions",
  day: () => "the big one",
  month: (w) => MONTHS[w.bestMonth],
  streak: () => "don't break the chain",
  langs: () => "fluent in",
  repos: () => "top repos",
  mix: () => "the receipt",
  persona: (w) => w.persona.title,
  share: (w) => `@${w.user.login}`,
};

/** Standard layout: kicker on top, the story in the middle, a footer line at the bottom. */
function Layout({ kicker, children, foot }: { kicker?: string; children: ReactNode; foot?: ReactNode }) {
  return (
    <div className="flex h-full flex-col">
      {kicker && <Kicker label={kicker} />}
      <div className="flex flex-1 flex-col justify-center">{children}</div>
      {foot && <div className="flex flex-col gap-[3cqw]">{foot}</div>}
    </div>
  );
}

function SlideBody({ id, onAction }: { id: SlideId; onAction: Actions }) {
  const { w, theme, pal } = useSlide();
  switch (id) {
    case "intro":
      return (
        <Layout
          foot={
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }} className="flex items-center gap-2" style={{ fontFamily: "var(--font-mono)", fontSize: "3.4cqw", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>
              Tap to start
              <motion.span animate={{ x: [0, 8, 0] }} transition={{ repeat: Infinity, duration: 1.1 }}>
                →
              </motion.span>
            </motion.div>
          }
        >
          <AvatarRing />
          <div style={{ marginTop: "6cqw" }}>
            <Reveal size={fit(theme, w.user.name.split(" ")[0] + ",", 20, 92)} delay={0.35} lines={[`${w.user.name.split(" ")[0]},`]} />
            <Reveal size="11cqw" delay={0.5} lines={[`it's ${w.year}.`]} style={{ opacity: 0.9 }} />
          </div>
          <Small delay={1.1} style={{ marginTop: "4cqw" }}>
            Your year on GitHub, told loud.
          </Small>
        </Layout>
      );
    case "total":
      return (
        <Layout
          kicker="Contributions"
          foot={
            <>
              <Sticker>{w.activeDays} active days</Sticker>
              <Small delay={1.5}>{totalQuip(w.total)}</Small>
            </>
          }
        >
          <Reveal size="8cqw" lines={["This year you made"]} />
          {theme.id === "iso" ? (
            <>
              <div style={{ margin: "3cqw 0 1cqw" }}>
                <Hero value={w.total} max={26} />
              </div>
              <Reveal size="6cqw" delay={0.5} lines={["contributions. Here's the city they built."]} style={{ marginTop: "2cqw" }} />
              <div style={{ width: "88%", margin: "3cqw auto 0" }}>
                {(() => {
                  const y = yearCells(w.days);
                  return <IsoGrid cells={y.cells} cols={y.cols} rows={7} levels={pal.bands ?? []} tile={10} maxH={58} delay={0.7} step={0.014} sqrt />;
                })()}
              </div>
            </>
          ) : (
            <>
              <div style={{ margin: "3cqw 0 1cqw" }}>
                <Hero value={w.total} max={50} />
              </div>
              <Reveal size="8cqw" delay={0.6} lines={["contributions."]} style={{ marginTop: "2cqw" }} />
            </>
          )}
        </Layout>
      );
    case "day": {
      const top = w.weekday.indexOf(Math.max(...w.weekday));
      return (
        <Layout
          kicker="Biggest day"
          foot={
            <>
              {theme.id === "iso" ? (
                <div style={{ width: "62%", alignSelf: "center" }}>
                  <IsoBars values={w.weekday} labels={WEEKDAYS.map((d) => d.slice(0, 3))} hi={top} tile={20} maxH={20} delay={1.1} />
                </div>
              ) : (
                <Bars values={w.weekday} labels={WEEKDAYS.map((d) => d.slice(0, 2))} hi={top} height={82} delay={1.1} />
              )}
              <Small delay={1.6}>{WEEKDAYS[top]}s were your thing.</Small>
            </>
          }
        >
          <Reveal size="8cqw" lines={["Your biggest", "day was"]} />
          <div className="flex items-end gap-[5cqw]" style={{ marginTop: "6cqw" }}>
            <CalendarPage date={w.biggestDay.date} />
            <div className="min-w-0 pb-[2cqw]">
              <Hero value={w.biggestDay.count} max={24} delay={0.7} width={38} />
              <Small delay={1.1} style={{ marginTop: "6cqw" }}>
                contributions in a single day
              </Small>
            </div>
          </div>
        </Layout>
      );
    }
    case "month": {
      const pct = Math.round((w.months[w.bestMonth] / Math.max(w.total, 1)) * 100);
      return (
        <Layout kicker="Best month" foot={<Sticker rotate={5}>{pct}% of your whole year</Sticker>}>
          <Reveal size="8cqw" lines={["You peaked in"]} />
          <div style={{ marginTop: "3cqw" }}>
            <Hero text={MONTHS[w.bestMonth]} max={30} delay={0.2} />
          </div>
          <div style={{ marginTop: "8cqw" }}>
            {theme.id === "iso" ? (
              <div style={{ width: "78%", margin: "0 auto" }}>
                <IsoBars values={w.months} labels={MON} hi={w.bestMonth} tile={14} maxH={34} delay={0.7} />
              </div>
            ) : (
              <Bars values={w.months} labels={MON.map((m) => m[0])} hi={w.bestMonth} height={140} delay={0.7} showHi />
            )}
          </div>
        </Layout>
      );
    }
    case "streak":
      return (
        <Layout
          kicker="Longest streak"
          foot={
            w.longestStreak.length > 0 ? (
              <Small delay={0.6}>
                {fmtShort(w.longestStreak.start)} → {fmtShort(w.longestStreak.end)}, without missing a day.
              </Small>
            ) : (
              <Small delay={0.6}>The streak starts next year.</Small>
            )
          }
        >
          <Hero value={w.longestStreak.length} max={52} />
          <Reveal size="9cqw" delay={0.4} lines={["days in a row"]} style={{ marginTop: "2cqw", marginBottom: "7cqw" }} />
          {theme.id === "iso" ? <IsoStreak length={w.longestStreak.length} /> : <StreakTiles length={w.longestStreak.length} />}
        </Layout>
      );
    case "langs": {
      const [first] = w.languages!;
      const colored = theme.id !== "swiss" && theme.id !== "arcade" && theme.id !== "blueprint";
      const dark = theme.id === "neon" || theme.id === "contour";
      // GitHub's language colours: keep them, unless one would vanish on a dark slide (Lua's navy, C's grey)
      const langCol = (c: string) => (dark && lum(c) < 0.08 ? pal.b : c);
      return (
        <Layout kicker="Languages">
          <Reveal size="8cqw" lines={["You mostly spoke"]} />
          <div style={{ marginTop: "3cqw" }}>
            <Hero text={first.name} max={26} delay={0.25} />
          </div>
          <div className="flex items-center gap-[2cqw]" style={{ marginTop: "8cqw" }}>
            <Sticker delay={0.9} rotate={-4} style={colored ? { background: langCol(first.color), color: lum(langCol(first.color)) > 0.6 ? "#111" : "#fff" } : undefined}>
              {Math.round(first.share * 100)}% of your code
            </Sticker>
          </div>
          <div style={{ marginTop: "8cqw" }}>
            {/* styles that drop GitHub's colours get shades of their accent instead */}
            <LanguageMix delay={1.1} items={w.languages!.map((l, i) => ({ name: l.name, share: l.share, color: colored ? langCol(l.color) : `color-mix(in srgb, ${pal.a} ${100 - i * 18}%, #888)` }))} />
          </div>
        </Layout>
      );
    }
    case "repos": {
      const byCommits = w.reposRankedBy === "commits";
      const items = w.repos!.map((r) => ({ name: r.name.split("/")[1] ?? r.name, metric: byCommits ? `${nf(r.commits ?? 0)} commits` : `★ ${nf(r.stars)}`, lang: r.language }));
      return (
        <Layout kicker="Top repos" foot={<Small delay={2.4}>Ranked by {byCommits ? "your commits" : "stars"}. #1 was {items[0].name}.</Small>}>
          <Reveal size="12cqw" lines={["Where you", "lived"]} />
          <div style={{ marginTop: "8cqw" }}>
            <RepoCards items={items} />
          </div>
        </Layout>
      );
    }
    case "mix":
      return (
        <Layout kicker="The receipt">
          <Receipt />
        </Layout>
      );
    case "persona": {
      const words = w.persona.title.split(" ");
      const longest = words.reduce((a, b) => (b.length > a.length ? b : a), "");
      return (
        <Layout kicker="Your persona">
          <Reveal size="8cqw" lines={["Which makes you"]} />
          <Reveal size={fit(theme, longest, 22, 88)} delay={0.3} lines={words} style={{ ...theme.num.style, marginTop: "3cqw" }} />
          <Small delay={1.1} style={{ marginTop: "4cqw", fontSize: "5cqw" }}>
            {w.persona.line}
          </Small>
        </Layout>
      );
    }
    case "share":
      return <ShareSlide onAction={onAction} />;
  }
}

/* ------------------------------------------------------------------ */
/*  Share card                                                         */
/* ------------------------------------------------------------------ */

type Actions = { replay: () => void; setTheme: (t: ThemeId) => void; themeId: ThemeId };

export function ShareCard({ w, theme }: { w: Wrapped; theme: Theme }) {
  const pal = theme.palettes[0];
  const stats = [
    { k: "Longest streak", v: `${w.longestStreak.length}d` },
    { k: "Best month", v: MON[w.bestMonth] },
    { k: "Top language", v: w.languages?.[0]?.name ?? "—" },
  ];
  // The pixel font is about one em per character, much wider than its slide-fitting `num.w`.
  const pixel = theme.id === "arcade";
  const advance = pixel ? 0.98 : theme.num.w;
  return (
    <div className="relative overflow-hidden" style={{ background: pal.bg, color: pal.fg, aspectRatio: "9 / 16", width: "100%", containerType: "inline-size", borderRadius: theme.radius / 2 }}>
      {/* Decor is laid out for a full slide; shrink it to the card's size */}
      <div className="pointer-events-none absolute left-0 top-0" style={{ width: "161.3%", height: "161.3%", transform: "scale(0.62)", transformOrigin: "0 0" }}>
        <Decor theme={theme} pal={pal} word="" still />
      </div>
      <div className="relative z-10 flex h-full flex-col p-[7cqw]">
        <div style={{ fontFamily: theme.body, fontSize: "4cqw", fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>GitHub Wrapped {w.year}</div>
        <div className="mt-[6cqw] flex items-center gap-[4cqw]">
          <img src={w.user.avatarUrl} alt="" crossOrigin="anonymous" style={{ width: "20cqw", height: "20cqw", objectFit: "cover", borderRadius: theme.id === "swiss" || theme.id === "arcade" ? 0 : "50%", border: `1cqw solid ${pal.a}` }} />
          <div className="min-w-0">
            <div className="line-clamp-2 break-words" style={{ fontFamily: theme.display, fontSize: pixel ? "5cqw" : "7cqw", ...theme.heading(pal), textTransform: theme.upper ? "uppercase" : undefined }}>
              {w.user.name}
            </div>
            <div style={{ fontFamily: theme.body, fontSize: "4cqw", opacity: 0.8 }}>@{w.user.login}</div>
          </div>
        </div>
        <div className="my-auto">
          <div style={{ ...theme.num.style, ...heroFill(theme, pal), fontSize: `${Math.min(36, (pixel ? 76 : 82) / (nf(w.total).length * advance)).toFixed(1)}cqw`, lineHeight: 1, whiteSpace: "nowrap", paddingBottom: "0.1em" }}>{nf(w.total)}</div>
          <div style={{ fontFamily: theme.body, fontSize: "4.6cqw", fontWeight: 700 }}>contributions</div>
        </div>
        <div style={{ ...theme.heading(pal), ...theme.num.style, fontSize: "12cqw", textTransform: theme.upper ? "uppercase" : undefined }}>
          {w.persona.title}
        </div>
        <div className="mt-[5cqw] grid grid-cols-3 gap-[3cqw]" style={{ ...theme.panel(pal), ...(theme.id === "zine" ? { background: "#fffbe8", color: "#1b1b1b" } : {}), padding: "4cqw", borderRadius: theme.radius / 3 }}>
          {stats.map((s) => (
            <div key={s.k}>
              <div style={{ ...theme.num.style, fontSize: `${Math.min(8, (pixel ? 21 : 23) / (s.v.length * advance)).toFixed(1)}cqw`, lineHeight: 1, whiteSpace: "nowrap" }}>{s.v}</div>
              <div style={{ fontFamily: theme.body, fontSize: "3.2cqw", opacity: 0.75, marginTop: "1cqw", textTransform: "uppercase", letterSpacing: "0.05em" }}>{s.k}</div>
            </div>
          ))}
        </div>
        <div style={{ fontFamily: theme.body, fontSize: "3.2cqw", opacity: 0.7, marginTop: "4cqw" }}>{theme.name} style · github wrapped</div>
      </div>
    </div>
  );
}


/** Web composers can't be handed a picture by a site, so we copy it first and the person pastes. */
const PLATFORMS: { name: string; href: (link: string, text: string) => string }[] = [
  { name: "X", href: (l, t) => `https://x.com/intent/post?text=${t}&url=${l}` },
  { name: "LinkedIn", href: (l) => `https://www.linkedin.com/sharing/share-offsite/?url=${l}` },
  { name: "WhatsApp", href: (l, t) => `https://wa.me/?text=${t}%20${l}` },
  { name: "Instagram", href: () => "https://www.instagram.com/" },
  { name: "Facebook", href: (l) => `https://www.facebook.com/sharer/sharer.php?u=${l}` },
  { name: "Reddit", href: (l, t) => `https://www.reddit.com/submit?url=${l}&title=${t}` },
  { name: "Telegram", href: (l, t) => `https://t.me/share/url?url=${l}&text=${t}` },
];

function ShareSlide({ onAction }: { onAction: Actions }) {
  const { w, theme, pal } = useSlide();
  const cardRef = useRef<HTMLDivElement>(null);
  const [png, setPng] = useState<Blob | null>(null);
  const [failed, setFailed] = useState(false);
  const [open, setOpen] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const fileName = `github-wrapped-${w.user.login}-${w.year}.png`;
  const text = `My ${w.year} GitHub Wrapped: ${nf(w.total)} contributions. ${w.persona.title}.`;
  const link = () => `${window.location.origin}/?u=${encodeURIComponent(w.user.login)}&theme=${onAction.themeId}`;

  // Draw the picture ahead of the tap: share sheets and the clipboard only accept a file straight away.
  useEffect(() => {
    let live = true;
    const timer = setTimeout(async () => {
      const node = cardRef.current;
      if (!node) return;
      try {
        await document.fonts.ready;
        const options = { canvasWidth: 1080, canvasHeight: 1920, pixelRatio: 1, cacheBust: true };
        await toBlob(node, options); // Safari can leave images out of the first pass
        const blob = await toBlob(node, options);
        if (!blob) throw new Error("empty image");
        if (live) setPng(blob);
      } catch (e) {
        console.error(e);
        if (live) setFailed(true);
      }
    }, 900);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, []);

  // Escape closes the share panel rather than the whole story.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopImmediatePropagation();
      setOpen(false);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [open]);

  const file = png ? new File([png], fileName, { type: "image/png" }) : null;
  const canShareFile = !!file && typeof navigator !== "undefined" && !!navigator.canShare?.({ files: [file] });

  const download = () => {
    if (!png) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(png);
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    setMsg("Picture saved.");
  };

  const shareFile = async () => {
    if (!file) return;
    try {
      await navigator.share({ files: [file], text: `${text} ${link()}` });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setMsg("Sharing didn't work here. Save the picture instead.");
    }
  };

  const post = (p: (typeof PLATFORMS)[number]) => {
    if (!png) return;
    if (p.name === "Instagram") {
      // Instagram's site only takes uploads, not a paste.
      download();
      window.open(p.href("", ""), "_blank", "noopener");
      setMsg("Picture saved. Upload it from Instagram.");
      return;
    }
    // Start the copy while this page still has focus, then open the platform.
    const copied = typeof ClipboardItem !== "undefined" && "clipboard" in navigator ? navigator.clipboard.write([new ClipboardItem({ "image/png": png })]) : Promise.reject();
    window.open(p.href(encodeURIComponent(link()), encodeURIComponent(text)), "_blank", "noopener");
    copied.then(
      () => setMsg(`Picture copied. Paste it into your ${p.name} post.`),
      () => {
        download();
        setMsg(`Picture saved. Attach it to your ${p.name} post.`);
      },
    );
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link());
      setMsg("Link copied.");
    } catch {
      setMsg(link());
    }
  };

  const font = theme.id === "arcade" ? "var(--font-mono)" : theme.body;
  const btn: CSSProperties = {
    fontFamily: font,
    fontWeight: 800,
    fontSize: "3.6cqw",
    padding: "3cqw 4cqw",
    whiteSpace: "nowrap",
    borderRadius: theme.radius ? 999 : 0,
    textTransform: theme.upper ? "uppercase" : undefined,
  };
  const chip: CSSProperties = { fontFamily: "var(--font-mono)", fontSize: "3.2cqw", fontWeight: 700, padding: "3cqw 1cqw", borderRadius: 10, border: "1px solid #ffffff33", background: "#ffffff14" };

  return (
    <div className="flex h-full flex-col items-center gap-[3.5cqw]">
      {/* the card takes whatever height the controls leave, on any screen */}
      <div className="flex min-h-0 w-full flex-1 items-center justify-center" style={{ containerType: "size" }}>
        <motion.div initial={{ scale: 0.6, rotate: -10, y: 60, opacity: 0 }} animate={{ scale: 1, rotate: theme.id === "zine" ? -1.5 : 0, y: 0, opacity: 1 }} transition={spring(theme, 0.15)} style={{ width: "min(100cqw, 56.25cqh)", boxShadow: "0 24px 60px #0007" }}>
          <div ref={cardRef}>
            <ShareCard w={w} theme={theme} />
          </div>
        </motion.div>
      </div>

      <div data-no-tap className="grid w-full grid-cols-5 gap-[1.6cqw]" role="group" aria-label="Card style">
        {THEME_IDS.map((id) => {
          const T = THEMES[id];
          const tp = T.palettes[0];
          return (
            <button
              key={id}
              onClick={() => onAction.setTheme(id)}
              aria-pressed={id === onAction.themeId}
              style={{ fontFamily: "var(--font-mono)", fontSize: "2.8cqw", fontWeight: 700, padding: "2cqw 0", borderRadius: 999, background: tp.bg, color: tp.fg, border: "1px solid #ffffff55", outline: id === onAction.themeId ? `3px solid ${pal.fg}` : "none", outlineOffset: 1 }}
            >
              {T.name}
            </button>
          );
        })}
        <button onClick={onAction.replay} style={{ fontSize: "3.6cqw", borderRadius: 999, border: `2px solid ${pal.fg}55` }} aria-label="Replay the story">
          ↺
        </button>
      </div>

      <div data-no-tap className="flex w-full justify-center gap-[2.4cqw]">
        <button onClick={() => (setMsg(null), setOpen(true))} disabled={!png} style={{ ...btn, background: pal.fg, color: pal.bg, opacity: png ? 1 : 0.6 }}>
          {png ? "Share my card" : failed ? "Couldn't draw it" : "Drawing…"}
        </button>
        <button onClick={download} disabled={!png} style={{ ...btn, border: `2px solid ${pal.fg}`, opacity: png ? 1 : 0.6 }}>
          Save image
        </button>
      </div>
      {!open && (msg || failed) && (
        <div role="status" style={{ fontFamily: "var(--font-mono)", fontSize: "3cqw", textAlign: "center" }}>
          {failed ? "Take a screenshot of the card instead." : msg}
        </div>
      )}

      <AnimatePresence>
        {open && (
          <motion.div data-no-tap role="dialog" aria-label="Share your card" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 400, damping: 36 }} className="absolute inset-x-0 bottom-0 z-[20] rounded-t-[28px] bg-[#111] p-[5cqw] text-white shadow-2xl">
            <div className="mb-[3cqw] flex items-center justify-between">
              <div style={{ fontSize: "5cqw", fontWeight: 800 }}>Share your card</div>
              <button onClick={() => (setMsg(null), setOpen(false))} aria-label="Close share panel" style={{ fontSize: "5cqw", padding: "0 2cqw" }}>
                ✕
              </button>
            </div>
            {canShareFile && (
              <button onClick={shareFile} className="mb-[2.4cqw] w-full" style={{ ...chip, fontSize: "3.8cqw", background: "#fff", color: "#111" }}>
                Share the picture to an app…
              </button>
            )}
            <div className="grid grid-cols-4 gap-[2cqw]">
              {PLATFORMS.map((p) => (
                <button key={p.name} onClick={() => post(p)} style={chip}>
                  {p.name}
                </button>
              ))}
              <button onClick={copyLink} style={chip}>
                Copy link
              </button>
            </div>
            <div role="status" className="mt-[3cqw] break-words" style={{ fontSize: "3.2cqw", lineHeight: 1.4, opacity: 0.8, minHeight: "9cqw" }}>
              {msg ?? "Your picture is copied so you can paste it into the post. For Instagram it is saved to upload."}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Slide transitions per style                                        */
/* ------------------------------------------------------------------ */

type Nav = { i: number; dir: 1 | -1; x: number; y: number; r: number; seq: number };

function enterVariants(theme: Theme): Variants {
  const exit = { opacity: 1, transition: { duration: 0.9 } }; // old slide stays put under the new one
  switch (theme.enter) {
    case "circle":
      return {
        initial: (n: Nav) => ({ clipPath: `circle(0px at ${n.x}px ${n.y}px)` }),
        animate: (n: Nav) => ({ clipPath: `circle(${n.r}px at ${n.x}px ${n.y}px)`, transition: { duration: 0.75, ease: [0.65, 0, 0.35, 1] as const } }),
        exit,
      };
    case "wipe":
      return {
        initial: (n: Nav) => ({ clipPath: n.dir > 0 ? "inset(0% 0% 0% 100%)" : "inset(0% 100% 0% 0%)" }),
        animate: { clipPath: "inset(0% 0% 0% 0%)", transition: { duration: 0.6, ease: [0.85, 0, 0.15, 1] as const } },
        exit,
      };
    case "blur":
      return {
        initial: { opacity: 0, filter: "blur(28px)", scale: 1.08 },
        animate: { opacity: 1, filter: "blur(0px)", scale: 1, transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as const } },
        exit: { opacity: 0, filter: "blur(20px)", transition: { duration: 0.6 } },
      };
    case "iris":
      return {
        initial: (n: Nav) => ({ clipPath: `circle(0px at ${n.x}px ${n.y}px)` }),
        animate: (n: Nav) => ({ clipPath: `circle(${n.r}px at ${n.x}px ${n.y}px)`, transition: { duration: 0.6, ease: (t: number) => Math.floor(t * 8) / 8 } }),
        exit: { opacity: 1, transition: { duration: 0.7 } },
      };
    case "slap":
      return {
        initial: (n: Nav) => ({ y: "105%", rotate: n.dir * 7, boxShadow: "0 0 0 #0000" }),
        animate: { y: "0%", rotate: 0, boxShadow: "0 -10px 40px #0005", transition: { type: "spring", stiffness: 220, damping: 22 } },
        exit,
      };
    case "cube":
      return {
        initial: (n: Nav) => ({ rotateY: n.dir > 0 ? 90 : -90, transformOrigin: n.dir > 0 ? "0% 50%" : "100% 50%", transformPerspective: 1100, filter: "brightness(.7)" }),
        animate: { rotateY: 0, filter: "brightness(1)", transition: { duration: 0.75, ease: [0.65, 0, 0.35, 1] as const } },
        exit: (n: Nav) => ({ rotateY: n.dir > 0 ? -90 : 90, transformOrigin: n.dir > 0 ? "100% 50%" : "0% 50%", transformPerspective: 1100, filter: "brightness(.6)", transition: { duration: 0.75, ease: [0.65, 0, 0.35, 1] as const } }),
      };
    case "draw":
      return {
        initial: (n: Nav) => ({ clipPath: n.dir > 0 ? "inset(0% 0% 100% 0%)" : "inset(100% 0% 0% 0%)" }),
        animate: { clipPath: "inset(0% 0% 0% 0%)", transition: { duration: 0.7, ease: [0.7, 0, 0.2, 1] as const } },
        exit: { opacity: 1, transition: { duration: 0.8 } },
      };
    case "shine":
      return {
        initial: { opacity: 0, scale: 0.92, rotate: -2, filter: "brightness(1.8) saturate(1.6)" },
        animate: { opacity: 1, scale: 1, rotate: 0, filter: "brightness(1) saturate(1)", transition: { type: "spring", stiffness: 200, damping: 20 } },
        exit: { opacity: 0, scale: 1.05, filter: "brightness(1.6)", transition: { duration: 0.5 } },
      };
    case "melt":
      return {
        initial: { opacity: 0, filter: "blur(26px) saturate(1.8)", scale: 1.12 },
        animate: { opacity: 1, filter: "blur(0px) saturate(1)", scale: 1, transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] as const } },
        exit: { opacity: 0, filter: "blur(16px)", scale: 0.96, transition: { duration: 0.6 } },
      };
  }
}


/* ------------------------------------------------------------------ */
/*  The story player                                                   */
/* ------------------------------------------------------------------ */

const iconBtn: CSSProperties = { width: 34, height: 34, borderRadius: 999, display: "grid", placeItems: "center", background: "rgba(0,0,0,.28)", backdropFilter: "blur(10px)", WebkitBackdropFilter: "blur(10px)", color: "#fff", border: "1px solid rgba(255,255,255,.25)" };

export default function Story({ data, initialTheme, onExit }: { data: Wrapped; initialTheme: ThemeId; onExit: () => void }) {
  const slides = useMemo(() => slideList(data), [data]);
  const [themeId, setThemeId] = useState<ThemeId>(initialTheme);
  const theme = THEMES[themeId];
  const frameRef = useRef<HTMLDivElement>(null);
  const [nav, setNav] = useState<Nav>({ i: 0, dir: 1, x: 0, y: 0, r: 2000, seq: 0 });
  const [paused, setPaused] = useState(false);
  const [picker, setPicker] = useState(false);
  const progress = useMotionValue(0);

  const go = useCallback(
    (to: number, x?: number, y?: number) => {
      setNav((n) => {
        if (to < 0 || to >= slides.length || to === n.i) return n;
        const rect = frameRef.current?.getBoundingClientRect();
        const W = rect?.width ?? 400;
        const H = rect?.height ?? 800;
        const ox = x ?? (to > n.i ? W * 0.85 : W * 0.15);
        const oy = y ?? H * 0.5;
        const r = Math.hypot(Math.max(ox, W - ox), Math.max(oy, H - oy)) + 20;
        return { i: to, dir: to > n.i ? 1 : -1, x: ox, y: oy, r, seq: n.seq + 1 };
      });
    },
    [slides.length],
  );

  const isLast = nav.i === slides.length - 1;
  const stopped = paused || picker;
  useEffect(() => {
    progress.set(0);
  }, [nav.i, themeId, progress]);
  useEffect(() => {
    if (stopped) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = document.hidden ? 0 : now - last;
      last = now;
      const p = Math.min(1, progress.get() + dt / DURATION);
      progress.set(p);
      if (p >= 1) {
        if (!isLast) go(nav.i + 1);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [stopped, nav.i, isLast, go, progress]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(nav.i + 1);
      else if (e.key === "ArrowLeft") go(nav.i - 1);
      else if (e.key === " ") {
        if ((e.target as HTMLElement).closest("button:focus-visible")) return;
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key === "Escape") onExit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, nav.i, onExit]);

  // Tap left/right, hold to pause.
  const press = useRef<{ held: boolean; timer?: ReturnType<typeof setTimeout> } | null>(null);
  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest("[data-no-tap]")) return;
    const p: NonNullable<typeof press.current> = { held: false };
    p.timer = setTimeout(() => {
      p.held = true;
      setPaused(true);
    }, HOLD_MS);
    press.current = p;
  };
  const onUp = (e: React.PointerEvent) => {
    const p = press.current;
    press.current = null;
    if (!p) return;
    clearTimeout(p.timer);
    if (p.held) return setPaused(false);
    const rect = frameRef.current!.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    if (x < 0 || x > rect.width) return; // outside the frame on desktop
    if (picker) return setPicker(false);
    if (x < rect.width * 0.3) go(nav.i - 1, x, y);
    else go(nav.i + 1, x, y);
  };
  const setTheme = useCallback((t: ThemeId) => {
    setThemeId(t);
    setPicker(false);
    const url = new URL(window.location.href);
    url.searchParams.set("theme", t);
    window.history.replaceState(null, "", url);
  }, []);

  const actions: Actions = { replay: () => go(0), setTheme, themeId };
  const id = slides[nav.i];
  const pal = theme.palettes[nav.i % theme.palettes.length];
  const variants = enterVariants(theme);

  return (
    <div
      className="fixed inset-0 flex select-none items-center justify-center overflow-hidden"
      style={{ touchAction: "manipulation", background: "#000" }}
      onPointerDown={onDown}
      onPointerUp={onUp}
      onPointerCancel={() => {
        if (press.current) clearTimeout(press.current.timer);
        press.current = null;
        setPaused(false);
      }}
      onContextMenu={(e) => e.preventDefault()}
      data-paused={stopped || undefined}
    >
      {/* Desktop: the current slide's colour glows behind the phone-shaped frame */}
      <motion.div aria-hidden className="pointer-events-none absolute inset-[-10%]" animate={{ opacity: 0.55 }} style={{ background: pal.bg, filter: "blur(80px)" }} key={`glow-${nav.seq}-${themeId}`} initial={{ opacity: 0 }} transition={{ duration: 0.8 }} />

      <button data-no-tap aria-label="Previous" onClick={() => go(nav.i - 1)} className="story-arrow left" style={iconBtn}>
        ←
      </button>
      <button data-no-tap aria-label="Next" onClick={() => go(nav.i + 1)} className="story-arrow right" style={iconBtn}>
        →
      </button>

      <div ref={frameRef} className="story-frame relative overflow-hidden" style={{ containerType: "inline-size", perspective: 1200 }}>
        <AnimatePresence initial custom={nav}>
          <motion.div
            key={`${nav.seq}-${themeId}`}
            custom={nav}
            variants={variants}
            initial="initial"
            animate="animate"
            exit="exit"
            className="absolute inset-0 overflow-hidden"
            style={{ background: pal.bg, color: pal.fg, zIndex: nav.seq + 1, willChange: "clip-path, transform" }}
          >
            <SlideCtx.Provider value={{ theme, pal, w: data, n: nav.i, count: slides.length }}>
              <Decor theme={theme} pal={pal} word={MARQUEE[id](data)} />
              <div className={`relative z-10 h-full px-[7cqw] pt-[21cqw] ${id === "share" ? "pb-[17cqw]" : "pb-[24cqw]"}`}>
                <SlideBody id={id} onAction={actions} />
              </div>
            </SlideCtx.Provider>
          </motion.div>
        </AnimatePresence>

        {/* Top scrim so the controls read on any colour */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-[999] h-24" style={{ background: "linear-gradient(rgba(0,0,0,.32), transparent)" }} />

        {/* Progress */}
        <div className="absolute inset-x-0 top-0 z-[1000] flex gap-[3px] px-3 pt-3" aria-label={`Slide ${nav.i + 1} of ${slides.length}`}>
          {slides.map((s, i) => (
            <div key={s} className="h-[4px] flex-1 overflow-hidden rounded-full" style={{ background: "rgba(255,255,255,.35)" }}>
              {i < nav.i ? <div className="h-full w-full bg-white" /> : i === nav.i ? <motion.div className="h-full w-full origin-left bg-white" style={{ scaleX: progress }} /> : null}
            </div>
          ))}
        </div>

        {/* Top bar */}
        <div className="absolute inset-x-0 top-[22px] z-[1000] flex items-center gap-2 px-3 text-white">
          <img src={data.user.avatarUrl} alt="" className="h-7 w-7 rounded-full border border-white/50 object-cover" />
          <div className="min-w-0 leading-tight" style={{ fontFamily: "var(--font-mono)", textShadow: "0 1px 4px #0006" }}>
            <div className="truncate text-[12px] font-bold">@{data.user.login}</div>
            <div className="text-[10px] opacity-80">GitHub Wrapped {data.year}</div>
          </div>
          <div className="flex-1" />
          <button data-no-tap onClick={() => setPicker((p) => !p)} className="flex h-[34px] items-center gap-1.5 rounded-full px-3" style={{ ...iconBtn, width: "auto", display: "flex", fontFamily: "var(--font-mono)", fontSize: 12, fontWeight: 700 }}>
            <span className="flex -space-x-1">
              {theme.palettes.slice(0, 3).map((pp, i) => (
                <span key={i} className="h-3 w-3 rounded-full border border-white/70" style={{ background: pp.bg }} />
              ))}
            </span>
            {theme.name}
          </button>
          <button data-no-tap onClick={() => setPaused((p) => !p)} aria-label={paused ? "Play" : "Pause"} style={{ ...iconBtn, fontSize: 11 }}>
            {paused ? "▶" : "❚❚"}
          </button>
          <button data-no-tap onClick={onExit} aria-label="Close" style={{ ...iconBtn, fontSize: 15 }}>
            ✕
          </button>
        </div>

        {/* Style picker sheet */}
        <AnimatePresence>
          {picker && (
            <>
              <motion.div data-no-tap className="absolute inset-0 z-[1001] bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setPicker(false)} />
              <motion.div data-no-tap initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 400, damping: 36 }} className="absolute inset-x-0 bottom-0 z-[1002] rounded-t-[28px] bg-[#111] p-5 text-white">
                <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/30" />
                <div className="mb-1 text-xl font-extrabold">Pick a style</div>
                <div className="mb-4 text-sm opacity-70">
                  Your story starts in a random style. Switch to any of them.
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {THEME_IDS.map((t) => {
                    const T = THEMES[t];
                    const p = T.palettes[0];
                    return (
                      <button key={t} onClick={() => setTheme(t)} className="relative overflow-hidden p-3 text-left" style={{ background: p.bg, color: p.fg, borderRadius: Math.min(T.radius, 16), outline: t === themeId ? `3px solid ${p.a}` : "none", outlineOffset: 2, minHeight: 92 }}>
                        <div style={{ ...T.num.style, fontSize: 26, textTransform: T.upper ? "uppercase" : undefined }}>{T.name}</div>
                        <div style={{ fontFamily: "var(--font-mono)", fontSize: 10, opacity: 0.85, marginTop: 4 }}>{T.blurb}</div>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {paused && (
            <motion.div initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="pointer-events-none absolute left-1/2 top-1/2 z-[1000] -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/60 px-4 py-2 text-sm font-bold text-white backdrop-blur">
              Paused
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
