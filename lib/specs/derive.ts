// Pure derivations over a listing's spec data — price bands, display strings,
// coverage and freshness. No I/O, no Next/React imports: used by velite's
// complete() advisories (relative imports only) and by server components.
import type { App, AppPlans, SpecFact } from "../apps-schema";
import type { AppCategory } from "../../types/app";
import {
  CATEGORY_SPECS,
  SPEC_ATTRIBUTES,
  categoryAttributeIds,
  type SpecAttribute,
  type SpecAttributeId,
} from "./registry";

/** A fact older than this many days is flagged "may be outdated" in the UI and
 *  prioritised by /audit-directory. */
export const STALE_AFTER_DAYS = 180;

// ── Pricing ─────────────────────────────────────────────────────────────────

export type PriceBand = "free" | "under-20" | "20-50" | "50-plus" | "enterprise" | "usage";

export const PRICE_BAND_LABEL: Record<PriceBand, string> = {
  free: "Free",
  "under-20": "Under $20/mo",
  "20-50": "$20–50/mo",
  "50-plus": "$50+/mo",
  enterprise: "Enterprise / quote",
  usage: "Usage-based",
};

/** The starting price as a COMPARABLE monthly USD figure, or null when it
 *  isn't comparable (non-USD — we never FX-convert; one-time; no price).
 *  Annual-unit prices are divided by 12 (a monthly equivalent). */
export function comparableMonthlyUsd(plans: AppPlans | undefined): number | null {
  const sp = plans?.startingPrice;
  if (!sp || sp.currency !== "USD") return null;
  switch (sp.per) {
    case "user-month":
    case "month":
      return sp.amount;
    case "user-year":
    case "year":
      return Math.round((sp.amount / 12) * 100) / 100;
    case "one-time":
      return null;
  }
}

/** Coarse price band for filtering/sorting. Null = no sourced pricing yet. */
export function priceBand(app: Pick<App, "plans" | "pricing">): PriceBand | null {
  const plans = app.plans;
  if (!plans) return null;
  if (app.pricing === "free" && !plans.startingPrice) return "free";
  if (plans.enterpriseOnly) return "enterprise";
  const monthly = comparableMonthlyUsd(plans);
  if (monthly === null) {
    if (plans.models?.length === 1 && plans.models[0] === "usage") return "usage";
    return plans.freeTier?.available ? "free" : null;
  }
  if (monthly < 20) return "under-20";
  if (monthly <= 50) return "20-50";
  return "50-plus";
}

const CURRENCY_SYMBOL: Partial<Record<string, string>> = {
  USD: "$",
  EUR: "€",
  GBP: "£",
  INR: "₹",
  JPY: "¥",
  CNY: "¥",
  KRW: "₩",
};

const UNIT_SUFFIX = {
  "user-month": "/user/mo",
  month: "/mo",
  "user-year": "/user/yr",
  year: "/yr",
  "one-time": " one-time",
} as const;

/** "$20/user/mo", "€9/mo", "CHF 15/mo". */
export function formatStartingPrice(plans: AppPlans | undefined): string | null {
  const sp = plans?.startingPrice;
  if (!sp) return null;
  const amount = Number.isInteger(sp.amount) ? String(sp.amount) : sp.amount.toFixed(2);
  const symbol = CURRENCY_SYMBOL[sp.currency];
  const money = symbol ? `${symbol}${amount}` : `${sp.currency} ${amount}`;
  return `${money}${UNIT_SUFFIX[sp.per]}`;
}

/** One short, human summary of the pricing: "Free plan · from $20/user/mo". */
export function pricingSummary(plans: AppPlans | undefined): string | null {
  if (!plans) return null;
  const parts: string[] = [];
  if (plans.freeTier?.available) parts.push("Free plan");
  const price = formatStartingPrice(plans);
  if (price) parts.push(`from ${price}`);
  else if (plans.enterpriseOnly) parts.push("Contact sales");
  if (plans.trialDays) parts.push(`${plans.trialDays}-day trial`);
  return parts.length ? parts.join(" · ") : null;
}

