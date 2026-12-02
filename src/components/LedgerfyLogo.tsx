import React from "react";

interface LedgerfyLogoProps {
  variant?: "light" | "dark";
  size?: "sm" | "md" | "lg";
  showTagline?: boolean;
}

export default function LedgerfyLogo({
  variant = "light",
  size = "md",
  showTagline = false,
}: LedgerfyLogoProps) {
  const iconDim = size === "sm" ? 32 : size === "lg" ? 46 : 38;
  const titleCls =
    size === "sm"
      ? "text-base"
      : size === "lg"
      ? "text-2xl"
      : "text-lg";
  const tagCls =
    size === "lg"
      ? "text-[10px] tracking-[0.2em]"
      : "text-[9px] tracking-[0.18em]";

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 drop-shadow-sm"
      >
        <defs>
          <linearGradient id={`lfLogoGrad-${variant}-${size}`} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="48%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#10B981" />
          </linearGradient>
        </defs>
        <rect width="64" height="64" rx="16" fill={`url(#lfLogoGrad-${variant}-${size})`} />
        <path d="M16 14H25.5V41.5H45V50H16V14Z" fill="#FFFFFF" />
        <rect x="33" y="16" width="15" height="5" rx="2.5" fill="#FFFFFF" fillOpacity="0.95" />
        <rect x="31" y="24.5" width="12.5" height="5" rx="2.5" fill="#FFFFFF" fillOpacity="0.72" />
        <rect x="29" y="33" width="9.5" height="4.5" rx="2.25" fill="#FFFFFF" fillOpacity="0.48" />
      </svg>

      <div className="leading-none">
        <div className={`font-extrabold tracking-tight ${titleCls}`}>
          <span className={variant === "dark" ? "text-white" : "text-[#0B1F3A]"}>Ledger</span>
          <span className="text-[#10B981]">fy</span>
        </div>
        {showTagline && (
          <div
            className={`font-semibold uppercase mt-1 ${tagCls} ${
              variant === "dark" ? "text-slate-400" : "text-slate-500"
            }`}
          >
            SIMPLE GST BILLING
          </div>
        )}
      </div>
    </div>
  );
}
