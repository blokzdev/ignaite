// Category-page comparison model: the spec table (columns chosen by coverage),
// rule-labelled picks and a data-written FAQ. Pure + server-only — every
// sentence is derived from sourced facts, and every pick states the rule that
// chose it (Google's "best" lists guidance: show the method, not adjectives).
import type { App, AppCategory } from "@/types/app";
import { categoryPlural } from "@/lib/seo-titles";
import { LICENSE_LABEL, licenseSignal } from "@/lib/tools/license";
import {
  CATEGORY_SPECS,
  SPEC_ATTRIBUTES,
  allowedAttributeIds,
  categoryAttributeIds,
  type SpecAttributeId,
} from "./registry";
import {
  comparableMonthlyUsd,
  formatSpecValue,
  formatStartingPrice,
  monthYear,
  planSuffix,
  sourceById,
} from "./derive";
import { joinNames } from "@/lib/compare/compare-model";

/** A column is shown only when at least this share of the category's
 *  listings (that the attribute applies to) has the fact. */
export const TABLE_COLUMN_MIN_COVERAGE = 0.6;
const MAX_SPEC_COLUMNS = 5;
/** The table replaces nothing until enough listings carry spec data. */
const TABLE_MIN_APPS_WITH_DATA = 0.4;

export interface TableColumn {
  id: string;
  label: string;
  help?: string;
}

export interface TableCell {
  text: string;
  missing?: boolean;
  na?: boolean;
}

export interface TableRow {
  app: App;
  cells: TableCell[];
}

export interface CategoryTable {
  columns: TableColumn[];
  rows: TableRow[];
  /** Newest pricing-source date across the table — the "Prices verified" stamp. */
  pricesAsOf: string | null;
}

const hasData = (a: App) => Boolean(a.plans || (a.specs && Object.keys(a.specs).length > 0));
const appCategories = (a: App) => [a.category, ...(a.secondaryCategories ?? [])];

export function isComparedCategory(category: AppCategory, apps: ReadonlyArray<App>): boolean {
  if (CATEGORY_SPECS[category].pending) return false;
  return apps.length > 0 && apps.filter(hasData).length / apps.length >= TABLE_MIN_APPS_WITH_DATA;
}

function priceCell(a: App): TableCell {
  const p = formatStartingPrice(a.plans);
  if (p) return { text: p };
  if (a.plans?.enterpriseOnly) return { text: "Contact sales" };
  if (a.pricing === "free") return { text: "Free" };
  return { text: "—", missing: true };
}

function freeCell(a: App): TableCell {
  const f = a.plans?.freeTier;
  if (f) return { text: f.available ? "Yes" : "No" };
  if (!a.plans && a.pricing === "free") return { text: "Yes" };
  return { text: "—", missing: true };
}

export function buildCategoryTable(category: AppCategory, apps: ReadonlyArray<App>): CategoryTable {
  const allowed = new Map(apps.map((a) => [a.slug, allowedAttributeIds(appCategories(a))]));
  const coverage = (id: SpecAttributeId) => {
    const pool = apps.filter((a) => allowed.get(a.slug)?.has(id));
    return pool.length ? pool.filter((a) => a.specs?.[id]).length / pool.length : 0;
  };
  // The registry's preferred columns first (in order), then any other
  // attribute by coverage — category group before core before business.
  const groupRank = { category: 0, core: 1, business: 2 } as const;
  const preferred = CATEGORY_SPECS[category].tableColumns.filter(
    (c): c is SpecAttributeId => c !== "price",
  );
  const rest = categoryAttributeIds(category)
    .filter((id) => !preferred.includes(id))
    .sort(
      (x, y) =>
        groupRank[SPEC_ATTRIBUTES[x].group] - groupRank[SPEC_ATTRIBUTES[y].group] ||
        coverage(y) - coverage(x),
    );
  const specIds = [...preferred, ...rest]
    .filter((id) => coverage(id) >= TABLE_COLUMN_MIN_COVERAGE)
    .slice(0, MAX_SPEC_COLUMNS);

  const columns: TableColumn[] = [
    { id: "price", label: "Paid plans from" },
    { id: "free-plan", label: "Free plan" },
    ...specIds.map((id) => ({
      id,
      label: SPEC_ATTRIBUTES[id].label,
      help: SPEC_ATTRIBUTES[id].help,
    })),
  ];

  const rows = [...apps]
    .sort((x, y) => x.name.localeCompare(y.name))
    .map<TableRow>((a) => ({
      app: a,
      cells: [
        priceCell(a),
        freeCell(a),
        ...specIds.map<TableCell>((id) => {
          if (!allowed.get(a.slug)?.has(id)) return { text: "n/a", na: true };
          const f = a.specs?.[id];
          if (!f && id === "license" && a.openSource === false) return { text: "Proprietary" };
          return f
            ? { text: formatSpecValue(SPEC_ATTRIBUTES[id], f.v) }
            : { text: "—", missing: true };
        }),
      ],
    }));

  return { columns, rows, pricesAsOf: categoryPricesAsOf(apps) };
}

