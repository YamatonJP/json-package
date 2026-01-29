import type { NpmPackageInfo, NpmVersionInfo } from "~/types/npm";

const NPM_REGISTRY_BASE = "https://registry.npmjs.org";

/**
 * Fetch package info from npm registry
 */
export async function fetchNpmPackageInfo(
  packageName: string
): Promise<NpmVersionInfo> {
  try {
    // Handle scoped packages (e.g., @scope/name)
    const encodedName = packageName.startsWith("@")
      ? `@${encodeURIComponent(packageName.slice(1))}`
      : encodeURIComponent(packageName);

    const response = await fetch(
      `${NPM_REGISTRY_BASE}/${encodedName}`,
      {
        headers: {
          Accept: "application/json",
        },
      }
    );

    if (!response.ok) {
      if (response.status === 404) {
        return {
          latest: "unknown",
          error: "Package not found on npm",
        };
      }
      throw new Error(`npm registry error: ${response.status}`);
    }

    const data = (await response.json()) as NpmPackageInfo;

    // Extract repository URL
    let repository: string | undefined;
    if (data.repository) {
      if (typeof data.repository === "string") {
        repository = data.repository;
      } else if (data.repository.url) {
        repository = data.repository.url
          .replace(/^git\+/, "")
          .replace(/\.git$/, "")
          .replace(/^git:\/\//, "https://");
      }
    }

    return {
      latest: data["dist-tags"]?.latest || "unknown",
      description: data.description,
      homepage: data.homepage,
      repository,
    };
  } catch (error) {
    return {
      latest: "unknown",
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Fetch multiple package versions in parallel
 */
export async function fetchNpmVersions(
  packageNames: string[]
): Promise<Record<string, NpmVersionInfo>> {
  const results: Record<string, NpmVersionInfo> = {};

  // Process in batches of 10 to avoid overwhelming the registry
  const batchSize = 10;
  for (let i = 0; i < packageNames.length; i += batchSize) {
    const batch = packageNames.slice(i, i + batchSize);
    const batchResults = await Promise.all(
      batch.map(async (name) => {
        const info = await fetchNpmPackageInfo(name);
        return { name, info };
      })
    );

    for (const { name, info } of batchResults) {
      results[name] = info;
    }
  }

  return results;
}
