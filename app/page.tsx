"use client";

import { FormEvent, useState } from "react";

type WrappedData = {
  profile: {
    username: string;
    name: string | null;
    avatar_url: string;
    public_repos: number;
    followers: number;
    following: number;
    created_at: string;
  };
  period: string;
  metrics: {
    publicEvents: number;
    pushedCommits: number;
    activeDays: number;
    repositoriesTouched: number;
    busiestDay: { date: string; events: number } | null;
  };
  topRepos: { repo: string; eventCount: number }[];
  eventBreakdown: { type: string; count: number }[];
  activityByDay: { date: string; count: number }[];
  limitations: string[];
};

const styles = [
  ["01", "Contour", "Soft colour, flowing lines", "#d7f36a"],
  ["02", "Iso", "A city built from your activity", "#8ec5ff"],
  ["03", "Pop", "Big type. Bigger energy.", "#ff5f2e"],
  ["04", "Swiss", "Sharp, bold, unmistakable", "#e4002b"],
  ["05", "Neon", "A little glow after dark", "#ff49d7"],
  ["06", "Arcade", "Press start on your year", "#ffd23f"],
  ["07", "Zine", "A handmade internet annual", "#a7e8bd"],
  ["08", "Blueprint", "The architecture of your code", "#7fc4ff"],
  ["09", "Holo", "Your stats, with a little shine", "#c9a8ff"],
] as const;

