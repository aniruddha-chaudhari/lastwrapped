import "server-only"; // keep tokens server-side
import type { Day, Persona, ThemeId, Wrapped } from "./types";

/* ------------------------------------------------------------------ */
/*  Public entry                                                       */
/* ------------------------------------------------------------------ */

export class WrappedError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export function defaultYear(now = new Date()): number {
  // Wrapped season: January still shows last year.
  return now.getUTCMonth() === 0 ? now.getUTCFullYear() - 1 : now.getUTCFullYear();
}

export async function getWrapped(login: string, year: number): Promise<Wrapped> {
  const clean = login.trim().replace(/^@/, "");
  if (!/^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(clean)) {
    throw new WrappedError(400, "That doesn't look like a GitHub username.");
  }
  if (clean.toLowerCase() === "demo" || clean.toLowerCase().startsWith("demo-")) {
    return demoWrapped(clean.toLowerCase(), year);
  }
  const serverToken = process.env.GITHUB_TOKEN;
  if (!serverToken) return viaScrape(clean, year);
  try {
    return await viaGraphQL(clean, year, serverToken, "graphql");
  } catch (e) {
    // An expired or mistyped token shouldn't take the site down: use the tokenless path.
    if (!(e instanceof WrappedError && e.status === 401)) throw e;
    console.error("GITHUB_TOKEN was rejected by GitHub. Falling back to tokenless mode.");
    return viaScrape(clean, year);
  }
}

/* ------------------------------------------------------------------ */
/*  GraphQL path (server token)                                        */
/* ------------------------------------------------------------------ */

const QUERY = /* GraphQL */ `
  query Wrapped($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      login
      name
      avatarUrl(size: 400)
      bio
      followers { totalCount }
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalPullRequestContributions
        totalPullRequestReviewContributions
        totalIssueContributions
        restrictedContributionsCount
        contributionCalendar {
          totalContributions
          weeks { contributionDays { date contributionCount } }
        }
        commitContributionsByRepository(maxRepositories: 25) {
          contributions { totalCount }
          repository {
            nameWithOwner
            stargazerCount
            primaryLanguage { name color }
            languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
              totalSize
              edges { size node { name color } }
            }
          }
        }
      }
    }
  }
`;

type GQLRepo = {
  contributions: { totalCount: number };
  repository: {
    nameWithOwner: string;
    stargazerCount: number;
    primaryLanguage: { name: string; color: string | null } | null;
    languages: { totalSize: number; edges: { size: number; node: { name: string; color: string | null } }[] };
  };
};

async function viaGraphQL(login: string, year: number, token: string, source: "graphql"): Promise<Wrapped> {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "github-wrapped",
    },
    body: JSON.stringify({
      query: QUERY,
      variables: { login, from: `${year}-01-01T00:00:00Z`, to: `${year}-12-31T23:59:59Z` },
    }),
    cache: "no-store",
  });
  if (res.status === 401) throw new WrappedError(401, "GitHub rejected the token.");
  const busy = "GitHub's rate limit is used up for now. Try again in a bit.";
  if (res.status === 403 || res.status === 429) throw new WrappedError(429, busy);
  if (!res.ok) throw new WrappedError(502, `GitHub GraphQL returned ${res.status}.`);
  const json = (await res.json()) as { data?: { user: any }; errors?: { type?: string; message: string }[] };
  // A rate-limited reply has no data either, so check for it before "not found".
  if (json.errors?.some((e) => e.type?.startsWith("RATE_LIMIT"))) throw new WrappedError(429, busy);
  if (json.errors?.some((e) => e.type === "NOT_FOUND")) {
    throw new WrappedError(404, `No GitHub user called "${login}".`);
  }
  if (json.errors?.length) throw new WrappedError(502, json.errors[0].message);
  if (!json.data?.user) throw new WrappedError(404, `No GitHub user called "${login}".`);

  const u = json.data.user;
  const cc = u.contributionsCollection;
  const days: Day[] = cc.contributionCalendar.weeks
    .flatMap((w: any) => w.contributionDays)
    .map((d: any) => ({ date: d.date, count: d.contributionCount }))
    .filter((d: Day) => d.date.startsWith(String(year)));

  const repoList: GQLRepo[] = cc.commitContributionsByRepository;

  // Languages weighted by commits into each repo × that repo's language byte share.
  const langWeight = new Map<string, { w: number; color: string }>();
  for (const r of repoList) {
    const total = r.repository.languages.totalSize || 1;
    for (const e of r.repository.languages.edges) {
      const w = r.contributions.totalCount * (e.size / total);
      const prev = langWeight.get(e.node.name);
      langWeight.set(e.node.name, { w: (prev?.w ?? 0) + w, color: e.node.color ?? langColor(e.node.name) });
    }
  }

  const repos = repoList
    .map((r) => ({
      name: r.repository.nameWithOwner,
      stars: r.repository.stargazerCount,
      commits: r.contributions.totalCount,
      language: r.repository.primaryLanguage?.name ?? null,
    }))
    .sort((a, b) => b.commits - a.commits)
    .slice(0, 5);

  return assemble({
    year,
    source,
    user: {
      login: u.login,
      name: u.name || u.login,
      avatarUrl: u.avatarUrl,
      bio: u.bio,
      followers: u.followers.totalCount,
    },
    days,
    languages: toShares(langWeight),
    repos: repos.length ? repos : null,
    reposRankedBy: "commits",
    mix: {
      commits: cc.totalCommitContributions,
      prs: cc.totalPullRequestContributions,
      reviews: cc.totalPullRequestReviewContributions,
      issues: cc.totalIssueContributions,
      private: cc.restrictedContributionsCount,
    },
  });
}

