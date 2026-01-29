interface SpinnerProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function Spinner({ size = "md", className = "" }: SpinnerProps) {
  const sizes = {
    sm: "h-4 w-4",
    md: "h-8 w-8",
    lg: "h-12 w-12",
  };

  return (
    <div className={`relative ${sizes[size]} ${className}`}>
      {/* 外側のリング - チェーンソーの刃をイメージ */}
      <div
        className={`absolute inset-0 rounded-full border-4 border-transparent
          border-t-red-500 border-r-orange-500
          animate-spin`}
        style={{ animationDuration: "0.6s" }}
      />
      {/* 内側のリング */}
      <div
        className={`absolute inset-1 rounded-full border-2 border-transparent
          border-b-yellow-400 border-l-red-400
          animate-spin`}
        style={{ animationDuration: "0.8s", animationDirection: "reverse" }}
      />
      {/* 中心の光 */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="w-1.5 h-1.5 bg-orange-400 rounded-full animate-pulse shadow-[0_0_10px_rgba(251,146,60,0.8)]" />
      </div>
    </div>
  );
}
