// Intent-shaped titles + descriptions for the directory's page types — phrased
// the way people actually search ("best AI code editors", "elevenlabs pricing"),
// not as site-internal labels ("IDE — Ignaite"). Server-only (reads the full
// corpus via lib/specs + category stats); every builder returns text that
// `buildMetadata({ absoluteTitle: true })` uses verbatim.
import type { App, AppCategory } from "@/types/app";
import { brand } from "@/data/brand";
import { brandTitle, clampDescription, TITLE_MAX } from "@/lib/seo";
import { CATEGORY_SPECS } from "@/lib/specs/registry";
import { monthYear, pricingSummary } from "@/lib/specs/derive";
import { CATEGORY_DESCRIPTION } from "@/lib/tools/category-meta";

/** "AI Code Editors & IDEs" — the registry's natural plural for a category. */
export function categoryPlural(category: AppCategory): string {
  return CATEGORY_SPECS[category].seo.plural;
}

/** "Best AI Assistants & Chatbots (Dec 2026): 46 Tools, Verified". The month is
 *  the newest real verification date in the category — never the build date. */
export function categoryTitle(
  category: AppCategory,
  count: number,
  verifiedAt: string | null,
  /** The category has a sourced spec table (a real price/feature comparison). */
  compared = false,
): string {
  const plural = categoryPlural(category);
  const when = verifiedAt ? ` (${monthYear(verifiedAt)})` : "";
  const candidates = [
    ...(compared
      ? [
          `Best ${plural}${when}: ${count} Compared by Price & Features`,
          `Best ${plural}${when}: ${count} Compared on Price`,
          `Best ${plural}${when}: ${count} Compared`,
        ]
      : []),
    `Best ${plural}${when}: ${count} Tools, Verified`,
    `Best ${plural}${when}: ${count} Tools`,
    `Best ${plural}${when}`,
    `Best ${plural}`,
  ];
  return brandTitle(candidates.find((t) => t.length <= TITLE_MAX) ?? candidates.at(-1)!);
}

export function categoryDescription(
  category: AppCategory,
  count: number,
  compared = false,
): string {
  if (compared) {
    return clampDescription(
      `Compare ${count} ${categoryPlural(category)} by price, free plan and features — every fact sourced from the vendor and dated. ${CATEGORY_DESCRIPTION[category]}`,
    );
  }
  return clampDescription(
    `${count} ${categoryPlural(category)}, each researched and verified by Claude Code. ${CATEGORY_DESCRIPTION[category]}`,
  );
}

/** "Cursor Pricing, Features & Specs (2026)" once sourced spec data exists;
 *  until then "Cursor: Features, Pricing & Alternatives (2026)" — the page shows
 *  the pricing tier + an alternatives rail, so the title stays truthful. */
export function appTitle(app: Pick<App, "name" | "lastVerifiedAt" | "plans" | "specs">): string {
  const year = (app.lastVerifiedAt ?? new Date().toISOString()).slice(0, 4);
  const hasSpecs = !!app.plans || Object.keys(app.specs ?? {}).length > 0;
  const base = hasSpecs
    ? `${app.name} Pricing, Features & Specs (${year})`
    : `${app.name}: Features, Pricing & Alternatives (${year})`;
  const candidates = [base, `${app.name} Pricing & Features (${year})`, `${app.name} (${year})`];
  return brandTitle(candidates.find((t) => t.length <= TITLE_MAX) ?? app.name);
}

/** Sentence-case pricing for snippets (the UI's PRICING_LABEL is a chip label). */
const PRICING_PHRASE: Record<App["pricing"], string> = {
  free: "Free",
  freemium: "Free plan available",
  paid: "Paid",
  "byo-key": "Free with your own API key",
};

/** "Cursor — AI-native code editor… Free plan · from $20/mo. <first sentence>" */
export function appDescription(
  app: Pick<App, "name" | "tagline" | "description" | "pricing" | "plans">,
): string {
  const firstSentence = app.description.split(/(?<=\.)\s/)[0] ?? app.description;
  const price = pricingSummary(app.plans) ?? PRICING_PHRASE[app.pricing];
  const tagline = /[.!?]$/.test(app.tagline) ? app.tagline : `${app.tagline}.`;
  return clampDescription(`${tagline} ${price}. ${firstSentence}`);
}

export function homeTitle(count: number): string {
  return `${brand.name}: AI Apps Directory — ${count.toLocaleString("en-US")} AI Tools, Verified`;
}

export function homeDescription(count: number, categories: number): string {
  return clampDescription(
    `An AI-managed directory of ${count.toLocaleString("en-US")} AI apps across ${categories} categories — researched and written by Claude Code, with sourced pricing and specs.`,
  );
}

/** "Cursor vs Windsurf (Dec 2026): Pricing & Features Compared" — the month is
 *  the newest pricing-source date of the two apps, never the build date. */
export function pairTitle(
  a: Pick<App, "name">,
  b: Pick<App, "name">,
  pricesAsOf: string | null,
): string {
  const vs = `${a.name} vs ${b.name}`;
  const when = pricesAsOf ? ` (${monthYear(pricesAsOf)})` : "";
  const candidates = [
    `${vs}${when}: Pricing & Features Compared`,
    `${vs}${when}: Pricing & Features`,
    `${vs}${when}: Compared`,
    `${vs}${when}`,
    vs,
  ];
  return brandTitle(candidates.find((t) => t.length <= TITLE_MAX) ?? vs);
}

/** "Cursor vs Windsurf on price, free plan and features — Cursor: Free plan ·
 *  from $20/user/mo; Windsurf: … Every fact sourced from the vendor and dated." */
export function pairDescription(
  a: Pick<App, "name" | "pricing" | "plans">,
  b: Pick<App, "name" | "pricing" | "plans">,
): string {
  const side = (x: Pick<App, "name" | "pricing" | "plans">) =>
    `${x.name}: ${pricingSummary(x.plans) ?? PRICING_PHRASE[x.pricing]}`;
  return clampDescription(
    `${a.name} vs ${b.name} on price, free plan and features — ${side(a)}; ${side(b)}. Every fact sourced from the vendor and dated.`,
  );
}

/** "5 Cursor Alternatives Compared (Dec 2026)" — N is the gated alternatives
 *  shown; the month is the newest pricing-source date on the page. */
export function alternativesTitle(
  app: Pick<App, "name">,
  count: number,
  pricesAsOf: string | null,
): string {
  const when = pricesAsOf ? ` (${monthYear(pricesAsOf)})` : "";
  const candidates = [
    `${count} ${app.name} Alternatives Compared${when}`,
    `${app.name} Alternatives Compared${when}`,
    `${app.name} Alternatives${when}`,
    `${app.name} Alternatives`,
  ];
  return brandTitle(candidates.find((t) => t.length <= TITLE_MAX) ?? `${app.name} Alternatives`);
}

/** "The best Cursor alternatives — Windsurf, Zed, Cline and 2 more — compared on
 *  price, free plan and features. Every fact sourced from the vendor and dated." */
export function alternativesDescription(
  app: Pick<App, "name">,
  alternatives: ReadonlyArray<Pick<App, "name">>,
): string {
  const named = alternatives.slice(0, 3).map((a) => a.name);
  const more = alternatives.length - named.length;
  const list = more > 0 ? `${named.join(", ")} and ${more} more` : named.join(", ");
  return clampDescription(
    `${app.name} alternatives — ${list} — compared on price, free plan and features. Every fact sourced from the vendor and dated.`,
  );
}