/* ------------------------------------------------------------------ */
/*  Tokenless path: calendar page + anonymous REST                     */
/* ------------------------------------------------------------------ */

const UA = { "User-Agent": "github-wrapped", Accept: "application/vnd.github+json" };

async function viaScrape(login: string, year: number): Promise<Wrapped> {
  const [userRes, calRes] = await Promise.all([
    fetch(`https://api.github.com/users/${login}`, { headers: UA, cache: "no-store" }),
    fetch(`https://github.com/users/${login}/contributions?from=${year}-01-01&to=${year}-12-31`, {
      headers: { "User-Agent": "github-wrapped", "X-Requested-With": "XMLHttpRequest" },
      cache: "no-store",
    }),
  ]);
  if (userRes.status === 404) throw new WrappedError(404, `No GitHub user called "${login}".`);
  if (userRes.status === 403 || userRes.status === 429) {
    throw new WrappedError(429, "GitHub's anonymous rate limit is used up for now. Try again in a bit.");
  }
  if (!userRes.ok) throw new WrappedError(502, `GitHub returned ${userRes.status}.`);
  if (!calRes.ok) throw new WrappedError(502, `Couldn't load the contribution calendar (${calRes.status}).`);

  const u = await userRes.json();
  const days = parseCalendarHtml(await calRes.text(), year);
  if (!days.length) throw new WrappedError(502, "GitHub's calendar page changed shape; couldn't read it.");

  // Repos: anonymous REST, ranked by stars among repos pushed this year.
  let repos: Wrapped["repos"] = null;
  let languages: Wrapped["languages"] = null;
  const reposRes = await fetch(
    `https://api.github.com/users/${login}/repos?per_page=100&type=owner&sort=pushed`,
    { headers: UA, cache: "no-store" },
  );
  if (reposRes.ok) {
    const list = (await reposRes.json()) as any[];
    // Alive during that year. In January we show last year, and active repos have newer pushes by then.
    const thisYear = list.filter(
      (r) => !r.fork && String(r.pushed_at ?? "") >= `${year}-01-01` && String(r.created_at ?? "") < `${year + 1}`,
    );
    const langWeight = new Map<string, { w: number; color: string }>();
    for (const r of thisYear) {
      if (!r.language) continue;
      const prev = langWeight.get(r.language);
      langWeight.set(r.language, { w: (prev?.w ?? 0) + Math.sqrt((r.size ?? 0) + 1), color: langColor(r.language) });
    }
    languages = toShares(langWeight);
    const ranked = thisYear
      .map((r) => ({ name: r.full_name as string, stars: r.stargazers_count as number, commits: null, language: r.language }))
      .sort((a, b) => b.stars - a.stars)
      .slice(0, 5);
    repos = ranked.length ? ranked : null;
  }

  return assemble({
    year,
    source: "scrape",
    user: { login: u.login, name: u.name || u.login, avatarUrl: u.avatar_url, bio: u.bio, followers: u.followers ?? 0 },
    days,
    languages,
    repos,
    reposRankedBy: "stars",
    mix: null,
  });
}

