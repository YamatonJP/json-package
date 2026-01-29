import type { UpdateType } from "~/types/package";

/**
 * Parse semver version string
 * Handles versions like: 1.0.0, ^1.0.0, ~1.0.0, >=1.0.0, 1.0.0-beta.1
 */
function parseVersion(version: string): {
  major: number;
  minor: number;
  patch: number;
  prerelease?: string;
} | null {
  // Remove range prefixes (^, ~, >=, <=, >, <, =)
  const cleaned = version.replace(/^[\^~>=<]+/, "").trim();

  // Match semver pattern
  const match = cleaned.match(
    /^(\d+)\.(\d+)\.(\d+)(?:-([a-zA-Z0-9.-]+))?(?:\+[a-zA-Z0-9.-]+)?$/
  );

  if (!match) {
    return null;
  }

  return {
    major: parseInt(match[1], 10),
    minor: parseInt(match[2], 10),
    patch: parseInt(match[3], 10),
    prerelease: match[4],
  };
}

/**
 * Compare two semver versions and determine update type
 */
export function compareVersions(
  currentVersion: string,
  latestVersion: string
): UpdateType {
  const current = parseVersion(currentVersion);
  const latest = parseVersion(latestVersion);

  // If parsing fails, assume it needs update
  if (!current || !latest) {
    return "patch";
  }

  // Major version difference
  if (latest.major > current.major) {
    return "major";
  }

  // Minor version difference (same major)
  if (latest.major === current.major && latest.minor > current.minor) {
    return "minor";
  }

  // Patch version difference (same major and minor)
  if (
    latest.major === current.major &&
    latest.minor === current.minor &&
    latest.patch > current.patch
  ) {
    return "patch";
  }

  // Prerelease to stable upgrade
  if (
    latest.major === current.major &&
    latest.minor === current.minor &&
    latest.patch === current.patch &&
    current.prerelease &&
    !latest.prerelease
  ) {
    return "patch";
  }

  return "latest";
}

/**
 * Clean version string for display
 */
export function cleanVersion(version: string): string {
  return version.replace(/^[\^~>=<]+/, "").trim();
}

/**
 * Check if a version string is valid semver
 */
export function isValidVersion(version: string): boolean {
  return parseVersion(version) !== null;
}
