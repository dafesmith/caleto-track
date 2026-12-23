"use client";

import { OG_AVATAR_URL, cn } from "@dub/utils";
import { useEffect, useState } from "react";

type User = {
  id?: string | null | undefined;
  name?: string | null | undefined;
  email?: string | null | undefined;
  image?: string | null | undefined;
};

export async function getUserAvatarUrl(user?: User | null) {
  if (user?.image) return user.image;

  // Caleto: our own avatar images, not Dub's server
  if (!user?.id) return OG_AVATAR_URL;

  // Caleto: our own avatar image. Dub tried Gravatar first, which sent a
  // hash of every user's email to Gravatar (Automattic).
  return `${OG_AVATAR_URL}${user.id}`;
}

export function UserAvatar({
  user = {},
  className,
}: {
  user?: User;
  className?: string;
}) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getUserAvatarUrl(user).then((url) => {
      if (!cancelled) setSrc(url);
    });
    return () => {
      cancelled = true;
    };
  }, [user?.id, user?.email, user?.image]);

  if (!user || !src) {
    return (
      <div
        className={cn(
          "h-10 w-10 animate-pulse rounded-full border border-neutral-300 bg-neutral-100",
          className,
        )}
      />
    );
  }

  return (
    <img
      alt={`Avatar for ${user.name || user.email}`}
      referrerPolicy="no-referrer"
      src={src}
      className={cn(
        "h-10 w-10 rounded-full border border-neutral-300",
        className,
      )}
      draggable={false}
    />
  );
}
