import type { RecentRepo } from "~/types/package";
import { Button } from "~/components/ui";

interface RecentReposProps {
  repos: RecentRepo[];
  onSelect: (repo: RecentRepo) => void;
  onClear: () => void;
}

export function RecentRepos({ repos, onSelect, onClear }: RecentReposProps) {
  if (repos.length === 0) {
    return null;
  }

  return (
    <div className="mb-6">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-bold text-red-400 flex items-center gap-2">
          <span className="text-orange-400">&#9733;</span>
          最近のリポジトリ
        </h2>
        <Button variant="ghost" size="sm" onClick={onClear}>
          クリア
        </Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {repos.map((repo, index) => (
          <button
            key={repo.fullName}
            onClick={() => onSelect(repo)}
            className="
              px-4 py-2 text-sm font-medium cursor-pointer
              bg-gradient-to-r from-gray-800 to-gray-900
              border border-red-900/50 rounded-full
              text-gray-300
              transition-all duration-300
              hover:border-red-500/70 hover:text-red-300
              hover:shadow-[0_0_15px_rgba(220,38,38,0.3)]
              hover:scale-105
              active:scale-95
            "
            style={{
              animationDelay: `${index * 50}ms`,
            }}
          >
            {repo.fullName}
          </button>
        ))}
      </div>
    </div>
  );
}
