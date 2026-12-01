// SPEC REGISTRY — the controlled vocabulary for a listing's standardized,
// comparable facts (`specs` in data/apps/*.json) and the per-category
// comparison model built on them (category tables, the /compare tool, the
// curated "X vs Y" pages).
//
// Two layers:
//   1. SPEC_ATTRIBUTES — the global catalog. Every attribute id is PERMANENT:
//      once shipped, never rename or repurpose it (data in 1k+ files points at
//      it). Retire one by setting `deprecated: true` (velite warns, the UI hides
//      it); a true rename needs a scripted migration of every data file.
//   2. CATEGORY_SPECS — which attributes each category compares, typed
//      `Record<AppCategory, …>` so a new category is a compile error until it
//      is modelled here (same lockstep pattern as CATEGORY_LABEL).
//
// Attribute groups:
//   core     — every category (only `api`; pricing lives in the separate `plans`).
//   business — SSO / SOC 2 / HIPAA / GDPR DPA; only where the category sets
//              `business: true` (B2B buyers check these; consumer categories
//              would just render a column of "Not published").
//   category — opted into per category via `attributes`.
//
// Data rules (enforced by velite's complete() + the authoring routines):
//   - Every fact cites a source (`src` → the listing's `sources[].id`) with an
//     ISO `asOf`. Omit > fabricate: an absent fact renders "Not published".
//   - Record a negative (false / "none") ONLY when a source states it; absence
//     of evidence is an omitted fact, never `false`.
//
// Imported by velite.config.ts (relative imports only — Velite bundles this
// outside the Next alias resolver) and by server components. Pure data, no deps.
import type { AppCategory } from "../../types/app";

export type SpecType = "bool" | "enum" | "number" | "list";

export type SpecGroup = "core" | "business" | "category";

/** Which way is "better" when comparing values:
 *  - "higher" / "lower" for numbers;
 *  - "order" for enums — `options` are listed best-first;
 *  - "true" for booleans (having the feature is better). */
export type SpecBetter = "higher" | "lower" | "order" | "true";

export interface SpecOption {
  readonly value: string;
  readonly label: string;
}

export interface SpecAttribute {
  readonly id: string;
  /** Column / row label (short — it heads a table column). */
  readonly label: string;
  readonly type: SpecType;
  readonly group: SpecGroup;
  /** One sentence: what exactly the fact means (shown as help text, and the
   *  research agents' definition — keep it unambiguous). */
  readonly help: string;
  /** Numbers: the display unit ("tokens", "ms", "languages"). */
  readonly unit?: string;
  /** Enums (required) and controlled lists (optional; free-text list if absent). */
  readonly options?: ReadonlyArray<SpecOption>;
  readonly better?: SpecBetter;
  /** Retired — still validates, warns at build, hidden from UI. */
  readonly deprecated?: boolean;
}

const attr = <const T extends SpecAttribute>(a: T): T => a;

