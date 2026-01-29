/**
 * 3D Dependency Graph Page
 * Visualizes package dependencies in 3D space
 */

import { useState, useEffect, lazy, Suspense, useRef, useMemo } from "react";
import { useParams, useNavigate, Link, useSearchParams } from "react-router";
import { Card, Button, Spinner } from "~/components/ui";
import { NodeDetailPanel } from "~/components/graph/NodeDetailPanel";
import { useLocalStorage } from "~/hooks/useLocalStorage";
import type { GraphData, GraphNode, DependencyGraphResponse } from "~/types/graph";
import type { PackageJson } from "~/types/package";
import type { DependencyGraph3DRef } from "~/components/graph/DependencyGraph3D";

// Lazy load the 3D graph component (client-side only)
const DependencyGraph3D = lazy(() =>
  import("~/components/graph/DependencyGraph3D").then((m) => ({
    default: m.DependencyGraph3D,
  }))
);

interface PackageJsonResponse {
  content: PackageJson;
  sha: string;
  path: string;
  error?: string;
}

export default function GraphPage() {
  const params = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const owner = params.owner!;
  const repo = params.repo!;

  const { value: pat, isHydrated } = useLocalStorage("github_pat", "");

  const [graphData, setGraphData] = useState<GraphData | null>(null);
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{
    message: string;
    current: number;
    total: number;
    currentPackage?: string;
  }>({ message: "", current: 0, total: 0 });

  // Search and display options
  const [searchQuery, setSearchQuery] = useState("");
  const [showLabels, setShowLabels] = useState(false);
  const graphRef = useRef<DependencyGraph3DRef>(null);

  // Get depth from URL params or default to 2
  const depth = Number(searchParams.get("depth")) || 2;
  const includeDevDeps = searchParams.get("dev") === "true";

  // Filter nodes matching search
  const searchResults = useMemo(() => {
    if (!graphData || !searchQuery) return [];
    return graphData.nodes.filter((node) =>
      node.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [graphData, searchQuery]);

  // Redirect if no PAT
  useEffect(() => {
    if (isHydrated && !pat) {
      navigate("/");
    }
  }, [isHydrated, pat, navigate]);

  // Fetch graph data using SSE for progress updates
  useEffect(() => {
    if (!isHydrated || !pat) return;

    let eventSource: EventSource | null = null;

    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      setProgress({ message: "package.json を取得中...", current: 0, total: 0 });

      try {
        // 1. Fetch package.json
        const pkgResponse = await fetch(
          `/api/github/package-json?owner=${owner}&repo=${repo}`,
          { headers: { "X-GitHub-PAT": pat } }
        );
        const pkgData: PackageJsonResponse = await pkgResponse.json();

        if (pkgData.error) {
          setError(pkgData.error);
          setIsLoading(false);
          return;
        }

        const { dependencies = {}, devDependencies = {} } = pkgData.content;

        if (Object.keys(dependencies).length === 0 && Object.keys(devDependencies).length === 0) {
          setError("依存関係が見つかりませんでした");
          setIsLoading(false);
          return;
        }

        // 2. Resolve transitive dependencies using SSE
        const params = new URLSearchParams({
          packages: JSON.stringify(dependencies),
          maxDepth: String(depth),
          includeDevDeps: String(includeDevDeps),
          maxPackages: "500",
        });

        if (includeDevDeps) {
          params.set("devPackages", JSON.stringify(devDependencies));
        }

        eventSource = new EventSource(`/api/npm/dependencies-stream?${params}`);

        eventSource.addEventListener("progress", (event) => {
          const data = JSON.parse(event.data);
          setProgress({
            message: data.phase === "init"
              ? "依存関係の解析を開始..."
              : `${data.currentPackage || ""} を解析中`,
            current: data.current,
            total: data.total,
            currentPackage: data.currentPackage,
          });
        });

        eventSource.addEventListener("complete", (event) => {
          const data = JSON.parse(event.data);
          if (data.data) {
            setGraphData(data.data);
          }
          setIsLoading(false);
          eventSource?.close();
        });

        eventSource.addEventListener("error", (event) => {
          if (event instanceof MessageEvent) {
            const data = JSON.parse(event.data);
            setError(data.error || "依存関係の解析に失敗しました");
          } else {
            setError("接続エラーが発生しました");
          }
          setIsLoading(false);
          eventSource?.close();
        });

        eventSource.onerror = () => {
          setError("接続が切断されました");
          setIsLoading(false);
          eventSource?.close();
        };
      } catch (err) {
        setError(err instanceof Error ? err.message : "Unknown error");
        setIsLoading(false);
      }
    };

    fetchData();

    return () => {
      eventSource?.close();
    };
  }, [isHydrated, pat, owner, repo, depth, includeDevDeps]);

  // Handle depth change
  const handleDepthChange = (newDepth: number) => {
    const newParams = new URLSearchParams(searchParams);
    newParams.set("depth", String(newDepth));
    setSearchParams(newParams);
  };

  // Handle dev deps toggle
  const handleDevDepsToggle = () => {
    const newParams = new URLSearchParams(searchParams);
    if (includeDevDeps) {
      newParams.delete("dev");
    } else {
      newParams.set("dev", "true");
    }
    setSearchParams(newParams);
  };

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
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-black">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-red-900/50 bg-black/80 backdrop-blur-sm z-10">
        <div className="flex items-center gap-4">
          <Link
            to={`/packages/${owner}/${repo}`}
            className="text-sm text-blue-400 hover:text-blue-300 hover:underline flex items-center gap-1"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            パッケージ一覧
          </Link>
          <div className="text-gray-500">|</div>
          <h1 className="text-lg font-bold text-white">
            {owner}/{repo}
            <span className="ml-2 text-sm font-normal text-gray-400">3D依存関係グラフ</span>
          </h1>
        </div>

        <div className="flex items-center gap-4">
          {/* Search */}
          <div className="relative">
            <input
              type="text"
              placeholder="パッケージ検索..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-gray-800 border border-gray-700 rounded-lg px-3 py-1.5 pl-8 text-sm text-white placeholder-gray-500 focus:border-red-500 focus:outline-none w-48"
            />
            <svg
              className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-white cursor-pointer"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* Search results count */}
          {searchQuery && searchResults.length > 0 && (
            <span className="text-xs text-green-400">
              {searchResults.length}件
            </span>
          )}

          {/* Label toggle */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={showLabels}
              onChange={(e) => setShowLabels(e.target.checked)}
              className="w-4 h-4 rounded border-gray-600 bg-gray-800 text-blue-500 focus:ring-blue-500 cursor-pointer"
            />
            <span className="text-sm text-gray-300">ラベル</span>
          </label>

          {/* Dev dependencies toggle */}
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={includeDevDeps}
              onChange={handleDevDepsToggle}
              className="w-4 h-4 rounded border-gray-600 bg-gray-800 text-purple-500 focus:ring-purple-500 cursor-pointer"
            />
            <span className="text-sm text-gray-300">devDeps</span>
          </label>

          {/* Depth selector */}
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-400">深度:</label>
            <select
              value={depth}
              onChange={(e) => handleDepthChange(Number(e.target.value))}
              className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-sm text-white focus:border-red-500 focus:outline-none cursor-pointer"
            >
              <option value={1}>1</option>
              <option value={2}>2</option>
              <option value={3}>3</option>
              <option value={4}>4</option>
            </select>
          </div>

          {/* Stats */}
          {graphData && (
            <div className="flex items-center gap-4 text-sm">
              <div className="text-gray-400">
                <span className="text-white font-bold">{graphData.metadata.totalPackages}</span> pkgs
              </div>
              {graphData.metadata.truncated && (
                <span className="text-yellow-500 text-xs">
                  (省略)
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Graph area */}
      <div className="flex-1 relative overflow-hidden">
        {error ? (
          <div className="flex flex-col items-center justify-center h-full">
            <Card className="max-w-md">
              <div className="text-center py-8">
                <p className="text-red-500 mb-4">{error}</p>
                <Button onClick={() => navigate(`/packages/${owner}/${repo}`)}>
                  パッケージ一覧に戻る
                </Button>
              </div>
            </Card>
          </div>
        ) : isLoading ? (
          <div className="flex flex-col items-center justify-center h-full gap-6">
            <div className="relative">
              <div className="absolute inset-0 blur-xl bg-gradient-to-r from-red-500 to-orange-500 opacity-30 animate-pulse" />
              <img
                src="/logo.png"
                alt="Loading..."
                className="relative w-20 h-20 animate-bounce drop-shadow-[0_0_20px_rgba(220,38,38,0.5)]"
                style={{ animationDuration: "1s" }}
              />
            </div>

            {/* Progress info */}
            <div className="flex flex-col items-center gap-3 w-80">
              <p className="text-sm text-gray-400">{progress.message}</p>

              {/* Progress bar */}
              {progress.total > 0 && (
                <div className="w-full">
                  <div className="flex justify-between text-xs text-gray-500 mb-1">
                    <span>{progress.current} / {progress.total}</span>
                    <span>{Math.round((progress.current / progress.total) * 100)}%</span>
                  </div>
                  <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-red-500 to-orange-500 transition-all duration-300 ease-out"
                      style={{ width: `${(progress.current / progress.total) * 100}%` }}
                    />
                  </div>
                </div>
              )}

              {/* Current package */}
              {progress.currentPackage && (
                <p className="text-xs text-gray-500 font-mono truncate max-w-full">
                  {progress.currentPackage}
                </p>
              )}
            </div>
          </div>
        ) : graphData ? (
          <>
            <Suspense
              fallback={
                <div className="flex items-center justify-center h-full">
                  <Spinner />
                </div>
              }
            >
              <DependencyGraph3D
                ref={graphRef}
                data={graphData}
                onNodeClick={setSelectedNode}
                showLabels={showLabels}
                searchQuery={searchQuery}
              />
            </Suspense>

            {/* Search results dropdown */}
            {searchQuery && searchResults.length > 0 && (
              <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-black/90 border border-gray-700 rounded-lg shadow-xl max-h-60 overflow-y-auto w-72 z-20">
                <div className="p-2 text-xs text-gray-500 border-b border-gray-700">
                  {searchResults.length}件のパッケージが見つかりました
                </div>
                {searchResults.slice(0, 20).map((node) => (
                  <button
                    key={node.id}
                    onClick={() => {
                      graphRef.current?.focusOnNode(node.id);
                      setSelectedNode(node);
                    }}
                    className="w-full px-3 py-2 text-left hover:bg-gray-800 transition-colors flex items-center gap-2 cursor-pointer"
                  >
                    <div
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: node.color }}
                    />
                    <span className="text-sm text-white truncate">{node.name}</span>
                    <span className="text-xs text-gray-500 ml-auto">v{node.version}</span>
                  </button>
                ))}
                {searchResults.length > 20 && (
                  <div className="p-2 text-xs text-gray-500 text-center border-t border-gray-700">
                    他 {searchResults.length - 20} 件...
                  </div>
                )}
              </div>
            )}
          </>
        ) : null}

        {/* Legend */}
        {graphData && !isLoading && (
          <div className="absolute bottom-4 left-4 bg-black/80 backdrop-blur-sm border border-gray-800 rounded-lg p-3 text-xs">
            <div className="text-gray-400 mb-2 font-medium">凡例</div>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-[#ef4444]" />
                <span className="text-gray-300">直接依存 (depth 0)</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-[#f97316]" />
                <span className="text-gray-300">depth 1</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-[#eab308]" />
                <span className="text-gray-300">depth 2</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-[#22c55e]" />
                <span className="text-gray-300">depth 3+</span>
              </div>
              {includeDevDeps && (
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full bg-[#8b5cf6]" />
                  <span className="text-gray-300">devDependency</span>
                </div>
              )}
            </div>
            <div className="mt-3 pt-2 border-t border-gray-700 text-gray-500">
              マウス: 回転 / ホイール: ズーム
            </div>
          </div>
        )}

        {/* Node detail panel */}
        {selectedNode && (
          <NodeDetailPanel
            node={selectedNode}
            onClose={() => setSelectedNode(null)}
          />
        )}
      </div>
    </div>
  );
}
