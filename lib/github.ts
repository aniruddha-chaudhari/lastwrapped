import type { LanguageStat, RepositoryStat, WrappedData } from "./types";

const API = "https://api.github.com";

export function parseRepositoryLanguages(languages: Record<string, number>): LanguageStat[] {
  const total = Object.values(languages).reduce((sum, value) => sum + value, 0);
  return total ? Object.entries(languages).sort((a, b) => b[1] - a[1]).map(([name, bytes]) => ({name, bytes, percentage: Math.round((bytes / total) * 100)})) : [];
}
