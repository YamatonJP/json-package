import { type RouteConfig, index, route, prefix } from "@react-router/dev/routes";

export default [
  // Top page (repository selection)
  index("routes/home.tsx"),

  // Package list page
  route("packages/:owner/:repo", "routes/packages.$owner.$repo.tsx"),

  // 3D Dependency Graph page
  route("packages/:owner/:repo/graph", "routes/packages.$owner.$repo.graph.tsx"),

  // API Routes
  ...prefix("api", [
    route("github/repos", "routes/api/github.repos.ts"),
    route("github/repo", "routes/api/github.repo.ts"),
    route("github/search-public", "routes/api/github.search-public.ts"),
    route("github/package-json", "routes/api/github.package-json.ts"),
    route("github/releases/:pkg", "routes/api/github.releases.$pkg.ts"),
    route("npm/versions", "routes/api/npm.versions.ts"),
    route("ai/explain", "routes/api/ai.explain.ts"),
    route("security/vulnerabilities", "routes/api/security.vulnerabilities.ts"),
    route("npm/dependencies", "routes/api/npm.dependencies.ts"),
    route("npm/dependencies-stream", "routes/api/npm.dependencies-stream.ts"),
  ]),
] satisfies RouteConfig;
