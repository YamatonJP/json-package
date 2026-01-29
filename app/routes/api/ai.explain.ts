import type { ActionFunctionArgs } from "react-router";
import { explainPackage, analyzeBreakingChanges } from "~/lib/replicate.server";

export async function action({ request }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  const apiToken = process.env.REPLICATE_API_TOKEN;
  if (!apiToken) {
    return Response.json(
      { error: "REPLICATE_API_TOKEN is not configured" },
      { status: 500 }
    );
  }

  try {
    const body = await request.json();
    const { packageName, description, type, currentVersion, latestVersion, releaseNotes } = body;

    if (!packageName) {
      return Response.json(
        { error: "packageName is required" },
        { status: 400 }
      );
    }

    let explanation: string;

    if (type === "breaking-changes") {
      if (!releaseNotes) {
        return Response.json(
          { error: "releaseNotes is required for breaking-changes analysis" },
          { status: 400 }
        );
      }
      explanation = await analyzeBreakingChanges(
        packageName,
        currentVersion || "unknown",
        latestVersion || "unknown",
        releaseNotes,
        apiToken
      );
    } else {
      explanation = await explainPackage(packageName, description, apiToken);
    }

    return Response.json({ explanation });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return Response.json({ error: message }, { status: 500 });
  }
}
