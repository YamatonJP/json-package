import type { ActionFunctionArgs } from "react-router";
import { checkVulnerabilities, checkVulnerabilitiesBatch } from "~/lib/osv.server";

export async function action({ request }: ActionFunctionArgs) {
  if (request.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  try {
    const body = await request.json();

    // Single package check
    if (body.packageName) {
      const vulnerabilities = await checkVulnerabilities(
        body.packageName,
        body.version
      );
      return Response.json({ vulnerabilities });
    }

    // Batch check
    if (body.packages && Array.isArray(body.packages)) {
      const results = await checkVulnerabilitiesBatch(body.packages);
      return Response.json({ results });
    }

    return Response.json(
      { error: "packageName or packages array is required" },
      { status: 400 }
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    return Response.json({ error: message }, { status: 500 });
  }
}
