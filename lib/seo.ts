import type { Metadata } from "next";
import { brand } from "@/data/brand";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://ignaite.app";

interface BuildMetadataInput {
  title?: string;
  /** Use `title` verbatim — no " — Ignaite" suffix. For intent-shaped titles
   *  that already carry the brand or are too long for it (see `brandTitle`). */
  absoluteTitle?: boolean;
  description?: string;
  path?: string;
  ogImage?: string;
}

/** Search results truncate around 60 characters. */
export const TITLE_MAX = 60;
/** Snippets truncate around 155–160 characters. */
export const DESCRIPTION_MAX = 155;

/** Append the brand only when the result still fits the search-result width,
 *  so the intent words ("Pricing", "Best …") are never the part that's cut. */
export function brandTitle(title: string): string {
  const branded = `${title} | ${brand.name}`;
  return branded.length <= TITLE_MAX ? branded : title;
}

/** Trim a description to the snippet width at a word boundary. */
export function clampDescription(text: string, max = DESCRIPTION_MAX): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s,;:—–-]+$/, "")}…`;
}

export function buildMetadata({
  title,
  absoluteTitle = false,
  description: rawDescription = brand.positioning,
  path = "/",
  ogImage,
}: BuildMetadataInput = {}): Metadata {
  const url = new URL(path, siteUrl).toString();
  const fullTitle = title
    ? absoluteTitle
      ? title
      : `${title} — ${brand.name}`
    : `${brand.name} — ${brand.tagline}`;
  const description = clampDescription(rawDescription);

  return {
    metadataBase: new URL(siteUrl),
    title: fullTitle,
    description,
    applicationName: brand.legalName,
    authors: [{ name: brand.legalName, url: siteUrl }],
    keywords: [
      "Ignaite",
      "AI apps directory",
      "AI tools directory",
      "AI app discovery",
      "AI-managed directory",
      "AI agents",
      "MCP servers",
      "AI coding tools",
      "vector databases",
      "open source AI",
      "Claude Code",
      "agentic engineering",
    ],
    openGraph: {
      title: fullTitle,
      description,
      url,
      siteName: brand.name,
      type: "website",
      // Only set images explicitly when a caller passes one. Emitting
      // `images: undefined` would suppress Next's colocated
      // `opengraph-image.tsx` file convention, leaving every route with no
      // `og:image` (text-only social cards). Omitting the key lets the file
      // convention populate it; per-route cards (e.g. /apps/[slug]) still win.
      ...(ogImage
        ? { images: [{ url: ogImage, width: 1200, height: 630, type: "image/png" }] }
        : {}),
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      ...(ogImage ? { images: [ogImage] } : {}),
    },
    // The feed alternate must live HERE (not the root layout): Next merges
    // metadata shallowly per top-level key, so any route's `alternates` would
    // otherwise clobber a layout-level `types`. Every buildMetadata() caller
    // gets the feed <link rel="alternate"> for free.
    alternates: {
      canonical: url,
      types: { "application/feed+json": `${siteUrl}/feed.json` },
    },
    robots: { index: true, follow: true },
    appleWebApp: { capable: true, title: brand.name, statusBarStyle: "black-translucent" },
    formatDetection: { telephone: false },
  };
}

export { siteUrl };
