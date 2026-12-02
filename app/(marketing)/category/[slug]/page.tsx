import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { GlowOrb } from "@/components/effects/glow-orb";
import { JsonLd } from "@/components/seo/json-ld";
import { ToolGrid } from "@/components/tools/tool-grid";
import { CategoryListing } from "@/components/tools/category-listing";
import { CategoryFaq } from "@/components/tools/category-faq";
import { CategoryPicks } from "@/components/tools/category-picks";
import { CategorySpecTable } from "@/components/tools/category-spec-table";
import {
  buildCategoryFaq,
  buildCategoryPicks,
  buildCategoryTable,
  categoryPricesAsOf,
  isComparedCategory,
} from "@/lib/specs/category-model";
import { toCardApp } from "@/lib/tools/card-app";
import { buildMetadata, siteUrl } from "@/lib/seo";
import { CATEGORY_LABEL } from "@/lib/tools/category-labels";
import { CATEGORY_DESCRIPTION } from "@/lib/tools/category-meta";
import { activeCategoryApps, categoryLastVerified } from "@/lib/tools/category-stats";
import { categoryDescription, categoryPlural, categoryTitle } from "@/lib/seo-titles";
import { monthYear } from "@/lib/specs/derive";
import { categoryHref, facetHref } from "@/lib/tools/facet-links";
import { APP_CATEGORIES, type AppCategory } from "@/types/app";

interface PageProps {
  params: Promise<{ slug: string }>;
}

// One static category landing page per populated category — the crawlable,
// indexable browse surface ("AI agent tools", "vector DB apps", …). Still SSG:
// the full app grid is server-rendered (every app stays crawlable via the
// <Suspense> fallback), and a thin client island (<CategoryListing>) hydrates
// over it for the grid/list view toggle + staggered reveal. No filters/sort here
// — the page links INTO the interactive directory (/?category=…) for that.
export const dynamicParams = false;

export function generateStaticParams() {
  // Emit every enum category with at least one ACTIVE listing — an empty (or
  // all-archived) category gets no landing page rather than a thin shell.
  return APP_CATEGORIES.filter((c) => activeCategoryApps(c).length > 0).map((slug) => ({ slug }));
}

const newest = (a: string | null, b: string | null) => (a && b ? (a > b ? a : b) : (a ?? b));

const isCategory = (s: string): s is AppCategory =>
  (APP_CATEGORIES as readonly string[]).includes(s);

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  if (!isCategory(slug)) return buildMetadata({ title: "Not found", path: categoryHref(slug) });
  const apps = activeCategoryApps(slug);
  const count = apps.length;
  const compared = isComparedCategory(slug, apps);
  const verified = newest(
    categoryLastVerified(slug)?.toISOString().slice(0, 10) ?? null,
    compared ? categoryPricesAsOf(apps) : null,
  );
  return buildMetadata({
    title: categoryTitle(slug, count, verified, compared),
    absoluteTitle: true,
    description: categoryDescription(slug, count, compared),
    path: categoryHref(slug),
    // Route group pages don't inherit the root og card once they export their
    // own openGraph — point at the generated root OG route explicitly (same
    // pattern as the homepage).
    ogImage: "/opengraph-image",
  });
}

