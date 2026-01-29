import { useState, useEffect } from "react";
import { Modal, Button, Spinner, VersionBadge } from "~/components/ui";
import { SecurityDetailModal } from "./SecurityDetailModal";
import type { PackageInfo } from "~/types/package";

interface PackageDetailModalProps {
  package: PackageInfo | null;
  isOpen: boolean;
  onClose: () => void;
  pat: string;
}

interface Release {
  tag_name: string;
  name: string | null;
  body: string | null;
  published_at: string;
  html_url: string;
}

interface Vulnerability {
  id: string;
  summary: string;
  severity: "CRITICAL" | "HIGH" | "MODERATE" | "LOW" | "UNKNOWN";
  affected_versions?: string;
}

function getSeverityColor(severity: Vulnerability["severity"]): string {
  switch (severity) {
    case "CRITICAL":
      return "text-red-400 bg-red-950/50 border-red-800/50";
    case "HIGH":
      return "text-orange-400 bg-orange-950/50 border-orange-800/50";
    case "MODERATE":
      return "text-yellow-400 bg-yellow-950/50 border-yellow-800/50";
    case "LOW":
      return "text-blue-400 bg-blue-950/50 border-blue-800/50";
    default:
      return "text-gray-400 bg-gray-800/50 border-gray-700/50";
  }
}

function getSeverityIcon(severity: Vulnerability["severity"]): string {
  switch (severity) {
    case "CRITICAL":
      return "🔴";
    case "HIGH":
      return "🟠";
    case "MODERATE":
      return "🟡";
    case "LOW":
      return "🔵";
    default:
      return "⚪";
  }
}