const SPEC_ATTRIBUTE_DEFS = {
  // ── core ──────────────────────────────────────────────────────────────────
  api: attr({
    id: "api",
    label: "Public API",
    type: "bool",
    group: "core",
    better: "true",
    help: "A documented, publicly available API (REST/SDK) for programmatic use of the product.",
  }),

  // ── business ──────────────────────────────────────────────────────────────
  sso: attr({
    id: "sso",
    label: "SSO",
    type: "enum",
    group: "business",
    better: "order",
    options: [
      { value: "all-plans", label: "All plans" },
      { value: "paid-plans", label: "Paid plans" },
      { value: "enterprise", label: "Enterprise plan" },
    ],
    help: "Lowest plan that includes SAML/OIDC single sign-on.",
  }),
  soc2: attr({
    id: "soc2",
    label: "SOC 2",
    type: "enum",
    group: "business",
    better: "order",
    options: [
      { value: "type-2", label: "Type II" },
      { value: "type-1", label: "Type I" },
    ],
    help: "Highest SOC 2 attestation the vendor publicly states (trust centre / security page).",
  }),
  hipaa: attr({
    id: "hipaa",
    label: "HIPAA (BAA)",
    type: "bool",
    group: "business",
    better: "true",
    help: "Vendor publicly offers a HIPAA Business Associate Agreement on at least one plan.",
  }),
  "gdpr-dpa": attr({
    id: "gdpr-dpa",
    label: "GDPR DPA",
    type: "bool",
    group: "business",
    better: "true",
    help: "Vendor publishes or offers a GDPR Data Processing Agreement.",
  }),

  // ── shared category attributes ────────────────────────────────────────────
  "trains-on-data": attr({
    id: "trains-on-data",
    label: "Trains on your data",
    type: "enum",
    group: "category",
    better: "order",
    options: [
      { value: "no", label: "No" },
      { value: "paid-no", label: "Not on paid/business plans" },
      { value: "opt-out", label: "By default (opt-out)" },
      { value: "yes", label: "Yes" },
    ],
    help: "Whether user content is used to train the vendor's models — ONLY from a documented privacy/data-usage policy page.",
  }),
  models: attr({
    id: "models",
    label: "Models",
    type: "list",
    group: "category",
    help: "Model families the user can choose in-product (e.g. GPT-5, Claude, Gemini) — not every SKU.",
  }),

  // ── assistant ─────────────────────────────────────────────────────────────
  "context-window": attr({
    id: "context-window",
    label: "Context window",
    type: "number",
    group: "category",
    unit: "tokens",
    better: "higher",
    help: "Largest context window available in-product on any self-serve plan, in tokens.",
  }),
  "web-search": attr({
    id: "web-search",
    label: "Web search",
    type: "bool",
    group: "category",
    better: "true",
    help: "Can search the live web and cite results in answers.",
  }),
  "file-upload": attr({
    id: "file-upload",
    label: "File & image input",
    type: "bool",
    group: "category",
    better: "true",
    help: "Accepts uploaded documents and images as input.",
  }),
  "image-generation": attr({
    id: "image-generation",
    label: "Image generation",
    type: "bool",
    group: "category",
    better: "true",
    help: "Generates images natively inside the product.",
  }),
  "voice-mode": attr({
    id: "voice-mode",
    label: "Voice mode",
    type: "bool",
    group: "category",
    better: "true",
    help: "Spoken, two-way voice conversation in the product.",
  }),
  memory: attr({
    id: "memory",
    label: "Memory",
    type: "bool",
    group: "category",
    better: "true",
    help: "Remembers user facts/preferences across separate conversations.",
  }),
  "custom-agents": attr({
    id: "custom-agents",
    label: "Custom assistants",
    type: "bool",
    group: "category",
    better: "true",
    help: "Users can build and save custom assistants/agents with their own instructions or knowledge.",
  }),

  // ── ide ───────────────────────────────────────────────────────────────────
  "form-factor": attr({
    id: "form-factor",
    label: "Form factor",
    type: "list",
    group: "category",
    options: [
      { value: "editor", label: "Standalone editor" },
      { value: "vscode-extension", label: "VS Code extension" },
      { value: "jetbrains-plugin", label: "JetBrains plugin" },
      { value: "terminal", label: "Terminal / CLI" },
      { value: "web", label: "Browser" },
    ],
    help: "Every way the product is offered to developers.",
  }),
  "agent-mode": attr({
    id: "agent-mode",
    label: "Agent mode",
    type: "bool",
    group: "category",
    better: "true",
    help: "Can autonomously plan and make multi-file edits and run commands, beyond inline completion/chat.",
  }),
  byok: attr({
    id: "byok",
    label: "Bring your own key",
    type: "bool",
    group: "category",
    better: "true",
    help: "Can use your own model-provider API key instead of (or alongside) the vendor's metered models.",
  }),
  "local-models": attr({
    id: "local-models",
    label: "Local models",
    type: "bool",
    group: "category",
    better: "true",
    help: "Supports locally-run models (e.g. via Ollama/LM Studio) with no cloud inference.",
  }),
  "codebase-indexing": attr({
    id: "codebase-indexing",
    label: "Codebase indexing",
    type: "bool",
    group: "category",
    better: "true",
    help: "Indexes the whole repository for retrieval/context, not just open files.",
  }),
  "privacy-mode": attr({
    id: "privacy-mode",
    label: "Privacy mode",
    type: "bool",
    group: "category",
    better: "true",
    help: "A documented zero-retention / no-storage mode for code sent to models.",
  }),

  // ── voice ─────────────────────────────────────────────────────────────────
  languages: attr({
    id: "languages",
    label: "Languages",
    type: "number",
    group: "category",
    unit: "languages",
    better: "higher",
    help: "Number of languages supported for speech output, as the vendor states it.",
  }),
  "voice-cloning": attr({
    id: "voice-cloning",
    label: "Voice cloning",
    type: "enum",
    group: "category",
    better: "order",
    options: [
      { value: "professional", label: "Professional (trained)" },
      { value: "instant", label: "Instant (short sample)" },
      { value: "none", label: "None" },
    ],
    help: "Highest tier of voice cloning offered on any self-serve plan.",
  }),
  "realtime-api": attr({
    id: "realtime-api",
    label: "Real-time streaming",
    type: "bool",
    group: "category",
    better: "true",
    help: "A low-latency streaming API (WebSocket/streaming) for real-time speech.",
  }),
  "latency-ms": attr({
    id: "latency-ms",
    label: "Published latency",
    type: "number",
    group: "category",
    unit: "ms",
    better: "lower",
    help: "Lowest model latency the vendor publishes (time-to-first-audio), in milliseconds.",
  }),
  "voice-library": attr({
    id: "voice-library",
    label: "Voice library",
    type: "number",
    group: "category",
    unit: "voices",
    better: "higher",
    help: "Number of ready-made voices available, as the vendor states it.",
  }),
  "commercial-free": attr({
    id: "commercial-free",
    label: "Commercial use (free plan)",
    type: "bool",
    group: "category",
    better: "true",
    help: "Output from the free plan may be used commercially, per the vendor's terms or pricing page.",
  }),
  "expressive-control": attr({
    id: "expressive-control",
    label: "Emotion / SSML control",
    type: "bool",
    group: "category",
    better: "true",
    help: "Fine control over delivery — SSML, emotion/style tags, or prosody controls.",
  }),
} as const satisfies Record<string, SpecAttribute>;

