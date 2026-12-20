"use client";

import React, { useId } from "react";
import type { ClubDimension } from "@/types";
import { getHealthTier } from "@/lib/rules";
import { translate as t } from "@/i18n/core";

export function IugeeLogoMark({ className = "w-9 h-9" }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  const bgId = `il-logo-bg-${uid}`;
  const ringId = `il-logo-ring-${uid}`;
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0F2744" />
          <stop offset="65%" stopColor="#153B5E" />
          <stop offset="100%" stopColor="#0D6E6E" />
        </linearGradient>
        <linearGradient id={ringId} x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5EEAD4" />
          <stop offset="55%" stopColor="#14B8A6" />
          <stop offset="100%" stopColor="#E5A93C" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${bgId})`} />
      <path
        d="M32 9L52 20.5V43.5L32 55L12 43.5V20.5L32 9Z"
        stroke={`url(#${ringId})`}
        strokeWidth="2.4"
        fill="rgba(255,255,255,0.05)"
      />
      {/* Inter-school IL monogram */}
      <rect x="21" y="21" width="4.8" height="22" rx="2.4" fill="#FFFFFF" />
      <path
        d="M33 21V40.6H44"
        stroke="#5EEAD4"
        strokeWidth="4.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="23.4" cy="15.6" r="2.6" fill="#E5A93C" />
      <circle cx="43.5" cy="21" r="2.8" fill="#E5A93C" />
    </svg>
  );
}

// Legacy alias kept for clean imports
export const KeyceLogoMark = IugeeLogoMark;

/**
 * Emblems for the 4 balanced IUGEE LIFE pillars:
 * leisure (Loisirs & Lien Social), creative (Créativité & Talents),
 * academic (Académique & Pro), impact (Santé & Impact).
 */
