/**
 * API endpoint for resolving transitive dependencies with SSE streaming
 * GET /api/npm/dependencies-stream
 */

import type { Route } from "./+types/npm.dependencies-stream";
import { resolveTransitiveDependencies } from "~/lib/dependencies.server";
import type { DependencyGraphRequest } from "~/types/graph";

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);

  // Parse query parameters
  const packagesParam = url.searchParams.get("packages");
  const devPackagesParam = url.searchParams.get("devPackages");
  const maxDepth = Number(url.searchParams.get("maxDepth")) || 3;
  const includeDevDeps = url.searchParams.get("includeDevDeps") === "true";
  const maxPackages = Number(url.searchParams.get("maxPackages")) || 500;

  if (!packagesParam) {
    return new Response("packages parameter is required", { status: 400 });
  }

  let packages: Record<string, string>;
  let devPackages: Record<string, string> | undefined;

  try {
    packages = JSON.parse(packagesParam);
    if (devPackagesParam) {
      devPackages = JSON.parse(devPackagesParam);
    }
  } catch {
    return new Response("Invalid JSON in packages parameter", { status: 400 });
  }

  // Create SSE stream
  const stream = new ReadableStream({
    async start(controller) {
      const encoder = new TextEncoder();

      const sendEvent = (event: string, data: unknown) => {
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
      };

      try {
        const graphData = await resolveTransitiveDependencies(
          packages,
          devPackages,
          {
            maxDepth,
            includeDevDeps,
            maxPackages,
          },
          (progress) => {
            sendEvent("progress", progress);
          }
        );

        sendEvent("complete", { data: graphData });
      } catch (error) {
        sendEvent("error", {
          error: error instanceof Error ? error.message : "Unknown error",
        });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    },
  });
}