export type SpecAttributeId = keyof typeof SPEC_ATTRIBUTE_DEFS;

/** The global attribute catalog, widened to `SpecAttribute` for lookups. */
export const SPEC_ATTRIBUTES: Readonly<Record<SpecAttributeId, SpecAttribute>> =
  SPEC_ATTRIBUTE_DEFS;

/** A listing counts as "covered" for a category once this share of the
 *  category's comparable facts (plans + attributes) is filled. Gates the
 *  curated "X vs Y" pages and the alternatives pages. */
export const SPEC_COVERAGE_GATE = 0.7;

/** Minimum facts BOTH sides of a curated pair must have filled (data-uniqueness floor). */
export const PAIR_MIN_FACTS = 8;

export const CORE_ATTRIBUTE_IDS: ReadonlyArray<SpecAttributeId> = ["api"];
export const BUSINESS_ATTRIBUTE_IDS: ReadonlyArray<SpecAttributeId> = [
  "sso",
  "soc2",
  "hipaa",
  "gdpr-dpa",
];

export interface CategorySpecSeo {
  /** Natural plural for titles/H1: "Best {plural} (Dec 2026)…". Phrase it the
   *  way people search, e.g. "AI Code Editors" — not "AI IDE Apps". */
  readonly plural: string;
}

export interface CategorySpec {
  /** Category-group attribute ids this category compares (core is implicit). */
  readonly attributes: ReadonlyArray<SpecAttributeId>;
  /** Adds the business group (SSO / SOC 2 / HIPAA / GDPR DPA). */
  readonly business: boolean;
  /** Preferred table column order (subset of the category's attributes, + "price").
   *  The page still hides any column under the coverage threshold. */
  readonly tableColumns: ReadonlyArray<SpecAttributeId | "price">;
  readonly seo: CategorySpecSeo;
  /** True until the category's attribute set has been researched (PR D). A
   *  pending category still validates core/business facts and still gets SEO
   *  phrasing; it just has no category-specific columns yet. */
  readonly pending?: boolean;
}

const pending = (plural: string, business = false): CategorySpec => ({
  attributes: [],
  business,
  tableColumns: ["price", "api"],
  seo: { plural },
  pending: true,
});

