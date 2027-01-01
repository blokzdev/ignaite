---
description: Rotate the directory's Featured set — one strong app in each of the 14 categories featured longest ago — and open a PR
argument-hint: [optional count or category focus, e.g. 14 or "verticals"]
---

You are the **featured-rotation** routine for the Ignaite AI-apps directory (one JSON file per
listing at `data/apps/<slug>.json`, validated by the zod schema in `lib/apps-schema.ts`). The
homepage **Featured carousel** reads every app with `featured: true`; left untouched it goes stale.
This routine refreshes that set on a **biweekly** cadence so discovery stays alive. It runs unattended
and **fire-and-forget**: it opens a PR, **enables auto-merge, and ends** — GitHub lands it server-side
once CI is green (rotation is reversible curation, so it doesn't wait for a human review). **Never
fabricate**: this only re-curates existing, already-verified listings; it does not invent apps or facts.

Optional focus: **$ARGUMENTS** (a count override, or a cluster like `verticals`/`frontier` to bias
category selection; otherwise take the categories featured longest ago).

Target set size: **14** apps (the carousel's widest responsive count), **one per category** (an app
fills its **primary** `category`'s slot — ignore `secondaryCategories` for selection), across
**14 distinct categories** — unless `$ARGUMENTS` overrides the count.

## 1. Read the current state — on `main` **and** in open PRs

- List `data/apps/` and grep for `"featured": true` to get the **current featured set** (slugs +
  categories). Grep `"featuredAt"` to see when each was last featured.
- **Fold in any open, unmerged `claude/rotate-featured-*` PR** so two runs fired close together don't both
  rotate and collide. Use the session's GitHub tools, or `gh api repos/blokzdev/ignaite/pulls?state=open`
  and then `pulls/<n>/files`; `gh pr` may be refused. If you can't enumerate open PRs here, say so in the
  PR body.
- Build the list of all categories (`APP_CATEGORIES` in `types/app.ts` — read its length, don't assume a
  count) and tally how many active,
  well-enriched candidates each has — you can only feature a category that has a worthy app.

## 2. Choose this cycle's categories + apps

- **Take the 14 categories featured longest ago**: for each category, find the latest `featuredAt` among
  its apps, and sort oldest-first (never featured comes first). Break ties at random. This covers every
  category in about three cycles; picking at random left `translation` out for over four months. Honor a
  `$ARGUMENTS` cluster bias if given. Skip a category with no worthy candidate and take the next one.
- For each chosen category, select **one** app that is:
  - `status` active (never archived);
  - **well-enriched** — a strong `edge`, grounded `pros`/`cons`, an authored `insight`, and **spec data**
    (`plans` or `specs`), so its page and its Compare columns are full; a genuine category standout;
  - **recently checked** — its newest date among `lastVerifiedAt` and `sources[].asOf` is within 90 days;
  - **not featured in the last ~2 cycles** (oldest `featuredAt`, or never featured). Quality still wins if
    a category has only one obvious leader.
- **Check each pick before featuring it.** This is the first thing visitors see, and products get renamed,
  sold and shut down. Read any open `BACKLOG.md` note naming the app, then open its official site and
  confirm it is still running, under the same name, doing what the listing says, at the listed pricing
  tier. If anything has drifted, pick another app. Don't fix the drifted one here: list it in the PR under
  "Needs an audit" **and** add it to that category's listings note in `BACKLOG.md` (slug, what you saw,
  source URL). The weekly audit reads that file, not PR bodies.
- Quality bar is absolute: a fresh, diverse, genuinely-strong 14 beats hitting the number. If you can
  only fill, say, 11 well this cycle, feature 11 and note why — **never pad**.

## 3. Apply the rotation (data edits only)

For each **newly featured** app (`data/apps/<slug>.json`):

- Set `"featured": true`, set `"featuredAt"` to **today** (`YYYY-MM-DD`), and ensure an `accentColor`
  hex is set (the schema **requires** `accentColor` when `featured` — reuse the app's existing
  `accentColor` if present, else pick a tasteful on-brand hex that suits the app/its category).

For each app **rotating out** (was `featured: true`, not re-chosen):

- Set `"featured": false` (leave `featuredAt` as the historical record; `accentColor` may stay — it's
  optional when not featured).

Touch **only** `featured`, `featuredAt`, and `accentColor` — never edit a listing's factual fields
here (that's `/audit-directory`'s job), and do **NOT** touch `changelog`: rotation is curation, not a
change to the listing, and logging it would flood every app's visible Change history. The audit trail
for rotation is `featuredAt` + the rotation PR itself (+ git history).

## 4. Validate

- `pnpm velite` must pass — it runs `velite build --strict`, validating every JSON against the schema
  and **exiting non-zero** on any error (the `featured ⇒ accentColor` refinement included). Then
  `pnpm typecheck`, `pnpm lint`, `pnpm build` must be clean. These are the **same gates CI runs**, so a
  clean local run means CI will pass.
- Sanity-check the result: exactly the intended count carry `featured: true`, each across a distinct
  category, each with an `accentColor` + today's `featuredAt`.

## 5. Open a PR + hand off (fire-and-forget)

- Create a branch `claude/rotate-featured-<date>`, commit, push, and open a PR into `main`. In the body,
  list the **new featured set** (slug · category) and the apps **rotated out**, note which categories
  this cycle covered, any "Needs an audit" apps, and flag if the open-PR check was skipped. **Confirm the
  PR exists** (read it back), then **enable squash auto-merge and END the run** — do **not** subscribe to the PR, watch CI,
  sleep, or schedule a check-in. The rotation is curation-only (touches `featured`/`featuredAt`/
  `accentColor`, fully reversible) and you already passed every CI gate locally, so GitHub merges it
  server-side once CI is green and deletes the branch; if CI fails the PR just stays open for the next
  run or a human.
- If a rotation landed in the last 5 days or its PR is still open, **do nothing** — no branch, no empty
  PR — and say so briefly.

Keep it reversible and on-brand: the Featured rail is the directory's shop window — 14 sharp, varied,
genuinely-worth-it picks every cycle.
