// Presentation model for a listing's sourced spec data — the rows the app
// page's "Pricing & plans" / "Specs" blocks render and the Offer JSON-LD. Pure:
// pages render these, they never re-derive fact logic. Every row carries its
// source (url + asOf + stale flag) so the UI can cite it.
import type { App, AppPlans } from "../apps-schema";
import {
  SPEC_ATTRIBUTES,
  allowedAttributeIds,
  categoryAttributeIds,
  type SpecAttributeId,
} from "./registry";
import {
  formatSpecValue,
  formatStartingPrice,
  isStale,
  monthYear,
  planSuffix,
  pricingSentence,
  sourceById,
} from "./derive";

type PlanModel = NonNullable<AppPlans["models"]>[number];

export const PLAN_MODEL_LABEL: Record<PlanModel, string> = {
  seat: "Per seat",
  usage: "Usage-based",
  flat: "Flat subscription",
  credits: "Credits",
  "one-time": "One-time purchase",
  "enterprise-quote": "Custom quote",
};

export interface FactSource {
  url: string;
  asOf: string;
  stale: boolean;
}

export interface FactRow {
  id: string;
  label: string;
  help?: string;
  text: string;
  note?: string;
  source?: FactSource;
}

export interface FactGroup {
  id: "features" | "business";
  title: string;
  rows: FactRow[];
}

const today = () => new Date().toISOString().slice(0, 10);

export function factSource(
  app: Pick<App, "sources">,
  srcId: string | undefined,
): FactSource | undefined {
  if (!srcId) return undefined;
  const s = sourceById(app, srcId);
  return s ? { url: s.url, asOf: s.asOf, stale: isStale(s.asOf, today()) } : undefined;
}

/** The Pricing & plans rows — only what the sourced `plans` actually states. */
export function planRows(app: Pick<App, "plans" | "sources">): FactRow[] {
  const p = app.plans;
  if (!p) return [];
  const source = factSource(app, p.src);
  const rows: FactRow[] = [];
  if (p.freeTier) {
    rows.push({
      id: "free-plan",
      label: "Free plan",
      text: p.freeTier.available ? "Yes" : "No",
      note: p.freeTier.note,
      source,
    });
  }
  const price = formatStartingPrice(p);
  if (price) {
    rows.push({
      id: "price",
      label: "Paid plans from",
      text: price,
      note: [
        p.startingPrice?.note,
        p.startingPrice?.billing === "annual" ? "billed annually" : null,
      ]
        .filter(Boolean)
        .join(" · "),
      source,
    });
  } else if (p.enterpriseOnly) {
    rows.push({ id: "price", label: "Paid plans", text: "Contact sales", source });
  }
  if (p.models?.length) {
    rows.push({
      id: "models",
      label: "Pricing model",
      text: p.models.map((m) => PLAN_MODEL_LABEL[m]).join(", "),
      source,
    });
  }
  if (p.trialDays) {
    rows.push({ id: "trial", label: "Free trial", text: `${p.trialDays} days`, source });
  }
  return rows.map((r) => (r.note ? r : { ...r, note: undefined }));
}

/** Attribute ids this listing is compared on, primary category first. */
function orderedAttributeIds(app: Pick<App, "category" | "secondaryCategories">) {
  const allowed = allowedAttributeIds([app.category, ...(app.secondaryCategories ?? [])]);
  const ids: SpecAttributeId[] = [];
  for (const c of [app.category, ...(app.secondaryCategories ?? [])]) {
    for (const id of categoryAttributeIds(c)) if (!ids.includes(id)) ids.push(id);
  }
  return ids.filter((id) => allowed.has(id));
}

