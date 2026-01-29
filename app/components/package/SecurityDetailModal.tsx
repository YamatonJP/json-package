import { useState, useMemo } from "react";
import { Modal } from "~/components/ui";

interface Vulnerability {
  id: string;
  summary: string;
  severity: "CRITICAL" | "HIGH" | "MODERATE" | "LOW" | "UNKNOWN";
  affected_versions?: string;
}

interface SecurityDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  packageName: string;
  vulnerabilities: Vulnerability[];
}

const SEVERITY_ORDER = {
  CRITICAL: 0,
  HIGH: 1,
  MODERATE: 2,
  LOW: 3,
  UNKNOWN: 4,
} as const;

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

function getFilterButtonStyle(
  severity: Vulnerability["severity"] | null,
  isActive: boolean
): string {
  const base = "px-3 py-1.5 rounded-lg text-sm font-medium transition-all border";

  if (!isActive) {
    return `${base} bg-gray-800/50 text-gray-400 border-gray-700/50 hover:bg-gray-700/50`;
  }

  switch (severity) {
    case "CRITICAL":
      return `${base} bg-red-900/50 text-red-400 border-red-800/50`;
    case "HIGH":
      return `${base} bg-orange-900/50 text-orange-400 border-orange-800/50`;
    case "MODERATE":
      return `${base} bg-yellow-900/50 text-yellow-400 border-yellow-800/50`;
    case "LOW":
      return `${base} bg-blue-900/50 text-blue-400 border-blue-800/50`;
    default:
      return `${base} bg-purple-900/50 text-purple-400 border-purple-800/50`;
  }
}

export function SecurityDetailModal({
  isOpen,
  onClose,
  packageName,
  vulnerabilities,
}: SecurityDetailModalProps) {
  const [selectedSeverity, setSelectedSeverity] = useState<Vulnerability["severity"] | null>(null);

  const severityCounts = useMemo(() => {
    return vulnerabilities.reduce((acc, vuln) => {
      acc[vuln.severity] = (acc[vuln.severity] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
  }, [vulnerabilities]);

  const filteredAndSorted = useMemo(() => {
    let result = [...vulnerabilities];

    if (selectedSeverity) {
      result = result.filter((v) => v.severity === selectedSeverity);
    }

    return result.sort(
      (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]
    );
  }, [vulnerabilities, selectedSeverity]);

  const groupedVulnerabilities = useMemo(() => {
    const groups: Record<Vulnerability["severity"], Vulnerability[]> = {
      CRITICAL: [],
      HIGH: [],
      MODERATE: [],
      LOW: [],
      UNKNOWN: [],
    };

    filteredAndSorted.forEach((vuln) => {
      groups[vuln.severity].push(vuln);
    });

    return groups;
  }, [filteredAndSorted]);

  const severityOrder: Vulnerability["severity"][] = ["CRITICAL", "HIGH", "MODERATE", "LOW", "UNKNOWN"];

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`セキュリティ脆弱性 - ${packageName}`}
    >
      <div className="space-y-4">
        {/* Filter buttons */}
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedSeverity(null)}
            className={getFilterButtonStyle(null, selectedSeverity === null)}
          >
            すべて ({vulnerabilities.length})
          </button>
          {severityOrder.map((severity) => {
            const count = severityCounts[severity];
            if (!count) return null;
            return (
              <button
                key={severity}
                onClick={() => setSelectedSeverity(severity)}
                className={getFilterButtonStyle(severity, selectedSeverity === severity)}
              >
                {getSeverityIcon(severity)} {severity} ({count})
              </button>
            );
          })}
        </div>

        {/* Vulnerability list */}
        <div className="space-y-6 max-h-[60vh] overflow-y-auto pr-2">
          {severityOrder.map((severity) => {
            const vulns = groupedVulnerabilities[severity];
            if (vulns.length === 0) return null;

            return (
              <div key={severity} className="space-y-3">
                <h3 className={`text-sm font-bold sticky top-0 py-2 bg-gray-900/95 backdrop-blur-sm z-10 flex items-center gap-2 ${
                  severity === "CRITICAL" ? "text-red-400" :
                  severity === "HIGH" ? "text-orange-400" :
                  severity === "MODERATE" ? "text-yellow-400" :
                  severity === "LOW" ? "text-blue-400" :
                  "text-gray-400"
                }`}>
                  {getSeverityIcon(severity)} {severity} ({vulns.length})
                </h3>
                <div className="space-y-2">
                  {vulns.map((vuln) => (
                    <div
                      key={vuln.id}
                      className={`p-4 rounded-lg border ${getSeverityColor(vuln.severity)}`}
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-2 flex-wrap">
                            <span className="text-lg">{getSeverityIcon(vuln.severity)}</span>
                            <span className="font-bold text-sm">{vuln.severity}</span>
                            <span className="text-xs text-gray-500 font-mono break-all">{vuln.id}</span>
                          </div>
                          <p className="text-sm text-gray-300">{vuln.summary}</p>
                          {vuln.affected_versions && (
                            <p className="text-xs text-gray-500 mt-2">
                              <span className="font-medium">影響バージョン:</span> {vuln.affected_versions}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Modal>
  );
}