/** The newest pricing-source date across a category — the "Prices verified"
 *  stamp, and the title's month once a category is compared. */
export function categoryPricesAsOf(apps: ReadonlyArray<App>): string | null {
  return (
    apps
      .map((a) => (a.plans ? sourceById(a, a.plans.src)?.asOf : undefined))
      .filter((d): d is string => Boolean(d))
      .sort()
      .at(-1) ?? null
  );
}

// ── Picks ───────────────────────────────────────────────────────────────────

export interface CategoryPick {
  id: string;
  title: string;
  /** The objective rule that selected the app — shown verbatim. */
  rule: string;
  app: App;
  detail: string;
}

/** Verified category-feature facts that are POSITIVE by the registry's own
 *  `better` direction — the tie-breaker for picks. A bool counts when true; an
 *  ordered enum only at its best option (so "watermarked" or "trains: yes"
 *  never score); an unordered enum unless "none"; lists and numbers when present. */
function featureScore(a: App, category: AppCategory): number {
  let n = 0;
  for (const id of categoryAttributeIds(category)) {
    const attr = SPEC_ATTRIBUTES[id];
    if (attr.group !== "category") continue;
    const v = a.specs?.[id]?.v;
    if (v === undefined) continue;
    if (attr.type === "bool") n += v === true ? 1 : 0;
    else if (attr.type === "enum")
      n += attr.better === "order" ? Number(v === attr.options?.[0]?.value) : Number(v !== "none");
    else if (Array.isArray(v)) n += v.length > 0 ? 1 : 0;
    else n += 1;
  }
  return n;
}

const enterpriseScore = (a: App) =>
  (a.specs?.sso ? 1 : 0) +
  (a.specs?.soc2?.v === "type-2" ? 1 : 0) +
  (a.specs?.hipaa?.v === true ? 1 : 0) +
  (a.specs?.["gdpr-dpa"]?.v === true ? 1 : 0);

export function buildCategoryPicks(
  category: AppCategory,
  apps: ReadonlyArray<App>,
): CategoryPick[] {
  const live = apps.filter((a) => (a.status ?? "active") === "active");
  const byFeatures = (x: App, y: App) =>
    featureScore(y, category) - featureScore(x, category) || x.name.localeCompare(y.name);
  // "Most verified features" needs at least one verified feature to mean anything.
  const hasFeatures = (a: App) => featureScore(a, category) > 0;
  const picks: CategoryPick[] = [];
  const taken = new Set<string>();
  // Each pick takes the best candidate by its rule that isn't already a pick,
  // so one app winning two rules doesn't empty a card — and the rule says so.
  const add = (candidates: ReadonlyArray<App>, make: (a: App) => Omit<CategoryPick, "app">) => {
    const i = candidates.findIndex((a) => !taken.has(a.slug));
    if (i < 0) return;
    const app = candidates[i];
    const p = make(app);
    picks.push({
      ...p,
      app,
      rule: i > 0 ? `${p.rule} Apps already picked above are skipped.` : p.rule,
    });
    taken.add(app.slug);
  };

  const priced = live
    .filter((a) => comparableMonthlyUsd(a.plans) !== null)
    .sort(
      (x, y) => comparableMonthlyUsd(x.plans)! - comparableMonthlyUsd(y.plans)! || byFeatures(x, y),
    );
  add(priced, (a) => ({
    id: "lowest-price",
    title: "Lowest paid plan",
    rule: "Lowest published self-serve price in USD per month (annual-only plans ÷ 12).",
    detail: [formatStartingPrice(a.plans), a.plans?.startingPrice?.note]
      .filter(Boolean)
      .join(" · "),
  }));

  add(live.filter((a) => a.plans?.freeTier?.available && hasFeatures(a)).sort(byFeatures), (a) => ({
    id: "free-plan",
    title: "Free plan, most features",
    rule: "Has a permanent free plan; most verified features among those that do.",
    detail: a.plans?.freeTier?.note ?? "Free plan",
  }));

  add(live.filter((a) => licenseSignal(a) === "oss" && hasFeatures(a)).sort(byFeatures), (a) => ({
    id: "open-source",
    title: "Open-source pick",
    rule: "Open source (not open-core); most verified features among those that are.",
    detail: LICENSE_LABEL[licenseSignal(a)],
  }));

  if (CATEGORY_SPECS[category].business) {
    const ent = live
      .filter((a) => a.specs?.sso && a.specs?.soc2?.v === "type-2")
      .sort(
        (x, y) =>
          enterpriseScore(y) - enterpriseScore(x) ||
          (comparableMonthlyUsd(x.plans) ?? Infinity) -
            (comparableMonthlyUsd(y.plans) ?? Infinity) ||
          byFeatures(x, y),
      );
    add(ent, (a) => ({
      id: "enterprise",
      title: "Enterprise-ready",
      rule: "Publishes SAML/OIDC SSO and a SOC 2 Type II report; most compliance facts (HIPAA BAA, GDPR DPA), then lowest price.",
      detail: [
        "SSO",
        "SOC 2 Type II",
        a.specs?.hipaa?.v === true ? "HIPAA" : null,
        a.specs?.["gdpr-dpa"]?.v === true ? "GDPR DPA" : null,
      ]
        .filter(Boolean)
        .join(" · "),
    }));
  }
  return picks;
}