/**
 * Parses github.com/users/<u>/contributions. As of 2024-2026 each day is
 *   <td data-date="2026-01-03" id="contribution-day-component-6-0" data-level="1" ...>
 * and its count lives in a sibling
 *   <tool-tip for="contribution-day-component-6-0">3 contributions on January 3rd.</tool-tip>
 * Older markup put data-count on the cell; both are handled.
 */
export function parseCalendarHtml(html: string, year: number): Day[] {
  const tips = new Map<string, number>();
  for (const m of html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g)) {
    const text = m[2].replace(/<[^>]+>/g, "").trim();
    const n = /^no contributions/i.test(text) ? 0 : Number((text.match(/([\d,]+)\s+contributions?/i)?.[1] ?? "0").replace(/,/g, ""));
    tips.set(m[1], n);
  }
  const byDate = new Map<string, number>();
  for (const m of html.matchAll(/<td\b[^>]*\bdata-date="(\d{4}-\d{2}-\d{2})"[^>]*>/g)) {
    const tag = m[0];
    const date = m[1];
    if (!date.startsWith(String(year))) continue;
    const id = tag.match(/\bid="([^"]+)"/)?.[1];
    const dataCount = tag.match(/\bdata-count="(\d+)"/)?.[1];
    let count = 0;
    if (id && tips.has(id)) count = tips.get(id)!;
    else if (dataCount) count = Number(dataCount);
    else count = Number(tag.match(/\bdata-level="(\d)"/)?.[1] ?? 0); // last resort: intensity level
    byDate.set(date, count);
  }
  return [...byDate.entries()].sort(([a], [b]) => (a < b ? -1 : 1)).map(([date, count]) => ({ date, count }));
}

/* ------------------------------------------------------------------ */
/*  Stats, persona, theme pick                                         */
/* ------------------------------------------------------------------ */

type Raw = Pick<Wrapped, "year" | "source" | "user" | "days" | "languages" | "repos" | "reposRankedBy" | "mix">;

