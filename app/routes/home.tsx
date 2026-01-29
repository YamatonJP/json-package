import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router";
import type { Route } from "./+types/home";
import { Card, Input, Button, Spinner } from "~/components/ui";
import { RepoCard, RecentRepos, DirectRepoInput, PublicRepoSearch } from "~/components/repository";
import { useRecentRepos } from "~/hooks/useRecentRepos";
import { useLocalStorage } from "~/hooks/useLocalStorage";
import type { GitHubRepository } from "~/types/github";
import type { RecentRepo } from "~/types/package";

type SearchTab = "my-repos" | "public-repos";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "json-package" },
    { name: "description", content: "GitHubリポジトリのパッケージ更新状況を確認" },
  ];
}

interface ReposResponse {
  repositories: GitHubRepository[];
  pagination: {
    page: number;
    perPage: number;
    hasNext: boolean;
  };
  error?: string;
}

export default function HomePage() {
  const navigate = useNavigate();
  const { value: pat, setValue: setPat, isHydrated: patHydrated } = useLocalStorage("github_pat", "");
  const { repos: recentRepos, addRepo, clearRepos, isHydrated: recentHydrated } = useRecentRepos();

  const [patInput, setPatInput] = useState("");
  const [patError, setPatError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [repositories, setRepositories] = useState<GitHubRepository[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasNext, setHasNext] = useState(false);
  const [page, setPage] = useState(1);
  const [showSplash, setShowSplash] = useState(true);

  // 新規: タブ切り替えと直接入力
  const [searchTab, setSearchTab] = useState<SearchTab>("my-repos");
  const [directRepoLoading, setDirectRepoLoading] = useState(false);
  const [directRepoError, setDirectRepoError] = useState("");

  // スプラッシュスクリーンを1.5秒後に非表示
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
    }, 1500);
    return () => clearTimeout(timer);
  }, []);

  // Sync PAT input with stored value after hydration
  useEffect(() => {
    if (patHydrated && pat) {
      setPatInput(pat);
    }
  }, [patHydrated, pat]);

  const fetchRepos = useCallback(
    async (pageNum: number, query: string, token: string, append = false) => {
      if (!token) return;

      setIsLoading(true);
      try {
        const params = new URLSearchParams({
          page: pageNum.toString(),
          per_page: "20",
        });
        if (query) {
          params.set("q", query);
        }

        const response = await fetch(`/api/github/repos?${params.toString()}`, {
          headers: { "X-GitHub-PAT": token },
        });

        const data: ReposResponse = await response.json();

        if (data.error) {
          setPatError(data.error);
          return;
        }

        setPatError("");
        if (append) {
          setRepositories((prev) => [...prev, ...data.repositories]);
        } else {
          setRepositories(data.repositories);
        }
        setHasNext(data.pagination.hasNext);
      } catch {
        setPatError("リポジトリの取得に失敗しました");
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Initial fetch when PAT is available
  useEffect(() => {
    if (patHydrated && pat) {
      fetchRepos(1, "", pat);
    }
  }, [patHydrated, pat, fetchRepos]);

  const handleSavePat = () => {
    if (!patInput.trim()) {
      setPatError("PATを入力してください");
      return;
    }
    setPat(patInput.trim());
    setPage(1);
    fetchRepos(1, searchQuery, patInput.trim());
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pat) return;
    setPage(1);
    fetchRepos(1, searchQuery, pat);
  };

  const handleLoadMore = () => {
    if (!pat || isLoading) return;
    const nextPage = page + 1;
    setPage(nextPage);
    fetchRepos(nextPage, searchQuery, pat, true);
  };

  const handleSelectRepo = (repo: GitHubRepository) => {
    addRepo({
      owner: repo.owner.login,
      repo: repo.name,
      fullName: repo.full_name,
    });
    navigate(`/packages/${repo.owner.login}/${repo.name}`);
  };

  const handleSelectRecentRepo = (repo: RecentRepo) => {
    addRepo(repo);
    navigate(`/packages/${repo.owner}/${repo.repo}`);
  };

  // 直接入力からリポジトリに移動
  const handleDirectNavigate = async (owner: string, repo: string) => {
    setDirectRepoLoading(true);
    setDirectRepoError("");

    try {
      const headers: Record<string, string> = {};
      if (pat) {
        headers["X-GitHub-PAT"] = pat;
      }

      const response = await fetch(`/api/github/repo?owner=${owner}&repo=${repo}`, {
        headers,
      });
      const data = await response.json();

      if (data.error) {
        setDirectRepoError(data.error);
        return;
      }

      addRepo({
        owner,
        repo,
        fullName: `${owner}/${repo}`,
      });

      navigate(`/packages/${owner}/${repo}`);
    } catch {
      setDirectRepoError("リポジトリの確認に失敗しました");
    } finally {
      setDirectRepoLoading(false);
    }
  };

  // 公開リポジトリ選択時の処理
  const handleSelectPublicRepo = (repo: GitHubRepository) => {
    addRepo({
      owner: repo.owner.login,
      repo: repo.name,
      fullName: repo.full_name,
    });
    navigate(`/packages/${repo.owner.login}/${repo.name}`);
  };

  const isHydrated = patHydrated && recentHydrated;

  // スプラッシュスクリーン（初回訪問時に強制表示）
  if (showSplash || !isHydrated) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-chainsaw-dark">
        {/* 背景エフェクト */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-red-500/10 rounded-full blur-3xl animate-pulse" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-orange-500/10 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "500ms" }} />
        </div>

        {/* メインコンテンツ */}
        <div className="relative z-10 flex flex-col items-center gap-8">
          {/* ロゴアニメーション */}
          <div className="relative">
            {/* グロー効果 */}
            <div className="absolute inset-0 blur-3xl bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500 opacity-40 animate-pulse scale-150" />

            {/* ロゴ */}
            <img
              src="/logo.png"
              alt="json-package"
              className="relative w-40 h-40 drop-shadow-[0_0_40px_rgba(220,38,38,0.7)] animate-bounce"
              style={{ animationDuration: "2s" }}
            />
          </div>

          {/* タイトル */}
          <div className="text-center">
            <h1 className="text-4xl font-black bg-gradient-to-r from-red-500 via-orange-400 to-yellow-400 bg-clip-text text-transparent animate-pulse">
              json-package
            </h1>
            <p className="mt-2 text-red-400/80 font-medium">
              パッケージ管理ツール
            </p>
          </div>

          {/* ローディングインジケーター */}
          <div className="flex items-center gap-3 mt-4">
            <div className="flex gap-1.5">
              <span className="w-3 h-3 bg-red-500 rounded-full animate-bounce shadow-[0_0_10px_rgba(239,68,68,0.8)]" style={{ animationDelay: "0ms" }} />
              <span className="w-3 h-3 bg-orange-500 rounded-full animate-bounce shadow-[0_0_10px_rgba(249,115,22,0.8)]" style={{ animationDelay: "150ms" }} />
              <span className="w-3 h-3 bg-yellow-500 rounded-full animate-bounce shadow-[0_0_10px_rgba(234,179,8,0.8)]" style={{ animationDelay: "300ms" }} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* PAT Input */}
      <Card title="GitHub Personal Access Token">
        <div className="space-y-4">
          <div className="flex gap-2">
            <Input
              type="password"
              placeholder="ghp_xxxxxxxxxxxx"
              value={patInput}
              onChange={(e) => setPatInput(e.target.value)}
              error={patError}
              className="flex-1"
            />
            <Button onClick={handleSavePat} loading={isLoading && !pat}>
              {pat ? "更新" : "保存"}
            </Button>
          </div>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            必要なスコープ: repo（プライベートリポジトリへのフルアクセス）
          </p>
        </div>
      </Card>

      {/* 直接入力フォーム */}
      <DirectRepoInput
        onNavigate={handleDirectNavigate}
        isLoading={directRepoLoading}
        error={directRepoError}
      />

      {/* Recent Repos */}
      {recentRepos.length > 0 && (
        <RecentRepos
          repos={recentRepos}
          onSelect={handleSelectRecentRepo}
          onClear={clearRepos}
        />
      )}

      {/* タブ切り替え */}
      <div className="flex border-b border-red-900/40">
        <button
          onClick={() => setSearchTab("my-repos")}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
            searchTab === "my-repos"
              ? "border-red-500 text-red-400"
              : "border-transparent text-gray-500 hover:text-gray-300"
          }`}
        >
          マイリポジトリ
        </button>
        <button
          onClick={() => setSearchTab("public-repos")}
          className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
            searchTab === "public-repos"
              ? "border-red-500 text-red-400"
              : "border-transparent text-gray-500 hover:text-gray-300"
          }`}
        >
          公開リポジトリ検索
        </button>
      </div>

      {/* タブコンテンツ */}
      {searchTab === "my-repos" ? (
        pat ? (
          <>
            {/* Search */}
            <form onSubmit={handleSearch} className="flex gap-2">
              <Input
                type="text"
                placeholder="リポジトリを検索..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="flex-1"
              />
              <Button type="submit" loading={isLoading}>
                検索
              </Button>
            </form>

            {/* Repository List */}
            {repositories.length > 0 ? (
              <div className="space-y-3">
                {repositories.map((repo) => (
                  <RepoCard
                    key={repo.id}
                    repository={repo}
                    onSelect={() => handleSelectRepo(repo)}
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
            ) : isLoading ? (
              <div className="flex flex-col items-center justify-center py-16 gap-4">
                <div className="relative">
                  <div className="absolute inset-0 blur-xl bg-gradient-to-r from-red-500 to-orange-500 opacity-30 animate-pulse" />
                  <img
                    src="/logo.png"
                    alt="Loading..."
                    className="relative w-20 h-20 animate-bounce drop-shadow-[0_0_20px_rgba(220,38,38,0.5)]"
                    style={{ animationDuration: "1s" }}
                  />
                </div>
                <p className="text-sm text-gray-400">リポジトリを読み込み中...</p>
              </div>
            ) : (
              <p className="text-center py-12 text-gray-500 dark:text-gray-400">
                リポジトリが見つかりませんでした
              </p>
            )}
          </>
        ) : (
          <Card>
            <p className="text-center py-8 text-gray-500">
              マイリポジトリを表示するには、上のセクションでPATを設定してください
            </p>
          </Card>
        )
      ) : (
        <PublicRepoSearch onSelectRepo={handleSelectPublicRepo} pat={pat} />
      )}
    </div>
  );
}
