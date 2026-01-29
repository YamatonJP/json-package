// DependencyGraph3D is intentionally NOT exported here
// It must be lazy-loaded on client side only to avoid SSR issues with Three.js
// Use: const DependencyGraph3D = lazy(() => import("~/components/graph/DependencyGraph3D"))

export { NodeDetailPanel } from "./NodeDetailPanel";
