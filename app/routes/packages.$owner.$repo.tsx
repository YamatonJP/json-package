import { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router";
import { Card, Button, Spinner } from "~/components/ui";
import { PackageTable, PackageSummary, PackageDetailModal } from "~/components/package";
import { useLocalStorage } from "~/hooks/useLocalStorage";
import { compareVersions, cleanVersion } from "~/lib/version";
import type { PackageInfo, PackageJson, UpdateType } from "~/types/package";
import type { NpmVersionInfo } from "~/types/npm";

type TabType = "dependencies" | "devDependencies";

interface PackageJsonResponse {
  content: PackageJson;
  sha: string;
  path: string;
  error?: string;
}

interface NpmVersionsResponse {
  versions: Record<string, NpmVersionInfo>;
  error?: string;
}

export default function PackagesPage() {
  const params = useParams();
  const navigate = useNavigate();
  const owner = params.owner!;
  const repo = params.repo!;

  const { value: pat, isHydrated } = useLocalStorage("github_pat", "");

  const [activeTab, setActiveTab] = useState<TabType>("dependencies");
  const [packageJson, setPackageJson] = useState<PackageJson | null>(null);
  const [npmVersions, setNpmVersions] = useState<Record<string, NpmVersionInfo>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedPackage, setSelectedPackage] = useState<PackageInfo | null>(null);
  const [updateTypeFilter, setUpdateTypeFilter] = useState<UpdateType | null>(null);

  // Fetch package.json and npm versions
  useEffect(() => {
    if (!isHydrated) return;

    const fetchData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // Fetch package.json (PAT is optional for public repos)
        const headers: Record<string, string> = {};
        if (pat) {
          headers["X-GitHub-PAT"] = pat;
        }

        const pkgResponse = await fetch(
          `/api/github/package-json?owner=${owner}&repo=${repo}`,
          { headers }
        );
        const pkgData: PackageJsonResponse = await pkgResponse.json();

        if (pkgData.error) {
          setError(pkgData.error);
          return;
        }

        setPackageJson(pkgData.content);

        // Get all package names
        const allPackages = [
          ...Object.keys(pkgData.content.dependencies || {}),
          ...Object.keys(pkgData.content.devDependencies || {}),
        ];

        if (allPackages.length === 0) {
          return;
        }

        // Fetch npm versions
        const npmResponse = await fetch("/api/npm/versions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ packages: allPackages }),
        });
        const npmData: NpmVersionsResponse = await npmResponse.json();

        if (npmData.error) {
          console.error("npm versions error:", npmData.error);
        } else {
          setNpmVersions(npmData.versions);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [isHydrated, pat, owner, repo]);

  // Build package info list
  const buildPackageList = (deps: Record<string, string> | undefined): PackageInfo[] => {
    if (!deps) return [];

    return Object.entries(deps).map(([name, version]) => {
      const currentVersion = cleanVersion(version);
      const npmInfo = npmVersions[name];
      const latestVersion = npmInfo?.latest || "unknown";
      const updateType =
        latestVersion === "unknown"
          ? "latest"
          : compareVersions(currentVersion, latestVersion);

      return {
        name,
        currentVersion,
        latestVersion,
        updateType,
        description: npmInfo?.description,
        homepage: npmInfo?.homepage,
        repository: npmInfo?.repository,
      };
    });
  };

  const dependencies = buildPackageList(packageJson?.dependencies);
  const devDependencies = buildPackageList(packageJson?.devDependencies);
  const allPackages = [...dependencies, ...devDependencies];

  // フィルタリング適用
  const filteredDeps = updateTypeFilter
    ? dependencies.filter((p) => p.updateType === updateTypeFilter)
    : dependencies;
  const filteredDevDeps = updateTypeFilter
    ? devDependencies.filter((p) => p.updateType === updateTypeFilter)
    : devDependencies;
  const currentPackages = activeTab === "dependencies" ? filteredDeps : filteredDevDeps;

  if (!isHydrated) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-6">
        <div className="relative">
          <div className="absolute inset-0 blur-2xl bg-gradient-to-r from-red-500 via-orange-500 to-yellow-500 opacity-30 animate-pulse" />
          <img
            src="/logo.png"
            alt="Loading..."
            className="relative w-32 h-32 animate-bounce drop-shadow-[0_0_30px_rgba(220,38,38,0.6)]"
            style={{ animationDuration: "1.5s" }}
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-lg font-bold bg-gradient-to-r from-red-400 to-orange-400 bg-clip-text text-transparent">
            Loading
          </span>
          <span className="flex gap-1">
            <span className="w-2 h-2 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
            <span className="w-2 h-2 bg-orange-500 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
            <span className="w-2 h-2 bg-yellow-500 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link
            to="/"
            className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
          >
            &larr; リポジトリ一覧に戻る
          </Link>
          <h2 className="text-2xl font-bold mt-2">
            {owner}/{repo}
          </h2>
        </div>
        <Link to={`/packages/${owner}/${repo}/graph`}>
          <Button variant="secondary" className="flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10l-2 1m0 0l-2-1m2 1v2.5M20 7l-2 1m2-1l-2-1m2 1v2.5M14 4l-2-1-2 1M4 7l2-1M4 7l2 1M4 7v2.5M12 21l-2-1m2 1l2-1m-2 1v-2.5M6 18l-2-1v-2.5M18 18l2-1v-2.5" />
            </svg>
            3Dグラフ
          </Button>
        </Link>
      </div>

      {error ? (
        <Card>
          <div className="text-center py-8">
            <p className="text-red-500 mb-4">{error}</p>
            <Button onClick={() => navigate("/")}>リポジトリ一覧に戻る</Button>
          </div>
        </Card>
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
          <p className="text-sm text-gray-400">パッケージを解析中...</p>
        </div>
      ) : (
        <>
          {/* Summary */}
          <PackageSummary
            packages={allPackages}
            activeFilter={updateTypeFilter}
            onFilter={setUpdateTypeFilter}
          />

          {/* Tabs */}
          <div className="flex border-b border-red-900/40">
            <button
              onClick={() => setActiveTab("dependencies")}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                activeTab === "dependencies"
                  ? "border-blue-500 text-blue-400"
                  : "border-transparent text-gray-500 hover:text-gray-300"
              }`}
            >
              dependencies ({filteredDeps.length})
            </button>
            <button
              onClick={() => setActiveTab("devDependencies")}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                activeTab === "devDependencies"
                  ? "border-blue-500 text-blue-400"
                  : "border-transparent text-gray-500 hover:text-gray-300"
              }`}
            >
              devDependencies ({filteredDevDeps.length})
            </button>
          </div>

          {/* Package Table */}
          <Card>
            {currentPackages.length > 0 ? (
              <PackageTable
                packages={currentPackages}
                onPackageClick={setSelectedPackage}
              />
            ) : (
              <p className="text-center py-8 text-gray-500 dark:text-gray-400">
                {activeTab === "dependencies" ? "依存パッケージがありません" : "開発用依存パッケージがありません"}
              </p>
            )}
          </Card>

        </>
      )}

      {/* Package Detail Modal */}
      <PackageDetailModal
        package={selectedPackage}
        isOpen={!!selectedPackage}
        onClose={() => setSelectedPackage(null)}
        pat={pat}
      />
    </div>
  );
}