export default async function CategoryPage({ params }: PageProps) {
  const { slug } = await params;
  if (!isCategory(slug)) notFound();

  const label = CATEGORY_LABEL[slug];
  const apps = activeCategoryApps(slug);
  if (apps.length === 0) notFound();
  // Modelled categories with enough sourced data become a real comparison:
  // picks + a spec table lead, the card grid follows as the browse view.
  const compared = isComparedCategory(slug, apps);
  const table = compared ? buildCategoryTable(slug, apps) : null;
  const picks = compared ? buildCategoryPicks(slug, apps) : [];
  const faq = compared ? buildCategoryFaq(slug, apps) : [];
  const verifiedAt = categoryLastVerified(slug)?.toISOString().slice(0, 10) ?? null;
  const pricesAsOf = table?.pricesAsOf ?? null;

  return (
    <div className="relative overflow-clip px-6 pt-40 pb-32 sm:pt-44">
      <GlowOrb
        className="-top-32 left-1/2 -translate-x-1/2"
        size={640}
        color="var(--color-accent)"
        opacity={0.06}
      />

      <div className="container-site relative">
        <nav aria-label="Breadcrumb" className="mb-6">
          <ol className="flex items-center gap-2 font-mono text-[11px] tracking-[0.08em] text-[var(--color-ink-dim)] uppercase">
            <li>
              <Link
                href="/"
                className="rounded transition-colors hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
              >
                Directory
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link
                href="/categories"
                className="rounded transition-colors hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
              >
                Categories
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="text-[var(--color-ink)]">
              {label}
            </li>
          </ol>
        </nav>

        <div className="max-w-3xl">
          <h1 className="text-display text-4xl tracking-[-0.02em] text-[var(--color-ink)] sm:text-5xl">
            Best <span className="text-[var(--color-accent)]">{categoryPlural(slug)}</span>
          </h1>
          <p className="mt-4 max-w-[68ch] text-base leading-relaxed text-[var(--color-ink-soft)] sm:text-lg">
            {CATEGORY_DESCRIPTION[slug]}
          </p>
          <p className="mt-3 font-mono text-[11px] tracking-[0.08em] text-[var(--color-ink-dim)] uppercase">
            {apps.length} {apps.length === 1 ? "app" : "apps"} · researched &amp; kept current by
            Claude Code
            {pricesAsOf ? (
              <> · prices verified {monthYear(pricesAsOf)}</>
            ) : (
              verifiedAt && <> · last verified {monthYear(verifiedAt)}</>
            )}{" "}
            ·{" "}
            <Link
              href="/methodology"
              className="underline decoration-white/20 underline-offset-4 transition-colors hover:text-[var(--color-ink)] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
            >
              How we verify
            </Link>
          </p>
          <Link
            href={facetHref("category", slug)}
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-white/[0.04] px-6 font-mono text-[11px] tracking-[0.08em] text-[var(--color-ink)] uppercase ring-1 ring-white/[0.08] transition-colors ring-inset hover:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-[var(--color-accent-hot)] focus-visible:outline-none"
          >
            Filter &amp; search these {apps.length} apps
            <ArrowRight aria-hidden className="h-3.5 w-3.5" />
          </Link>
        </div>

        <CategoryPicks picks={picks} />

        {table && (
          <section aria-labelledby="table-heading" className="mt-14">
            <h2
              id="table-heading"
              className="text-display text-2xl tracking-[-0.02em] text-[var(--color-ink)]"
            >
              {apps.length} {categoryPlural(slug)} compared
            </h2>
            <div className="mt-5">
              <CategorySpecTable
                table={table}
                caption={`${apps.length} ${categoryPlural(slug)} compared by price and features`}
              />
            </div>
          </section>
        )}

        {table && (
          <h2 className="text-display mt-16 text-2xl tracking-[-0.02em] text-[var(--color-ink)]">
            Browse all {apps.length}
          </h2>
        )}
        {/* SSR fallback renders the full grid (every app crawlable); the client
            island hydrates over it to add the grid/list toggle + staggered reveal. */}
        <div className={table ? "mt-6" : "mt-12"}>
          <Suspense fallback={<ToolGrid items={apps} />}>
            <CategoryListing apps={apps.map(toCardApp)} />
          </Suspense>
        </div>

        <CategoryFaq entries={faq} />
      </div>

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "CollectionPage",
          name: `Best ${categoryPlural(slug)}`,
          url: `${siteUrl}${categoryHref(slug)}`,
          description: CATEGORY_DESCRIPTION[slug],
          isPartOf: { "@type": "WebSite", name: "Ignaite", url: siteUrl },
          numberOfItems: apps.length,
          // Per-category hasPart is the right altitude for crawl coverage: 5–40
          // entries here (the homepage's 459-entry blob moved to these pages).
          hasPart: apps.map((a) => ({
            "@type": "SoftwareApplication",
            name: a.name,
            url: `${siteUrl}/apps/${a.slug}`,
          })),
        }}
      />
    </div>
  );
}
