import type { ActionFunctionArgs } from "react-router";
import { fetchNpmVersions } from "~/lib/npm.server";

export async function action({ request }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return Response.json(
      { error: "Method not allowed" },
      { status: 405 }
    );
  }

  try {
    const body = await request.json();
    const packages = body.packages;

    if (!Array.isArray(packages) || packages.length === 0) {
      return Response.json(
        { error: "packages array is required" },
        { status: 400 }
      );
    }

    const versions = await fetchNpmVersions(packages);
    return Response.json({ versions });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return Response.json({ error: message }, { status: 500 });
  }
}

// Also support GET for simple queries
export async function loader({ request }: { request: Request }) {
  const url = new URL(request.url);
  const packagesParam = url.searchParams.get("packages");

  if (!packagesParam) {
    return Response.json(
      { error: "packages query parameter is required" },
      { status: 400 }
    );
  }

  const packages = packagesParam.split(",").map((p) => p.trim());
  const versions = await fetchNpmVersions(packages);
  return Response.json({ versions });
}
