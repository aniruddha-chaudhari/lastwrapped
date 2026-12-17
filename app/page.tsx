"use client";

import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useInView,
} from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ThemeId, Wrapped } from "@/lib/types";
import { THEME_IDS } from "@/lib/types";
import Story from "./story";
import { THEMES } from "./themes";

type Phase =
  | { k: "boot" }
  | { k: "landing"; error?: string }
  | { k: "loading"; u: string }
  | { k: "story"; data: Wrapped; theme: ThemeId };

const LOADING_LINES = [
  "Counting commits",
  "Finding your biggest day",
  "Measuring streaks",
  "Judging your languages",
  "Picking your style",
  "Rolling the credits",
];

// One demo per style, so people can see the auto-pick at work.
const STYLE_DEMOS: { id: ThemeId; u: string; who: string }[] = [
  { id: "contour", u: "demo", who: "Steady Builder" },
  { id: "iso", u: "demo-machine", who: "Machine" },
  { id: "pop", u: "demo-streak", who: "Streak Keeper" },
  { id: "swiss", u: "demo-reviewer", who: "Reviewer" },
  { id: "neon", u: "demo-goblin", who: "Weekend Goblin" },
  { id: "arcade", u: "demo-hunter", who: "Bug Hunter" },
  { id: "zine", u: "demo-polyglot", who: "Polyglot" },
  { id: "blueprint", u: "demo-architect", who: "Architect" },
  { id: "holo", u: "demo-star", who: "Rising Star" },
];

