import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { defineCollection, defineConfig } from "velite";
import { appSchema } from "./lib/apps-schema";
import { sponsoredSchema } from "./lib/sponsored-schema";
import { recipeSchema } from "./lib/recipes-schema";
import { STALE_AFTER_DAYS, isCategorySpecPending, isStale, specCoverage } from "./lib/specs/derive";
import { SPEC_ATTRIBUTES, SPEC_COVERAGE_GATE, isSpecAttributeId } from "./lib/specs/registry";
import { APP_CATEGORIES } from "./types/app";
import { toCardApp } from "./lib/tools/card-app";

// One JSON file per listing under data/apps/*.json, validated against the zod
// schema (the source of truth). Velite generates the typed, aggregated data
// into `.velite/` (gitignored, regenerated on every dev/build/typecheck).
const apps = defineCollection({
  name: "App", // the generated record type name
  pattern: "apps/*.json",
  schema: appSchema,
});

// One JSON file per sponsored slot under data/sponsored/*.json — same per-file
// pattern as apps, just a much smaller pool. No slim index needed; the client
// browser imports the full generated array from `@/.velite`.
const sponsored = defineCollection({
  name: "Sponsored",
  pattern: "sponsored/*.json",
  schema: sponsoredSchema,
});

// One JSON file per recipe under data/recipes/*.json — a curated workflow over
// LISTED apps. Each step.appSlug is a FK into the apps collection, verified for
// existence in complete() below. No slim index: recipes are build-time/SSG (read
// via lib/recipes.ts + lib/tools/recipe-index.ts), never bundled to the client.
const recipes = defineCollection({
  name: "Recipe", // the generated record type name
  pattern: "recipes/*.json",
  schema: recipeSchema,
});