export function DimensionEmblem({
  dimension,
  className = "w-5 h-5",
}: {
  dimension: ClubDimension;
  className?: string;
}) {
  if (dimension === "leisure") {
    // Spark / Social connection emblem
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <circle cx="8" cy="9" r="3" stroke="currentColor" strokeWidth="1.8" />
        <circle cx="16.5" cy="9" r="2.5" stroke="currentColor" strokeWidth="1.7" />
        <path d="M3 18.5C3.8 15.8 5.8 14.5 8 14.5C10.2 14.5 12.2 15.8 13 18.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M14.5 18C15 16.2 16 15.2 17.5 15.2C19 15.2 20.2 16.2 21 18" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      </svg>
    );
  }
  if (dimension === "creative") {
    // Brush / Stage / Creation emblem
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M12 3L14.6 8.6L20.5 9.4L16.2 13.6L17.3 19.5L12 16.6L6.7 19.5L7.8 13.6L3.5 9.4L9.4 8.6L12 3Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        <circle cx="12" cy="12" r="2" fill="currentColor" fillOpacity="0.3" />
      </svg>
    );
  }
  if (dimension === "academic") {
    // Tech / Innovation / Career node emblem
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <rect x="6" y="6" width="12" height="12" rx="3" stroke="currentColor" strokeWidth="1.8" />
        <rect x="9.5" y="9.5" width="5" height="5" rx="1" fill="currentColor" fillOpacity="0.24" stroke="currentColor" strokeWidth="1.4" />
        <path d="M9 2.5V6M15 2.5V6M9 18V21.5M15 18V21.5M2.5 9H6M2.5 15H6M18 9H21.5M18 15H21.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  // Health & Impact hexagon
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 3L19.5 7.5V16.5L12 21L4.5 16.5V7.5L12 3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 8.2V15.8M8.2 12H15.8" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Deterministic high-contrast SVG QR Matrix (zero PII — encodes opaque token only).
 */
export function SvgQrCode({
  value,
  size = 168,
  darkColor = "#0F2744",
  lightColor = "#FFFFFF",
}: {
  value: string;
  size?: number;
  darkColor?: string;
  lightColor?: string;
}) {
  const modules = 25;
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const nextBit = () => {
    hash ^= hash << 13;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    return (hash >>> 0) % 2 === 0;
  };

  const isFinder = (r: number, c: number) =>
    (r < 7 && c < 7) || (r < 7 && c >= modules - 7) || (r >= modules - 7 && c < 7);

  const finderOn = (r: number, c: number) => {
    const lr = r < 7 ? r : r - (modules - 7);
    const lc = c < 7 ? c : c - (modules - 7);
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    return lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4;
  };

  const isSeparator = (r: number, c: number) =>
    (r === 7 && c <= 7) ||
    (c === 7 && r <= 7) ||
    (r === 7 && c >= modules - 8) ||
    (c === modules - 8 && r <= 7) ||
    (r === modules - 8 && c <= 7) ||
    (c === 7 && r >= modules - 8);

  const cells: React.ReactElement[] = [];
  for (let r = 0; r < modules; r++) {
    for (let c = 0; c < modules; c++) {
      let filled = false;
      if (isFinder(r, c)) filled = finderOn(r, c);
      else if (isSeparator(r, c)) filled = false;
      else if (r === 6 || c === 6) filled = (r + c) % 2 === 0;
      else if (r >= 16 && r <= 20 && c >= 16 && c <= 20) {
        const ar = r - 16;
        const ac = c - 16;
        filled = ar === 0 || ar === 4 || ac === 0 || ac === 4 || (ar === 2 && ac === 2);
      } else {
        filled = nextBit();
      }
      if (filled) {
        cells.push(
          <rect key={`${r}-${c}`} x={c + 2} y={r + 2} width={1} height={1} rx={0.18} fill={darkColor} />
        );
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${modules + 4} ${modules + 4}`}
      role="img"
      aria-label={t("QR Code opaque {value}", { value })}
      className="rounded-xl border border-slate-200 dark:border-slate-700"
    >
      <rect width={modules + 4} height={modules + 4} fill={lightColor} rx="2" />
      {cells}
    </svg>
  );
}

export function HealthScoreRing({
  score,
  size = 56,
  strokeWidth = 5,
}: {
  score: number;
  size?: number;
  strokeWidth?: number;
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (Math.min(100, Math.max(0, score)) / 100) * circumference;
  const tier = getHealthTier(score);

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-label={t("Score de santé {score} sur 100", { score })}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200 dark:text-slate-700"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={tier.stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-xs font-bold font-mono-code text-slate-900 dark:text-white">
        {score}
      </span>
    </div>
  );
}

export function CampusHeroBackdrop() {
  const uid = useId().replace(/:/g, "");
  const gridId = `iugee-grid-${uid}`;
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <pattern id={gridId} width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${gridId})`} />
      <circle cx="88%" cy="18%" r="130" fill="#14B8A6" fillOpacity="0.28" />
      <circle cx="72%" cy="95%" r="165" fill="#E5A93C" fillOpacity="0.18" />
    </svg>
  );
}

export function BudgetStackedBar({
  approved,
  committed,
  paid,
}: {
  approved: number;
  committed: number;
  paid: number;
}) {
  const safeApproved = Math.max(1, approved);
  const paidPct = Math.min(100, (paid / safeApproved) * 100);
  const committedPct = Math.min(100 - paidPct, (committed / safeApproved) * 100);
  const over = paid + committed > approved;

  return (
    <div className="w-full">
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 flex">
        <div
          style={{ width: `${paidPct}%` }}
          className="h-full bg-emerald-600 transition-all duration-300"
          title={t("Payé : {pct}%", { pct: Math.round(paidPct) })}
        />
        <div
          style={{ width: `${committedPct}%` }}
          className={`h-full transition-all duration-300 ${over ? "bg-rose-500" : "bg-amber-500"}`}
          title={t("Engagé : {pct}%", { pct: Math.round(committedPct) })}
        />
      </div>
    </div>
  );
}

export function InclusionDonutSvg({
  percentage,
  label,
}: {
  percentage: number;
  label?: string;
}) {
  const uid = useId().replace(/:/g, "");
  const gradId = `il-donut-${uid}`;
  const size = 96;
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, percentage)) / 100) * c;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg
        width={size}
        height={size}
        className="-rotate-90"
        aria-label={label || t("Participation féminine {pct}%", { pct: percentage })}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${gradId})`}
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0D9488" />
            <stop offset="100%" stopColor="#E5A93C" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute text-center">
        <div className="text-lg font-bold font-mono-code text-slate-900 dark:text-white">
          {percentage}%
        </div>
      </div>
    </div>
  );
}

/**
 * Pure SVG horizontal bar chart for Reports & Inter-School diversity analytics.
 */
export function SvgBarList({
  items,
}: {
  items: { label: string; value: number; max?: number; color?: string; hint?: string }[];
}) {
  const maxVal = Math.max(1, ...items.map((i) => i.max ?? i.value));
  return (
    <div className="space-y-3">
      {items.map((item) => {
        const pct = Math.min(100, Math.round((item.value / maxVal) * 100));
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                {item.label}
              </span>
              <span className="font-mono-code font-bold text-slate-900 dark:text-white shrink-0">
                {item.value}
                {item.hint ? ` ${item.hint}` : ""}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${pct}%`, backgroundColor: item.color || "#0D9488" }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}
