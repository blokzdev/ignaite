// Typed XML sitemaps + a sitemap index. Next 15's `generateSitemaps` emits child
// sitemaps but no index, so the index is hand-rolled (app/sitemap.xml/route.ts)
// and each page type gets its own child (app/sitemaps/[type]/route.ts). Separate
// children let Search Console / Bing report index coverage per page type.
//
// `lastmod` is always a REAL content date (lastVerifiedAt, spec-source asOf,
// recipe dates) — never the build time. Pages with no meaningful content date
// (about, contact) omit it rather than claim a fake freshness.
import { apps } from "@/.velite";
import { siteUrl } from "@/lib/seo";
import { listRecipes } from "@/lib/recipes";
import { newestSourceDate } from "@/lib/specs/derive";
import { activeCategoryApps, categoryLastVerified } from "@/lib/tools/category-stats";
import {
  alternativesHref,
  alternativesPages,
  comparisonHref,
  comparisonPairs,
} from "@/lib/tools/comparisons";
import { categoryHref } from "@/lib/tools/facet-links";
import { APP_CATEGORIES, type App } from "@/types/app";

export const SITEMAP_TYPES = [
  "pages",
  "categories",
  "apps",
  "compare",
  "alternatives",
  "recipes",
] as const;
export type SitemapType = (typeof SITEMAP_TYPES)[number];

interface SitemapEntry {
  url: string;
  lastModified?: string;
  changeFrequency?: "daily" | "weekly" | "monthly" | "yearly";
  priority?: number;
}

const newest = (dates: ReadonlyArray<string | null | undefined>): string | undefined =>
  dates
    .filter((d): d is string => !!d)
    .sort()
    .at(-1);

/** A listing's content date: its last verification or its newest spec source. */
function appDate(a: App): string | undefined {
  return newest([a.lastVerifiedAt, newestSourceDate(a), a.addedAt]);
}

const directoryDate = () => newest(apps.map(appDate));

function pages(): SitemapEntry[] {
  const recipesDate = newest(
    listRecipes({ includeStale: true }).map((r) => r.lastVerifiedAt ?? r.addedAt),
  );
  return [
    { url: siteUrl, lastModified: directoryDate(), changeFrequency: "daily", priority: 1 },
    {
      url: `${siteUrl}/categories`,
      lastModified: directoryDate(),
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${siteUrl}/compare`,
      lastModified: directoryDate(),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${siteUrl}/recipes`,
      lastModified: recipesDate,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${siteUrl}/insights`,
      lastModified: directoryDate(),
      changeFrequency: "weekly",
      priority: 0.7,
    },
    { url: `${siteUrl}/methodology`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/contact`, changeFrequency: "yearly", priority: 0.3 },
  ];
}

function categories(): SitemapEntry[] {
  return APP_CATEGORIES.filter((c) => activeCategoryApps(c).length > 0).map((c) => ({
    url: `${siteUrl}${categoryHref(c)}`,
    lastModified: categoryLastVerified(c)?.toISOString().slice(0, 10),
    changeFrequency: "weekly",
    priority: 0.8,
  }));
}

function appPages(): SitemapEntry[] {
  return apps.map((a) => ({
    url: `${siteUrl}/apps/${a.slug}`,
    lastModified: appDate(a),
    changeFrequency: "monthly",
    priority: a.status === "archived" ? 0.3 : a.featured ? 0.75 : 0.65,
  }));
}

function compare(): SitemapEntry[] {
  return comparisonPairs().map((p) => ({
    url: `${siteUrl}${comparisonHref(p.a.slug, p.b.slug)}`,
    lastModified: newest([appDate(p.a), appDate(p.b)]),
    changeFrequency: "monthly",
    priority: 0.5,
  }));
}

function alternatives(): SitemapEntry[] {
  return alternativesPages().map(({ app, alternatives: alts }) => ({
    url: `${siteUrl}${alternativesHref(app.slug)}`,
    lastModified: newest([app, ...alts].map(appDate)),
    changeFrequency: "monthly",
    priority: 0.5,
  }));
}

function recipes(): SitemapEntry[] {
  return listRecipes({ includeStale: true }).map((r) => ({
    url: `${siteUrl}/recipes/${r.slug}`,
    lastModified: r.lastVerifiedAt ?? r.addedAt,
    changeFrequency: "monthly",
    priority: 0.6,
  }));
}

const BUILDERS: Record<SitemapType, () => SitemapEntry[]> = {
  pages,
  categories,
  apps: appPages,
  compare,
  alternatives,
  recipes,
};

export function sitemapEntries(type: SitemapType): SitemapEntry[] {
  return BUILDERS[type]();
}

/** Newest lastmod within one child sitemap (for the index's per-child lastmod). */
export function sitemapLastModified(type: SitemapType): string | undefined {
  return newest(sitemapEntries(type).map((e) => e.lastModified));
}

export const sitemapUrl = (type: SitemapType) => `${siteUrl}/sitemaps/${type}.xml`;

const escapeXml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const XML_HEADER = '<?xml version="1.0" encoding="UTF-8"?>\n';

export function renderUrlset(entries: ReadonlyArray<SitemapEntry>): string {
  const body = entries
    .map((e) =>
      [
        "<url>",
        `<loc>${escapeXml(e.url)}</loc>`,
        e.lastModified ? `<lastmod>${e.lastModified}</lastmod>` : "",
        e.changeFrequency ? `<changefreq>${e.changeFrequency}</changefreq>` : "",
        e.priority !== undefined ? `<priority>${e.priority}</priority>` : "",
        "</url>",
      ].join(""),
    )
    .join("\n");
  return `${XML_HEADER}<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
}

export function renderSitemapIndex(): string {
  const body = SITEMAP_TYPES.map((type) => {
    const lastmod = sitemapLastModified(type);
    return `<sitemap><loc>${escapeXml(sitemapUrl(type))}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ""}</sitemap>`;
  }).join("\n");
  return `${XML_HEADER}<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</sitemapindex>\n`;
}

export const XML_HEADERS = {
  "Content-Type": "application/xml; charset=utf-8",
  "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
} as const;
