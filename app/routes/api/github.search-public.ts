import type { LoaderFunctionArgs } from "react-router";
import { searchPublicRepositories } from "~/lib/github.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const query = url.searchParams.get("q");
  const pat = request.headers.get("X-GitHub-PAT");

  if (!query) {
    return Response.json(
      { error: "検索クエリが必要です" },
      { status: 400 }
    );
  }

  const page = parseInt(url.searchParams.get("page") || "1", 10);
  const perPage = parseInt(url.searchParams.get("per_page") || "20", 10);

  try {
    const result = await searchPublicRepositories(query, {
      page,
      perPage,
      pat: pat || undefined,
    });

    return Response.json({
      repositories: result.repositories,
      pagination: {
        page,
        perPage,
        totalCount: result.totalCount,
        hasNext: result.hasNext,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return Response.json({ error: message }, { status: 500 });
  }
}
