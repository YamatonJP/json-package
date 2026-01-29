import type { PackageInfo, UpdateType } from "~/types/package";

interface PackageSummaryProps {
  packages: PackageInfo[];
  activeFilter: UpdateType | null;
  onFilter: (type: UpdateType | null) => void;
}

export function PackageSummary({ packages, activeFilter, onFilter }: PackageSummaryProps) {
  const counts = {
    major: packages.filter((p) => p.updateType === "major").length,
    minor: packages.filter((p) => p.updateType === "minor").length,
    patch: packages.filter((p) => p.updateType === "patch").length,
    latest: packages.filter((p) => p.updateType === "latest").length,
  };

  const handleClick = (type: UpdateType) => {
    if (activeFilter === type) {
      onFilter(null);
    } else {
      onFilter(type);
    }
  };

  const cards = [
    {
      type: "major" as UpdateType,
      count: counts.major,
      label: "メジャー",
      icon: "⚠",
      gradient: "from-red-600 to-red-500",
      border: "border-red-500",
      glow: "shadow-[0_0_20px_rgba(220,38,38,0.4)]",
      glowActive: "shadow-[0_0_30px_rgba(220,38,38,0.6)]",
      textActive: "text-white",
    },
    {
      type: "minor" as UpdateType,
      count: counts.minor,
      label: "マイナー",
      icon: "↑",
      gradient: "from-yellow-500 to-amber-500",
      border: "border-yellow-500",
      glow: "shadow-[0_0_20px_rgba(251,191,36,0.4)]",
      glowActive: "shadow-[0_0_30px_rgba(251,191,36,0.6)]",
      textActive: "text-white",
    },
    {
      type: "patch" as UpdateType,
      count: counts.patch,
      label: "パッチ",
      icon: "•",
      gradient: "from-cyan-500 to-blue-500",
      border: "border-cyan-500",
      glow: "shadow-[0_0_20px_rgba(6,182,212,0.4)]",
      glowActive: "shadow-[0_0_30px_rgba(6,182,212,0.6)]",
      textActive: "text-white",
    },
    {
      type: "latest" as UpdateType,
      count: counts.latest,
      label: "最新",
      icon: "✓",
      gradient: "from-green-500 to-emerald-500",
      border: "border-green-500",
      glow: "shadow-[0_0_20px_rgba(34,197,94,0.4)]",
      glowActive: "shadow-[0_0_30px_rgba(34,197,94,0.6)]",
      textActive: "text-white",
    },
  ];

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {cards.map((card) => {
        const isActive = activeFilter === card.type;
        return (
          <button
            key={card.type}
            onClick={() => handleClick(card.type)}
            className={`
              relative overflow-hidden
              rounded-xl p-4 text-center
              transition-all duration-300 cursor-pointer
              transform hover:scale-105 active:scale-95
              border-2
              ${isActive
                ? `bg-gradient-to-br ${card.gradient} ${card.border} ${card.glowActive}`
                : `bg-gray-900/80 border-gray-700/50 hover:${card.border}/50 ${card.glow}`
              }
            `}
          >
            {/* 背景装飾 */}
            <div className={`absolute inset-0 bg-gradient-to-br ${card.gradient} opacity-${isActive ? '100' : '0'} transition-opacity duration-300`} />

            {/* コンテンツ */}
            <div className="relative z-10">
              <div className={`text-3xl font-black ${isActive ? card.textActive : 'text-gray-100'} transition-colors`}>
                {card.count}
              </div>
              <div className={`text-sm font-bold mt-1 flex items-center justify-center gap-1 text-white transition-colors`}>
                <span>{card.icon}</span>
                {card.label}
              </div>
            </div>

            {/* アクティブ時のパルス */}
            {isActive && card.type === "major" && card.count > 0 && (
              <div className="absolute inset-0 animate-pulse bg-red-500/20 rounded-xl" />
            )}
          </button>
        );
      })}
    </div>
  );
}