export default function Home() {
  const [phase, setPhase] = useState<Phase>({ k: "boot" });
  const [input, setInput] = useState("");
  const lastTheme = useRef<ThemeId | null>(null);

  // Bumped on every navigation, so a slow lookup can't override where the user went next.
  const request = useRef(0);

  const load = useCallback(async (u: string, push = true, theme?: ThemeId) => {
    const name = u
      .trim()
      .replace(/^(https?:\/\/)?(www\.)?github\.com\//i, "")
      .replace(/^@/, "")
      .split(/[/?#]/)[0];
    if (!name) return;
    if (push) {
      const url = new URL(window.location.href);
      url.search = `?u=${encodeURIComponent(name)}${theme ? `&theme=${theme}` : ""}`;
      window.history.pushState(null, "", url);
    }
    const id = ++request.current;
    setPhase({ k: "loading", u: name });
    const minWait = new Promise((r) => setTimeout(r, 1600)); // let the loading screen land
    try {
      const res = await fetch(`/api/wrapped?u=${encodeURIComponent(name)}`);
      // A host timeout or crash page is HTML, not JSON.
      const json = await res.json().catch(() => null);
      await minWait;
      if (id !== request.current) return;
      if (!res.ok || !json) throw new Error(json?.error ?? "Something went wrong. Try again in a moment.");
      // A link that names a style keeps it. Otherwise roll one, never the same twice running.
      const asked = new URLSearchParams(window.location.search).get("theme") as ThemeId | null;
      const pool = THEME_IDS.filter((t) => t !== lastTheme.current);
      const style = asked && THEME_IDS.includes(asked) ? asked : pool[Math.floor(Math.random() * pool.length)];
      lastTheme.current = style;
      setPhase({ k: "story", data: json as Wrapped, theme: style });
    } catch (e) {
      await minWait;
      if (id !== request.current) return;
      setPhase({ k: "landing", error: (e as Error).message });
    }
  }, []);

  useEffect(() => {
    const sp = new URLSearchParams(window.location.search);
    const u = sp.get("u");
    if (u) load(u, false);
    else setPhase({ k: "landing" });
    const onPop = () => {
      const sp2 = new URLSearchParams(window.location.search);
      const u2 = sp2.get("u");
      if (u2) load(u2, false);
      else {
        request.current++;
        setPhase({ k: "landing" });
      }
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [load]);

  const exit = useCallback(() => {
    window.history.pushState(null, "", "/");
    setPhase({ k: "landing" });
  }, []);

  // Until we've read the URL, show nothing, so a shared /?u= link never flashes the landing page.
  if (phase.k === "boot")
    return (
      <main className="min-h-[100dvh]" style={{ background: "#1F1F1F" }} />
    );
  if (phase.k === "story")
    return <Story data={phase.data} initialTheme={phase.theme} onExit={exit} />;

  return (
    <AnimatePresence mode="wait">
      {phase.k === "loading" ? (
        <Loading key="loading" u={phase.u} />
      ) : (
        <Landing
          key="landing"
          error={phase.error}
          input={input}
          setInput={setInput}
          onGo={(u: string, t?: ThemeId) => load(u, true, t)}
        />
      )}
    </AnimatePresence>
  );
}

/* ------------------------------------------------------------------ */

/* ------------------------------------------------------------------ */
/*  Landing page                                                       */
/*  A plain full-width page in the story's Swiss look: black, paper    */
/*  and red, heavy uppercase type, grid lines and a scrolling strip.   */
/* ------------------------------------------------------------------ */

const SWISS = THEMES.swiss;
const BLACK = "#0a0a0a";
const PAPER = "#f2efe8";
const RED = "#e4002b";
const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const RISE = [0.85, 0, 0.15, 1] as const; // the Swiss slides' own text rise
const nf = (n: number) => n.toLocaleString("en-US");
const PAD = "px-[clamp(20px,5vw,72px)]";

function useDemo() {
  const [w, setW] = useState<Wrapped | null>(null);
  useEffect(() => {
    let live = true;
    fetch("/api/wrapped?u=demo")
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => live && j && setW(j as Wrapped))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return w;
}

const display: React.CSSProperties = {
  fontFamily: "var(--font-swiss)",
  fontWeight: 900,
  letterSpacing: "-0.035em",
  wordSpacing: "0.12em",
  lineHeight: 0.88,
  textTransform: "uppercase",
};
const mono: React.CSSProperties = { fontFamily: "var(--font-mono)" };

function Label({
  children,
  color = RED,
}: {
  children: React.ReactNode;
  color?: string;
}) {
  return (
    <div
      style={{
        ...mono,
        color,
        fontSize: 13,
        fontWeight: 700,
        letterSpacing: "0.14em",
        textTransform: "uppercase",
      }}
    >
      {children}
    </div>
  );
}

function Rise({
  lines,
  size,
  delay = 0,
  inView,
  as = "h2",
}: {
  lines: string[];
  size: string;
  delay?: number;
  inView?: boolean;
  as?: "h1" | "h2";
}) {
  const trigger = inView
    ? { whileInView: "show", viewport: { once: true, amount: 0.4 } }
    : { animate: "show" };
  const Tag = as === "h1" ? motion.h1 : motion.h2;
  return (
    <Tag initial="hide" {...trigger} style={{ ...display, fontSize: size }}>
      {lines.map((l, i) => (
        <span
          key={i}
          className="block overflow-hidden"
          style={{ paddingBottom: "0.08em", marginBottom: "-0.08em" }}
        >
          <motion.span
            className="block"
            variants={{
              hide: { y: "110%" },
              show: {
                y: "0%",
                transition: {
                  duration: 0.55,
                  delay: delay + i * 0.08,
                  ease: RISE,
                },
              },
            }}
          >
            {l}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}

const SECTION = `${PAD} py-[clamp(80px,13vh,144px)]`;

function Landing({
  error,
  input,
  setInput,
  onGo,
}: {
  error?: string;
  input: string;
  setInput: (s: string) => void;
  onGo: (u: string, theme?: ThemeId) => void;
}) {
  const demo = useDemo();
  const year = demo?.year ?? new Date().getUTCFullYear();
  const line = `${PAPER}22`;
  return (
    <MotionConfig reducedMotion="user">
      <motion.main
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0, transition: { duration: 0.2 } }}
        style={{ background: BLACK, color: PAPER }}
      >
        <header
          className={`flex items-center justify-between ${PAD} py-5`}
          style={{ borderBottom: `1px solid ${line}` }}
        >
          <div
            style={{
              ...mono,
              fontSize: 13,
              fontWeight: 700,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
            }}
          >
            GitHub Wrapped
          </div>
          <button
            onClick={() => onGo("demo")}
            className="gw-press min-h-[44px] px-1 underline underline-offset-4"
            style={{
              ...mono,
              fontSize: 13,
              fontWeight: 700,
              textDecorationColor: `${PAPER}66`,
            }}
          >
            See the demo
          </button>
        </header>

        {/* 1. Cover */}
        <section
          className={`relative isolate flex min-h-[calc(100dvh-85px)] items-center justify-between overflow-hidden gap-[clamp(40px,5vw,96px)] ${PAD} py-[clamp(40px,8vh,96px)]`}
        >
          <Lava />
          <div className="relative min-w-0 flex-1">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.3, delay: 0.1 }}
            >
              <Label>Wrapped {year}</Label>
            </motion.div>
            <div className="mt-7">
              <Rise
                as="h1"
                lines={["Your year,", "told loud."]}
                size="clamp(48px, min(7vw, 13vh), 120px)"
                delay={0.15}
              />
            </div>
            <motion.p
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.45, ease: EASE_OUT }}
              className="mt-8 max-w-[44ch]"
              style={{
                ...mono,
                fontSize: 16,
                lineHeight: 1.6,
                color: `${PAPER}b3`,
              }}
            >
              Type a GitHub username. Get its year as a short story.
            </motion.p>
            <motion.form
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.55, ease: EASE_OUT }}
              onSubmit={(e) => {
                e.preventDefault();
                if (!input.trim())
                  document.getElementById("gw-username")?.focus();
                else onGo(input);
              }}
              className="mt-10 flex w-full max-w-[560px] flex-col gap-3 sm:flex-row"
            >
              <label
                className="flex flex-1 items-stretch bg-[#0a0a0a] transition-colors focus-within:border-[#f2efe8]"
                style={{ border: `1px solid ${PAPER}55` }}
              >
                <span
                  className="flex items-center pl-4"
                  style={{ ...mono, fontSize: 16, color: `${PAPER}80` }}
                >
                  github.com/
                </span>
                <input
                  id="gw-username"
                  aria-label="Your GitHub username"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="username"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  autoComplete="off"
                  className="min-w-0 flex-1 bg-transparent py-4 pr-4 outline-none placeholder:text-[#f2efe8]/30"
                  style={{
                    ...mono,
                    fontSize: 16,
                    fontWeight: 700,
                    color: PAPER,
                  }}
                />
              </label>
              <button
                type="submit"
                className="gw-press flex min-h-[56px] items-center justify-center gap-3 whitespace-nowrap px-6"
                style={{
                  background: RED,
                  color: "#fff",
                  ...mono,
                  fontSize: 15,
                  fontWeight: 700,
                  letterSpacing: "0.04em",
                }}
              >
                Wrap my year <span aria-hidden>→</span>
              </button>
            </motion.form>
            {error && (
              <div
                role="alert"
                className="mt-4"
                style={{
                  ...mono,
                  fontSize: 14,
                  fontWeight: 700,
                  color: "#ff6b7d",
                }}
              >
                {error}
              </div>
            )}
          </div>
        </section>

        {/* 2. One number */}
        <section
          className={SECTION}
          style={{ borderTop: `1px solid ${PAPER}22` }}
        >
          <Label>The demo&apos;s year</Label>
          <BigNumber value={demo?.total ?? 0} />
          <div style={{ ...display, fontSize: "clamp(28px, 4.2vw, 64px)" }}>
            contributions in {year}.
          </div>
        </section>

        {/* 3. Styles */}
        <section className={SECTION}>
          <Label>Nine styles</Label>
          <div className="mt-7">
            <Rise
              lines={["Pick a look."]}
              size="clamp(40px, 5.5vw, 88px)"
              inView
            />
          </div>
          <motion.ul
            initial="hide"
            whileInView="show"
            viewport={{ once: true, amount: 0.25 }}
            variants={{ show: { transition: { staggerChildren: 0.03 } } }}
            className="mt-14 grid grid-cols-1 sm:grid-cols-3"
            style={{
              borderTop: `1px solid ${line}`,
              borderLeft: `1px solid ${line}`,
            }}
          >
            {STYLE_DEMOS.map((s, i) => {
              const T = THEMES[s.id];
              const w = (s.id === "arcade" ? 1.3 : T.num.w) * T.name.length;
              return (
                <motion.li
                  key={s.id}
                  style={{
                    containerType: "inline-size",
                    borderRight: `1px solid ${line}`,
                    borderBottom: `1px solid ${line}`,
                  }}
                  variants={{
                    hide: { opacity: 0, scale: 0.95 },
                    show: {
                      opacity: 1,
                      scale: 1,
                      transition: { duration: 0.25, ease: EASE_OUT },
                    },
                  }}
                >
                  <button
                    onClick={() => onGo(s.u, s.id)}
                    className="gw-press gw-tile flex h-full min-h-[44px] w-full items-center gap-5 px-5 py-5 text-left sm:flex-col sm:items-start sm:gap-[clamp(20px,5cqw,40px)] sm:px-[8cqw] sm:py-[clamp(20px,8cqw,48px)]"
                    aria-label={`Play the demo in the ${T.name} style`}
                  >
                    <span
                      style={{
                        ...mono,
                        fontSize: 12,
                        color: `${PAPER}66`,
                        letterSpacing: "0.1em",
                      }}
                    >
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span
                      style={{
                        ...T.num.style,
                        fontSize: `min(clamp(30px, 3.4vw, 48px), ${(66 / w).toFixed(1)}cqw)`,
                        lineHeight: 1,
                        textTransform: T.upper ? "uppercase" : undefined,
                        whiteSpace: "nowrap",
                        color: PAPER,
                        textShadow: "none",
                      }}
                    >
                      {T.name}
                    </span>
                  </button>
                </motion.li>
              );
            })}
          </motion.ul>
        </section>

        <footer
          className={`flex items-center justify-between gap-4 ${PAD} py-6`}
          style={{
            ...mono,
            fontSize: 12,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: `${PAPER}80`,
            borderTop: `1px solid ${line}`,
          }}
        >
          <span>Public data only. Not affiliated with GitHub.</span>
          <span>{year}</span>
        </footer>
      </motion.main>
    </MotionConfig>
  );
}

/** Lava lamp background: a small WebGL metaball shader with soft gradients.
 *  Draws at reduced resolution, pauses off screen and in hidden tabs, shows one
 *  still frame for reduced motion, and falls back to a CSS gradient without WebGL. */
const LAVA_FRAG = `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;

float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

// metaball field: x = strength, yz = gradient (used for 3D normals)
vec3 field(vec2 p, float t) {
  float asp = uRes.x / uRes.y;
  float narrow = 1.0 - smoothstep(0.8, 1.1, asp);
  float f = 0.0;
  vec2 g = vec2(0.0);
  for (int i = 0; i < 6; i++) {
    float fi = float(i);
    float sx = 0.045 + 0.013 * fi;
    float sy = 0.035 + 0.011 * mod(fi * 3.0, 7.0);
    float rise = 0.5 + 0.5 * sin(t * sy + fi * 2.7);
    vec2 c = vec2(
      0.68 + 0.22 * (0.5 + 0.5 * sin(t * sx + fi * 1.9)),
      mix(0.08 + 0.86 * rise, 0.02 + 0.16 * rise, narrow)
    );
    c.x *= asp;
    float r = (0.075 + 0.028 * sin(fi * 4.1 + t * 0.05)) * clamp(asp, 0.55, 1.0);
    vec2 d = p - c;
    d.y *= 0.78;                     // wax stretches tall as it rises
    float q = dot(d, d) + 0.0004;
    float k = r * r / q;
    f += k;
    g += -2.0 * k / q * vec2(d.x, d.y * 0.78);
  }
  // the pool of wax sitting on the heater at the bottom
  vec2 dp = (p - vec2(0.8 * asp, -0.07)) * vec2(0.38, 1.0);
  float rp = 0.085 * clamp(asp, 0.55, 1.0);
  float qp = dot(dp, dp) + 0.0004;
  float kp = rp * rp / qp;
  f += kp;
  g += -2.0 * kp / qp * vec2(dp.x * 0.38, dp.y);
  return vec3(f, g);
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 p = vec2(uv.x * uRes.x / uRes.y, uv.y);
  vec3 fg = field(p, uTime);
  float f = fg.x;

  vec3 base = vec3(0.039, 0.039, 0.039);   // #0a0a0a
  vec3 deep = vec3(0.42, 0.0, 0.06);       // wax in shadow
  vec3 red  = vec3(0.894, 0.0, 0.169);     // #e4002b
  vec3 hot  = vec3(1.0, 0.45, 0.30);       // thick wax lit from inside

  float inside = smoothstep(0.97, 1.03, f);

  // treat the field as a dome-shaped height map to get a rounded 3D surface
  float fs = max(f, 1.0);
  float h = sqrt(max(1.0 - 1.0 / fs, 0.0));
  vec2 slope = fg.yz / (fs * fs) / (2.0 * max(h, 0.12));
  vec3 n = normalize(vec3(-slope * 0.045, 1.0));
  vec3 lamp = normalize(vec3(0.0, -0.85, 0.55));   // heater below
  vec3 key  = normalize(vec3(-0.45, 0.6, 0.65));   // soft light up top
  float below = mix(1.25, 0.7, uv.y);              // the lamp is brightest at the bottom
  float diff = max(dot(n, lamp), 0.0);
  float thick = h * h;      // thicker wax glows more
  float rim = pow(1.0 - n.z, 1.6);

  vec3 ball = mix(deep, red, 0.35 + 0.65 * diff + 0.25 * max(dot(n, key), 0.0));
  ball = mix(ball, hot, clamp(thick, 0.0, 1.0) * 0.55 * below);
  ball *= below;
  ball *= 1.0 - 0.45 * rim;                        // edges turn away and darken
  float spec = pow(max(dot(reflect(-key, n), vec3(0.0, 0.0, 1.0)), 0.0), 36.0);
  ball += vec3(1.0, 0.86, 0.8) * spec * 0.55;     // glossy highlight
  ball += red * pow(max(dot(n, lamp), 0.0), 6.0) * 0.35 * below; // light through the edge

  vec3 col = mix(base, ball, inside);

  col += (hash(gl_FragCoord.xy + uTime) - 0.5) * 0.025; // fine grain, no banding
  gl_FragColor = vec4(col, 1.0);
}`;

const LAVA_VERT = `attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }`;

function Lava() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [ok, setOk] = useState(true);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl", {
      antialias: false,
      alpha: false,
      powerPreference: "low-power",
    });
    if (!gl) return setOk(false);

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = compile(gl.VERTEX_SHADER, LAVA_VERT);
    const fs = compile(gl.FRAGMENT_SHADER, LAVA_FRAG);
    const prog = gl.createProgram()!;
    if (!vs || !fs) return setOk(false);
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return setOk(false);
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    const loc = gl.getAttribLocation(prog, "a");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uRes = gl.getUniformLocation(prog, "uRes");
    const uTime = gl.getUniformLocation(prog, "uTime");

    // Half resolution is plenty for soft shapes and keeps the GPU cool.
    const SCALE = 0.75;
    const resize = () => {
      const w = Math.max(1, Math.round(canvas.clientWidth * SCALE));
      const h = Math.max(1, Math.round(canvas.clientHeight * SCALE));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(uRes, w, h);
    };

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now() - 40_000; // start mid-flow, not with all blobs together
    let raf = 0;
    let visible = true;
    const draw = (now: number) => {
      resize();
      gl.uniform1f(uTime, (now - start) / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const loop = (now: number) => {
      draw(now);
      raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      if (!still && !raf && visible && !document.hidden)
        raf = requestAnimationFrame(loop);
    };

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      wake();
    });
    io.observe(canvas);
    const ro = new ResizeObserver(() =>
      still ? draw(performance.now()) : wake(),
    );
    ro.observe(canvas);
    document.addEventListener("visibilitychange", wake);

    if (still) draw(performance.now());
    else raf = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener("visibilitychange", wake);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  return ok ? (
    <canvas
      ref={ref}
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  ) : (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0"
      style={{
        background: `radial-gradient(circle at 78% 38%, ${RED} 0 9vw, transparent calc(9vw + 1px)), radial-gradient(circle at 88% 74%, #8c0019 0 6vw, transparent calc(6vw + 1px)), ${BLACK}`,
      }}
    />
  );
}

