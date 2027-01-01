---
description: Autonomously discover net-new AI apps worth listing, author them, and open a PR
argument-hint: [optional focus, e.g. a category or theme]
---

You are the **unattended discovery** routine for the Ignaite AI-apps directory (one JSON file per
listing at `data/apps/<slug>.json`, validated by the zod schema in `lib/apps-schema.ts`).
This is the schedulable counterpart to `/add-app` (which needs explicit names) — here you find the
apps yourself. It runs with no human in the loop: it opens a PR, **turns on squash auto-merge, and
ends**. **Never fabricate** — quality and trust beat quantity.

Optional focus: **$ARGUMENTS** (e.g. a category like `video` or a theme; otherwise scan broadly).

## 1. Know what's already listed — on `main` **and** in open PRs

- Every `data/apps/<slug>.json` is a listing, including archived ones. Don't judge "already listed" by
  eye or by slug: products get renamed and slugs vary. Step 2's checker settles it.
- **Also fold in apps already proposed by open, unmerged discovery PRs** — otherwise two runs fired
  close together (before the first merges) both "discover" the same app and you get duplicate listings
  (a slug double-authored across two PRs). Don't rely on the merge to catch it — by then both PRs exist.
  So: list **open** PRs whose head branch matches `claude/discover-apps-*` (or any open PR that adds
  `data/apps/*.json`), read each one's changed files, and add the slugs + app names they introduce to
  your "already-claimed" set — **along with the `addedSeq` accession numbers they claim**, so this
  run's seqs start after both the highest on `main` and the highest claimed in-flight (duplicate seqs
  hard-fail the build when the PRs land together). Use the session's GitHub tools, or `gh api`
  (`repos/<owner>/<repo>/pulls?state=open`, then `pulls/<n>/files`); `gh pr` may be refused. If you can't
  enumerate open PRs in this environment, say so in the PR body so a human knows the in-flight check was
  skipped.
- **Tally coverage per category** — grep the `"category"` field across `data/apps/*.json`, count each
  value, and note the **thinnest** categories. Compute this fresh each run (it's a moving target; don't
  hardcode counts). (An app belongs to its primary `category` plus any `secondaryCategories`, so a
  category can be served either by net-new primaries or by an app's secondary fit — but bias the count
  on primaries.) Also note the newest `addedAt`: anything launched since then is unseen by this routine.

## 2. Discover candidates (web)

Aim for a **small, high-quality** set (~3–8), not a dump. Look in this order:

1. **Well-known apps still missing.** These matter most: visitors search for them by name and compare
   against them. Take the categories with the fewest listings first, then look at which products
   independent roundups, "best X" guides and "X alternatives" pages keep naming, and check those names.
   (The Nov 30 to Dec 1, 2026 runs found GPTZero, Ashby, Picsart and LanguageTool this way, so gaps
   like these remain.)
2. **Notable launches** since the newest `addedAt`, in any category. A full category is no reason to skip
   a major release.

The **quality bar is absolute and overrides category counts**: only genuinely notable, real, verifiable
apps. Never pad a thin category. Some are small because the real field is small (`fine-tuning`, `3d`), and
a low count there is correct. Finding nothing worthy is a success, not a failure.

- Drop anything that's: already listed **or already proposed in an open discovery PR** (step 1), not
  actually an app (a raw model/paper), low-quality/spam, defunct, or that you can't verify.

- **Run the duplicate check before authoring** with your whole shortlist:

  ```bash
  node scripts/check-candidates.mjs "Bland AI|https://bland.ai" "Cursor|https://cursor.com"
  ```

  It matches names, former names, every website domain, and retired slugs that redirect elsewhere.
  **Drop every `DUP`** (and anything in an open discovery PR). Two exceptions: a **domain**-only hit that
  is truly a distinct product on a shared company domain (`langchain`/`langgraph`) may stay, and an
  `archived` app that is back gets a line in the PR for `/audit-directory` to relist, never a second
  listing. `velite --strict` only catches an identical name + primary domain, so it won't catch a rename.

