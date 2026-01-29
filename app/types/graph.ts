/**
 * Graph types for 3D dependency visualization
 */

// Graph node representing a package
export interface GraphNode {
  id: string;                    // Package name (unique identifier)
  name: string;                  // Display name
  version: string;               // Resolved version
  depth: number;                 // Depth from root (0 = direct dependency)
  isDevDependency: boolean;      // Whether this is a dev dependency
  dependencyCount: number;       // Number of direct dependencies
  description?: string;          // Package description from npm

  // Visualization properties
  val?: number;                  // Node size (based on dependency count)
  color?: string;                // Node color (based on depth/type)

  // d3-force properties (auto-populated)
  x?: number;
  y?: number;
  z?: number;
  fx?: number;                   // Fixed x position
  fy?: number;                   // Fixed y position
  fz?: number;                   // Fixed z position
}

// Graph link representing a dependency relationship
export interface GraphLink {
  source: string | GraphNode;    // Source package name or node
  target: string | GraphNode;    // Target package name or node
  versionRange: string;          // semver version range (e.g., "^1.0.0")
}

// Complete graph data structure
export interface GraphData {
  nodes: GraphNode[];
  links: GraphLink[];
  metadata: {
    totalPackages: number;
    maxDepth: number;
    fetchedAt: string;
    truncated: boolean;          // Whether the graph was truncated due to limits
  };
}

// API request for dependency graph
export interface DependencyGraphRequest {
  packages: Record<string, string>;        // name: version
  devPackages?: Record<string, string>;    // dev dependencies
  maxDepth?: number;                       // Default: 3
  includeDevDependencies?: boolean;        // Default: false
  maxPackages?: number;                    // Default: 500
}

// API response for dependency graph
export interface DependencyGraphResponse {
  data?: GraphData;
  error?: string;
}

// Node colors by depth
export const NODE_COLORS = {
  root: "#ef4444",      // Red - root/project
  depth0: "#ef4444",    // Red - direct dependencies
  depth1: "#f97316",    // Orange
  depth2: "#eab308",    // Yellow
  depth3: "#22c55e",    // Green
  devDep: "#8b5cf6",    // Purple - dev dependencies
  link: "#4b5563",      // Gray - links
} as const;