export function PackageDetailModal({
  package: pkg,
  isOpen,
  onClose,
  pat,
}: PackageDetailModalProps) {
  const [aiExplanation, setAiExplanation] = useState<string | null>(null);
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const [releases, setReleases] = useState<Release[]>([]);
  const [isLoadingReleases, setIsLoadingReleases] = useState(false);

  // Breaking changes analysis state
  const [breakingChanges, setBreakingChanges] = useState<string | null>(null);
  const [isLoadingBreaking, setIsLoadingBreaking] = useState(false);
  const [breakingError, setBreakingError] = useState<string | null>(null);

  // Security vulnerabilities state
  const [vulnerabilities, setVulnerabilities] = useState<Vulnerability[]>([]);
  const [isLoadingVulns, setIsLoadingVulns] = useState(false);
  const [vulnsChecked, setVulnsChecked] = useState(false);
  const [isSecurityModalOpen, setIsSecurityModalOpen] = useState(false);

  // Reset state when package changes
  useEffect(() => {
    setAiExplanation(null);
    setAiError(null);
    setReleases([]);
    setBreakingChanges(null);
    setBreakingError(null);
    setVulnerabilities([]);
    setVulnsChecked(false);
  }, [pkg?.name]);

  // Auto-fetch vulnerabilities when modal opens
  useEffect(() => {
    if (isOpen && pkg && !vulnsChecked) {
      fetchVulnerabilities();
    }
  }, [isOpen, pkg?.name]);

  // Fetch AI explanation
  const fetchAiExplanation = async () => {
    if (!pkg) return;

    setIsLoadingAi(true);
    setAiError(null);

    try {
      const response = await fetch("/api/ai/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageName: pkg.name,
          description: pkg.description,
          type: "overview",
        }),
      });

      const data = await response.json();

      if (data.error) {
        setAiError(data.error);
      } else {
        setAiExplanation(data.explanation);
      }
    } catch {
      setAiError("AI解説の取得に失敗しました");
    } finally {
      setIsLoadingAi(false);
    }
  };

  // Fetch releases
  const fetchReleases = async (): Promise<Release[]> => {
    if (!pkg) return [];

    setIsLoadingReleases(true);

    try {
      const response = await fetch(
        `/api/github/releases/${encodeURIComponent(pkg.name)}`,
        { headers: { "X-GitHub-PAT": pat } }
      );

      const data = await response.json();

      if (data.releases) {
        setReleases(data.releases);
        return data.releases;
      }
    } catch {
      console.error("Failed to fetch releases");
    } finally {
      setIsLoadingReleases(false);
    }
    return [];
  };

  // Fetch vulnerabilities
  const fetchVulnerabilities = async () => {
    if (!pkg) return;

    setIsLoadingVulns(true);

    try {
      const response = await fetch("/api/security/vulnerabilities", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageName: pkg.name,
          version: pkg.currentVersion,
        }),
      });

      const data = await response.json();

      if (data.vulnerabilities) {
        setVulnerabilities(data.vulnerabilities);
      }
    } catch {
      console.error("Failed to fetch vulnerabilities");
    } finally {
      setIsLoadingVulns(false);
      setVulnsChecked(true);
    }
  };

  // Analyze breaking changes
  const analyzeBreakingChanges = async () => {
    if (!pkg) return;

    setIsLoadingBreaking(true);
    setBreakingError(null);

    try {
      // Fetch releases if not already loaded
      let releaseData = releases;
      if (releaseData.length === 0) {
        releaseData = await fetchReleases();
      }

      // Combine release notes
      const releaseNotes = releaseData
        .map((r) => `## ${r.tag_name}\n${r.body || ""}`)
        .join("\n\n");

      if (!releaseNotes.trim()) {
        setBreakingError("リリースノートが見つかりませんでした");
        return;
      }

      const response = await fetch("/api/ai/explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          packageName: pkg.name,
          currentVersion: pkg.currentVersion,
          latestVersion: pkg.latestVersion,
          releaseNotes,
          type: "breaking-changes",
        }),
      });

      const data = await response.json();

      if (data.error) {
        setBreakingError(data.error);
      } else {
        setBreakingChanges(data.explanation);
      }
    } catch {
      setBreakingError("破壊的変更の解析に失敗しました");
    } finally {
      setIsLoadingBreaking(false);
    }
  };

  if (!pkg) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={pkg.name}>
      <div className="space-y-6">
        {/* Version Info */}
        <div className="flex items-center gap-4 flex-wrap">
          <div className="px-3 py-2 bg-gray-800/50 rounded-lg border border-gray-700/50">
            <span className="text-sm text-gray-400">現在: </span>
            <span className="font-mono text-orange-400">{pkg.currentVersion}</span>
          </div>
          <span className="text-red-500 text-xl">→</span>
          <div className="px-3 py-2 bg-gray-800/50 rounded-lg border border-gray-700/50">
            <span className="text-sm text-gray-400">最新: </span>
            <span className="font-mono text-green-400">{pkg.latestVersion}</span>
          </div>
          <VersionBadge updateType={pkg.updateType} />
        </div>

        {/* Description */}
        {pkg.description && (
          <div>
            <h4 className="text-sm font-bold text-red-400 mb-2">説明</h4>
            <p className="text-sm text-gray-300">{pkg.description}</p>
          </div>
        )}

        {/* Links */}
        <div className="flex gap-3">
          <a
            href={`https://www.npmjs.com/package/${pkg.name}`}
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 text-sm font-medium bg-red-900/30 text-red-400 rounded-lg border border-red-800/50 hover:bg-red-900/50 hover:text-red-300 transition-all"
          >
            npm
          </a>
          {pkg.homepage && (
            <a
              href={pkg.homepage}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 text-sm font-medium bg-orange-900/30 text-orange-400 rounded-lg border border-orange-800/50 hover:bg-orange-900/50 hover:text-orange-300 transition-all"
            >
              ホームページ
            </a>
          )}
          {pkg.repository && (
            <a
              href={pkg.repository}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 text-sm font-medium bg-gray-800/50 text-gray-400 rounded-lg border border-gray-700/50 hover:bg-gray-700/50 hover:text-gray-300 transition-all"
            >
              GitHub
            </a>
          )}
        </div>

        {/* Security Vulnerabilities */}
        <div className="border-t border-red-900/40 pt-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-bold text-purple-400 flex items-center gap-2">
              <span>🛡️</span>
              セキュリティ
            </h4>
          </div>

          {isLoadingVulns ? (
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Spinner size="sm" />
              脆弱性をチェック中...
            </div>
          ) : vulnerabilities.length > 0 ? (
            <div className="space-y-3">
              <p className="text-sm text-red-400 font-medium">
                ⚠️ {vulnerabilities.length}件の脆弱性が検出されました
              </p>
              {/* Severity summary badges */}
              <div className="flex flex-wrap gap-2">
                {vulnerabilities.some(v => v.severity === 'CRITICAL') && (
                  <span className="px-2 py-1 text-xs font-bold rounded bg-red-950/50 text-red-400 border border-red-800/50">
                    🔴 CRITICAL: {vulnerabilities.filter(v => v.severity === 'CRITICAL').length}
                  </span>
                )}
                {vulnerabilities.some(v => v.severity === 'HIGH') && (
                  <span className="px-2 py-1 text-xs font-bold rounded bg-orange-950/50 text-orange-400 border border-orange-800/50">
                    🟠 HIGH: {vulnerabilities.filter(v => v.severity === 'HIGH').length}
                  </span>
                )}
                {vulnerabilities.some(v => v.severity === 'MODERATE') && (
                  <span className="px-2 py-1 text-xs font-bold rounded bg-yellow-950/50 text-yellow-400 border border-yellow-800/50">
                    🟡 MODERATE: {vulnerabilities.filter(v => v.severity === 'MODERATE').length}
                  </span>
                )}
                {vulnerabilities.some(v => v.severity === 'LOW') && (
                  <span className="px-2 py-1 text-xs font-bold rounded bg-blue-950/50 text-blue-400 border border-blue-800/50">
                    🔵 LOW: {vulnerabilities.filter(v => v.severity === 'LOW').length}
                  </span>
                )}
                {vulnerabilities.some(v => v.severity === 'UNKNOWN') && (
                  <span className="px-2 py-1 text-xs font-bold rounded bg-gray-800/50 text-gray-400 border border-gray-700/50">
                    ⚪ UNKNOWN: {vulnerabilities.filter(v => v.severity === 'UNKNOWN').length}
                  </span>
                )}
              </div>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setIsSecurityModalOpen(true)}
              >
                詳細を見る
              </Button>
            </div>
          ) : vulnsChecked ? (
            <p className="text-sm text-green-400 flex items-center gap-2">
              <span>✓</span>
              脆弱性は検出されませんでした
            </p>
          ) : null}
        </div>

        {/* Security Detail Modal */}
        <SecurityDetailModal
          isOpen={isSecurityModalOpen}
          onClose={() => setIsSecurityModalOpen(false)}
          packageName={pkg.name}
          vulnerabilities={vulnerabilities}
        />

        {/* Breaking Changes Analysis (Major updates only) */}
        {pkg.updateType === "major" && (
          <div className="border-t border-red-900/40 pt-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-red-400 flex items-center gap-2">
                <span className="animate-pulse">⚠</span>
                破壊的変更の解析
              </h4>
              {!breakingChanges && !isLoadingBreaking && (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={analyzeBreakingChanges}
                >
                  解析する
                </Button>
              )}
            </div>

            {isLoadingBreaking ? (
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <Spinner size="sm" />
                破壊的変更を解析中...
              </div>
            ) : breakingError ? (
              <p className="text-sm text-red-400">{breakingError}</p>
            ) : breakingChanges ? (
              <div className="text-sm whitespace-pre-wrap bg-red-950/30 border border-red-800/50 rounded-lg p-4 text-gray-300">
                {breakingChanges}
              </div>
            ) : (
              <p className="text-sm text-gray-500 italic">
                「解析する」をクリックするとメジャーバージョンの破壊的変更を解析できます
              </p>
            )}
          </div>
        )}

        {/* AI Explanation */}
        <div className="border-t border-red-900/40 pt-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-bold text-orange-400 flex items-center gap-2">
              <span>✦</span>
              AI解説
            </h4>
            {!aiExplanation && !isLoadingAi && (
              <Button size="sm" variant="secondary" onClick={fetchAiExplanation}>
                生成
              </Button>
            )}
          </div>

          {isLoadingAi ? (
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Spinner size="sm" />
              解説を生成中...
            </div>
          ) : aiError ? (
            <p className="text-sm text-red-400">{aiError}</p>
          ) : aiExplanation ? (
            <div className="text-sm whitespace-pre-wrap bg-gray-800/50 border border-gray-700/50 rounded-lg p-4 text-gray-300">
              {aiExplanation}
            </div>
          ) : (
            <p className="text-sm text-gray-500 italic">
              「生成」をクリックするとAI解説を取得できます
            </p>
          )}
        </div>

        {/* Releases */}
        <div className="border-t border-red-900/40 pt-4">
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-bold text-cyan-400 flex items-center gap-2">
              <span>◆</span>
              最近のリリース
            </h4>
            {releases.length === 0 && !isLoadingReleases && (
              <Button size="sm" variant="secondary" onClick={() => fetchReleases()}>
                読み込む
              </Button>
            )}
          </div>

          {isLoadingReleases ? (
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Spinner size="sm" />
              リリースを読み込み中...
            </div>
          ) : releases.length > 0 ? (
            <div className="max-h-48 overflow-y-auto space-y-2">
              {releases.map((release) => (
                <a
                  key={release.tag_name}
                  href={release.html_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block p-3 rounded-lg bg-gray-800/30 border border-gray-700/50 hover:bg-red-950/30 hover:border-red-800/50 transition-all"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-sm font-bold text-orange-400">
                      {release.tag_name}
                    </span>
                    <span className="text-xs text-gray-500">
                      {new Date(release.published_at).toLocaleDateString("ja-JP")}
                    </span>
                  </div>
                  {release.name && release.name !== release.tag_name && (
                    <p className="text-sm text-gray-400 truncate mt-1">
                      {release.name}
                    </p>
                  )}
                </a>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500 italic">
              「読み込む」をクリックするとリリース情報を取得できます
            </p>
          )}
        </div>
      </div>
    </Modal>
  );
}
