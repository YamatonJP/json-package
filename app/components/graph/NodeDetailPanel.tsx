/**
 * Node detail panel for displaying package information
 */

import type { GraphNode } from "~/types/graph";
import { Button } from "~/components/ui";

interface NodeDetailPanelProps {
  node: GraphNode;
  onClose: () => void;
}

export function NodeDetailPanel({ node, onClose }: NodeDetailPanelProps) {
  const npmUrl = `https://www.npmjs.com/package/${node.name}`;
  const bundlephobiaUrl = `https://bundlephobia.com/package/${node.name}@${node.version}`;

  return (
    <div className="absolute bottom-4 right-4 w-80 bg-black/90 border border-red-900/50 rounded-lg shadow-xl overflow-hidden backdrop-blur-sm">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-red-900/30 bg-gradient-to-r from-red-950/50 to-transparent">
        <div className="flex items-center gap-2">
          <div
            className="w-3 h-3 rounded-full"
            style={{ backgroundColor: node.color }}
          />
          <h3 className="font-bold text-white truncate">{node.name}</h3>
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-white transition-colors cursor-pointer"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4">
        {/* Version */}
        <div>
          <span className="text-xs text-gray-500 uppercase tracking-wider">
            Version
          </span>
          <p className="text-white font-mono">{node.version}</p>
        </div>

        {/* Description */}
        {node.description && (
          <div>
            <span className="text-xs text-gray-500 uppercase tracking-wider">
              Description
            </span>
            <p className="text-gray-300 text-sm leading-relaxed">
              {node.description}
            </p>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <span className="text-xs text-gray-500 uppercase tracking-wider">
              Depth
            </span>
            <p className="text-white text-lg font-bold">{node.depth}</p>
          </div>
          <div>
            <span className="text-xs text-gray-500 uppercase tracking-wider">
              Dependencies
            </span>
            <p className="text-white text-lg font-bold">{node.dependencyCount}</p>
          </div>
        </div>

        {/* Type badge */}
        <div>
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
              node.isDevDependency
                ? "bg-purple-900/50 text-purple-300 border border-purple-700/50"
                : "bg-orange-900/50 text-orange-300 border border-orange-700/50"
            }`}
          >
            {node.isDevDependency ? "devDependency" : "dependency"}
          </span>
        </div>

        {/* Links */}
        <div className="flex gap-2 pt-2">
          <a
            href={npmUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1"
          >
            <Button variant="secondary" className="w-full text-sm">
              npm
            </Button>
          </a>
          <a
            href={bundlephobiaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1"
          >
            <Button variant="secondary" className="w-full text-sm">
              Bundlephobia
            </Button>
          </a>
        </div>
      </div>
    </div>
  );
}
