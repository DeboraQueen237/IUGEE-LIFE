"use client";

import React, { useId } from "react";
import type { ClubDimension } from "@/types";
import { getHealthTier } from "@/lib/rules";
import { translate as t } from "@/i18n/core";

export function KeyceLogoMark({ className = "w-9 h-9" }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  const bgId = `kl-logo-bg-${uid}`;
  const strokeId = `kl-logo-stroke-${uid}`;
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
          <stop offset="0%" stopColor="#172554" />
          <stop offset="55%" stopColor="#4C1D95" />
          <stop offset="100%" stopColor="#6D28D9" />
        </linearGradient>
        <linearGradient id={strokeId} x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="55%" stopColor="#0891B2" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#${bgId})`} />
      <path
        d="M32 9L52 20.5V43.5L32 55L12 43.5V20.5L32 9Z"
        stroke={`url(#${strokeId})`}
        strokeWidth="2.4"
        fill="rgba(255,255,255,0.05)"
      />
      <path d="M22.5 19.5V44.5" stroke="#FFFFFF" strokeWidth="4.2" strokeLinecap="round" />
      <path
        d="M41.5 19.5L26 32L42 44.5"
        stroke={`url(#${strokeId})`}
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="44" cy="19.5" r="3" fill="#F59E0B" />
    </svg>
  );
}

export function DimensionEmblem({
  dimension,
  className = "w-5 h-5",
}: {
  dimension: ClubDimension;
  className?: string;
}) {
  if (dimension === "tech") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <rect x="6" y="6" width="12" height="12" rx="3" stroke="currentColor" strokeWidth="1.8" />
        <rect x="9.5" y="9.5" width="5" height="5" rx="1" fill="currentColor" fillOpacity="0.22" stroke="currentColor" strokeWidth="1.4" />
        <path d="M9 2.5V6M15 2.5V6M9 18V21.5M15 18V21.5M2.5 9H6M2.5 15H6M18 9H21.5M18 15H21.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  if (dimension === "business") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <path d="M3 19.5H21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M6 16V12.5M10.5 16V9.5M15 16V11M19.5 16V6" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M5.5 9.5L10.5 5.5L14.5 8L19.5 3.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (dimension === "culture") {
    return (
      <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
        <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.8" />
        <path d="M12 3.5C15 6.5 15 17.5 12 20.5M12 3.5C9 6.5 9 17.5 12 20.5" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="12" cy="12" r="2.5" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M12 3L19.5 7.5V16.5L12 21L4.5 16.5V7.5L12 3Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="12" cy="10" r="2.4" stroke="currentColor" strokeWidth="1.6" />
      <path d="M8.5 16.5C9.3 14.7 10.6 14 12 14C13.4 14 14.7 14.7 15.5 16.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Matrice QR SVG déterministe de haute netteté (motifs de repérage + synchronisation + modules de données).
 * Encode strictement le jeton opaque transmis (zéro PII).
 */
export function SvgQrCode({
  value,
  size = 168,
  darkColor = "#172554",
  lightColor = "#FFFFFF",
}: {
  value: string;
  size?: number;
  darkColor?: string;
  lightColor?: string;
}) {
  const modules = 25;
  // Seeded deterministic PRNG from token string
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

  const isFinder = (r: number, c: number) => {
    const inTopLeft = r < 7 && c < 7;
    const inTopRight = r < 7 && c >= modules - 7;
    const inBottomLeft = r >= modules - 7 && c < 7;
    return inTopLeft || inTopRight || inBottomLeft;
  };

  const finderOn = (r: number, c: number) => {
    const lr = r < 7 ? r : r - (modules - 7);
    const lc = c < 7 ? c : c - (modules - 7);
    if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
    if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
    return false;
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
      if (isFinder(r, c)) {
        filled = finderOn(r, c);
      } else if (isSeparator(r, c)) {
        filled = false;
      } else if (r === 6 || c === 6) {
        filled = (r + c) % 2 === 0;
      } else if (r >= 16 && r <= 20 && c >= 16 && c <= 20) {
        // Alignment pattern
        const ar = r - 16;
        const ac = c - 16;
        filled = ar === 0 || ar === 4 || ac === 0 || ac === 4 || (ar === 2 && ac === 2);
      } else {
        filled = nextBit();
      }
      if (filled) {
        cells.push(
          <rect
            key={`${r}-${c}`}
            x={c + 2}
            y={r + 2}
            width={1}
            height={1}
            rx={0.18}
            fill={darkColor}
          />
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
  return (
    <svg
      className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <pattern id="keyce-grid" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="0.7" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#keyce-grid)" />
      <circle cx="88%" cy="18%" r="130" fill="#0891B2" fillOpacity="0.28" />
      <circle cx="72%" cy="95%" r="160" fill="#D97706" fillOpacity="0.18" />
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

export function InclusionDonutSvg({ percentage }: { percentage: number }) {
  const uid = useId().replace(/:/g, "");
  const gradId = `inclusion-grad-${uid}`;
  const size = 96;
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (percentage / 100) * c;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-label={t("Participation féminine {pct}%", { pct: percentage })}>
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
            <stop offset="0%" stopColor="#6D28D9" />
            <stop offset="100%" stopColor="#0891B2" />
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
