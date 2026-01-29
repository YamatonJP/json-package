import type { ReactNode } from "react";
import type { UpdateType } from "~/types/package";

interface BadgeProps {
  variant?: UpdateType | "default";
  children: ReactNode;
  className?: string;
  pulse?: boolean;
}

export function Badge({ variant = "default", children, className = "", pulse = false }: BadgeProps) {
  const variants = {
    major: "bg-gradient-to-r from-red-600 to-red-500 text-white border border-red-400/50 shadow-[0_0_10px_rgba(220,38,38,0.4)]",
    minor: "bg-gradient-to-r from-yellow-600 to-amber-500 text-white border border-yellow-400/50 shadow-[0_0_10px_rgba(251,191,36,0.4)]",
    patch: "bg-gradient-to-r from-cyan-600 to-blue-500 text-white border border-cyan-400/50 shadow-[0_0_10px_rgba(6,182,212,0.4)]",
    latest: "bg-gradient-to-r from-green-600 to-emerald-500 text-white border border-green-400/50 shadow-[0_0_10px_rgba(34,197,94,0.4)]",
    default: "bg-gray-800 text-gray-300 border border-gray-600/50",
  };

  return (
    <span
      className={`
        inline-flex items-center px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wide
        transition-all duration-300
        ${variants[variant]}
        ${pulse ? "animate-pulse" : ""}
        ${className}
      `}
    >
      {children}
    </span>
  );
}

interface VersionBadgeProps {
  updateType: UpdateType;
}

export function VersionBadge({ updateType }: VersionBadgeProps) {
  const labels = {
    major: "メジャー",
    minor: "マイナー",
    patch: "パッチ",
    latest: "最新",
  };

  const icons = {
    major: "⚠",
    minor: "↑",
    patch: "•",
    latest: "✓",
  };

  return (
    <Badge variant={updateType} pulse={updateType === "major"}>
      <span className="mr-1">{icons[updateType]}</span>
      {labels[updateType]}
    </Badge>
  );
}
