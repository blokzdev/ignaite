// The /compare engine — a pure, server-side model of a 2–4 app comparison.
// Rows come from fields EVERY listing already has (pricing tier, license,
// hosting, platforms, models, capabilities) plus the sourced spec data
// (`plans` + `specs`) where it exists, so the tool works today and gets richer
// as /fill-specs covers more categories. Pages render these rows; they never
// re-derive comparison logic.
import type { App } from "@/types/app";
import { getApp } from "@/lib/apps";
import { DEPLOYMENT_LABEL, MODEL_KIND_LABEL, PLATFORM_LABEL } from "@/lib/tools/app-labels";
import { CATEGORY_LABEL } from "@/lib/tools/category-labels";
import { LICENSE_LABEL, licenseSignal } from "@/lib/tools/license";
import {
  CATEGORY_SPECS,
  SPEC_ATTRIBUTES,
  allowedAttributeIds,
  categoryAttributeIds,
  type SpecAttribute,
  type SpecAttributeId,
} from "@/lib/specs/registry";
import {
  comparableMonthlyUsd,
  formatSpecValue,
  formatStartingPrice,
  isStale,
  sourceById,
} from "@/lib/specs/derive";

export const COMPARE_MAX = 4;

/** Sentence-case pricing model for table cells (PRICING_LABEL is an all-caps chip). */
const PRICING_MODEL: Record<App["pricing"], string> = {
  free: "Free",
  freemium: "Freemium",
  paid: "Paid",
  "byo-key": "Bring your own key",
};
export const COMPARE_MIN = 2;

/** `?apps=a,b,c` (or repeated params) → existing, de-duplicated slugs, max 4. */
export function parseCompareSlugs(param: string | string[] | undefined): string[] {
  const raw = (Array.isArray(param) ? param.join(",") : (param ?? "")).split(",");
  const seen = new Set<string>();
  for (const s of raw.map((x) => x.trim().toLowerCase()).filter(Boolean)) {
    if (seen.size >= COMPARE_MAX) break;
    if (getApp(s)) seen.add(s);
  }
  return [...seen];
}

export function compareHref(slugs: ReadonlyArray<string>): string {
  return slugs.length ? `/compare?apps=${slugs.join(",")}` : "/compare";
}

export interface CompareCell {
  /** Display text. */
  text: string;
  /** Marked as the best value in its row (objective `better` direction only). */
  best?: boolean;
  /** The attribute doesn't apply to this app's categories. */
  na?: boolean;
  /** No sourced value yet (not the same as "the app lacks it"). */
  missing?: boolean;
  source?: { url: string; asOf: string; stale: boolean };
  note?: string;
}

export interface CompareRow {
  id: string;
  label: string;
  help?: string;
  cells: CompareCell[];
  /** True when the apps' values differ (rows are emphasized). */
  differs: boolean;
}

export interface CompareGroup {
  id: string;
  title: string;
  rows: CompareRow[];
}

const today = () => new Date().toISOString().slice(0, 10);

function sourced(app: App, srcId: string | undefined): CompareCell["source"] {
  if (!srcId) return undefined;
  const s = sourceById(app, srcId);
  return s ? { url: s.url, asOf: s.asOf, stale: isStale(s.asOf, today()) } : undefined;
}

const differs = (cells: CompareCell[]) =>
  new Set(cells.filter((c) => !c.na && !c.missing).map((c) => c.text)).size > 1 ||
  (cells.some((c) => c.missing || c.na) && cells.some((c) => !c.missing && !c.na));

/** Mark the best cell(s) by a numeric score — only when ≥2 apps have a value and
 *  the values actually differ. Ties all get the mark. */
function markBest(cells: CompareCell[], scores: Array<number | null>, higherIsBetter: boolean) {
  const valid = scores.filter((s): s is number => s !== null);
  if (valid.length < 2 || new Set(valid).size < 2) return;
  const target = higherIsBetter ? Math.max(...valid) : Math.min(...valid);
  scores.forEach((s, i) => {
    if (s === target) cells[i].best = true;
  });
}

function attributeScore(attribute: SpecAttribute, v: unknown): number | null {
  switch (attribute.better) {
    case "higher":
    case "lower":
      return typeof v === "number" ? v : null;
    case "true":
      return typeof v === "boolean" ? Number(v) : null;
    case "order": {
      const idx = attribute.options?.findIndex((o) => o.value === v) ?? -1;
      // options are listed best-first → a lower index is better; negate so higher wins.
      return idx >= 0 ? -idx : null;
    }
    default:
      return null;
  }
}

