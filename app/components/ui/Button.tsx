import type { ButtonHTMLAttributes, ReactNode } from "react";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "ghost" | "chainsaw";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  children: ReactNode;
}

export function Button({
  variant = "primary",
  size = "md",
  loading = false,
  disabled,
  children,
  className = "",
  ...props
}: ButtonProps) {
  const baseStyles =
    "inline-flex items-center justify-center font-bold rounded-lg transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 disabled:opacity-50 disabled:cursor-not-allowed transform hover:scale-105 active:scale-95 cursor-pointer whitespace-nowrap";

  const variants = {
    primary:
      "bg-gradient-to-r from-red-600 to-orange-500 text-white hover:from-red-500 hover:to-orange-400 hover:shadow-[0_0_20px_rgba(239,68,68,0.5)] focus:ring-red-500",
    secondary:
      "bg-gray-800 text-gray-100 border border-red-900/50 hover:bg-gray-700 hover:border-red-700 hover:shadow-[0_0_15px_rgba(220,38,38,0.3)] focus:ring-gray-500",
    danger:
      "bg-gradient-to-r from-red-700 to-red-600 text-white hover:from-red-600 hover:to-red-500 hover:shadow-[0_0_25px_rgba(220,38,38,0.6)] focus:ring-red-500 animate-pulse",
    ghost:
      "bg-transparent text-red-400 hover:bg-red-900/20 hover:text-red-300 focus:ring-red-500",
    chainsaw:
      "bg-gradient-to-r from-red-600 via-orange-500 to-yellow-500 text-white font-black uppercase tracking-wider hover:shadow-[0_0_30px_rgba(249,115,22,0.6)] focus:ring-orange-500 animate-border-glow border-2 border-orange-500",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-sm",
    md: "px-4 py-2 text-sm",
    lg: "px-6 py-3 text-base",
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${sizes[size]} ${className}`}
      disabled={disabled || loading}
      {...props}
    >
      {loading && (
        <svg
          className="animate-spin -ml-1 mr-2 h-4 w-4"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
        >
          <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
          />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      )}
      {children}
    </button>
  );
}