/** Filled spec facts, grouped (Features · Security & compliance), in registry order. */
export function specGroups(
  app: Pick<App, "category" | "secondaryCategories" | "specs" | "sources">,
): FactGroup[] {
  const row = (id: SpecAttributeId): FactRow | null => {
    const fact = app.specs?.[id];
    if (!fact) return null;
    const a = SPEC_ATTRIBUTES[id];
    return {
      id,
      label: a.label,
      help: a.help,
      text: formatSpecValue(a, fact.v),
      note: fact.note,
      source: factSource(app, fact.src),
    };
  };
  const ids = orderedAttributeIds(app);
  const pick = (groups: ReadonlyArray<string>) =>
    ids
      .filter((id) => groups.includes(SPEC_ATTRIBUTES[id].group))
      .map(row)
      .filter((r): r is FactRow => r !== null);
  return [
    { id: "features" as const, title: "Features", rows: pick(["core", "category"]) },
    { id: "business" as const, title: "Security & compliance", rows: pick(["business"]) },
  ].filter((g) => g.rows.length > 0);
}

/** How many of the listing's compared attributes are still unverified. */
export function unverifiedSpecCount(
  app: Pick<App, "category" | "secondaryCategories" | "specs">,
): number {
  return orderedAttributeIds(app).filter((id) => !app.specs?.[id]).length;
}

/** The newest `asOf` among the sources the listing's spec facts cite. */
export function specsAsOf(app: Pick<App, "plans" | "specs" | "sources">): string | null {
  const cited = new Set<string>([
    ...(app.plans?.src ? [app.plans.src] : []),
    ...Object.values(app.specs ?? {}).map((f) => f.src),
  ]);
  const dates = (app.sources ?? []).filter((s) => cited.has(s.id)).map((s) => s.asOf);
  return dates.sort().at(-1) ?? null;
}

/** "Is Cursor free?" — a direct, dated answer from sourced plans only. */
export function isItFreeAnswer(app: Pick<App, "name" | "plans" | "sources">): string | null {
  const p = app.plans;
  if (!p?.freeTier) return null;
  const asOf = sourceById(app, p.src)?.asOf;
  const lead = asOf ? `As of ${monthYear(asOf)}, ${app.name}` : app.name;
  const price = formatStartingPrice(p);
  const plan = planSuffix(p.startingPrice?.note);
  const paid = price
    ? ` Paid plans start at ${price}${plan}.`
    : p.enterpriseOnly
      ? " Paid plans are sold through sales with custom pricing."
      : "";
  if (p.freeTier.available) {
    const note = p.freeTier.note ? ` — ${p.freeTier.note.replace(/\.$/, "")}` : "";
    return `Yes. ${lead} has a free plan${note}.${paid}`;
  }
  const trial = p.trialDays ? ` There's a ${p.trialDays}-day free trial.` : "";
  return `No. ${lead} has no permanent free plan.${paid}${trial}`;
}

export { pricingSentence };

const UNIT_TEXT = {
  "user-month": "per user per month",
  month: "per month",
  "user-year": "per user per year",
  year: "per year",
  "one-time": "one-time",
} as const;

/** schema.org Offer(s): from sourced `plans` when present (real price +
 *  currency), else the coarse tier's honest $0 entry point for free/freemium.
 *  Never a fabricated price. */
export function offersJsonLd(
  app: Pick<App, "pricing" | "plans">,
): Record<string, unknown> | Array<Record<string, unknown>> | undefined {
  const p = app.plans;
  if (!p) {
    if (app.pricing === "free") return { "@type": "Offer", price: "0", priceCurrency: "USD" };
    if (app.pricing === "freemium")
      return {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
        description: "Free tier; paid plans available",
      };
    return undefined;
  }
  const offers: Array<Record<string, unknown>> = [];
  if (p.freeTier?.available) {
    offers.push({
      "@type": "Offer",
      name: "Free plan",
      price: "0",
      priceCurrency: p.startingPrice?.currency ?? "USD",
      ...(p.freeTier.note ? { description: p.freeTier.note } : {}),
    });
  }
  const sp = p.startingPrice;
  if (sp) {
    offers.push({
      "@type": "Offer",
      name: sp.note ?? "Paid plan",
      price: String(sp.amount),
      priceCurrency: sp.currency,
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: sp.amount,
        priceCurrency: sp.currency,
        unitText: UNIT_TEXT[sp.per],
      },
    });
  }
  if (offers.length === 0) return undefined;
  return offers.length === 1 ? offers[0] : offers;
}
