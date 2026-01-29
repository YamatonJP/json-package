/**
 * 3D Force Graph component for dependency visualization
 * Uses react-force-graph-3d (based on Three.js)
 */

import { useRef, useCallback, useEffect, useState, useImperativeHandle, forwardRef } from "react";
import ForceGraph3D, { type ForceGraphMethods } from "react-force-graph-3d";
import SpriteText from "three-spritetext";
import * as THREE from "three";
import type { GraphData, GraphNode, GraphLink } from "~/types/graph";

interface DependencyGraph3DProps {
  data: GraphData;
  onNodeClick?: (node: GraphNode) => void;
  onNodeHover?: (node: GraphNode | null) => void;
  width?: number;
  height?: number;
  showLabels?: boolean;
  highlightedNodeIds?: Set<string>;
  searchQuery?: string;
}

export interface DependencyGraph3DRef {
  focusOnNode: (nodeId: string) => void;
  zoomToFit: () => void;
}

export const DependencyGraph3D = forwardRef<DependencyGraph3DRef, DependencyGraph3DProps>(
  function DependencyGraph3D(
    {
      data,
      onNodeClick,
      onNodeHover,
      width,
      height,
      showLabels = false,
      highlightedNodeIds,
      searchQuery,
    },
    ref
  ) {
    const fgRef = useRef<ForceGraphMethods>();
    const [dimensions, setDimensions] = useState({ width: width || 800, height: height || 600 });

    // Expose methods via ref
    useImperativeHandle(ref, () => ({
      focusOnNode: (nodeId: string) => {
        const node = data.nodes.find((n) => n.id === nodeId);
        if (node && fgRef.current) {
          const distance = 150;
          const distRatio = 1 + distance / Math.hypot(node.x || 0, node.y || 0, node.z || 0);

          fgRef.current.cameraPosition(
            {
              x: (node.x || 0) * distRatio,
              y: (node.y || 0) * distRatio,
              z: (node.z || 0) * distRatio,
            },
            { x: node.x || 0, y: node.y || 0, z: node.z || 0 },
            1000
          );
        }
      },
      zoomToFit: () => {
        fgRef.current?.zoomToFit(400, 20);
      },
    }));

    // Handle window resize
    useEffect(() => {
      if (width && height) return;

      const handleResize = () => {
        setDimensions({
          width: window.innerWidth,
          height: window.innerHeight - 120,
        });
      };

      handleResize();
      window.addEventListener("resize", handleResize);
      return () => window.removeEventListener("resize", handleResize);
    }, [width, height]);

    // Focus on graph when data changes
    useEffect(() => {
      if (fgRef.current && data.nodes.length > 0) {
        setTimeout(() => {
          fgRef.current?.zoomToFit(400, 20);
        }, 500);
      }
    }, [data]);

    // Check if node matches search
    const isNodeHighlighted = useCallback(
      (node: GraphNode) => {
        if (highlightedNodeIds && highlightedNodeIds.size > 0) {
          return highlightedNodeIds.has(node.id);
        }
        if (searchQuery && searchQuery.length > 0) {
          return node.name.toLowerCase().includes(searchQuery.toLowerCase());
        }
        return false;
      },
      [highlightedNodeIds, searchQuery]
    );

    // Node click handler
    const handleNodeClick = useCallback(
      (node: GraphNode) => {
        if (fgRef.current) {
          const distance = 150;
          const distRatio = 1 + distance / Math.hypot(node.x || 0, node.y || 0, node.z || 0);

          fgRef.current.cameraPosition(
            {
              x: (node.x || 0) * distRatio,
              y: (node.y || 0) * distRatio,
              z: (node.z || 0) * distRatio,
            },
            { x: node.x || 0, y: node.y || 0, z: node.z || 0 },
            1000
          );
        }

        onNodeClick?.(node);
      },
      [onNodeClick]
    );

    // Node hover handler
    const handleNodeHover = useCallback(
      (node: GraphNode | null) => {
        onNodeHover?.(node);
        document.body.style.cursor = node ? "pointer" : "default";
      },
      [onNodeHover]
    );

    // Node label function (tooltip)
    const nodeLabel = useCallback((node: GraphNode) => {
      return `
        <div style="
          background: rgba(0, 0, 0, 0.85);
          color: white;
          padding: 8px 12px;
          border-radius: 6px;
          font-family: system-ui, -apple-system, sans-serif;
          font-size: 12px;
          max-width: 250px;
          border: 1px solid ${node.color || "#666"};
        ">
          <div style="font-weight: bold; color: ${node.color}; margin-bottom: 4px;">
            ${node.name}
          </div>
          <div style="color: #aaa; margin-bottom: 4px;">
            v${node.version}
          </div>
          ${node.description ? `<div style="color: #888; font-size: 11px; line-height: 1.3;">${node.description.slice(0, 100)}${node.description.length > 100 ? "..." : ""}</div>` : ""}
          <div style="color: #666; font-size: 10px; margin-top: 4px;">
            Depth: ${node.depth} | Deps: ${node.dependencyCount}
          </div>
        </div>
      `;
    }, []);

    // Custom node object with optional label
    const nodeThreeObject = useCallback(
      (node: GraphNode) => {
        const highlighted = isNodeHighlighted(node);
        const group = new THREE.Group();

        // Sphere
        const size = (node.val || 4) * (highlighted ? 1.5 : 1);
        const geometry = new THREE.SphereGeometry(size, 16, 16);
        const material = new THREE.MeshLambertMaterial({
          color: node.color || "#666",
          transparent: true,
          opacity: highlighted ? 1 : searchQuery ? 0.3 : 0.9,
        });
        const sphere = new THREE.Mesh(geometry, material);
        group.add(sphere);

        // Highlight ring for searched nodes
        if (highlighted) {
          const ringGeometry = new THREE.RingGeometry(size * 1.3, size * 1.6, 32);
          const ringMaterial = new THREE.MeshBasicMaterial({
            color: "#ffffff",
            transparent: true,
            opacity: 0.8,
            side: THREE.DoubleSide,
          });
          const ring = new THREE.Mesh(ringGeometry, ringMaterial);
          group.add(ring);
        }

        // Label sprite
        if (showLabels || highlighted) {
          const sprite = new SpriteText(node.name);
          sprite.color = highlighted ? "#ffffff" : "#cccccc";
          sprite.textHeight = highlighted ? 6 : 4;
          sprite.backgroundColor = highlighted ? "rgba(239, 68, 68, 0.8)" : "rgba(0, 0, 0, 0.6)";
          sprite.padding = 2;
          sprite.borderRadius = 2;
          sprite.position.y = size + 8;
          group.add(sprite);
        }

        return group;
      },
      [showLabels, isNodeHighlighted, searchQuery]
    );

    // Link color based on source node
    const linkColor = useCallback((link: GraphLink) => {
      const source = typeof link.source === "object" ? link.source : null;
      return source?.color || "#4b5563";
    }, []);

    // Link opacity based on highlight
    const linkOpacity = useCallback(
      (link: GraphLink) => {
        if (!searchQuery && (!highlightedNodeIds || highlightedNodeIds.size === 0)) {
          return 0.4;
        }
        const sourceId = typeof link.source === "object" ? link.source?.id : link.source;
        const targetId = typeof link.target === "object" ? link.target?.id : link.target;

        const sourceHighlighted = highlightedNodeIds?.has(sourceId as string) ||
          (searchQuery && (sourceId as string)?.toLowerCase().includes(searchQuery.toLowerCase()));
        const targetHighlighted = highlightedNodeIds?.has(targetId as string) ||
          (searchQuery && (targetId as string)?.toLowerCase().includes(searchQuery.toLowerCase()));

        return sourceHighlighted || targetHighlighted ? 0.8 : 0.1;
      },
      [searchQuery, highlightedNodeIds]
    );

    return (
      <ForceGraph3D
        ref={fgRef}
        graphData={data}
        width={dimensions.width}
        height={dimensions.height}
        backgroundColor="#0a0a0a"
        // Node configuration
        nodeId="id"
        nodeLabel={nodeLabel}
        nodeThreeObject={nodeThreeObject}
        nodeThreeObjectExtend={false}
        // Link configuration
        linkColor={linkColor}
        linkOpacity={linkOpacity}
        linkWidth={1}
        linkDirectionalArrowLength={4}
        linkDirectionalArrowRelPos={1}
        linkDirectionalParticles={2}
        linkDirectionalParticleWidth={2}
        linkDirectionalParticleSpeed={0.005}
        // Interaction
        onNodeClick={handleNodeClick}
        onNodeHover={handleNodeHover}
        enableNodeDrag={true}
        enableNavigationControls={true}
        // Force simulation
        d3AlphaDecay={0.02}
        d3VelocityDecay={0.3}
        warmupTicks={100}
        cooldownTicks={200}
      />
    );
  }
);
