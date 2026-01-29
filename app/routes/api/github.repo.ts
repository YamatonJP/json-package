import type { LoaderFunctionArgs } from "react-router";
import { fetchRepository } from "~/lib/github.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const owner = url.searchParams.get("owner");
  const repo = url.searchParams.get("repo");
  const pat = request.headers.get("X-GitHub-PAT");

  if (!owner || !repo) {
    return Response.json(
      { error: "owner と repo が必要です" },
      { status: 400 }
    );
  }

  try {
    const repository = await fetchRepository(owner, repo, pat || undefined);
    return Response.json({ repository });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const status = message.includes("見つかりません") ? 404 : 500;
    return Response.json({ error: message }, { status });
  }
}
