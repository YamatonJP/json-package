import { useCallback } from "react";
import { useLocalStorage } from "./useLocalStorage";
import type { RecentRepo } from "~/types/package";

const MAX_RECENT_REPOS = 10;
const STORAGE_KEY = "recent_repos";

export function useRecentRepos() {
  const { value: repos, setValue: setRepos, isHydrated } = useLocalStorage<RecentRepo[]>(
    STORAGE_KEY,
    []
  );

  const addRepo = useCallback(
    (repo: Omit<RecentRepo, "selectedAt">) => {
      setRepos((prev) => {
        const filtered = prev.filter((r) => r.fullName !== repo.fullName);
        return [
          { ...repo, selectedAt: new Date().toISOString() },
          ...filtered,
        ].slice(0, MAX_RECENT_REPOS);
      });
    },
    [setRepos]
  );

  const removeRepo = useCallback(
    (fullName: string) => {
      setRepos((prev) => prev.filter((r) => r.fullName !== fullName));
    },
    [setRepos]
  );

  const clearRepos = useCallback(() => {
    setRepos([]);
  }, [setRepos]);

  return {
    repos,
    addRepo,
    removeRepo,
    clearRepos,
    isHydrated,
  };
}
