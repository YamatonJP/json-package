import type { InputHTMLAttributes } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({
  label,
  error,
  className = "",
  id,
  ...props
}: InputProps) {
  const inputId = id || label?.toLowerCase().replace(/\s+/g, "-");

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-red-400 mb-1"
        >
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`
          w-full px-4 py-2.5
          bg-gray-900/80 backdrop-blur
          border-2 rounded-lg text-sm
          text-gray-100
          placeholder-gray-500
          transition-all duration-300
          ${
            error
              ? "border-red-500 focus:border-red-400 focus:shadow-[0_0_20px_rgba(239,68,68,0.4)]"
              : "border-red-900/50 focus:border-orange-500 focus:shadow-[0_0_20px_rgba(249,115,22,0.3)]"
          }
          focus:outline-none
          disabled:bg-gray-800/50 disabled:cursor-not-allowed disabled:border-gray-700
          hover:border-red-700/70
          ${className}
        `}
        {...props}
      />
      {error && (
        <p className="mt-1.5 text-sm text-red-400 flex items-center gap-1">
          <span className="inline-block w-1 h-1 bg-red-500 rounded-full animate-pulse" />
          {error}
        </p>
      )}
    </div>
  );
}
