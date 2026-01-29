import type { LoaderFunctionArgs } from "react-router";
import { fetchRepositories, searchRepositories } from "~/lib/github.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const pat = request.headers.get("X-GitHub-PAT") || url.searchParams.get("pat");

  if (!pat) {
    return Response.json(
      { error: "GitHub PAT is required" },
      { status: 401 }
    );
  }

  const page = parseInt(url.searchParams.get("page") || "1", 10);
  const perPage = parseInt(url.searchParams.get("per_page") || "30", 10);
  const query = url.searchParams.get("q") || "";

  try {
    if (query) {
      const result = await searchRepositories(pat, query, { page, perPage });
      return Response.json({
        repositories: result.repositories,
        pagination: {
          page,
          perPage,
          totalCount: result.totalCount,
          hasNext: result.hasNext,
        },
      });
    }

    const result = await fetchRepositories(pat, { page, perPage });
    return Response.json({
      repositories: result.repositories,
      pagination: {
        page,
        perPage,
        hasNext: result.hasNext,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return Response.json({ error: message }, { status: 500 });
  }
}