export const CATEGORY_SPECS: Record<AppCategory, CategorySpec> = {
  // ── Build ──
  ide: {
    attributes: [
      "form-factor",
      "agent-mode",
      "models",
      "byok",
      "local-models",
      "codebase-indexing",
      "privacy-mode",
      "trains-on-data",
    ],
    business: true,
    tableColumns: ["price", "form-factor", "agent-mode", "byok", "local-models", "privacy-mode"],
    seo: { plural: "AI Code Editors & IDEs" },
  },
  agent: pending("AI Agents", true),
  orchestration: pending("LLM Orchestration Frameworks", true),
  mcp: pending("MCP Servers & Tools", true),
  eval: pending("LLM Evaluation Tools", true),
  observability: pending("LLM Observability Tools", true),
  inference: pending("AI Inference Platforms", true),
  "fine-tuning": pending("LLM Fine-Tuning Platforms", true),
  infra: pending("AI Infrastructure Platforms", true),
  "vector-db": pending("Vector Databases", true),
  memory: pending("AI Memory Layers", true),
  "data-ops": pending("AI Data Tools", true),
  security: pending("AI Security Tools", true),
  // ── Create ──
  "image-gen": pending("AI Image Generators"),
  video: pending("AI Video Generators"),
  audio: pending("AI Audio Tools"),
  music: pending("AI Music Generators"),
  voice: {
    attributes: [
      "languages",
      "voice-cloning",
      "realtime-api",
      "latency-ms",
      "voice-library",
      "commercial-free",
      "expressive-control",
    ],
    business: true,
    tableColumns: ["price", "voice-cloning", "languages", "realtime-api", "latency-ms", "api"],
    seo: { plural: "AI Voice Generators" },
  },
  vision: pending("AI Computer Vision Tools", true),
  "3d": pending("AI 3D Model Generators"),
  design: pending("AI Design Tools"),
  gaming: pending("AI Gaming Tools"),
  // ── Work ──
  assistant: {
    attributes: [
      "models",
      "context-window",
      "web-search",
      "file-upload",
      "image-generation",
      "voice-mode",
      "memory",
      "custom-agents",
      "trains-on-data",
    ],
    business: true,
    tableColumns: [
      "price",
      "context-window",
      "web-search",
      "voice-mode",
      "memory",
      "trains-on-data",
    ],
    seo: { plural: "AI Assistants & Chatbots" },
  },
  writing: pending("AI Writing Tools"),
  productivity: pending("AI Productivity Tools"),
  search: pending("AI Search Engines"),
  "research-platform": pending("AI Research Tools"),
  analytics: pending("AI Analytics Tools", true),
  automation: pending("AI Automation Tools", true),
  translation: pending("AI Translation Tools"),
  meeting: pending("AI Meeting Assistants", true),
  marketing: pending("AI Marketing Tools"),
  support: pending("AI Customer Support Tools", true),
  sales: pending("AI Sales Tools", true),
  hr: pending("AI HR & Recruiting Tools", true),
  // ── Verticals ──
  companion: pending("AI Companion Apps"),
  healthcare: pending("AI Healthcare Tools", true),
  legal: pending("AI Legal Tools", true),
  finance: pending("AI Finance Tools", true),
  education: pending("AI Education Tools"),
  "real-estate": pending("AI Real Estate Tools"),
  // ── Frontier ──
  robotics: pending("AI Robotics Platforms"),
  science: pending("AI Science Tools"),
};

/** Every attribute id a listing may carry, given its categories: core ∪
 *  business (if any of its categories is B2B) ∪ each category's attributes. */
export function allowedAttributeIds(
  categories: ReadonlyArray<AppCategory>,
): ReadonlySet<SpecAttributeId> {
  const ids = new Set<SpecAttributeId>(CORE_ATTRIBUTE_IDS);
  for (const c of categories) {
    const spec = CATEGORY_SPECS[c];
    if (spec.business) BUSINESS_ATTRIBUTE_IDS.forEach((id) => ids.add(id));
    spec.attributes.forEach((id) => ids.add(id));
  }
  return ids;
}

/** The attribute ids a category compares, in display order: core, category, business. */
export function categoryAttributeIds(category: AppCategory): ReadonlyArray<SpecAttributeId> {
  const spec = CATEGORY_SPECS[category];
  return [
    ...CORE_ATTRIBUTE_IDS,
    ...spec.attributes.filter((id) => !SPEC_ATTRIBUTES[id].deprecated),
    ...(spec.business ? BUSINESS_ATTRIBUTE_IDS : []),
  ];
}

export function isSpecAttributeId(id: string): id is SpecAttributeId {
  return Object.prototype.hasOwnProperty.call(SPEC_ATTRIBUTES, id);
}