export default function Home() {
  const [username, setUsername] = useState("");
  const [data, setData] = useState<WrappedData | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const clean = username.trim().replace(/^@/, "").replace(/^https?:\/\/github\.com\//, "").split("/")[0];
    if (!clean) return;
    setLoading(true);
    setError("");
    setData(null);
    try {
      const response = await fetch(`/api/wrapped?username=${encodeURIComponent(clean)}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not load this GitHub account.");
      setData(result as WrappedData);
      window.setTimeout(() => document.getElementById("your-results")?.scrollIntoView({ behavior: "smooth", block: "start" }), 80);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen overflow-hidden bg-[#0a0a0a] text-[#f2efe8]">
      <header className="flex items-center justify-between border-b border-[#f2efe8]/15 px-5 py-5 sm:px-10 lg:px-[5vw]">
        <a href="#" className="font-mono text-xs font-bold uppercase tracking-[.16em] sm:text-sm">GitHub Wrapped<span className="ml-2 text-[#e4002b]">®</span></a>
        <a href="#styles" className="font-mono text-xs uppercase tracking-wider text-[#f2efe8]/70 underline decoration-[#f2efe8]/30 underline-offset-4 transition hover:text-white">Explore styles ↘</a>
      </header>

      <section className="relative flex min-h-[min(850px,calc(100svh-68px))] flex-col justify-center px-5 py-20 sm:px-10 lg:px-[9vw]">
        <div className="pointer-events-none absolute right-[-8rem] top-[12%] hidden h-[34rem] w-[34rem] rounded-full border border-[#f2efe8]/10 lg:block">
          <div className="absolute inset-8 rounded-full border border-[#f2efe8]/10" />
          <div className="absolute inset-16 rounded-full border border-[#e4002b]/35" />
          <div className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#e4002b] shadow-[0_0_70px_25px_rgba(228,0,43,.2)]" />
        </div>
        <div className="relative z-10 max-w-6xl">
          <p className="mb-7 flex items-center gap-3 font-mono text-xs font-bold uppercase tracking-[.2em] text-[#e4002b]"><span className="inline-block h-2 w-2 rounded-full bg-[#e4002b]" /> Your GitHub, in review</p>
          <h1 className="max-w-5xl text-[clamp(4rem,11.5vw,11rem)] font-black uppercase leading-[.78] tracking-[-.075em]">
            Your code.<br /><span className="text-[#e4002b]">Your story.</span>
          </h1>
          <p className="mt-9 max-w-xl font-mono text-sm leading-7 text-[#f2efe8]/65 sm:text-base">
            A snapshot of your public GitHub activity, turned into a story worth sharing. Drop your username and take a look back.
          </p>
          <form onSubmit={handleSubmit} className="mt-10 flex w-full max-w-2xl flex-col gap-3 sm:flex-row">
            <label className="flex min-h-16 min-w-0 flex-1 items-center border border-[#f2efe8]/35 bg-white/[.03] transition focus-within:border-[#f2efe8]">
              <span className="shrink-0 pl-4 font-mono text-sm text-[#f2efe8]/45">github.com/</span>
              <input
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder="username"
                aria-label="GitHub username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="min-w-0 flex-1 bg-transparent px-2 py-4 font-mono text-sm font-bold text-white outline-none placeholder:text-[#f2efe8]/25"
              />
            </label>
            <button disabled={loading || !username.trim()} className="min-h-16 bg-[#e4002b] px-7 font-mono text-sm font-bold uppercase tracking-wide text-white transition hover:bg-[#ff2449] active:scale-[.98] disabled:cursor-wait disabled:opacity-60">
              {loading ? "Building your story…" : "Wrap my activity →"}
            </button>
          </form>
          {error && <p role="alert" className="mt-4 font-mono text-sm text-[#ff7188]">{error}</p>}
          <p className="mt-4 font-mono text-[11px] uppercase tracking-wider text-[#f2efe8]/35">Public activity only · No sign-in required</p>
        </div>
        <div className="pointer-events-none absolute bottom-8 right-8 hidden text-right font-mono text-[10px] uppercase leading-5 tracking-[.18em] text-[#f2efe8]/35 md:block">A small celebration<br />of the work you ship.</div>
      </section>

      <div className="overflow-hidden border-y border-[#0a0a0a]/15 bg-[#f2efe8] py-3 text-[#0a0a0a]">
        <div className="ticker-track flex w-max gap-8 font-mono text-xs font-bold uppercase tracking-[.2em]">
          {Array.from({ length: 4 }, (_, i) => <span key={i}>COMMITS ✳ PULL REQUESTS ✳ REVIEWS ✳ OPEN SOURCE ✳ LATE NIGHTS ✳ LITTLE WINS ✳</span>)}
        </div>
      </div>

      {data && (
        <section id="your-results" className="scroll-mt-8 bg-[#f2efe8] px-5 py-20 text-[#0a0a0a] sm:px-10 lg:px-[9vw]">
          <div className="mx-auto max-w-6xl">
            <div className="flex flex-col gap-6 border-b border-black/20 pb-8 sm:flex-row sm:items-end sm:justify-between">
              <div className="flex items-center gap-4">
                <img src={data.profile.avatar_url} alt="" className="h-16 w-16 rounded-full border-2 border-[#e4002b]" />
                <div><p className="font-mono text-xs uppercase tracking-widest text-black/50">Your recent activity</p><h2 className="mt-1 text-3xl font-black uppercase tracking-tight">{data.profile.name || data.profile.username}</h2><p className="font-mono text-sm text-black/55">@{data.profile.username}</p></div>
              </div>
              <p className="max-w-sm font-mono text-xs leading-5 text-black/55">This snapshot uses the recent public events GitHub makes available for this account.</p>
            </div>
            <div className="grid grid-cols-2 gap-px bg-black/15 py-8 sm:grid-cols-4">
              {[
                ["Public events", data.metrics.publicEvents],
                ["Commits in pushes", data.metrics.pushedCommits],
                ["Active days", data.metrics.activeDays],
                ["Repos touched", data.metrics.repositoriesTouched],
              ].map(([label, value]) => <div key={label} className="bg-[#f2efe8] py-5 pr-3"><p className="font-mono text-[10px] uppercase tracking-wider text-black/50">{label}</p><p className="mt-2 text-4xl font-black tracking-tight sm:text-5xl">{value}</p></div>)}
            </div>
            <div className="grid gap-10 border-t border-black/20 pt-8 md:grid-cols-2">
              <div><h3 className="mb-5 font-mono text-xs font-bold uppercase tracking-widest text-[#e4002b]">Most active repositories</h3>{data.topRepos.length ? data.topRepos.map((repo, i) => <div key={repo.repo} className="flex justify-between gap-4 border-b border-black/15 py-3 font-mono text-sm"><span className="truncate"><span className="mr-3 text-black/35">0{i + 1}</span>{repo.repo}</span><span className="shrink-0 text-black/50">{repo.eventCount}</span></div>) : <p className="font-mono text-sm text-black/55">No public repository activity in this snapshot.</p>}</div>
              <div><h3 className="mb-5 font-mono text-xs font-bold uppercase tracking-widest text-[#e4002b]">Activity breakdown</h3>{data.eventBreakdown.slice(0, 7).map((item) => <div key={item.type} className="flex justify-between gap-4 border-b border-black/15 py-3 font-mono text-sm"><span>{item.type.replace("Event", "")}</span><span className="text-black/50">{item.count}</span></div>)}</div>
            </div>
            <div className="mt-8 border-l-4 border-[#e4002b] bg-black/[.04] p-5 font-mono text-xs leading-6 text-black/60">
              <strong className="text-black">A note on the numbers:</strong> GitHub's public events API exposes a limited recent window (up to 300 events, generally no more than 90 days). This is not a complete calendar-year report and does not include private contributions.
            </div>
          </div>
        </section>
      )}

      <section id="styles" className="px-5 py-24 sm:px-10 lg:px-[9vw]">
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-xs font-bold uppercase tracking-[.2em] text-[#e4002b]">Make it yours / 09 directions</p>
          <div className="mt-6 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <h2 className="text-5xl font-black uppercase leading-[.88] tracking-[-.06em] sm:text-7xl">Same code.<br />Different <span className="text-[#e4002b]">energy.</span></h2>
            <p className="max-w-xs font-mono text-xs leading-6 text-[#f2efe8]/50">Nine visual directions from the original project. Pick the mood for your story.</p>
          </div>
          <div className="mt-14 grid grid-cols-1 border-l border-t border-[#f2efe8]/15 sm:grid-cols-2 lg:grid-cols-3">
            {styles.map(([number, name, description, accent]) => <div key={name} className="group min-h-44 border-b border-r border-[#f2efe8]/15 p-6 transition hover:bg-white/[.04] sm:p-8">
              <div className="flex items-start justify-between"><span className="font-mono text-[10px] tracking-widest text-[#f2efe8]/35">{number} / 09</span><span className="h-3 w-3 rounded-full" style={{ background: accent, boxShadow: `0 0 22px ${accent}77` }} /></div>
              <h3 className="mt-8 text-3xl font-black uppercase tracking-tight transition group-hover:translate-x-1" style={{ color: accent }}>{name}</h3>
              <p className="mt-2 font-mono text-xs text-[#f2efe8]/50">{description}</p>
            </div>)}
          </div>
        </div>
      </section>

      <footer className="flex flex-col gap-3 border-t border-[#f2efe8]/15 px-5 py-7 font-mono text-[10px] uppercase tracking-wider text-[#f2efe8]/40 sm:flex-row sm:items-center sm:justify-between sm:px-10 lg:px-[5vw]">
        <span>Public data only · Not affiliated with GitHub</span>
        <a href="#" className="transition hover:text-white">Back to top ↑</a>
      </footer>
    </main>
  );
}
