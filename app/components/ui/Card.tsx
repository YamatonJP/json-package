import type { ReactNode } from "react";

interface CardProps {
  title?: string;
  children: ReactNode;
  className?: string;
  glow?: boolean;
}

export function Card({ title, children, className = "", glow = false }: CardProps) {
  return (
    <div
      className={`
        relative overflow-hidden
        bg-gradient-to-br from-gray-900 via-gray-900 to-red-950/30
        rounded-xl border-2 border-red-900/40
        shadow-lg
        transition-all duration-300
        hover:border-red-600/60 hover:shadow-[0_0_30px_rgba(220,38,38,0.2)]
        ${glow ? "animate-border-glow" : ""}
        ${className}
      `}
    >
      {/* 角の装飾 */}
      <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-red-500/50 rounded-tl-xl" />
      <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-orange-500/50 rounded-tr-xl" />
      <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-orange-500/50 rounded-bl-xl" />
      <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-red-500/50 rounded-br-xl" />

      {title && (
        <div className="px-5 py-4 border-b border-red-900/40 bg-gradient-to-r from-red-950/30 to-transparent">
          <h3 className="text-lg font-bold bg-gradient-to-r from-red-400 to-orange-400 bg-clip-text text-transparent">
            {title}
          </h3>
        </div>
      )}
      <div className="p-5 relative z-10">{children}</div>
    </div>
  );
}
