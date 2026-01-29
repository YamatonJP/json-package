import { useState, useCallback } from "react";
import { Card, Input, Button } from "~/components/ui";
import { RepoCard } from "./RepoCard";
import type { GitHubRepository } from "~/types/github";

interface PublicRepoSearchProps {
  onSelectRepo: (repo: GitHubRepository) => void;
  pat?: string;
}

interface SearchResponse {
  repositories: GitHubRepository[];
  pagination: {
    page: number;
    perPage: number;
    totalCount: number;
    hasNext: boolean;
  };
  error?: string;
}

export function PublicRepoSearch({ onSelectRepo, pat }: PublicRepoSearchProps) {
  const [query, setQuery] = useState("");
  const [repositories, setRepositories] = useState<GitHubRepository[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasNext, setHasNext] = useState(false);
  const [page, setPage] = useState(1);
  const [hasSearched, setHasSearched] = useState(false);

  const searchRepos = useCallback(
    async (searchQuery: string, pageNum: number, append = false) => {
      if (!searchQuery.trim()) return;

      setIsLoading(true);
      setError("");

      try {
        const params = new URLSearchParams({
          q: searchQuery.trim(),
          page: pageNum.toString(),
          per_page: "20",
        });

        const headers: Record<string, string> = {};
        if (pat) {
          headers["X-GitHub-PAT"] = pat;
        }

        const response = await fetch(`/api/github/search-public?${params}`, {
          headers,
        });
        const data: SearchResponse = await response.json();

        if (data.error) {
          setError(data.error);
          return;
        }

        if (append) {
          setRepositories((prev) => [...prev, ...data.repositories]);
        } else {
          setRepositories(data.repositories);
        }
        setHasNext(data.pagination.hasNext);
        setHasSearched(true);
      } catch {
        setError("検索に失敗しました");
      } finally {
        setIsLoading(false);
      }
    },
    [pat]
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    searchRepos(query, 1);
  };

  const handleLoadMore = () => {
    const nextPage = page + 1;
    setPage(nextPage);
    searchRepos(query, nextPage, true);
  };

  return (
    <Card title="公開リポジトリを検索">
      <div className="space-y-4">
        <form onSubmit={handleSearch} className="flex gap-2">
          <Input
            type="text"
            placeholder="リポジトリ名、キーワード、言語など..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            error={error}
            className="flex-1"
          />
          <Button type="submit" loading={isLoading && !hasSearched}>
            検索
          </Button>
        </form>

        <p className="text-sm text-gray-500">
          GitHub の公開リポジトリを検索できます。例: "react", "typescript cli",
          "language:rust"
        </p>

        {/* 検索結果 */}
        {repositories.length > 0 && (
          <div className="space-y-3 mt-4">
            <p className="text-sm text-gray-400">検索結果</p>
            {repositories.map((repo) => (
              <RepoCard
                key={repo.id}
                repository={repo}
                onSelect={() => onSelectRepo(repo)}
              />
            ))}

            {hasNext && (
              <div className="flex justify-center pt-4">
                <Button
                  variant="secondary"
                  onClick={handleLoadMore}
                  loading={isLoading}
                >
                  もっと見る
                </Button>
              </div>
            )}
          </div>
        )}

        {/* ローディング中（初回検索時） */}
        {isLoading && !hasSearched && (
          <div className="flex flex-col items-center justify-center py-12 gap-4">
            <div className="relative">
              <div className="absolute inset-0 blur-xl bg-gradient-to-r from-red-500 to-orange-500 opacity-30 animate-pulse" />
              <img
                src="/logo.png"
                alt="Loading..."
                className="relative w-16 h-16 animate-bounce drop-shadow-[0_0_20px_rgba(220,38,38,0.5)]"
                style={{ animationDuration: "1s" }}
              />
            </div>
            <p className="text-sm text-gray-400">検索中...</p>
          </div>
        )}

        {/* 検索結果なし */}
        {hasSearched && repositories.length === 0 && !isLoading && !error && (
          <p className="text-center py-8 text-gray-500">
            リポジトリが見つかりませんでした
          </p>
        )}
      </div>
    </Card>
  );
}
