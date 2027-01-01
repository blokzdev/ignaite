# Directory playbook

The AI-apps directory at `/` is the product. Its value is being **comprehensive, current, and
trustworthy** — so growing it and maintaining it is a recurring activity, not a one-off. This page is
the human overview; the executable routines live as Claude Code commands.

## The routines

| Command                                                            | Driven by                       | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ------------------------------------------------------------------ | ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`/add-app <name \| url \| list>`**                               | a human supplies names          | Dedup (`scripts/check-candidates.mjs`) → web-research → author a schema-valid `App` entry → validate → report.                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| **`/discover-apps [focus]`**                                       | autonomous (good for schedules) | Finds net-new apps not yet listed (well-known names still missing first, then new launches; never pads a thin category), checks them with `scripts/check-candidates.mjs`, authors the worthy ones **with spec data**, **opens a PR and enables auto-merge**. The unattended counterpart to `/add-app` (see [Scheduling](#scheduling-claude-code-routines)).                                                                                                                                                                                                                 |
| **`/audit-directory [--category c] [--stale-since date] [slug…]`** | manual or scheduled             | Re-verifies existing listings (links, pricing, platforms, model support, still-alive), fixes drift, curates `secondaryCategories`, archives discontinued apps, bumps `lastVerifiedAt`; **opens a PR + enables auto-merge** when run unattended (lands on green CI).                                                                                                                                                                                                                                                                                                         |
| **`/rotate-featured [count \| cluster]`**                          | autonomous (good for schedules) | Refreshes the homepage **Featured carousel** so it never goes stale: features one strong app in each of the 14 categories featured longest ago, after checking each pick is still accurate, rotates the prior set out, and **opens a PR (auto-merges on green CI)**. Touches only `featured`/`featuredAt`/`accentColor` — never `changelog` (rotation is curation, not a listing change; its audit trail is `featuredAt` + the PR itself).                                                                                                                                  |
| **`/level-capabilities [category]`**                               | autonomous (good for schedules) | **Finite campaign** (Chunk AF-2): backfills each capability's **`level`** (`primary` = the 1–2 headline jobs the app is built around, `secondary` = supporting) across one **category** per run, fanning out web-verified leveling agents + an adversarial primary-inflation audit, then **opens a PR (auto-merges on green CI)**. Enrichment-only — touches only `capabilities[].level` (+ rare web-confirmed cap adds), never `lastVerifiedAt`/`changelog`. **No-ops once every active listing is leveled** (then `/add-app` + `/audit-directory` keep the axis leveled). |
| **`/fill-specs [category] [--refresh]`**                           | manual, one category per run    | Fills sourced, dated **spec data** (`sources` + `plans` + `specs`) for one category: research agents return a verbatim quote per fact, a verifier re-fetches every source and drops what doesn't match, then it **opens a PR (auto-merges on green CI)**. Enrichment-only — never `lastVerifiedAt`/`changelog`. The first pass over all 43 categories finished in Dec 2026; run it for a category after adding a batch of apps there.                                                                                                                                       |

These commands are defined in `.claude/commands/` and committed to the repo, so anyone running Claude
Code here can invoke them. They encode the same flow we run manually. (The recipe routines
`/author-recipes` + `/audit-recipes` live there too — see their command files.)

## Quality bar (the policy both routines follow)

- **No fabrication.** Every field is web-verified against the official source. If something can't be
  confirmed, pick the conservative value and flag it for a human — never invent pricing, platforms, or
  links.
- **Freshness discipline.** `addedAt` + `lastVerifiedAt` use the real date (YYYY-MM-DD). `/audit`
  cycles the oldest-`lastVerifiedAt` entries first so the whole directory rotates through verification,
  and **skips anything verified within the last ~14 days** (`--min-age`, default 14) — so overlapping or
  too-frequent runs no-op instead of re-checking still-fresh entries.
- **Change history is the receipts.** When `/audit-directory` makes a _substantive_ change, it appends a
  `changelog` entry (`{ date, kind, summary, asOf?, source? }`) to the listing — a visible audit trail
  on the app detail page (`kind` = updated/fixed/archived/relisted). A no-change re-verification only
  bumps `lastVerifiedAt`; it records nothing. `asOf` (the real-world change date) and `source` are set
  only when the research can pin them — never guessed.
- **"Worth knowing" is the signature.** The `insight` field is one ≤140-char _verifiable FACT_ the
  description doesn't carry — an acquisition/funding event, origin/lineage, a licensing nuance, a
  pivot/rename, or a rare capability — surfaced while researching the listing. It's **not comparative**
  (that's `edge`) and **not** a re-statement of what the app does. It's what makes the catalog read as
  AI-curated, not auto-generated. Never fabricate; omit where there's no sharp fact (coverage is
  intentionally partial — a real fact or nothing).
- **The "honest brief" makes each listing decision-grade.** Beyond `insight`, listings carry optional
  enrichment: `edge` (the comparative "why pick this one"), balanced `pros`/`cons` (the honest cons are
  the trust signal), the controlled **`capabilities`** (≤6 task-axis leaf `id`s — WHAT it does, the
  machine-readable keystone behind Comparisons / Recipes / the agent surface) paired with **`bestFor`
  scoped to persona/audience** (WHO it's for), curated `alternatives` (peer slugs powering the
  "Alternatives to <name>" rail), and third-party `references` (independent coverage — verify-or-omit,
  never the vendor's own pages). Same no-fabrication bar — `capabilities` ids only for _confirmed
  shipping features_; `/audit-directory` backfills + re-verifies all of these over the cycle.
- **Spec data is sourced, dated and kept in step.** Every `plans`/`specs` fact cites a vendor page in
  `sources[]` with the date it was read. `/audit-directory` re-reads those pages when it re-verifies a
  listing, and updates or removes what changed. A page that refuses automated access is not a source:
  routines fetch with the default user agent and record nothing from a site that blocks them.
- **One home per point — no cross-field redundancy.** The `tagline` _describes_ what the app is/does;
  it doesn't sell (no stats, superlatives, or comparison — those are `edge`/`pros`). A distinctive
  stat/phrase appears in `description` once + at most one of {`edge`, `pros`}, never stacked across
  tagline + edge + pros (it piles up in the detail page's masthead → edge callout → pros box). Full
  spec in `add-app.md`; `/audit-directory` catches drift over the cycle.
- **Listings can be multi-category.** Each carries one primary `category` (its canonical home — card
  chip, related rail, breadcrumb, JSON-LD, sort) plus optional **`secondaryCategories`** (≤2) for genuine
  second homes, so an app surfaces on **every** category it truly belongs to (page, filter, count,
  sitemap). Strict bar — a real second home a user would also look under, never the primary or a
  tag-mention; **most apps have none.** `/add-app` + `/discover-apps` set them at authoring time and
  `/audit-directory` curates them over the cycle.
- **`featured` is rare** — it spans two columns and enters the carousel; reserve it for true standouts.
- **Schema is the contract** (`types/app.ts`). Required: `slug`, `name`, `tagline`, `description`,
  `category`, `pricing`, `platforms`, `links` (exactly one `primary`), `addedSeq` (the accession
  number — highest existing + 1, counting open discovery PRs; the Newest/Oldest sort orders by it,
  and it is never reused or renumbered). Optional **`secondaryCategories`** (≤2) tag additional genuine
  homes beyond the primary `category`. Mobile apps use the `android` /
  `ios` platforms + an official `website` link (there's no store link kind).
- **Price ≠ license ≠ hosting.** `pricing` is cost only (`free`/`freemium`/`paid`/`byo-key`);
  `openSource: true` is the separate license signal; `deployment` (`cloud`/`self-host`/`local`/
  `hybrid`) is how it's run — set it where that's a real axis, unset for libraries/SDKs.
- **Archive, don't delete.** Discontinued apps get `status: "archived"` (kept as record, hidden from
  the default browse).
- **No duplicates — match by name + domain, not just slug.** Before authoring, `/add-app` and
  `/discover-apps` run `scripts/check-candidates.mjs`, which matches names, **former names**, every website domain and retired slugs, because the same app under a different slug (`bland` vs `bland-ai`) or an old name (Le Chat vs Vibe) defeats a
  slug-only check. A hit means it's already listed
  (a domain hit with a genuinely different product name can be a legitimate sibling on a shared company
  domain — `langchain`/`langgraph`). Backstop: `velite build --strict` **hard-fails** on a duplicate
  listing (same normalized name + primary domain), so a missed dup fails CI. To merge a confirmed
  duplicate, keep the canonical (older) entry and redirect the other `/apps/<slug>` in `next.config.ts`.

## Suggested cadence

- **Add** opportunistically with `/add-app` whenever you spot apps worth listing.
- **Discover** on a schedule (see below) with `/discover-apps`. Pick the interval to match where the
  directory is: run it **frequently while seeding** (the AI-app landscape since ~2022 is large and
  mostly un-listed, so there's plenty to find), then **dial it back as coverage saturates** and net-new
  worthy apps get rarer. Empty runs are cheap and harmless — the quality bar self-limits what lands.
- **Audit** weekly with `/audit-directory` (no args = the staleest batch), plus an ad-hoc
  `/audit-directory --category <thin-or-fast-moving>` (e.g. `video`, `image-gen`, `assistant`) since
  those churn fastest.
- **Rotate the Featured set** biweekly with `/rotate-featured` so the homepage carousel stays fresh and
  spreads the spotlight across categories over time.
- Each run is its own small PR. All three scheduled routines (`/discover-apps`, `/audit-directory`,
  `/rotate-featured`) now **auto-merge on green CI** — no babysitting — and each PR stays small and
  trivial to `git revert` if a change ever needs undoing.

## Scheduling (Claude Code Routines)

The recurring routines run via Claude Code's **Routines** feature (scheduled cloud sessions).

> **The command files are the spec.** Each scheduled prompt below only says which command to run, so
> changing a routine means changing its file in `.claude/commands/` through a PR, never the prompt. Older
> prompts carried their own copy of the rules, which went stale as the site changed.
>
> Routines are **account-owned, not repo-owned**, so they can't be committed here. Create them at
> **[claude.ai/code/routines](https://claude.ai/code/routines)**, or ask Claude to. Claude can edit only
> the routines it created.

All of them run **fire-and-forget**: validate locally (the same checks CI runs), open a PR, confirm it
exists, enable squash auto-merge, and end. GitHub merges once CI is green. If CI fails, the PR stays open
for the next run or a human. `/discover-apps` only adds and `/rotate-featured` is reversible, so the risk
is low. `/audit-directory` edits trusted facts, so it changes a field only when the official source
contradicts it, logs a cited `changelog` entry, and flags anything ambiguous instead of guessing.

Their prompts:

- **Discover new apps** — twice a week

  > Run `/discover-apps` for this repo in scheduled mode. `.claude/commands/discover-apps.md` is the
  > full spec: read it first and follow it exactly. Add 3 to 8 notable apps that are missing, each
  > with sourced spec data.
  >
  > Work unattended. Never fabricate: leave out anything you can't confirm from a source you opened. Run
  > every local check in the spec, open one PR, confirm it exists, turn on squash auto-merge, then end
  > the run without waiting for CI. If there is nothing worth changing, open no PR and say so. If you
  > can't finish or can't open the PR, say exactly what is missing in your final message. Stop any timers
  > or background tasks you started.

- **Audit existing listings** — weekly

  > Run `/audit-directory` for this repo in scheduled mode. `.claude/commands/audit-directory.md` is the
  > full spec: read it first and follow it exactly. Cover the 50 listings verified longest ago.
  >
  > Work unattended. Never fabricate: leave out anything you can't confirm from a source you opened. Run
  > every local check in the spec, open one PR, confirm it exists, turn on squash auto-merge, then end
  > the run without waiting for CI. If there is nothing worth changing, open no PR and say so. If you
  > can't finish or can't open the PR, say exactly what is missing in your final message. Stop any timers
  > or background tasks you started.

- **Rotate the Featured set** — twice a month

  > Run `/rotate-featured` for this repo in scheduled mode. `.claude/commands/rotate-featured.md` is the
  > full spec: read it first and follow it exactly. Feature 14 apps, and check each one is still
  > accurate first.
  >
  > Work unattended. Never fabricate: leave out anything you can't confirm from a source you opened. Run
  > every local check in the spec, open one PR, confirm it exists, turn on squash auto-merge, then end
  > the run without waiting for CI. If there is nothing worth changing, open no PR and say so. If you
  > can't finish or can't open the PR, say exactly what is missing in your final message. Stop any timers
  > or background tasks you started.

- **Capability-leveling campaign** (Chunk AF-2 — finite; retire the schedule once it drains)
  > Run `/level-capabilities`. Pick the category with the most unleveled capabilities, fan out
  > web-verified leveling agents (`primary` = the 1–2 headline jobs the app is built around;
  > `secondary` = supporting; default `secondary` when uncertain), run the adversarial primary-inflation
  > audit, apply, validate locally (`pnpm velite` + `typecheck` + `lint` + `build`), and open a PR —
  > enrichment-only (no `lastVerifiedAt`/`changelog`). Then **enable squash auto-merge and END the run**
  > — do NOT wait for CI or schedule a check-in. GitHub merges it once CI is green. Once every active
  > listing is fully leveled, do nothing — the campaign is complete; **disable this schedule** then.

_(Alternative: a GitHub Actions `schedule:` cron with `anthropics/claude-code-action` can do the same,
but it spends Actions minutes + needs an `ANTHROPIC_API_KEY` secret. Routines is the cleaner native
path.)_

See also `CLAUDE.md` §5 (Add a directory app) and §12 (common tasks).