export default defineConfig({
  root: "data",
  output: { data: ".velite", clean: true },
  collections: { apps, sponsored, recipes },
  // `--strict` (set on the velite invocations in package.json) turns per-file
  // schema violations into a non-zero exit so CI / pre-push catch bad data from
  // the weekly authoring routines instead of silently dropping the entry. The
  // guard below covers what per-file validation structurally can't: two files
  // sharing a slug/id collide on output. Throwing here also fails the build.
  complete: ({ apps, sponsored, recipes }) => {
    const dupes = (values: ReadonlyArray<string>) => [
      ...new Set(values.filter((v, i) => values.indexOf(v) !== i)),
    ];
    const dupSlugs = dupes(apps.map((a) => a.slug));
    if (dupSlugs.length) {
      throw new Error(`Duplicate app slug(s) across data/apps/*.json: ${dupSlugs.join(", ")}`);
    }
    const dupIds = dupes(sponsored.map((s) => s.id));
    if (dupIds.length) {
      throw new Error(
        `Duplicate sponsored id(s) across data/sponsored/*.json: ${dupIds.join(", ")}`,
      );
    }
    // Accession numbers must be unique (per-file validation can't see across
    // files). The realistic collision: two discovery PRs authored before either
    // merges, both taking "highest + 1" — the routines cross-check open PRs to
    // avoid it, and this is the hard backstop.
    const dupSeqs = dupes(apps.map((a) => String(a.addedSeq)));
    if (dupSeqs.length) {
      throw new Error(`Duplicate addedSeq across data/apps/*.json: ${dupSeqs.join(", ")}`);
    }
    // The seq is the fine-grained chronology UNDER the day-granular addedAt, so
    // the two must tell the same story: walked in seq order, addedAt may never
    // step backwards. Catches a routine assigning a seq that contradicts dates.
    const bySeq = [...apps].sort((a, b) => a.addedSeq - b.addedSeq);
    let prevDated: (typeof bySeq)[number] | undefined;
    for (const a of bySeq) {
      if (!a.addedAt) continue;
      if (prevDated && a.addedAt < prevDated.addedAt!) {
        throw new Error(
          `addedSeq order contradicts addedAt: "${a.slug}" (seq ${a.addedSeq}, ${a.addedAt}) ` +
            `is dated before "${prevDated.slug}" (seq ${prevDated.addedSeq}, ${prevDated.addedAt})`,
        );
      }
      prevDated = a;
    }
    // Curated `alternatives` reference other listings by slug — per-file schema
    // validation can't see across files, so verify here that every referenced
    // slug exists and isn't a self-reference. A typo'd/stale slug fails the build.
    const slugSet = new Set(apps.map((a) => a.slug));
    for (const a of apps) {
      const bad = (a.alternatives ?? []).filter((s) => s === a.slug || !slugSet.has(s));
      if (bad.length) {
        throw new Error(
          `App "${a.slug}": alternatives reference missing/self slug(s): ${bad.join(", ")}`,
        );
      }
    }
    // Within one listing a capability id must not repeat — a pure data error (the
    // same task listed twice). zod validates each id against the enum but doesn't
    // dedupe the array, so catch it here. (The leaf↔persona split + per-app cap
    // are authoring-time concerns; this is the structural guard.)
    for (const a of apps) {
      const ids = (a.capabilities ?? []).map((c) => c.id);
      const dupCaps = [...new Set(ids.filter((v, i) => ids.indexOf(v) !== i))];
      if (dupCaps.length) {
        throw new Error(`App "${a.slug}": duplicate capability id(s): ${dupCaps.join(", ")}`);
      }
    }
    // A listing is a near-certain DUPLICATE of an existing one when they share
    // the same primary-link host (www-stripped) AND the same normalized name.
    // Distinct products on a shared company domain differ in name
    // (langchain/langgraph, adobe-express/adobe-firefly), so this signature has
    // ~no false positives — but it catches the same app RE-ADDED under a new
    // slug (e.g. "bland" beside "bland-ai"), which the unique-slug guard above
    // structurally cannot. The authoring routines also scan name+domain before
    // adding (see .claude/commands/{add-app,discover-apps}.md); this is the
    // hard backstop for what slips through (e.g. two PRs racing).
    const normName = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "");
    const primaryHost = (a: (typeof apps)[number]) => {
      const url = a.links.find((l) => l.primary)?.url ?? a.links[0]?.url;
      try {
        return new URL(url!).host.replace(/^www\./, "").toLowerCase();
      } catch {
        return "";
      }
    };
    const seenIdentity = new Map<string, string>();
    for (const a of apps) {
      const host = primaryHost(a);
      if (!host) continue;
      const sig = `${normName(a.name)}@${host}`;
      const prior = seenIdentity.get(sig);
      if (prior) {
        throw new Error(
          `Duplicate listing: "${a.slug}" and "${prior}" share name "${a.name}" + primary domain ` +
            `"${host}" — the same app listed twice. Keep one canonical entry and redirect the other ` +
            `/apps/<slug> in next.config.ts (see the dedup step in .claude/commands/add-app.md).`,
        );
      }
      seenIdentity.set(sig, a.slug);
    }
    // ═══════════════════════════════════════════════════════════════════════
    // RECIPES — cross-file integrity per-file zod can't see (mirrors apps).
    // ═══════════════════════════════════════════════════════════════════════

    // (a) Dup-slug guard — two files sharing a slug collide on output.
    const dupRecipeSlugs = dupes(recipes.map((r) => r.slug));
    if (dupRecipeSlugs.length) {
      throw new Error(
        `Duplicate recipe slug(s) across data/recipes/*.json: ${dupRecipeSlugs.join(", ")}`,
      );
    }

    // (b) Dup-addedSeq guard — accession numbers unique (per-collection counter;
    //     recipe seqs independent of app seqs). Same race the apps guard backstops.
    const dupRecipeSeqs = dupes(recipes.map((r) => String(r.addedSeq)));
    if (dupRecipeSeqs.length) {
      throw new Error(`Duplicate addedSeq across data/recipes/*.json: ${dupRecipeSeqs.join(", ")}`);
    }

    // (c) addedSeq ↔ addedAt ordering — walked in seq order, addedAt may never
    //     step backward (seq is the fine chronology under day-granular dates).
    const recipesBySeq = [...recipes].sort((a, b) => a.addedSeq - b.addedSeq);
    let prevDatedRecipe: (typeof recipesBySeq)[number] | undefined;
    for (const r of recipesBySeq) {
      if (!r.addedAt) continue;
      if (prevDatedRecipe && r.addedAt < prevDatedRecipe.addedAt!) {
        throw new Error(
          `addedSeq order contradicts addedAt: recipe "${r.slug}" (seq ${r.addedSeq}, ${r.addedAt}) ` +
            `is dated before "${prevDatedRecipe.slug}" (seq ${prevDatedRecipe.addedSeq}, ${prevDatedRecipe.addedAt})`,
        );
      }
      prevDatedRecipe = r;
    }

    // (d) FK validation — every step.appSlug must reference a REAL app. The
    //     recipe's load-bearing integrity guard (cross-collection mirror of the
    //     apps `alternatives` existence check). A typo'd / never-listed / deleted
    //     app slug HARD-FAILS the build in the SAME PR. (Format is in zod;
    //     existence can only be checked here, across files.)
    const appBySlug = new Map(apps.map((a) => [a.slug, a] as const));
    for (const r of recipes) {
      const badRefs = [...new Set(r.steps.map((s) => s.appSlug).filter((s) => !appBySlug.has(s)))];
      if (badRefs.length) {
        throw new Error(
          `Recipe "${r.slug}": step.appSlug references missing app slug(s): ${badRefs.join(", ")}. ` +
            `Every recipe step must point at a listed app (data/apps/<slug>.json).`,
        );
      }
    }

    // (e) Archived-app degradation — SOFT, NEVER THROWS. An app a recipe depends
    //     on may be archived AFTER the recipe was authored. The FK still exists
    //     (d), so it isn't a data error, but the recipe can't run as written — so
    //     it must not show as fully "active". A throw here would deadlock the
    //     unattended auto-merge pipeline (one app archived in a PR would block
    //     every recipe PR forever). We AUTO-DEMOTE the GENERATED record to
    //     status:"stale" + console.warn for /audit-recipes to re-step. The
    //     mutation lands ONLY in the gitignored .velite output (regenerated every
    //     build) — the source JSON keeps the author's intent; the projection
    //     reflects reality. The moment the app relists, the demotion stops with
    //     zero source churn.
    const isArchivedApp = (slug: string) =>
      (appBySlug.get(slug)?.status ?? "active") === "archived";
    for (const r of recipes) {
      if ((r.status ?? "active") !== "active") continue; // already stale/archived
      const deadSteps = [...new Set(r.steps.map((s) => s.appSlug).filter(isArchivedApp))];
      if (deadSteps.length) {
        r.status = "stale"; // demote the generated record only
        console.warn(
          `[velite] recipe "${r.slug}" depends on archived app(s): ${deadSteps.join(", ")} — ` +
            `auto-demoted to status:"stale". Re-step via /audit-recipes, then set status back to ` +
            `active in data/recipes/${r.slug}.json. (advisory — not blocking)`,
        );
      }
    }

    // (f)–(k) RECIPE GRAPH INTEGRITY (Chunk AG). A recipe's steps[] is an OPTIONAL
    // DAG: steps may carry `id` + `dependsOn` (parallel/fan-in) + `loop` (iteration).
    // AUTHORED-graph errors HARD-FAIL in the PR that introduces them (caught before
    // merge) — unlike the archived-app degradation above, these are mistakes the
    // author can fix, not unattended runtime drift, so a throw is correct. A recipe
    // with no graph fields is linear and skips every check here. (The ambiguous
    // "orphan" case is a SOFT warn — a legitimate independent track must never block.)
    for (const r of recipes) {
      const steps = r.steps;
      const ids = steps.map((s) => s.id).filter((id): id is string => id !== undefined);
      const anyGraph =
        ids.length > 0 || steps.some((s) => (s.dependsOn?.length ?? 0) > 0 || !!s.loop);
      if (!anyGraph) continue; // linear recipe — nothing to validate

      // (f) step id uniqueness within the recipe — a dup makes refs ambiguous.
      const dupStepIds = dupes(ids);
      if (dupStepIds.length) {
        throw new Error(`Recipe "${r.slug}": duplicate step id(s): ${dupStepIds.join(", ")}.`);
      }
      const idSet = new Set(ids);
      const idToIndex = new Map(
        steps.map((s, i) => [s.id, i] as const).filter(([id]) => id !== undefined),
      );

      // (g) every dependsOn id + loop.backTo id must reference a step id in THIS
      //     recipe — and a step may not depend on ITSELF (a self-edge is silently
      //     skipped by the Kahn pass below, so it would otherwise slip through as a
      //     phantom root rather than the authored-graph error it is).
      for (const s of steps) {
        for (const dep of s.dependsOn ?? []) {
          if (s.id !== undefined && dep === s.id) {
            throw new Error(`Recipe "${r.slug}": step "${s.id}" cannot depend on itself.`);
          }
          if (!idSet.has(dep)) {
            throw new Error(
              `Recipe "${r.slug}": step references unknown dependsOn id "${dep}" — give the target step an "id" (graph fields require step ids).`,
            );
          }
        }
        if (s.loop && !idSet.has(s.loop.backTo)) {
          throw new Error(
            `Recipe "${r.slug}": loop.backTo references unknown step id "${s.loop.backTo}".`,
          );
        }
      }

      // (i) acyclicity of the dependsOn DAG — loops belong on `loop`, not dependsOn.
      // Kahn topological sort; if it can't consume every step there is a cycle.
      const adj: number[][] = steps.map(() => []);
      const work = steps.map(() => 0);
      steps.forEach((s, i) => {
        for (const dep of s.dependsOn ?? []) {
          const from = idToIndex.get(dep)!;
          if (from === i) continue;
          adj[from].push(i);
          work[i] += 1;
        }
      });
      const queue = steps.map((_, i) => i).filter((i) => work[i] === 0);
      const order: number[] = [];
      while (queue.length) {
        const i = queue.shift()!;
        order.push(i);
        for (const j of adj[i]) if (--work[j] === 0) queue.push(j);
      }
      if (order.length < steps.length) {
        throw new Error(
          `Recipe "${r.slug}": dependsOn graph has a cycle (${order.length}/${steps.length} steps orderable). Iteration must use the "loop" field, not dependsOn.`,
        );
      }
      const posOf = new Map<number, number>(order.map((idx, pos) => [idx, pos]));

      // (k) loop.backTo must point to an EARLIER step in execution order — a loop
      // points backward, never forward or at itself.
      steps.forEach((s, i) => {
        if (!s.loop) return;
        const target = idToIndex.get(s.loop.backTo)!;
        if ((posOf.get(target) ?? 0) >= (posOf.get(i) ?? 0)) {
          throw new Error(
            `Recipe "${r.slug}": loop on step "${s.id ?? `#${i}`}" must point BACK to an earlier step; "${s.loop.backTo}" is not earlier in execution order.`,
          );
        }
      });

      // (orphan — SOFT) in a graph recipe, a step neither depending on anything nor
      // depended upon is a disconnected island (likely a missing dependsOn). Warn,
      // never block — it could be an intentional independent parallel track.
      const connected = steps.map(() => false);
      steps.forEach((s, i) => {
        if ((s.dependsOn?.length ?? 0) > 0) {
          connected[i] = true;
          for (const dep of s.dependsOn ?? []) connected[idToIndex.get(dep)!] = true;
        }
      });
      const islands = steps
        .map((s, i) => (connected[i] ? null : (s.id ?? `#${i}`)))
        .filter(Boolean);
      if (connected.some(Boolean) && islands.length > 0 && islands.length < steps.length) {
        console.warn(
          `[velite] recipe "${r.slug}" has step(s) not connected to the graph: ${islands.join(", ")} — intended independent track(s), or a missing dependsOn? (advisory — not blocking)`,
        );
      }
    }

    // SOFT ADVISORY — console.warn only, NEVER throws (a throw would deadlock the
    // unattended auto-merge pipeline). Flags active listings with no capabilities
    // so /audit-directory can fill them: capabilities power the task axis
    // (/insights chart, llms-full.txt, /compare verdict), so a gap degrades those
    // surfaces, but a missing optional field is not a data error.
    const activeApps = apps.filter((a) => (a.status ?? "active") !== "archived");
    const missingCaps = activeApps.filter((a) => !a.capabilities || a.capabilities.length === 0);
    if (missingCaps.length > 0) {
      const pct = Math.round((missingCaps.length / activeApps.length) * 100);
      const sample = missingCaps
        .slice(0, 20)
        .map((a) => a.slug)
        .join(", ");
      console.warn(
        `[velite] capability coverage: ${missingCaps.length} of ${activeApps.length} active ` +
          `listing(s) (${pct}%) carry no capabilities — ${sample}` +
          (missingCaps.length > 20 ? `, …(+${missingCaps.length - 20})` : "") +
          `. They power the task axis (/insights, llms-full.txt, /compare); add 1–6 via ` +
          `/audit-directory. (advisory — not blocking)`,
      );
    }
    // SOFT ADVISORY — spec-data coverage + freshness (never throws; the per-file
    // schema already hard-fails bad facts). One line so CI logs stay readable:
    // per modelled category, how many member listings (primary + secondary)
    // carry sourced pricing, and how many sources are past the stale threshold.
    // /fill-specs picks the lowest-coverage category from this; /audit-directory
    // re-verifies the stale sources oldest-first.
    const today = new Date().toISOString().slice(0, 10);
    const coverage = APP_CATEGORIES.filter((c) => !isCategorySpecPending(c))
      .map((c) => {
        const members = activeApps.filter(
          (a) => a.category === c || (a.secondaryCategories ?? []).includes(c),
        );
        const covered = members.filter((a) => specCoverage(a, c) >= SPEC_COVERAGE_GATE);
        return `${c} ${covered.length}/${members.length}`;
      })
      .join(", ");
    const staleSources = activeApps.flatMap((a) =>
      (a.sources ?? []).filter((s) => isStale(s.asOf, today)).map((s) => `${a.slug}:${s.id}`),
    );
    const deprecatedUse = activeApps.flatMap((a) =>
      Object.keys(a.specs ?? {})
        .filter((id) => isSpecAttributeId(id) && SPEC_ATTRIBUTES[id].deprecated)
        .map((id) => `${a.slug}:${id}`),
    );
    console.warn(
      `[velite] spec coverage (≥${SPEC_COVERAGE_GATE * 100}% of facts): ${coverage}. ` +
        `Stale sources (>${STALE_AFTER_DAYS}d): ${staleSources.length}` +
        (staleSources.length ? ` — ${staleSources.slice(0, 10).join(", ")}` : "") +
        (deprecatedUse.length ? `. Deprecated spec ids in use: ${deprecatedUse.join(", ")}` : "") +
        `. (advisory — not blocking)`,
    );
    // After the full collection is written, derive a SLIM search index for the
    // client command palette so it ships only the 5 fields it renders — not all
    // ~125 full records. The palette imports `@/.velite/apps-search.json`.
    const slim = apps.map((a) => ({
      slug: a.slug,
      name: a.name,
      vendor: a.vendor,
      category: a.category,
      // Always emit the key (empty when none) so the JSON-inferred type stays a
      // uniform string[] for the populated-categories + palette consumers.
      secondaryCategories: a.secondaryCategories ?? [],
      tags: a.tags,
    }));
    const dir = join(process.cwd(), ".velite");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "apps-search.json"), JSON.stringify(slim));
    // Card projection for the client directory (lib/tools/directory-data.ts):
    // only the fields browse surfaces read — not the full records.
    writeFileSync(join(dir, "apps-card.json"), JSON.stringify(apps.map(toCardApp)));
    // Recipes slim index for the client command palette — only the fields the
    // palette renders/searches, so lib/recipes + the full corpus never reach the
    // client. (Recipe detail/SEO read the full @/.velite at build; the palette
    // imports this small slice.) Archived recipes are filtered in the palette via
    // `status`; "stale" stays browsable.
    const recipesSlim = recipes.map((r) => ({
      slug: r.slug,
      title: r.title,
      goal: r.goal,
      audience: r.audience,
      tags: r.tags ?? [],
      stepCount: r.steps.length,
      status: r.status ?? "active",
    }));
    writeFileSync(join(dir, "recipes-search.json"), JSON.stringify(recipesSlim));
  },
});
