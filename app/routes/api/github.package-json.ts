import type { LoaderFunctionArgs } from "react-router";
import { fetchPackageJson } from "~/lib/github.server";

export async function loader({ request }: LoaderFunctionArgs) {
  const url = new URL(request.url);
  const pat = request.headers.get("X-GitHub-PAT") || url.searchParams.get("pat");
  const owner = url.searchParams.get("owner");
  const repo = url.searchParams.get("repo");
  const ref = url.searchParams.get("ref") || undefined;

  if (!owner || !repo) {
    return Response.json(
      { error: "owner and repo are required" },
      { status: 400 }
    );
  }

  try {
    const result = await fetchPackageJson(owner, repo, {
      ref,
      pat: pat || undefined,
    });
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const status = message.includes("not found") ? 404 : 500;
    return Response.json({ error: message }, { status });
  }
}
