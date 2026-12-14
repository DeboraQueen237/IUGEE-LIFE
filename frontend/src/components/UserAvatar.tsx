"use client";

import React from "react";

interface UserAvatarProps {
  firstName?: string;
  lastName?: string;
  initials?: string;
  avatarUrl?: string;
  avatarIsPublic?: boolean;
  isOwnProfile?: boolean;
  accentColor?: string;
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  rounded?: "lg" | "xl" | "full";
}

export function UserAvatar({
  firstName = "",
  lastName = "",
  initials,
  avatarUrl,
  avatarIsPublic = true,
  isOwnProfile = false,
  accentColor = "#172554",
  size = "md",
  rounded = "xl",
}: UserAvatarProps) {
  const showImage = Boolean(avatarUrl && (avatarIsPublic || isOwnProfile));
  const computedInitials =
    initials ||
    `${firstName?.[0] ?? ""}${lastName?.[0] ?? ""}`.toUpperCase() ||
    "KL";

  const sizeClass: Record<string, string> = {
    xs: "h-7 w-7 text-[11px]",
    sm: "h-8 w-8 text-xs",
    md: "h-9 w-9 text-xs",
    lg: "h-14 w-14 text-base",
    xl: "h-24 w-24 text-2xl",
  };

  const radiusClass: Record<string, string> = {
    lg: "rounded-lg",
    xl: "rounded-xl",
    full: "rounded-full",
  };

  if (showImage && avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={`${firstName} ${lastName}`.trim() || "Avatar"}
        className={`${sizeClass[size]} ${radiusClass[rounded]} object-cover shrink-0 ring-1 ring-slate-200 dark:ring-slate-700`}
      />
    );
  }

  return (
    <span
      className={`inline-flex items-center justify-center font-bold text-white shrink-0 ${sizeClass[size]} ${radiusClass[rounded]}`}
      style={{ backgroundColor: accentColor }}
      aria-hidden="true"
    >
      {computedInitials}
    </span>
  );
}
