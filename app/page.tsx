"use client";

import { FormEvent, useState } from "react";

type Wrapped = {
  profile: { username: string; name: string | null; avatar_url: string; public_repos: number; followers: number; following: number; created_at: string };
  period: string;
  metrics: { publicEvents: number; pushedCommits: number; activeDays: number; repositoriesTouched: number; busiestDay: { date: string; events: number } | null };
  topRepos: { repo: string; eventCount: number }[];
  eventBreakdown: { type: string; count: number }[];
  limitations: string[];
};

export default function Home() {
  const [username, setUsername] = useState("");
  const [data, setData] = useState<Wrapped | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function createWrapped(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!username.trim()) return;
    setLoading(true);
    setError("");
    setData(null);
    try {
      const response = await fetch(`/api/wrapped?username=${encodeURIComponent(username.trim())}`);
      const result = await response.json();
      if (!response.ok) throw new Error(result.error ?? "Could not create your Wrapped.");
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#09090f] px-5 py-12 text-white">
      <div className="mx-auto max-w-4xl">
        <header className="mb-12 text-center">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.35em] text-violet-300">Your code, in review</p>
          <h1 className="text-5xl font-black tracking-tight sm:text-7xl">GitHub <span className="text-violet-400">Wrapped</span></h1>
          <p className="mx-auto mt-5 max-w-xl text-lg text-zinc-400">A snapshot of your recent public GitHub activity, turned into a story.</p>
        </header>

        <form onSubmit={createWrapped} className="mx-auto flex max-w-xl flex-col gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-4 sm:flex-row">
          <input
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            placeholder="Enter a GitHub username"
            aria-label="GitHub username"
            className="min-w-0 flex-1 rounded-xl border border-white/10 bg-black/30 px-4 py-3 outline-none transition focus:border-violet-400"
          />
          <button disabled={loading || !username.trim()} className="rounded-xl bg-violet-500 px-6 py-3 font-bold text-white transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-50">
            {loading ? "Building..." : "Create my Wrapped"}
          </button>
        </form>

        {error && <p role="alert" className="mx-auto mt-5 max-w-xl rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-red-200">{error}</p>}

        {data && (
          <section className="mt-12 space-y-8">
            <div className="flex flex-col items-center gap-4 text-center">
              {/* GitHub profile avatar is provided by the public GitHub API. */}
              <img src={data.profile.avatar_url} alt="" className="h-24 w-24 rounded-full border-4 border-violet-400/60" />
              <div>
                <p className="text-sm text-zinc-400">Your recent GitHub story</p>
                <h2 className="text-3xl font-extrabold">{data.profile.name || data.profile.username}</h2>
                <p className="text-violet-300">@{data.profile.username}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ["Public events", data.metrics.publicEvents],
                ["Commits in pushes", data.metrics.pushedCommits],
                ["Active days", data.metrics.activeDays],
                ["Repos touched", data.metrics.repositoriesTouched],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-white/10 bg-white/[0.05] p-5">
                  <p className="text-sm text-zinc-400">{label}</p>
                  <p className="mt-2 text-3xl font-black text-violet-300">{value}</p>
                </div>
              ))}
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                <h3 className="mb-4 text-lg font-bold">Your most active repos</h3>
                {data.topRepos.length ? data.topRepos.map((repo, index) => (
                  <div key={repo.repo} className="flex items-center justify-between border-b border-white/10 py-3 last:border-0">
                    <span className="truncate pr-3 text-zinc-200"><span className="mr-2 text-violet-300">0{index + 1}</span>{repo.repo}</span>
                    <span className="shrink-0 text-sm text-zinc-400">{repo.eventCount} events</span>
                  </div>
                )) : <p className="text-zinc-400">No public repository activity found in the available window.</p>}
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-6">
                <h3 className="mb-4 text-lg font-bold">What you did</h3>
                {data.eventBreakdown.length ? data.eventBreakdown.slice(0, 7).map((item) => (
                  <div key={item.type} className="flex items-center justify-between border-b border-white/10 py-3 last:border-0">
                    <span className="text-zinc-200">{item.type.replace("Event", "")}</span>
                    <span className="font-semibold text-violet-300">{item.count}</span>
                  </div>
                )) : <p className="text-zinc-400">No public events were returned for this account.</p>}
              </div>
            </div>

            {data.metrics.busiestDay && (
              <p className="rounded-2xl border border-violet-400/20 bg-violet-400/10 p-5 text-center text-zinc-200">
                Your busiest day in the returned activity was <strong className="text-violet-200">{data.metrics.busiestDay.date}</strong> with <strong className="text-violet-200">{data.metrics.busiestDay.events} public events</strong>.
              </p>
            )}

            <div className="rounded-2xl border border-amber-300/20 bg-amber-300/[0.06] p-5">
              <h3 className="mb-2 font-bold text-amber-200">About this snapshot</h3>
              <ul className="list-disc space-y-1 pl-5 text-sm text-zinc-300">
                {data.limitations.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          </section>
        )}
        <footer className="mt-16 text-center text-xs text-zinc-600">Built from publicly available GitHub activity. Private contributions are not included.</footer>
      </div>
    </main>
  );
}
