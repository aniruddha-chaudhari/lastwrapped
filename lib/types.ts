// Shared between server (lib/github.ts) and client (app/story.tsx).

export type ThemeId = "contour" | "iso" | "pop" | "swiss" | "neon" | "arcade" | "zine" | "blueprint" | "holo";

export const THEME_IDS: ThemeId[] = ["contour", "iso", "pop", "swiss", "neon", "arcade", "zine", "blueprint", "holo"];

export type Day = { date: string; count: number };

export type Persona = {
  id: string;
  title: string; // "The Streak Keeper"
  line: string; // one-line description
  theme: ThemeId; // the animation style this persona gets by default
  why: string; // why that style was picked, shown on the persona slide
};

export type Wrapped = {
  year: number;
  source: "graphql" | "scrape" | "demo";
  user: {
    login: string;
    name: string;
    avatarUrl: string;
    bio: string | null;
    followers: number;
  };
  days: Day[];
  total: number;
  activeDays: number;
  biggestDay: Day;
  weekday: number[]; // Sun..Sat totals
  months: number[]; // Jan..Dec totals
  bestMonth: number; // 0-11
  longestStreak: { length: number; start: string; end: string };
  weekendShare: number; // 0..1
  languages: { name: string; color: string; share: number }[] | null;
  repos: { name: string; stars: number; commits: number | null; language: string | null }[] | null;
  reposRankedBy: "commits" | "stars";
  mix: { commits: number; prs: number; reviews: number; issues: number; private: number } | null;
  persona: Persona;
};
