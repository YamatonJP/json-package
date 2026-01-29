import type { LoaderFunctionArgs } from "react-router";
import { fetchReleases } from "~/lib/github.server";
import { fetchNpmPackageInfo } from "~/lib/npm.server";

export async function loader({ params, request }: LoaderFunctionArgs) {
  const pat =
    request.headers.get("X-GitHub-PAT") ||
    new URL(request.url).searchParams.get("pat");

  if (!pat) {
    return Response.json({ error: "GitHub PAT is required" }, { status: 401 });
  }

  const packageName = params.pkg;
  if (!packageName) {
    return Response.json(
      { error: "Package name is required" },
      { status: 400 }
    );
  }

  // Decode package name (handles scoped packages like @scope/name)
  const decodedPackageName = decodeURIComponent(packageName);

  try {
    // First, get repository URL from npm
    const npmInfo = await fetchNpmPackageInfo(decodedPackageName);

    if (!npmInfo.repository) {
      return Response.json({
        releases: [],
        message: "No GitHub repository found for this package",
      });
    }

    // Extract owner/repo from repository URL
    const repoUrl = npmInfo.repository;
    const match = repoUrl.match(/github\.com[/:]([^/]+)\/([^/]+)/);

    if (!match) {
      return Response.json({
        releases: [],
        message: "Could not parse GitHub repository URL",
      });
    }

    const [, owner, repo] = match;
    const cleanRepo = repo.replace(/\.git$/, "");

    // Fetch releases from GitHub
    const releases = await fetchReleases(pat, owner, cleanRepo, 5);

    return Response.json({
      releases: releases.map((r) => ({
        tag_name: r.tag_name,
        name: r.name,
        body: r.body,
        published_at: r.published_at,
        html_url: r.html_url,
      })),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return Response.json({ error: message }, { status: 500 });
  }
}
