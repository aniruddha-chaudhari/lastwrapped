import { NextResponse } from "next/server";

type GitHubEvent = {
  id: string;
  type: string | null;
  created_at: string;
  repo: { name: string };
  payload?: { commits?: unknown[] };
};

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const username = searchParams.get("username")?.trim();
  if (!username) {
    return NextResponse.json({ error: "username is required" }, { status: 400 });
  }

  const headers = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "LastWrapped",
  };

  try {
    const [userResponse, eventsResponse] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, {
        headers,
        next: { revalidate: 3600 },
      }),
      fetch(
        `https://api.github.com/users/${encodeURIComponent(username)}/events/public?per_page=100`,
        { headers, next: { revalidate: 900 } },
      ),
    ]);

    if (userResponse.status === 404) {
      return NextResponse.json({ error: "GitHub user not found" }, { status: 404 });
    }
    if (!userResponse.ok || !eventsResponse.ok) {
      const status = !userResponse.ok ? userResponse.status : eventsResponse.status;
      return NextResponse.json(
        { error: status === 403 ? "GitHub API rate limit reached. Try again later." : "GitHub API request failed." },
        { status: status === 403 ? 429 : 502 },
      );
    }

    const user = await userResponse.json();
    const events = (await eventsResponse.json()) as GitHubEvent[];
    const eventCounts: Record<string, number> = {};
    const repoCounts: Record<string, number> = {};
    const dayCounts: Record<string, number> = {};
    let pushedCommits = 0;

    for (const event of events) {
      const type = event.type ?? "OtherEvent";
      eventCounts[type] = (eventCounts[type] ?? 0) + 1;
      repoCounts[event.repo.name] = (repoCounts[event.repo.name] ?? 0) + 1;
      const day = event.created_at.slice(0, 10);
      dayCounts[day] = (dayCounts[day] ?? 0) + 1;
      if (type === "PushEvent") {
        pushedCommits += event.payload?.commits?.length ?? 0;
      }
    }

    const topRepos = Object.entries(repoCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([repo, eventCount]) => ({ repo, eventCount }));

    const activeDays = Object.keys(dayCounts).length;
    const busiestDay = Object.entries(dayCounts).sort((a, b) => b[1] - a[1])[0] ?? null;
    const eventBreakdown = Object.entries(eventCounts)
      .sort((a, b) => b[1] - a[1])
      .map(([type, count]) => ({ type, count }));

    return NextResponse.json({
      profile: {
        username: user.login,
        name: user.name,
        avatar_url: user.avatar_url,
        public_repos: user.public_repos,
        followers: user.followers,
        following: user.following,
        created_at: user.created_at,
      },
      period: "recent public GitHub events",
      metrics: {
        publicEvents: events.length,
        pushedCommits,
        activeDays,
        repositoriesTouched: Object.keys(repoCounts).length,
        busiestDay: busiestDay ? { date: busiestDay[0], events: busiestDay[1] } : null,
      },
      topRepos,
      eventBreakdown,
      activityByDay: Object.entries(dayCounts)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, count]) => ({ date, count })),
      limitations: [
        "GitHub's public events API only exposes a limited recent activity window (up to 300 events, generally no more than 90 days).",
        "This is not a complete calendar-year Wrapped or a count of all private contributions.",
        "Push commit totals count only commits included in the returned public PushEvent payloads.",
      ],
    });
  } catch {
    return NextResponse.json({ error: "Could not reach GitHub. Please try again." }, { status: 502 });
  }
}