/** "Dec 2026" from an ISO date. */
export function monthYear(iso: string): string {
  const [y, m] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** The self-contained, dated sentence AI answers can quote verbatim:
 *  "As of Dec 2026, Cursor offers a free plan; paid plans start at $20/user/mo (Pro)." */
/** " (Pro)" — or " — Claude Pro ($17/mo billed annually)" when the plan note
 *  already carries parentheses, so sentences never nest them. */
export function planSuffix(note: string | undefined): string {
  if (!note) return "";
  return note.includes("(") ? ` — ${note}` : ` (${note})`;
}

export function pricingSentence(app: Pick<App, "name" | "plans" | "sources">): string | null {
  const plans = app.plans;
  if (!plans) return null;
  const asOf = sourceById(app, plans.src)?.asOf;
  const lead = asOf ? `As of ${monthYear(asOf)}, ${app.name}` : app.name;
  const free = plans.freeTier?.available;
  const price = formatStartingPrice(plans);
  const plan = planSuffix(plans.startingPrice?.note);
  if (price) {
    return free
      ? `${lead} offers a free plan; paid plans start at ${price}${plan}.`
      : `${lead}'s paid plans start at ${price}${plan}.`;
  }
  if (plans.enterpriseOnly) {
    return free
      ? `${lead} offers a free plan; paid plans are sold through sales (custom pricing).`
      : `${lead} is sold through sales with custom pricing.`;
  }
  if (free) return `${lead} is free to use.`;
  return null;
}

// ── Facts ───────────────────────────────────────────────────────────────────

export function sourceById(app: Pick<App, "sources">, id: string) {
  return app.sources?.find((s) => s.id === id);
}

/** Display string for one fact's value: "Yes"/"No", "400K tokens", enum label, list labels. */
/** 8 → "8 s" · 120 → "2 min" · 5400 → "1 h 30 min". */
export function formatDuration(seconds: number): string {
  if (seconds < 60) return `${seconds} s`;
  const h = Math.floor(seconds / 3600);
  const m = Math.round((seconds % 3600) / 60);
  if (h === 0) return `${m} min`;
  return m ? `${h} h ${m} min` : `${h} h`;
}

export function formatSpecValue(attribute: SpecAttribute, v: SpecFact["v"]): string {
  switch (attribute.type) {
    case "bool":
      return v ? "Yes" : "No";
    case "number": {
      const n = Number(v);
      if (attribute.unit === "seconds") return formatDuration(n);
      const compact =
        n >= 1_000_000
          ? `${+(n / 1_000_000).toFixed(1)}M`
          : n >= 10_000
            ? `${+(n / 1_000).toFixed(0)}K`
            : n.toLocaleString("en-US");
      return attribute.unit ? `${compact} ${attribute.unit}` : compact;
    }
    case "enum":
      return attribute.options?.find((o) => o.value === v)?.label ?? String(v);
    case "list": {
      const values = Array.isArray(v) ? v : [String(v)];
      return values
        .map((x) => attribute.options?.find((o) => o.value === x)?.label ?? x)
        .join(", ");
    }
  }
}

/** Days between an ISO date and `today` (ISO), floor. */
export function ageInDays(iso: string, today: string): number {
  return Math.floor((Date.parse(today) - Date.parse(iso)) / 86_400_000);
}

export function isStale(iso: string, today: string): boolean {
  return ageInDays(iso, today) > STALE_AFTER_DAYS;
}

/** Newest `asOf` across a listing's sources — its spec-data freshness date. */
export function newestSourceDate(app: Pick<App, "sources">): string | null {
  const dates = (app.sources ?? []).map((s) => s.asOf).sort();
  return dates.at(-1) ?? null;
}

/** Oldest `asOf` across a listing's sources — what /audit-directory re-checks first. */
export function oldestSourceDate(app: Pick<App, "sources">): string | null {
  const dates = (app.sources ?? []).map((s) => s.asOf).sort();
  return dates[0] ?? null;
}

// ── Coverage ────────────────────────────────────────────────────────────────

/** Share (0–1) of a category's comparable facts this listing has filled.
 *  Counts `plans` as one fact alongside the category's attributes. */
export function specCoverage(app: Pick<App, "plans" | "specs">, category: AppCategory): number {
  const ids = categoryAttributeIds(category);
  const total = ids.length + 1;
  let filled = app.plans ? 1 : 0;
  for (const id of ids) if (app.specs?.[id]) filled += 1;
  return filled / total;
}

/** Like specCoverage, but over the FEATURE attributes only (core + category,
 *  not the business/compliance group) — the head-to-head page gate, so a
 *  consumer app isn't penalised for compliance facts it will never publish. */
export function featureCoverage(app: Pick<App, "plans" | "specs">, category: AppCategory): number {
  const ids = categoryAttributeIds(category).filter(
    (id) => SPEC_ATTRIBUTES[id].group !== "business",
  );
  let filled = app.plans ? 1 : 0;
  for (const id of ids) if (app.specs?.[id]) filled += 1;
  return filled / (ids.length + 1);
}

/** Facts BOTH listings carry (plans counts as one) — what a head-to-head can
 *  actually compare side by side. */
export function sharedFactCount(
  a: Pick<App, "plans" | "specs">,
  b: Pick<App, "plans" | "specs">,
): number {
  let n = a.plans && b.plans ? 1 : 0;
  for (const id of Object.keys(a.specs ?? {})) if (b.specs?.[id]) n += 1;
  return n;
}

/** How many facts this listing has filled (plans counts as one). */
export function filledFactCount(app: Pick<App, "plans" | "specs">): number {
  return (app.plans ? 1 : 0) + Object.keys(app.specs ?? {}).length;
}

/** Look up a fact by registry id with its attribute definition. */
export function specFact(
  app: Pick<App, "specs">,
  id: SpecAttributeId,
): { attribute: SpecAttribute; fact: SpecFact } | null {
  const fact = app.specs?.[id];
  return fact ? { attribute: SPEC_ATTRIBUTES[id], fact } : null;
}

/** Whether the category's attribute set is still a placeholder (pre-PR-D). */
export function isCategorySpecPending(category: AppCategory): boolean {
  return CATEGORY_SPECS[category].pending === true;
}
