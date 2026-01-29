/**
 * API endpoint for resolving transitive dependencies
 * POST /api/npm/dependencies
 */

import type { Route } from "./+types/npm.dependencies";
import { resolveTransitiveDependencies } from "~/lib/dependencies.server";
import type { DependencyGraphRequest, DependencyGraphResponse } from "~/types/graph";

export async function action({ request }: Route.ActionArgs) {
  if (request.method !== "POST") {
    return Response.json(
      { error: "Method not allowed" },
      { status: 405 }
    );
  }

  try {
    const body: DependencyGraphRequest = await request.json();

    if (!body.packages || Object.keys(body.packages).length === 0) {
      return Response.json(
        { error: "packages is required" } as DependencyGraphResponse,
        { status: 400 }
      );
    }

    const graphData = await resolveTransitiveDependencies(
      body.packages,
      body.devPackages,
      {
        maxDepth: body.maxDepth ?? 3,
        includeDevDeps: body.includeDevDependencies ?? false,
        maxPackages: body.maxPackages ?? 500,
      }
    );

    return Response.json({ data: graphData } as DependencyGraphResponse);
  } catch (error) {
    console.error("Failed to resolve dependencies:", error);
    return Response.json(
      {
        error: error instanceof Error ? error.message : "Failed to resolve dependencies",
      } as DependencyGraphResponse,
      { status: 500 }
    );
  }
}
