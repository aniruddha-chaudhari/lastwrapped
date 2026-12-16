import { NextRequest, NextResponse } from "next/server";
import { defaultYear, getWrapped, WrappedError } from "@/lib/github";
import type { Wrapped } from "@/lib/types";

export const dynamic = "force-dynamic";

// Small in-memory cache so one viral link doesn't burn GitHub's rate limit.
// Per server instance; good enough for a single deployment.
const CACHE = new Map<string, { at: number; data: Wrapped }>();
const TTL = 10 * 60 * 1000;

// Very small per-IP limiter for uncached lookups.
const HITS = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (HITS.get(ip) ?? []).filter((t) => now - t < 60_000);
  recent.push(now);
  HITS.set(ip, recent);
  // Keep memory flat on a long-lived instance: drop IPs that have gone quiet.
  if (HITS.size > 5000) for (const [k, v] of HITS) if (now - v[v.length - 1] >= 60_000) HITS.delete(k);
  return recent.length > 20;
}

export async function GET(req: NextRequest) {
  const u = req.nextUrl.searchParams.get("u")?.trim();
  if (!u) return NextResponse.json({ error: "Add ?u=<username>." }, { status: 400 });
  // GitHub has no contribution data before 2008; anything outside that range falls back to this year.
  const askedYear = Math.trunc(Number(req.nextUrl.searchParams.get("year")));
  const year = askedYear >= 2008 && askedYear <= new Date().getUTCFullYear() ? askedYear : defaultYear();

  const key = `${u.toLowerCase()}:${year}`;
  const hit = CACHE.get(key);
  if (hit && Date.now() - hit.at < TTL) return NextResponse.json(hit.data);

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!/^@?demo(-|$)/i.test(u) && limited(ip)) {
    return NextResponse.json({ error: "Slow down a little. Try again in a minute." }, { status: 429 });
  }

  try {
    const data = await getWrapped(u, year);
    CACHE.set(key, { at: Date.now(), data });
    return NextResponse.json(data, { headers: { "Cache-Control": "public, s-maxage=600" } });
  } catch (e) {
    if (e instanceof WrappedError) return NextResponse.json({ error: e.message }, { status: e.status });
    console.error(e);
    return NextResponse.json({ error: "Couldn't reach GitHub. Try the demo while it recovers." }, { status: 502 });
  }
}