function BigNumber({ value }: { value: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount: 0.5 });
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (!seen || !value) return;
    const c = animate(0, value, {
      duration: 1.2,
      ease: EASE_OUT,
      onUpdate: (x) => setShown(Math.round(x)),
    });
    return () => c.stop();
  }, [seen, value]);
  return (
    <div
      ref={ref}
      className="mb-4 mt-8"
      style={{
        ...SWISS.num.style,
        fontSize: "clamp(96px, 16vw, 260px)",
        whiteSpace: "nowrap",
        fontVariantNumeric: "tabular-nums",
        paddingBottom: "0.16em",
      }}
    >
      {nf(shown)}
    </div>
  );
}

function Loading({ u }: { u: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(
      () => setI((x) => (x + 1) % LOADING_LINES.length),
      520,
    );
    return () => clearInterval(id);
  }, []);
  const colors = [
    "#0a0a0a",
    "#e4002b",
    "#f2efe8",
    "#0a0a0a",
    "#e4002b",
    "#f2efe8",
  ];
  return (
    <motion.main
      initial={{ clipPath: "circle(0% at 50% 50%)" }}
      animate={{ clipPath: "circle(150% at 50% 50%)", background: colors[i] }}
      exit={{ opacity: 0 }}
      transition={{
        clipPath: { duration: 0.6, ease: [0.65, 0, 0.35, 1] },
        background: { duration: 0.3 },
      }}
      className="flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden px-6 text-center"
      style={{ color: i % 3 === 2 ? "#0a0a0a" : "#f2efe8" }}
    >
      <div
        className="text-sm font-bold uppercase tracking-[0.12em] opacity-80"
        style={{ fontFamily: "var(--font-mono)" }}
      >
        @{u}
      </div>
      <div
        className="relative mt-2 h-[1.1em] w-full overflow-hidden whitespace-nowrap"
        style={{
          fontFamily: "var(--font-swiss)",
          fontSize: "clamp(26px, 7.4vw, 72px)",
          fontWeight: 900,
          letterSpacing: "-0.035em",
          textTransform: "uppercase",
        }}
      >
        <AnimatePresence mode="popLayout">
          <motion.div
            key={i}
            initial={{ y: "100%" }}
            animate={{ y: "0%" }}
            exit={{ y: "-100%" }}
            transition={{ type: "spring", stiffness: 400, damping: 30 }}
            className="absolute inset-0 leading-none"
          >
            {LOADING_LINES[i]}…
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="mt-8 flex gap-2">
        {[0, 1, 2].map((d) => (
          <motion.div
            key={d}
            animate={{ y: [0, -16, 0] }}
            transition={{ repeat: Infinity, duration: 0.6, delay: d * 0.12 }}
            className="h-4 w-4 rounded-full"
            style={{ background: "currentColor" }}
          />
        ))}
      </div>
    </motion.main>
  );
}
