/**
 * Transitive dependency resolution for 3D graph visualization
 * Uses BFS (Breadth-First Search) to resolve dependencies with depth limiting
 */

import type { GraphData, GraphNode, GraphLink, NODE_COLORS } from "~/types/graph";

const NPM_REGISTRY_BASE = "https://registry.npmjs.org";

// In-memory cache for package dependencies
const packageCache = new Map<string, PackageDependencies>();

interface PackageDependencies {
  name: string;
  version: string;
  dependencies: Record<string, string>;
  description?: string;
  fetchedAt: number;
}

interface ResolveOptions {
  maxDepth: number;
  includeDevDeps: boolean;
  maxPackages: number;
}

const DEFAULT_OPTIONS: ResolveOptions = {
  maxDepth: 3,
  includeDevDeps: false,
  maxPackages: 500,
};

// Cache TTL: 1 hour
const CACHE_TTL = 60 * 60 * 1000;

/**
 * Encode package name for npm registry URL
 */
function encodePackageName(packageName: string): string {
  if (packageName.startsWith("@")) {
    return `@${encodeURIComponent(packageName.slice(1))}`;
  }
  return encodeURIComponent(packageName);
}

/**
 * Parse semver version range to get a clean version
 * Returns the version without range specifiers (^, ~, >=, etc.)
 */
function parseVersionRange(versionRange: string): string {
  // Remove common range specifiers
  return versionRange
    .replace(/^[\^~>=<]+/, "")
    .replace(/\s.*$/, "")  // Remove everything after space (for ranges like ">=1.0.0 <2.0.0")
    .replace(/\|\|.*$/, "") // Remove OR conditions
    .trim();
}

/**
 * Fetch package dependencies from npm registry
 */
async function fetchPackageDependencies(
  packageName: string,
  versionRange?: string
): Promise<PackageDependencies | null> {
  const cacheKey = `${packageName}@${versionRange || "latest"}`;

  // Check cache
  const cached = packageCache.get(cacheKey);
  if (cached && Date.now() - cached.fetchedAt < CACHE_TTL) {
    return cached;
  }

  try {
    const encodedName = encodePackageName(packageName);

    // First, get the full package metadata to resolve version
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const response = await fetch(`${NPM_REGISTRY_BASE}/${encodedName}`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      console.log(`npm: ${packageName} returned ${response.status}`);
      return null;
    }

    const data = await response.json();

    // Resolve version from range
    let resolvedVersion: string;
    if (!versionRange || versionRange === "latest") {
      resolvedVersion = data["dist-tags"]?.latest || "0.0.0";
    } else {
      const cleanVersion = parseVersionRange(versionRange);
      // Try to find exact version, or fall back to latest
      if (data.versions?.[cleanVersion]) {
        resolvedVersion = cleanVersion;
      } else {
        // Find the best matching version
        const versions = Object.keys(data.versions || {});
        const matchingVersion = versions
          .filter((v) => v.startsWith(cleanVersion.split(".")[0]))
          .sort()
          .pop();
        resolvedVersion = matchingVersion || data["dist-tags"]?.latest || "0.0.0";
      }
    }

    const versionData = data.versions?.[resolvedVersion];
    if (!versionData) {
      console.log(`npm: ${packageName}@${resolvedVersion} version not found`);
      return null;
    }

    const result: PackageDependencies = {
      name: packageName,
      version: resolvedVersion,
      dependencies: versionData.dependencies || {},
      description: data.description,
      fetchedAt: Date.now(),
    };

    // Cache the result
    packageCache.set(cacheKey, result);

    return result;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      console.log(`npm: Timeout for ${packageName}`);
    } else {
      console.error(`npm: Error fetching ${packageName}:`, error);
    }
    return null;
  }
}

/**
 * Get node color based on depth and type
 */
function getNodeColor(depth: number, isDevDep: boolean): string {
  if (isDevDep) return "#8b5cf6"; // Purple

  switch (depth) {
    case 0:
      return "#ef4444"; // Red
    case 1:
      return "#f97316"; // Orange
    case 2:
      return "#eab308"; // Yellow
    default:
      return "#22c55e"; // Green
  }
}

/**
 * Progress callback type
 */