## 3. Author the worthy ones

- Follow the **exact authoring spec + conventions + quality bar in `.claude/commands/add-app.md`**
  (schema, required fields, mobile-via-platforms, an authored `insight` per app, the controlled
  **`capabilities`** (≤6 task-axis leaf `id`s from the `AppCapability` enum, web-verify-or-omit) with
  **`bestFor` scoped to persona/audience only**, the "honest brief" enrichment fields —
  `edge`/`pros`/`cons`/`bestFor`/`capabilities`/`alternatives`/`references` — optional
  `secondaryCategories` (≤2) where the app has a genuine second home — strict bar, most get none —
  `featured` only for true standouts, `addedAt`/`lastVerifiedAt` = today). Web-verify every field; if a fact won't verify,
  use the conservative value and flag it — never invent (`insight`, `edge`, `cons`, `capabilities`, and `references`
  especially must be grounded; `capabilities` ids only for **confirmed shipping features** (never inferred from the
  name/category/our prose), `references` are verify-or-omit, and `alternatives` must be real slugs).
  Honor the **no cross-field redundancy** rule (see `add-app.md`): the `tagline` describes (no
  stats/superlatives/comparison); a distinctive stat lives in `description` once + at most one of
  {`edge`, `pros`}, never stacked across tagline + edge + pros.
- **Author spec data too** (`sources`, `plans`, `specs`; rules in `add-app.md` and `fill-specs.md`). The
  category tables, Compare and the head-to-head pages are built from it, so a listing without it is
  missing from the parts of the site people use to choose. Record `plans` and every attribute of the
  app's categories that an official page states, each with its source. Omit anything you can't quote.
- **Spell the name the way the app's own site does** ("TwelveLabs", not "Twelve Labs"), and give each
  capability a `level`.
- **Read each entry back** against the official page before validating. Name, primary URL and pricing
  tier drift most.
- Write each as its own `data/apps/<slug>.json` (per-file authoring means parallel discovery runs
  never conflict).

## 4. Validate

- `pnpm velite` must pass — it runs `velite build --strict`, which validates every new JSON against
  the schema and **exits non-zero** with a precise per-file error if anything is off (a duplicate slug,
  or a **duplicate listing** sharing a normalized name + primary domain with another entry, fails too);
  fix until clean. Then `pnpm typecheck`, `pnpm lint`, `pnpm build` must be clean (each
  re-runs the strict validation, so a bad entry hard-fails CI rather than silently dropping). Link-check each new primary URL resolves. An anti-bot block (`403`/`429`/`503`) on a
  **demonstrably live** site is fine — don't skip the app: corroborate liveness via independent
  current sources (search results, live docs/blog subdomains, recent third-party coverage), verify
  fields from those sources, and note the blocked primary URL in the PR's "needs human re-verify"
  section. A `404`/dead domain/DNS failure is not fine — fix or drop.

## 5. Open a PR (this is a scheduled run)

- If you added ≥1 app: create a branch (e.g. `claude/discover-apps-<date>`) off up-to-date `main`, commit,
  push, and open a PR into `main`. In the body, list each app (slug · category · pricing · spec data
  yes/no), why it earned a place, and an explicit **"needs human re-verify"** section for anything you
  couldn't fully confirm. Say if the open-PR check was skipped.
- **Confirm the PR exists** (read it back), then **enable squash auto-merge and END the run**. Don't
  subscribe to the PR, wait for CI, sleep, or schedule a check-in. You already passed the gates CI runs,
  and GitHub merges once CI is green. If CI fails, the PR stays open for the next run or a human.
- If nothing met the bar: **do nothing** — no branch, no empty PR. Briefly state that you found
  nothing new worth adding this run.

Keep each run small and reversible. It's better to add 3 solid, verified apps than 15 shaky ones.