// ── FAQ ─────────────────────────────────────────────────────────────────────

export interface FaqEntry {
  q: string;
  a: string;
}

const firstNames = (apps: ReadonlyArray<App>, n = 5) => {
  const names = apps.slice(0, n).map((a) => a.name);
  return apps.length > n ? `${names.join(", ")} and ${apps.length - n} more` : joinNames(names);
};

export function buildCategoryFaq(category: AppCategory, apps: ReadonlyArray<App>): FaqEntry[] {
  const plural = categoryPlural(category);
  const live = apps.filter((a) => (a.status ?? "active") === "active");
  const priced = live.filter((a) => a.plans);
  const when = (() => {
    const d = priced
      .map((a) => sourceById(a, a.plans!.src)?.asOf)
      .filter((x): x is string => Boolean(x))
      .sort()
      .at(-1);
    return d ? monthYear(d) : null;
  })();
  const asOf = when ? `As of ${when}, ` : "";
  const faq: FaqEntry[] = [];

  const cheapest = live
    .filter((a) => comparableMonthlyUsd(a.plans) !== null)
    .sort((x, y) => comparableMonthlyUsd(x.plans)! - comparableMonthlyUsd(y.plans)!)
    .slice(0, 3);
  if (cheapest.length > 0) {
    const [first, ...rest] = cheapest;
    const tail = rest.length
      ? `, followed by ${joinNames(rest.map((a) => `${a.name} (${formatStartingPrice(a.plans)})`))}`
      : "";
    faq.push({
      q: `What is the cheapest paid option among ${plural}?`,
      a: `${asOf}the lowest published self-serve plan is ${first.name} at ${formatStartingPrice(first.plans)}${planSuffix(first.plans?.startingPrice?.note)}${tail}. Prices are US list prices from each vendor's pricing page.`,
    });
  }

  const free = live.filter((a) => a.plans?.freeTier?.available);
  if (priced.length > 0 && free.length > 0) {
    faq.push({
      q: `Which ${plural} have a free plan?`,
      a: `${free.length} of the ${priced.length} we've verified pricing for offer a permanent free plan, including ${firstNames(free)}. Free trials don't count.`,
    });
  }

  const oss = live.filter((a) => licenseSignal(a) === "oss");
  if (oss.length > 0) {
    faq.push({
      q: `Which ${plural} are open source?`,
      a: `${oss.length} ${oss.length === 1 ? "is" : "are"} fully open source: ${firstNames(oss, 6)}.`,
    });
  }

  if (CATEGORY_SPECS[category].business) {
    const soc2 = live.filter((a) => a.specs?.soc2?.v === "type-2");
    if (soc2.length > 0) {
      faq.push({
        q: `Which ${plural} have SOC 2 Type II?`,
        a: `${soc2.length} publish a SOC 2 Type II report on their trust or security pages: ${firstNames(soc2, 6)}.`,
      });
    }
  }

  faq.push({
    q: "How is this comparison researched?",
    a: "Every price and spec is read from the vendor's own pages, copied with a verbatim quote, and re-checked by a second pass before it's published. Each fact shows its source and the date it was read; anything older than six months is flagged. Picks follow the stated rules — sponsorship never affects them.",
  });
  return faq;
}
