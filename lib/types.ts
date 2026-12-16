export type LanguageStat = { name: string; bytes: number; percentage: number };
export type RepositoryStat = { name: string; fullName: string; url: string; stars: number; commits: number; language: string | null };
export type WrappedData = { user: { login: string; name?: string | null; avatar_url?: string }; totalCommits: number; activeDays: number; topLanguage: string | null; languages: LanguageStat[]; topRepository: RepositoryStat | null; repositories: RepositoryStat[]; year: number };