function overviewGroup(apps: ReadonlyArray<App>): CompareGroup {
  const row = (id: string, label: string, cells: CompareCell[]): CompareRow => ({
    id,
    label,
    cells,
    differs: differs(cells),
  });
  const text = (t: string | undefined): CompareCell =>
    t ? { text: t } : { text: "—", missing: true };

  const price = apps.map<CompareCell>((a) => {
    const p = formatStartingPrice(a.plans);
    if (p) {
      return {
        text: p,
        note: a.plans?.startingPrice?.note,
        source: sourced(a, a.plans?.src),
      };
    }
    if (a.plans?.enterpriseOnly) return { text: "Contact sales", source: sourced(a, a.plans.src) };
    if (a.pricing === "free") return { text: "Free" };
    return { text: "Not verified yet", missing: true };
  });
  markBest(
    price,
    apps.map((a) => comparableMonthlyUsd(a.plans)),
    false,
  );

  const freePlan = apps.map<CompareCell>((a) => {
    const f = a.plans?.freeTier;
    if (f)
      return { text: f.available ? "Yes" : "No", note: f.note, source: sourced(a, a.plans?.src) };
    // Sourced pricing exists but research couldn't confirm a free plan (often
    // because the coarse tier has drifted) — don't fall back to the tier's guess.
    if (a.plans) return { text: "Not verified yet", missing: true };
    if (a.pricing === "free" || a.pricing === "freemium") return { text: "Yes" };
    if (a.pricing === "byo-key") return { text: "Free (bring your own key)" };
    return { text: "Not verified yet", missing: true };
  });

  const rows = [
    row(
      "category",
      "Category",
      apps.map((a) => ({ text: CATEGORY_LABEL[a.category] })),
    ),
    row(
      "pricing",
      "Pricing model",
      apps.map((a) => ({ text: PRICING_MODEL[a.pricing] })),
    ),
    row("price", "Starting price", price),
    row("free-plan", "Free plan", freePlan),
    row(
      "license",
      "License",
      apps.map((a) => ({ text: LICENSE_LABEL[licenseSignal(a)] })),
    ),
    row(
      "deployment",
      "Hosting",
      apps.map((a) => text(a.deployment ? DEPLOYMENT_LABEL[a.deployment] : undefined)),
    ),
    row(
      "platforms",
      "Platforms",
      apps.map((a) => ({ text: a.platforms.map((p) => PLATFORM_LABEL[p]).join(", ") })),
    ),
    row(
      "models",
      "Model support",
      apps.map((a) =>
        text(
          a.modelSupport
            ? [MODEL_KIND_LABEL[a.modelSupport.kind], a.modelSupport.models?.slice(0, 4).join(", ")]
                .filter(Boolean)
                .join(" · ")
            : undefined,
        ),
      ),
    ),
    row(
      "vendor",
      "Vendor",
      apps.map((a) => text(a.vendor)),
    ),
  ];
  return { id: "overview", title: "Overview", rows };
}

/** Spec rows: every registry attribute compared by ANY of the apps' categories
 *  that at least one app has filled. Cells for apps whose categories don't
 *  compare that attribute read "n/a"; unfilled ones "Not verified yet". */
function specGroups(apps: ReadonlyArray<App>): CompareGroup[] {
  const ids: SpecAttributeId[] = [];
  const seen = new Set<SpecAttributeId>();
  for (const a of apps) {
    for (const c of [a.category, ...(a.secondaryCategories ?? [])]) {
      for (const id of categoryAttributeIds(c)) {
        if (!seen.has(id)) {
          seen.add(id);
          ids.push(id);
        }
      }
    }
  }
  const filled = ids.filter((id) => apps.some((a) => a.specs?.[id]));
  if (filled.length === 0) return [];

  const allowed = apps.map((a) =>
    allowedAttributeIds([a.category, ...(a.secondaryCategories ?? [])]),
  );
  const build = (id: SpecAttributeId): CompareRow => {
    const attribute = SPEC_ATTRIBUTES[id];
    const cells = apps.map<CompareCell>((a, i) => {
      if (!allowed[i].has(id)) return { text: "n/a", na: true };
      const fact = a.specs?.[id];
      // No license fact on a closed-source listing → it's proprietary, not unknown.
      if (!fact && id === "license" && a.openSource === false) return { text: "Proprietary" };
      if (!fact) return { text: "Not verified yet", missing: true };
      return {
        text: formatSpecValue(attribute, fact.v),
        note: fact.note,
        source: sourced(a, fact.src),
      };
    });
    if (attribute.better) {
      const scores = apps.map((a, i) =>
        allowed[i].has(id) && a.specs?.[id] ? attributeScore(attribute, a.specs[id].v) : null,
      );
      markBest(cells, scores, attribute.better !== "lower");
    }
    return { id, label: attribute.label, help: attribute.help, cells, differs: differs(cells) };
  };

  const byGroup = (g: SpecAttribute["group"]) =>
    filled.filter((id) => SPEC_ATTRIBUTES[id].group === g).map(build);
  return [
    { id: "features", title: "Features", rows: [...byGroup("core"), ...byGroup("category")] },
    { id: "business", title: "Security & compliance", rows: byGroup("business") },
  ].filter((g) => g.rows.length > 0);
}

export function buildCompareGroups(apps: ReadonlyArray<App>): CompareGroup[] {
  return [overviewGroup(apps), ...specGroups(apps)];
}

/** "Cursor, Zed and Windsurf" */
export function joinNames(names: ReadonlyArray<string>): string {
  if (names.length <= 2) return names.join(" and ");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

/** Whether a category's spec set is modelled yet (for "specs coming" hints). */
export function hasModelledSpecs(app: App): boolean {
  return [app.category, ...(app.secondaryCategories ?? [])].some((c) => !CATEGORY_SPECS[c].pending);
}
