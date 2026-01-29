import type { GitHubRepository } from "~/types/github";

interface RepoCardProps {
  repository: GitHubRepository;
  onSelect: () => void;
}

export function RepoCard({ repository, onSelect }: RepoCardProps) {
  const updatedAt = new Date(repository.updated_at).toLocaleDateString("ja-JP");

  // 言語ごとの色をチェーンソーマン風に
  const languageColors: Record<string, string> = {
    TypeScript: "bg-cyan-500",
    JavaScript: "bg-yellow-500",
    Python: "bg-green-500",
    Rust: "bg-orange-500",
    Go: "bg-cyan-400",
    Ruby: "bg-red-500",
    default: "bg-red-500",
  };

  const langColor = repository.language
    ? languageColors[repository.language] || languageColors.default
    : languageColors.default;

  return (
    <button
      onClick={onSelect}
      className="
        w-full text-left p-4 cursor-pointer
        bg-gradient-to-br from-gray-900 via-gray-900 to-red-950/20
        border-2 border-red-900/40 rounded-xl
        transition-all duration-300
        hover:border-red-500/70 hover:shadow-[0_0_25px_rgba(220,38,38,0.3)]
        hover:scale-[1.02]
        active:scale-[0.98]
        group
      "
    >
      <div className="flex items-start gap-4">
        {/* アバター */}
        <div className="relative">
          <img
            src={repository.owner.avatar_url}
            alt={repository.owner.login}
            className="w-12 h-12 rounded-lg border-2 border-red-900/50 group-hover:border-orange-500/70 transition-all duration-300"
          />
          {/* ホバー時のグロー */}
          <div className="absolute inset-0 rounded-lg bg-red-500/0 group-hover:bg-red-500/10 transition-all duration-300" />
        </div>

        <div className="flex-1 min-w-0">
          {/* リポジトリ名 */}
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-bold text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-orange-400 group-hover:from-red-300 group-hover:to-orange-300 truncate transition-all">
              {repository.full_name}
            </h3>
            {repository.private && (
              <span className="px-2 py-0.5 text-xs font-medium bg-red-900/50 text-red-300 rounded border border-red-700/50">
                非公開
              </span>
            )}
          </div>

          {/* 説明 */}
          {repository.description && (
            <p className="mt-1.5 text-sm text-gray-400 line-clamp-2 group-hover:text-gray-300 transition-colors">
              {repository.description}
            </p>
          )}

          {/* メタ情報 */}
          <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
            {repository.language && (
              <span className="flex items-center gap-1.5 group-hover:text-gray-400 transition-colors">
                <span className={`w-2.5 h-2.5 rounded-full ${langColor} shadow-[0_0_6px_currentColor]`} />
                {repository.language}
              </span>
            )}
            <span className="group-hover:text-gray-400 transition-colors">
              更新: {updatedAt}
            </span>
          </div>
        </div>

        {/* 矢印アイコン */}
        <div className="text-red-500/50 group-hover:text-orange-400 group-hover:translate-x-1 transition-all duration-300">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </div>
      </div>
    </button>
  );
}