export function assemble(raw: Raw): Wrapped {
  const days = raw.days;
  const total = days.reduce((s, d) => s + d.count, 0);
  const weekday = [0, 0, 0, 0, 0, 0, 0];
  const months = new Array(12).fill(0) as number[];
  let biggestDay: Day = days[0] ?? { date: `${raw.year}-01-01`, count: 0 };
  let activeDays = 0;
  let best = { length: 0, start: "", end: "" };
  let run = 0;
  let runStart = "";
  for (const d of days) {
    const dt = new Date(d.date + "T00:00:00Z");
    weekday[dt.getUTCDay()] += d.count;
    months[dt.getUTCMonth()] += d.count;
    if (d.count > biggestDay.count) biggestDay = d;
    if (d.count > 0) {
      activeDays++;
      if (run === 0) runStart = d.date;
      run++;
      if (run > best.length) best = { length: run, start: runStart, end: d.date };
    } else run = 0;
  }
  const bestMonth = months.indexOf(Math.max(...months));
  const weekendShare = total ? (weekday[0] + weekday[6]) / total : 0;

  const partial = { ...raw, total, activeDays, biggestDay, weekday, months, bestMonth, longestStreak: best, weekendShare };
  return { ...partial, persona: pickPersona(partial) };
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const pct = (x: number) => `${Math.round(x * 100)}%`;

/** First matching rule wins. Each persona maps to one animation style. */
export function pickPersona(w: Omit<Wrapped, "persona">): Persona {
  const p = (id: string, title: string, line: string, theme: ThemeId, why: string): Persona => ({ id, title, line, theme, why });
  const monthShare = w.total ? w.months[w.bestMonth] / w.total : 0;
  const realLangs = (w.languages ?? []).filter((l) => l.share >= 0.08).length;

  if (w.total < 30)
    return p("quiet", "The Quiet Year", "Fewer commits, more thinking. Probably.", "zine", "A quiet year gets the hand-made, cut-and-paste look.");
  if (w.mix && w.mix.reviews >= 20 && w.mix.reviews >= w.mix.commits * 0.6)
    return p("reviewer", "The Reviewer", "You read more code than most people write.", "swiss", `${w.mix.reviews.toLocaleString()} reviews. Precise work deserves a precise grid.`);
  if (w.weekendShare >= 0.33)
    return p("goblin", "The Weekend Goblin", "Saturdays are for shipping.", "neon", `${pct(w.weekendShare)} of your year landed on weekends, so you get the after-dark style.`);
  if (w.longestStreak.length >= 30)
    return p("streak", "The Streak Keeper", "Green squares are a lifestyle.", "pop", `A ${w.longestStreak.length}-day streak earns the loudest colours we have.`);
  if (w.total >= 2000)
    return p("machine", "The Machine", "Are you sure you're not a cron job?", "iso", `${w.total.toLocaleString()} contributions. We built you a city out of them.`);
  const stars = (w.repos ?? []).reduce((s, r) => s + r.stars, 0);
  if (stars >= 500)
    return p("star", "The Rising Star", "People keep starring your stuff.", "holo", `${stars.toLocaleString()} stars across your top repos. You get the shiny one.`);
  if (realLangs >= 4)
    return p("polyglot", "The Polyglot", "Fluent in whatever the repo needs.", "zine", `${realLangs} languages with real weight. A collage for a collage of a year.`);
  if (monthShare >= 0.25)
    return p("sprinter", "The Sprinter", `${MONTHS[w.bestMonth]} was your whole personality.`, "pop", `${pct(monthShare)} of your year happened in one month. A loud month gets the loudest style.`);
  if (w.mix && w.mix.issues >= 20 && w.mix.issues >= w.mix.commits * 0.5)
    return p("hunter", "The Bug Hunter", "You find them. Someone else fixes them.", "arcade", `${w.mix.issues} issues filed. Every bug is an enemy, so you get the arcade.`);
  if (w.mix && w.mix.prs >= 50 && w.mix.prs >= w.mix.commits * 0.3)
    return p("architect", "The Architect", "You plan it, open the PR, then build it.", "blueprint", `${w.mix.prs} pull requests. You draw up the plans before you build.`);
  return p("steady", "The Steady Builder", "No drama, just green squares.", "contour", "A steady year gets the contour look: calm in the middle, colour at the edges.");
}

function toShares(m: Map<string, { w: number; color: string }>): Wrapped["languages"] {
  const sum = [...m.values()].reduce((s, v) => s + v.w, 0);
  if (!sum) return null;
  return [...m.entries()]
    .map(([name, v]) => ({ name, color: v.color, share: v.w / sum }))
    .sort((a, b) => b.share - a.share)
    .slice(0, 5);
}

const LANG_COLORS: Record<string, string> = {
  TypeScript: "#3178c6", JavaScript: "#f1e05a", Python: "#3572A5", Go: "#00ADD8", Rust: "#dea584",
  Java: "#b07219", Kotlin: "#A97BFF", Swift: "#F05138", "C++": "#f34b7d", C: "#555555", "C#": "#178600",
  Ruby: "#701516", PHP: "#4F5D95", HTML: "#e34c26", CSS: "#663399", Shell: "#89e051", Dart: "#00B4AB",
  Vue: "#41b883", Svelte: "#ff3e00", Lua: "#000080", Zig: "#ec915c", Elixir: "#6e4a7e", Haskell: "#5e5086",
  Scala: "#c22d40", "Jupyter Notebook": "#DA5B0B", Nix: "#7e7eff", MDX: "#fcb32c", Astro: "#ff5a03",
};
const langColor = (name: string) => LANG_COLORS[name] ?? "#8b949e";

/* ------------------------------------------------------------------ */
/*  Demo users: demo, demo-streak, demo-reviewer, demo-goblin,         */
/*  demo-machine, demo-polyglot, demo-sprinter, demo-quiet             */
/* ------------------------------------------------------------------ */

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const DEMO_PROFILES: Record<string, { stars?: number; base: number; weekend: number; streakFrom?: [number, number]; sprint?: number; idle?: number; langs: string[]; mix?: [number, number, number, number] }> = {
  demo: { base: 4, weekend: 0.5, idle: 0.25, langs: ["TypeScript", "Go", "Python"], mix: [1180, 142, 96, 38] },
  "demo-streak": { base: 4, weekend: 1, streakFrom: [20, 120], idle: 0.1, langs: ["TypeScript", "Rust"], mix: [1400, 90, 40, 20] },
  "demo-reviewer": { base: 3, weekend: 0.2, idle: 0.3, langs: ["Java", "Kotlin"], mix: [300, 80, 540, 30] },
  "demo-goblin": { base: 3, weekend: 4, idle: 0.35, langs: ["Rust", "Lua"], mix: [500, 30, 10, 12] },
  "demo-machine": { base: 9, weekend: 0.9, idle: 0.22, langs: ["Go", "Shell"], mix: [2600, 300, 120, 50] },
  "demo-polyglot": { base: 3, weekend: 0.6, idle: 0.4, langs: ["Python", "Rust", "Elixir", "Haskell", "Zig"], mix: [600, 40, 30, 20] },
  "demo-sprinter": { base: 1, weekend: 0.6, sprint: 3, idle: 0.6, langs: ["Swift", "TypeScript"], mix: [500, 40, 20, 10] },
  "demo-star": { stars: 4, base: 2.5, weekend: 0.5, idle: 0.35, langs: ["TypeScript", "Rust"], mix: [600, 40, 30, 20] },
  "demo-architect": { base: 2, weekend: 0.5, idle: 0.35, langs: ["Go", "TypeScript"], mix: [420, 170, 30, 15] },
  "demo-hunter": { base: 1.5, weekend: 0.5, idle: 0.4, langs: ["Python", "JavaScript"], mix: [200, 20, 10, 150] },
  "demo-steady": { base: 3, weekend: 0.55, idle: 0.32, langs: ["TypeScript", "Python", "Go"], mix: [700, 60, 40, 18] },
  "demo-quiet": { base: 1, weekend: 0.5, idle: 0.97, langs: ["Python"], mix: [18, 2, 1, 1] },
};

export function demoWrapped(login: string, year: number): Wrapped {
  const prof = DEMO_PROFILES[login] ?? DEMO_PROFILES.demo;
  const rand = rng([...login].reduce((s, c) => s * 31 + c.charCodeAt(0), year));
  const days: Day[] = [];
  const start = Date.UTC(year, 0, 1);
  const n = (Date.UTC(year + 1, 0, 1) - start) / 864e5;
  for (let i = 0; i < n; i++) {
    const dt = new Date(start + i * 864e5);
    const wd = dt.getUTCDay();
    const isWeekend = wd === 0 || wd === 6;
    let c = 0;
    const inStreak = prof.streakFrom && i >= prof.streakFrom[0] && i < prof.streakFrom[0] + prof.streakFrom[1];
    const inSprint = prof.sprint !== undefined && dt.getUTCMonth() === prof.sprint;
    if (inStreak || rand() > (prof.idle ?? 0.3)) {
      c = Math.round(prof.base * (isWeekend ? prof.weekend : 1) * (0.3 + rand() * 1.7));
      if (inSprint) c = c * 5 + 4;
      if (inStreak) c = Math.max(1, c);
    }
    if (rand() < 0.004 && login !== "demo-quiet") c += 40 + Math.round(rand() * 30); // a big day
    days.push({ date: dt.toISOString().slice(0, 10), count: c });
  }
  const weights = prof.langs.map((_, i) => 1 / (i + 1.2));
  const wsum = weights.reduce((a, b) => a + b, 0);
  const languages = prof.langs.map((name, i) => ({ name, color: langColor(name), share: weights[i] / wsum }));
  const repoNames = ["orbit", "tiny-queue", "dotfiles", "pixel-garden", "api-gateway"];
  const repos = repoNames.map((r, i) => ({
    name: `${login}/${r}`,
    stars: Math.round(((prof.stars ?? 0.08) * 900) / (i + 1) ** 1.6),
    commits: Math.round(420 / (i + 1) ** 1.2),
    language: prof.langs[i % prof.langs.length],
  }));
  const [commits, prs, reviews, issues] = prof.mix ?? [0, 0, 0, 0];
  return assemble({
    year,
    source: "demo",
    user: {
      login,
      name: login === "demo" ? "Demo Dev" : login.replace("demo-", "Demo ").replace(/\b\w/g, (c) => c.toUpperCase()),
      avatarUrl: demoAvatar(login),
      bio: "Made-up year, real animations.",
      followers: 128,
    },
    days,
    languages,
    repos,
    reposRankedBy: "commits",
    mix: { commits, prs, reviews, issues, private: 0 },
  });
}

function demoAvatar(seed: string): string {
  const hue = [...seed].reduce((s, c) => s + c.charCodeAt(0) * 7, 0) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="hsl(${hue},90%,60%)"/><circle cx="50" cy="40" r="20" fill="hsl(${(hue + 180) % 360},90%,25%)"/><rect x="18" y="66" width="64" height="40" rx="32" fill="hsl(${(hue + 180) % 360},90%,25%)"/></svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}
