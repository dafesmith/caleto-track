import { Metadata } from "next";
import { BRAND } from "../constants/brand";

export function constructMetadata({
  title,
  fullTitle,
  description = BRAND.description,
  image = `${BRAND.appUrl}/caleto/wordmark.png`,
  video,
  icons = [
    {
      rel: "apple-touch-icon",
      sizes: "32x32",
      url: "/caleto/logo-180.png",
    },
    {
      rel: "icon",
      type: "image/png",
      sizes: "32x32",
      url: "/caleto/logo-32.png",
    },
    {
      rel: "icon",
      type: "image/png",
      sizes: "16x16",
      url: "/caleto/logo-16.png",
    },
  ],
  url,
  canonicalUrl,
  noIndex = false,
  manifest,
}: {
  title?: string;
  fullTitle?: string;
  description?: string;
  image?: string | null;
  video?: string | null;
  icons?: Metadata["icons"];
  url?: string;
  canonicalUrl?: string;
  noIndex?: boolean;
  manifest?: string | URL | null;
} = {}): Metadata {
  return {
    title:
      fullTitle ||
      (title ? `${title} | ${BRAND.name}` : `${BRAND.name} - Tracked links for campaigns`),
    description,
    openGraph: {
      title,
      description,
      ...(image && {
        images: image,
      }),
      url,
      ...(video && {
        videos: video,
      }),
    },
    twitter: {
      title,
      description,
      ...(image && {
        card: "summary_large_image",
        images: [image],
      }),
      ...(video && {
        player: video,
      }),
    },
    icons,
    metadataBase: new URL(BRAND.appUrl),
    ...((url || canonicalUrl) && {
      alternates: {
        canonical: url || canonicalUrl,
      },
    }),
    ...(noIndex && {
      robots: {
        index: false,
        follow: false,
      },
    }),
    ...(manifest && {
      manifest,
    }),
  };
}