export type ProgressCallback = (progress: {
  phase: "init" | "fetching" | "done";
  current: number;
  total: number;
  currentPackage?: string;
}) => void;

/**
 * Resolve transitive dependencies using BFS
 */
export async function resolveTransitiveDependencies(
  rootPackages: Record<string, string>,
  devPackages?: Record<string, string>,
  options?: Partial<ResolveOptions>,
  onProgress?: ProgressCallback
): Promise<GraphData> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  const nodes: Map<string, GraphNode> = new Map();
  const links: GraphLink[] = [];
  const visited = new Set<string>();
  let truncated = false;

  // Queue for BFS: [packageName, versionRange, depth, isDevDep, parentName]
  type QueueItem = [string, string, number, boolean, string | null];
  const queue: QueueItem[] = [];

  // Add root packages to queue
  for (const [name, version] of Object.entries(rootPackages)) {
    queue.push([name, version, 0, false, null]);
  }

  // Add dev packages if requested
  if (opts.includeDevDeps && devPackages) {
    for (const [name, version] of Object.entries(devPackages)) {
      if (!rootPackages[name]) {
        queue.push([name, version, 0, true, null]);
      }
    }
  }

  const totalRootPackages = queue.length;
  let processedCount = 0;

  onProgress?.({ phase: "init", current: 0, total: totalRootPackages });

  // BFS traversal
  while (queue.length > 0) {
    // Check package limit
    if (nodes.size >= opts.maxPackages) {
      truncated = true;
      break;
    }

    const [name, versionRange, depth, isDevDep, parentName] = queue.shift()!;

    // Skip if already visited at same or lower depth
    const visitKey = `${name}@${versionRange}`;
    if (visited.has(visitKey)) {
      // Still add the link if parent exists
      if (parentName && nodes.has(name)) {
        links.push({
          source: parentName,
          target: name,
          versionRange,
        });
      }
      continue;
    }
    visited.add(visitKey);

    // Check depth limit
    if (depth > opts.maxDepth) {
      continue;
    }

    processedCount++;
    onProgress?.({
      phase: "fetching",
      current: processedCount,
      total: Math.max(processedCount + queue.length, totalRootPackages),
      currentPackage: name,
    });

    // Fetch package dependencies
    const pkgData = await fetchPackageDependencies(name, versionRange);
    if (!pkgData) {
      // Add a node even if we couldn't fetch details
      if (!nodes.has(name)) {
        nodes.set(name, {
          id: name,
          name,
          version: parseVersionRange(versionRange),
          depth,
          isDevDependency: isDevDep,
          dependencyCount: 0,
          color: getNodeColor(depth, isDevDep),
          val: 2,
        });
      }
      if (parentName) {
        links.push({
          source: parentName,
          target: name,
          versionRange,
        });
      }
      continue;
    }

    // Create or update node
    const depCount = Object.keys(pkgData.dependencies).length;
    const node: GraphNode = {
      id: name,
      name,
      version: pkgData.version,
      depth,
      isDevDependency: isDevDep,
      dependencyCount: depCount,
      description: pkgData.description,
      color: getNodeColor(depth, isDevDep),
      val: 2 + Math.sqrt(depCount) * 2, // Size based on dependency count
    };
    nodes.set(name, node);

    // Add link from parent
    if (parentName) {
      links.push({
        source: parentName,
        target: name,
        versionRange,
      });
    }

    // Add dependencies to queue
    if (depth < opts.maxDepth) {
      for (const [depName, depVersion] of Object.entries(pkgData.dependencies)) {
        queue.push([depName, depVersion, depth + 1, isDevDep, name]);
      }
    }
  }

  // Calculate max depth actually reached
  const maxDepthReached = Math.max(...Array.from(nodes.values()).map((n) => n.depth), 0);

  onProgress?.({ phase: "done", current: nodes.size, total: nodes.size });

  return {
    nodes: Array.from(nodes.values()),
    links,
    metadata: {
      totalPackages: nodes.size,
      maxDepth: maxDepthReached,
      fetchedAt: new Date().toISOString(),
      truncated,
    },
  };
}

/**
 * Clear the package cache
 */
export function clearDependencyCache(): void {
  packageCache.clear();
}
