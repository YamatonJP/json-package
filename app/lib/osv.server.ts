/**
 * OSV (Open Source Vulnerabilities) API client
 * https://osv.dev/
 */

export interface Vulnerability {
  id: string;
  summary: string;
  severity: "CRITICAL" | "HIGH" | "MODERATE" | "LOW" | "UNKNOWN";
  details?: string;
  aliases?: string[];
  references?: { type: string; url: string }[];
  affected_versions?: string;
}

interface OSVVulnerability {
  id: string;
  summary?: string;
  details?: string;
  aliases?: string[];
  severity?: { type: string; score: string }[];
  database_specific?: {
    severity?: string;
  };
  references?: { type: string; url: string }[];
  affected?: {
    ranges?: {
      type: string;
      events: { introduced?: string; fixed?: string }[];
    }[];
  }[];
}

interface OSVResponse {
  vulns?: OSVVulnerability[];
}

/**
 * Map CVSS score to severity level
 */
function getSeverityFromScore(score: number): Vulnerability["severity"] {
  if (score >= 9.0) return "CRITICAL";
  if (score >= 7.0) return "HIGH";
  if (score >= 4.0) return "MODERATE";
  if (score > 0) return "LOW";
  return "UNKNOWN";
}

/**
 * Extract severity from OSV vulnerability
 */
function extractSeverity(vuln: OSVVulnerability): Vulnerability["severity"] {
  // Check database_specific severity first
  if (vuln.database_specific?.severity) {
    const sev = vuln.database_specific.severity.toUpperCase();
    if (["CRITICAL", "HIGH", "MODERATE", "LOW"].includes(sev)) {
      return sev as Vulnerability["severity"];
    }
  }

  // Check CVSS severity
  if (vuln.severity && vuln.severity.length > 0) {
    for (const sev of vuln.severity) {
      if (sev.type === "CVSS_V3" || sev.type === "CVSS_V2") {
        const score = parseFloat(sev.score);
        if (!isNaN(score)) {
          return getSeverityFromScore(score);
        }
      }
    }
  }

  return "UNKNOWN";
}

/**
 * Extract affected version range as string
 */
function extractAffectedVersions(vuln: OSVVulnerability): string {
  if (!vuln.affected || vuln.affected.length === 0) return "";

  const ranges: string[] = [];
  for (const affected of vuln.affected) {
    if (affected.ranges) {
      for (const range of affected.ranges) {
        const events = range.events || [];
        let introduced = "";
        let fixed = "";

        for (const event of events) {
          if (event.introduced) introduced = event.introduced;
          if (event.fixed) fixed = event.fixed;
        }

        if (introduced && fixed) {
          ranges.push(`>=${introduced} <${fixed}`);
        } else if (introduced) {
          ranges.push(`>=${introduced}`);
        } else if (fixed) {
          ranges.push(`<${fixed}`);
        }
      }
    }
  }

  return ranges.join(", ");
}

/**
 * Check vulnerabilities for a package using OSV API
 */
export async function checkVulnerabilities(
  packageName: string,
  version?: string
): Promise<Vulnerability[]> {
  try {
    const response = await fetch("https://api.osv.dev/v1/query", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        package: {
          name: packageName,
          ecosystem: "npm",
        },
        ...(version && { version }),
      }),
    });

    if (!response.ok) {
      console.error(`OSV API error: ${response.status}`);
      return [];
    }

    const data: OSVResponse = await response.json();

    if (!data.vulns || data.vulns.length === 0) {
      return [];
    }

    return data.vulns.map((vuln) => ({
      id: vuln.id,
      summary: vuln.summary || "No description available",
      severity: extractSeverity(vuln),
      details: vuln.details,
      aliases: vuln.aliases,
      references: vuln.references,
      affected_versions: extractAffectedVersions(vuln),
    }));
  } catch (error) {
    console.error("Failed to check vulnerabilities:", error);
    return [];
  }
}

/**
 * Check vulnerabilities for multiple packages
 */
export async function checkVulnerabilitiesBatch(
  packages: { name: string; version?: string }[]
): Promise<Record<string, Vulnerability[]>> {
  const results: Record<string, Vulnerability[]> = {};

  // Process in parallel with concurrency limit
  const batchSize = 10;
  for (let i = 0; i < packages.length; i += batchSize) {
    const batch = packages.slice(i, i + batchSize);
    const promises = batch.map(async (pkg) => {
      const vulns = await checkVulnerabilities(pkg.name, pkg.version);
      return { name: pkg.name, vulns };
    });

    const batchResults = await Promise.all(promises);
    for (const result of batchResults) {
      results[result.name] = result.vulns;
    }
  }

  return results;
}
