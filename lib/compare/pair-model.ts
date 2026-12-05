// The "At a glance" model for a curated head-to-head page — self-contained,
// dated sentences built ONLY from sourced facts both listings carry, so an AI
// answer can quote any one of them verbatim. A difference line is emitted only
// when BOTH sides have the fact (unset ≠ a difference); nothing is inferred.
// Pure: the page renders these, it never re-derives them.
import type { App } from "@/types/app";
import {
  comparableMonthlyUsd,
  formatStartingPrice,
  formatSpecValue,
  pricingSentence,
  sharedFactCount,
  sourceById,
} from "@/lib/specs/derive";
import { SPEC_ATTRIBUTES } from "@/lib/specs/registry";
import { LICENSE_LABEL, licenseSignal } from "@/lib/tools/license";

export interface PairLine {
  id: "price" | "free-plan" | "license" | "api" | "sso" | "soc2";
  label: string;
  text: string;
}

export interface PairSummary {
  /** One dated pricing sentence per app (apps without sourced plans are skipped). */
  pricing: string[];
  lines: PairLine[];
  /** Facts both apps carry — "compared on N sourced facts". */
  sharedFacts: number;
  /** Newest pricing-source date across the two apps. */
  pricesAsOf: string | null;
}

const pricedAt = (a: App) => (a.plans ? sourceById(a, a.plans.src)?.asOf : undefined);

function priceLine(a: App, b: App): PairLine | null {
  const pa = comparableMonthlyUsd(a.plans);
  const pb = comparableMonthlyUsd(b.plans);
  const label = "Starting price";
  if (pa !== null && pb !== null) {
    const fa = formatStartingPrice(a.plans)!;
    const fb = formatStartingPrice(b.plans)!;
    if (pa === pb)
      return { id: "price", label, text: `Both start at the same list price (${fa}).` };
    const [lo, hi, flo, fhi] = pa < pb ? [a, b, fa, fb] : [b, a, fb, fa];
    return {
      id: "price",
      label,
      text: `${lo.name} has the lower starting price: ${flo}, against ${fhi} for ${hi.name}.`,
    };
  }
  const sales = (x: App) => x.plans?.enterpriseOnly === true;
  if (sales(a) !== sales(b) && (pa !== null || pb !== null)) {
    const [s, p] = sales(a) ? [a, b] : [b, a];
    return {
      id: "price",
      label,
      text: `${p.name} publishes self-serve pricing (from ${formatStartingPrice(p.plans)}); ${s.name} is sold through sales.`,
    };
  }
  return null;
}

function freeLine(a: App, b: App): PairLine | null {
  const fa = a.plans?.freeTier?.available;
  const fb = b.plans?.freeTier?.available;
  if (fa === undefined || fb === undefined) return null;
  const label = "Free plan";
  if (fa && fb) return { id: "free-plan", label, text: "Both have a permanent free plan." };
  if (!fa && !fb) return { id: "free-plan", label, text: "Neither has a permanent free plan." };
  const [yes, no] = fa ? [a, b] : [b, a];
  const trial = no.plans?.trialDays ? ` (${no.name} offers a ${no.plans.trialDays}-day trial)` : "";
  return {
    id: "free-plan",
    label,
    text: `Only ${yes.name} has a permanent free plan${trial}.`,
  };
}

function licenseLine(a: App, b: App): PairLine | null {
  const la = licenseSignal(a);
  const lb = licenseSignal(b);
  if (la === "prop" && lb === "prop") return null;
  const label = "License";
  if (la === lb)
    return { id: "license", label, text: `Both are ${LICENSE_LABEL[la].toLowerCase()}.` };
  return {
    id: "license",
    label,
    text: `${a.name} is ${LICENSE_LABEL[la].toLowerCase()}; ${b.name} is ${LICENSE_LABEL[lb].toLowerCase()}.`,
  };
}

function apiLine(a: App, b: App): PairLine | null {
  const va = a.specs?.api?.v;
  const vb = b.specs?.api?.v;
  if (typeof va !== "boolean" || typeof vb !== "boolean") return null;
  const label = "Public API";
  if (va && vb) return { id: "api", label, text: "Both document a public API." };
  if (!va && !vb) return null;
  const [yes, no] = va ? [a, b] : [b, a];
  return {
    id: "api",
    label,
    text: `${yes.name} documents a public API; ${no.name}'s pages say it has none.`,
  };
}

/** SSO / SOC 2 — shown only when both apps publish the fact; values verbatim. */
function enumLine(a: App, b: App, id: "sso" | "soc2"): PairLine | null {
  const fa = a.specs?.[id];
  const fb = b.specs?.[id];
  if (!fa || !fb) return null;
  const attr = SPEC_ATTRIBUTES[id];
  const ta = formatSpecValue(attr, fa.v);
  const tb = formatSpecValue(attr, fb.v);
  const text =
    ta === tb
      ? `${attr.label}: ${ta} for both.`
      : `${attr.label}: ${ta} for ${a.name}, ${tb} for ${b.name}.`;
  return { id, label: attr.label, text };
}

export function buildPairSummary(a: App, b: App): PairSummary {
  const pricing = [a, b].map((x) => pricingSentence(x)).filter((s): s is string => !!s);
  const lines = [
    priceLine(a, b),
    freeLine(a, b),
    licenseLine(a, b),
    apiLine(a, b),
    enumLine(a, b, "sso"),
    enumLine(a, b, "soc2"),
  ].filter((l): l is PairLine => l !== null);
  const dates = [pricedAt(a), pricedAt(b)].filter((d): d is string => !!d).sort();
  return { pricing, lines, sharedFacts: sharedFactCount(a, b), pricesAsOf: dates.at(-1) ?? null };
}
