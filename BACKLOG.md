# Backlog

Single source of truth for "tracked but deferred" work. Distinct from the implementation plan and from the `CLAUDE.md` contract.

## Conventions

Tag every item with a category:

- **[user]** — needs your input, decision, or asset
- **[polish]** — deferred refinement; safe to ship without
- **[debt]** — workaround that should be unwound when adjacent code is next touched
- **[verify]** — sanity check / external confirmation before launch
- **[future]** — explicitly post-v2

Mark done with `- [x]` and move to the **Resolved** section. Inline `// TODO(category): <message>` comments in code should mirror an entry here when the action isn't purely code-local.

---

## Pre-launch blockers (user action required)

These gate a clean v2 launch. Everything else can ship without.

- [ ] **[user]** Set Vercel env vars (Production + Preview): `RESEND_API_KEY`, `CONTACT_TO_EMAIL=team@ignaite.app`, optional `CONTACT_FROM_EMAIL`, `NEXT_PUBLIC_SITE_URL=https://ignaite.app`. Without `RESEND_API_KEY` the contact form returns an "Email is offline" notice instead of submitting.
- [ ] **[user]** Verify the `ignaite.app` domain inside Resend (Settings → Domains) so the contact form can send from `Ignaite <hello@ignaite.app>`. Until verified, leave `CONTACT_FROM_EMAIL` unset and the form falls back to `onboarding@resend.dev`.
- [ ] **[user]** Confirm `team@ignaite.app` is actively monitored (the destination for every form submission). Optionally mirror submissions to a Telegram/Discord webhook on submit.
- [ ] **[user]** Swap the remaining `@blokzdev` links + displays for Ignaite-branded accounts once they exist. **Done:** X → `@ignaitelabs` (`data/brand.ts` `social.twitter` + the `&via=` share-attribution in `components/detail/use-share-model.ts`). **Remaining:** Telegram, LinkedIn, and `flow.page` in `data/brand.ts`/`app/(marketing)/contact/page.tsx`; the structural ones (`github.com/blokzdev` org, `g.dev/blokz`, the Play Store dev account) need real account migration, not just a URL edit. Internal `blokz:*` event/storage keys are non-user-facing and can stay.
- [ ] **[future]** Rebrand cutover leftovers — the operator is now **Ignaite Labs** and the dormant `/workflow` Blokz references were rebranded in the Ignaite Labs pass. Remaining when `/portfolio` is revived: rebrand `data/projects.ts` (portfolio) and the `next.config.ts` legacy slugs `blokz-oss`/`blokz-ai-incoming`. Internal event/storage keys `blokz:*` are non-user-facing and can stay; the `blokz.dev` inbound redirect is a real structural domain and stays.
- [ ] **[verify]** Confirm `public/app-ads.txt` is still required by Play Store ad SDKs (preserved verbatim from the legacy site).

### Search visibility (Iteration 13) — user actions

- [ ] **[user]** Verify **Google Search Console** as a **Domain property** (DNS TXT record at the registrar — covers apex + `www`), then submit `https://www.ignaite.app/sitemap.xml` (the sitemap index; Search Console then reports coverage per child: pages / categories / apps / compare / recipes). Record a baseline of indexed pages + impressions before the Compare work ships.
- [ ] **[user]** Verify **Bing Webmaster Tools** via "Import from Google Search Console" (one click once GSC is verified). Bing results feed ChatGPT search and Copilot. After verification, run a one-off full IndexNow submission: `node scripts/indexnow.mjs --all` (later deploys ping automatically via `.github/workflows/indexnow.yml`).
- [ ] **[user]** Brand-entity profiles named exactly **"Ignaite"** — the main lever against Google autocorrecting the name to "ignite": a LinkedIn company page, a Product Hunt launch, Crunchbase, and an X/GitHub org. Add each URL to `data/brand.ts` `entityProfiles` (Organization `sameAs`) once it exists.
- [ ] **[user]** Delete the leftover Supabase env vars in Vercel (the user layer was removed in #406); optionally delete the paused Supabase project.

## Pre-launch polish (optional, can ship without)

Things that would make the site feel more "us" before the world sees it.

- [ ] **[user]** Provide a vector SVG Ignaite logo (wordmark + monogram). Replace the legacy `cdn.glitch.global` PNG referenced in `data/brand.ts` with `/public/brand/logo.svg`. Affects nav, footer, manifest icon, OG.
- [ ] **[user]** Rewrite manifesto principles in `content/manifesto/principles.ts` to your voice. Four-card grid; ≤ 2 short sentences per principle.
- [ ] **[user]** Rewrite the hero headline block in `data/brand.ts` (`brand.headline.eyebrow / title / titleAccent / sub`) if the current copy doesn't ring true.
- [ ] **[user]** Workflow **artifact** copy — voice/tone polish. The narrative transcripts in `content/workflow/stages.ts` were revoiced to the founder register in K-3 (see Resolved); the 12 MDX artifacts under `content/workflow/artifacts/<product>/<type>.mdx` are still in their first-draft voice. Read them through and tune to your personal voice before launch (the structure + depth are done).
- [ ] **[user]** Decide on a real Cal.com (or alternative) scheduling URL and set the `SCHEDULE_URL` constant in `components/contact/contact-success.tsx` to render the "Book a call" button on form-success.
- [ ] **[future]** _(Portfolio dormant — these three are deferred while the blockchain heritage is unpublished; they only matter if/when the portfolio is revived.)_ Replace the blanket Play-Store developer-page URL in `data/projects.ts` with per-app deep links (`details?id=<packageId>`). Only `blockscan` carries a verified package id (`com.bdc.blockscan.app`).
- [ ] **[future]** Provide per-app download / review counts beyond Blockchair's confirmed 10K+ (portfolio-dormant).
- [ ] **[future]** Drop real 512×512 app icons under `public/projects/<slug>/icon.png` (portfolio-dormant). Also: confirm **WebSight**'s tagline/description + add real stars/forks stats in `data/projects.ts` before reviving the portfolio.

## Post-launch enhancements

Anything in this section is explicitly safe to defer to after v2 goes live.

### Spec data, Compare & search visibility (Iteration 13)

- [ ] **[user]** **Redirect `/apps/podcastle` → `/apps/async`** — Podcastle became Async and both were listed, so `podcastle` is archived (2027-01-01). Same fix as `le-chat`: a permanent redirect in `next.config.ts` (needs the user's OK), then remove the file.
- [ ] **[debt]** **`codex` and `openai-codex` overlap** — one covers Codex as a whole (category `agent`), the other only its CLI (category `ide`), and both link the same GitHub repo. Decide whether to keep both or fold the CLI into `codex`.
- [ ] **[user]** **Paste the new prompts into the three scheduled tasks** — "Ignaite : Discover Apps 2", "Ignaite: rotate featured apps" and "Ignaite : audit directory" carry an outdated copy of the rules, and only the account owner can edit them. The new prompts are in `docs/directory-playbook.md` and run the command files instead. The first two have been switched off since early Dec 2026, so they also need turning on.
- [ ] **[polish]** **Former-name field for renamed apps** — `cursor` is now "Grok Build" and `windsurf` is now "Devin Desktop" (slugs kept). The old names live in `tagline` + `tags` so search still finds them, but page titles ("Grok Build vs Devin Desktop") drop the name most people search for. Consider an optional `formerly` field that titles, search and JSON-LD `alternateName` can read.
- [ ] **[debt]** **`grok` vendor** — still "xAI"; grok.com's footer now reads "SpaceX Super Intelligence LLC", and Grok, Grok Build and Grok Bot share one subscription. Re-verify with `/audit-directory grok`.
- [ ] **[verify]** **Audit routine can finish without opening its PR** — the 2026-12-27 run pushed `claude/audit-directory-2026-12-27` but opened no PR, so its fixes sat unpublished until #467. The cause is unknown. Since 2027-01-01 the routine must confirm the PR exists before it ends; check that the 2027-01-03 run (the first at 50 listings) opened and merged one.
- [ ] **[debt]** **Analytics listings left out of / flagged by the spec fill** (analytics spec PR) — `/audit-directory --category analytics`: **no facts** — `definite` (every page returns Vercel 402 DEPLOYMENT_DISABLED → liveness check / archive), `fabi` ("Fabi.ai is joining Omni!"; /pricing + /blog 404 → likely wind-down), `julius` (Cloudflare challenge; now "Your AI Workspace" incl. slides/sites/images/video → re-describe). **Pivots / renames:** `akkio` ("AI agents for media teams"; /pricing → demo), `nomic-atlas` (Nomic now an AEC-firm workspace; Atlas = "Nomic Developer Platform"), `paradigm` ("knowledge layer for financial firms"), `zerve` ("Superagents … for Investment Research"), `zenlytic` ("Zenlytic by Chord" → vendor), `databricks-genie` (Genie Spaces → "Genie Agents"), `powerdrill` ("Powerdrill Bloom"), `vanna` (hosted services shut down; OSS library remains → tier/description). **Tier drift:** `golden-analytics` + `paradigm` (listed freemium; no free plan → `paid`), `defog` (enterprise-only pricing vs free API key in docs; © 2024 footers), `zerve` (pricing page vs docs conflict). Dropped on review: Basedash price (billing unstated), PostHog retention (logs vs events). Querio's Core plan states two different prices on one page.
- [ ] **[debt]** **Vector-DB listings left out of / flagged by the spec fill** (vector-db spec PR) — `/audit-directory --category vector-db`:
  - **Skipped:** `marqo` (pivoted to e-commerce search; the "Marqo Classic" vector engine is deprecated → archive or re-point), `pgvector` (its only official page is on GitHub, not fetchable this session).
  - **Shutdown:** `chroma` (Chroma Cloud shut down — reads stopped 2026-12-22; team joining Replit; OSS facts only; tier freemium → `free`), `lancedb` (cloud plan gone: OSS + contact-sales).
  - **Moves / positioning:** `deep-lake` (now deeplake.ai, "Continual Learning Infrastructure"), `topk` ("Frontier Retrieval Stack"), `zilliz-cloud` ("Vector Lakebase").
  - **Possibly dormant:** `myscale` (docs stop Nov 2024), `lantern` (© 2024).
  - **Tier drift:** `aperturedb` (trial + eval licence only), `topk` (one-time $10 credits) — both listed freemium.
  - **Security advisory:** Milvus 3.0 PyMilvus releases flagged for malicious code — check the `milvus` listing.
  - **Dropped on review:** Milvus soc2 (Zilliz's attestation); TopK soc2 (vendor states both Type I and Type II).
  - **Pending a GitHub-capable session:** `txtai` docs are on GitHub Pages.
- [ ] **[debt]** **Finance listings left out of / flagged by the spec fill** (finance spec PR) — `/audit-directory --category finance`: **skipped** — `brightwave` (now "an agent infrastructure company"; research engine open-sourced as Tidebreak; /pricing 404 → re-scope or archive), `parcha` ("Parcha is now Grep AI" — original product line retired → archive or repoint to grep.ai), `finic` (pivot to a usage-priced fraud / financial-crime risk-scoring API → re-scope). **Outage:** `shortcut` (shortcut.ai offline after a security incident announced 2026-12-09; no restore date → status review). **No facts:** `cleo`, `fiscal-ai` (Cloudflare / Vercel bot challenges). **Ownership / renames:** `brex` (wholly owned subsidiary of Capital One), `rogo` (rogo.ai → rogo.com — URL), `concourse` (concourse.co → concourse.ai — URL), `roe-ai` (now fraud/AML/compliance agents), `truewind` ("AI Accounting Agents for Sage Intacct & QBO"), `endex` ("AI office suite"), `hebbia`/`daloopa` funding banners (context only). **Tier drift:** `puzzle` + `concourse` (listed freemium; trial only → `paid`), `finic` (listed paid; one-time $5 credit). **Blocked:** trust.ramp.com, trust.rogo.ai (403).
- [ ] **[debt]** **Automation listings left out of / flagged by the spec fill** (automation spec PR) — `/audit-directory --category automation`: `google-opal` ("opal.google has been turned down as of November 17, 2026"; graduated to skills in Gemini → archive), `pipedream` (security incident Dec 3 2026 took the service down; Workflows + String shut down 2027-03-31 — company now focused on Pipedream Connect → re-describe), `bardeen` (pivoted to a credit-based lead-sourcing scraper), `mindstudio` ("MindStudio is now Remy" → rename/re-describe), `stackai` (acquired by Asana), `gumloop` (agents-first; workflows legacy), `lindy` (Slack-native AI teammate), `relevance-ai` (sales-only; "Factories"), `sema4-ai` (site blocks automated access; v3 product change), `make` (www.make.com blocks automated access — price/compliance unverified). Tier drift: `gumloop`, `lindy`, `mindstudio`, `skyvern`, `nova-act` (no permanent free plan → likely `paid`), `tray-ai` (now has a permanent free plan → `freemium`). Verify by hand: `skyvern` HIPAA (pricing page vs Terms §7.3), `tinyfish` SOC 2 (blog posts disagree).
- [ ] **[verify]** **8-week checkpoint** after the Compare work ships: per typed sitemap, GSC/Bing indexed vs submitted and impressions by page template (category / app / compare / alternatives). Decide the next wave of curated "X vs Y" pages from the data.
- [ ] **[polish]** **`/fill-specs` never reaches its stop condition** — with no argument it picks the category with the fewest listings at ≥70% coverage, but many listings can't get there because their vendors don't publish enough, so it would keep re-researching them. Run it with an explicit category, and don't schedule it, until the picker only counts listings that have no spec data at all (`.claude/commands/fill-specs.md` §1).
- [ ] **[polish]** **Pair waves** (C2b): `/compare/<a>-vs-<b>` pages now exist only for alternatives-graph pairs passing the spec gate (`PAIR_MIN_FEATURE_COVERAGE` 0.6, `PAIR_MIN_SHARED_FACTS` 8) — 75 at launch, all in the pilot categories — capped at `PAIR_WAVE_CAP` 150 by demand (`lib/tools/comparisons.ts`). As `/fill-specs` covers more categories more pairs qualify automatically; once the cap binds, raising it is the next-wave decision (use the 8-week GSC data). The other ~3,100 graph pairs 307 into `/compare?apps=a,b` (temporary on purpose — they re-qualify as data fills in).
- [ ] **[debt]** **3D listings left out of / flagged by the spec fill** (3d spec PR) — `/audit-directory --category 3d`:
  - **Blocked:** `meshy` (Cloudflare 403).
  - **Tier drift:** `cartwheel` is listed freemium, but its entry tier is Pay As You Go with a 100-credit lifetime cap, and there is no free plan → `paid`.
  - **Positioning:**
    - `cartwheel` now calls itself an "AI research lab" (motion foundation models).
    - `kaedim` now sells custom plans only.
    - `tripo`'s operator is Holymolly Limited → vendor.
  - **Dropped on review:** `tripo` commercial-free — it was inferred from a public-domain waiver on free outputs.
- [ ] **[debt]** **Infra listings left out of / flagged by the spec fill** (infra spec PR) — `/audit-directory --category infra`: **shutdown** — `runloop` (runloop.ai 301s to openai.com/codex; docs banner "winding down its services … through November 13, 2026" → archive). **Acquisitions / moves:** `cerebrium` ("now part of Akamai!"; docs moved to cerebrium.ai/docs), `daytona` (v2 docs at daytona.com/docs), `skypilot` (docs moved to docs.skypilot.ai; sells a managed SkyPilot Platform), `prime-intellect` (repositioned as a "model factory"; compute still sold), `tabstack` (built by Mozilla). **Tier drift:** `beam` + `steel` + `tabstack` + `hyperbrowser` (listed freemium; no permanent free plan — paid / one-time credits → `paid`), `blaxel` + `daytona` (freemium; sign-up credits only — borderline), `cerebrium` + `truefoundry` (listed paid; vendor has a free plan → `freemium`). Steel plans renamed Launch/Scale/Enterprise. **Blocked:** trust.daytona.io (Cloudflare), trust.mintlify.com (403). Dropped: LiveKit `trains-on-data` (policy is ambiguous).
- [ ] **[debt]** **Gaming listings left out of / flagged by the spec fill** (gaming spec PR) — `/audit-directory --category gaming`: **skipped (identity drift)** — `charisma-ai` (charisma.ai 301s to charismatic.studio, a TV/film/ads production studio → archive or re-categorise), `series-ai` (Rho Engine gone; company now runs the RUN creator hub → re-point or archive). **Blocked:** `scenario` (Vercel checkpoint 429). **Moves / positioning:** `voyage` (main domain now voyage.io), `convai` ("Spatial AI for work"; Roblox + Discord integrations discontinued), `decart` ("The Live AI Lab"), `hidden-door` (creator/IP platform; FAQ says art is hand-drawn), `layer-ai` (game studios + e-commerce), `artificial-agency` (acquired Reflection Tree, Apr 2026), `ai-dungeon` (Steam app retired 2024 — homepage still says Steam → platforms). **Tier drift:** `convai` + `ludo-ai` + `ludus` (listed freemium; one-time credits / trial only → `paid`). Dropped on review: Atlas + Ludo custom-training, Promethean + Decart game-content, Rosebud game-engines (none stated directly). Prices: Atlas in EUR incl. VAT; Rosebud + Hidden Door prices are JS-only.
- [ ] **[debt]** **Legal listings left out of / flagged by the spec fill** (legal spec PR) — `/audit-directory --category legal`: **skipped** — `robin-ai` (robinai.com unreachable 2026-12-09; press: distressed sale Oct 2025, managed-services arm bought by Scissero Dec 2025 → likely archive), `norm-ai` (pivot: "AI-native professional services firms" — Norm Law + Norm Compliance → re-scope), `lawhive` (now "a global, AI-native law firm" + Lawhive MSO → category check; no facts). **Renames / ownership:** `lexis-ai` (renamed "Lexis+ with Protégé" Feb 2026 → display name), `gavel` (acquired by Relativity 2026-06-12; Gavel Exec in Relativity aiR), `filevine` (now branded around LOIS), `spellbook` (spellbook.legal → spellbook.com — URL), `orbital-witness` (brand now "Orbital" at orbital.tech), `definely` (Draft → Read), `darrow` ("AI research lab" — Legal Exposure Management), `eudia` (+ procurement & government acquisition), `eve` ("EveOS"), `cocounsel` (Thomson Reuters CoCounsel family). **Tier drift:** `gavel` (listed freemium; trial / 25 free queries only → `paid`?), `filevine` (LOIS Explore called both free tier and trial — decide), `legora` (privacy policy mentions self-serve subscriptions — check for a self-serve plan). **Blocked:** trust.lexisnexis.com, trust.harvey.ai, trust.gc.ai, trust.definely.com, trust.eudia.com, support.filevine.com (403).
- [ ] **[debt]** **MCP listings left out of / flagged by the spec fill** (mcp spec PR) — `/audit-directory --category mcp`: **skipped (identity drift)** — `gram` (getgram.ai 301s to ai.speakeasy.com; now Speakeasy "AI Control Plane", pay-as-you-go → rename/re-point), `klavis-ai` (now RL environments / training data for AI labs; MCP docs "Legacy" → re-categorise or archive). **Renames / repositioning:** `fastmcp` (hosted "FastMCP Gateway, formerly Horizon" by Prefect), `mcp-use` (company now "Manufact"), `toolhouse` (no-code "AI workers"; its own MCP server no longer documented), `metamcp` (cloud version outdated — v2 self-host only), `nango` (Connection MCP deprecated; now 1,800+ APIs), `playwright-mcp` (now 70+ tools), `docker-mcp` (Toolkit Beta, classic UI only; gateway in invite-only "AI Governance"), `glama` (inference secondary category looks stale — Router is now an MCP gateway). **Tier drift:** `mcpjam` + `desktop-commander` (listed free; paid Pro plans exist → `freemium`), `toolhouse` (listed freemium; no permanent free plan), `pulsemcp` (paid Pro on waitlist). Licenses for GitHub-hosted listings not recorded (github.com blocked for the research session).
- [ ] **[debt]** **Productivity listings left out of / flagged by the spec fill** (productivity spec PR) — `/audit-directory --category productivity`: `mem` (shuts down Jan 15 2027; read-only from Dec 18 2026 → archive), `magical` (pivoted to "AI Agents for Healthcare Operations"; text expander gone → re-describe/re-categorize), `reflect` (now "Reflect Open", MIT-licensed local-Markdown app; Mac app free → re-describe, tier likely `freemium`/`free`), `eightify` + `glasp` (sites block automated access — no facts), `taskade` (pivoted to AI app building, Genesis/EVE), `reclaim` (now Dropbox-owned), `macro` (now AGPLv3 open source → `openSource: true`). Tier drift: `fyxer` (has a permanent Free plan → `freemium`), `shortwave` (Free plan → `freemium`), `goblin-tools` (sells Pro → `freemium`). Verify by hand: `cora` training claim (homepage vs privacy policy conflict), `motion` training claim (security page vs privacy policy).
- [ ] **[polish]** **Prune** curated "X vs Y" pages with zero impressions after ~4 months (redirect them into `/compare?apps=a,b` like the retired pairs).
- [ ] **[debt]** **Memory listings left out of / flagged by the spec fill** (memory spec PR) — `/audit-directory --category memory`: **shutdowns** — `graphlit` (sunset page: "winding down active product operations. New customer signups are closed" → archive), `memobase` (site 404 / dashboard 522; docs still up → confirm + archive), `memvid` (memvid.com returns Vercel 402 DEPLOYMENT_DISABLED; docs up → liveness check). **Skipped (identity drift):** `byterover` (now pay-per-search: "Is this a memory for my agent? No. It is search."), `memu` (memu.so is a JS-only console; now cross-agent personal memory via adapters, no public API; marketing site memu.pro → re-point/re-describe). **Blocked:** `letta` (Cloudflare). **Renames / repositioning:** `hindsight` (Vectorize → Hindsight AI → url/vendor), `papr` (homepage now an AI app-builder; memory API = "Papr Memory" on platform.papr.ai), `hyperspell` ("company brain"), `evermind` (EverOS), `memori` (gateway on the inference path; paid = contact-sales), `zep` ("enterprise context layer"), `screenpipe` (entity formerly Mediar, Inc.), `supermemory` (engine not open source → check `openSource`; API v3/v4 shut down 2026-12-31). **Tier drift:** `pieces` (listed freemium; FAQ "Is Pieces free to use? No." → `paid`), `mem0` (Starter/Growth/Pro no longer sold; free + usage + custom), `memmachine` (listed free; hosted console without published pricing). Licenses for GitHub-hosted projects not recorded (github.com blocked for the research session).
- [ ] **[debt]** **Design listings left out of / flagged by the spec fill** (design spec PR) — `/audit-directory --category design`: **blocked to automated access, no facts** — `looka` (Cloudflare), `canva` pricing (Cloudflare; only canva.dev API facts kept), `adobe-express` (adobe.com Akamai 403 on re-verify, all pricing facts dropped); `visily` (every www URL 302s to the JS-only app — check the listing URL by hand); `khroma` (single page, nothing verifiable; `free` tier unconfirmed). **Drift / pivots:** `relume` (relume.io → relume.ai; now an AI site builder with Launch hosting), `subframe` (now a desktop app — canvas + Claude Code/Codex agent), `onlook` (free OSS desktop app driving Claude Code/Codex; paid = teams-only), `playground` (pivoted from image generator to template graphic-design studio; Meta Muse Image default), `microsoft-designer` (old editor retired Oct 2025, brand kits removed; personal non-commercial use only), `google-stitch` (stitch.withgoogle.com → stitch.google.com; `free` tier unconfirmed), `eraser` (now an "AI-native architecture platform"; Starter closed to new teams).
- [ ] **[polish]** `/about` hero heading still SSRs with `opacity: 0` word spans (`components/hero/hero-copy.tsx`) — text extraction is fixed (real spaces), but a no-JS visitor sees an empty heading until hydration. Consider a CSS-only entrance so the SSR state is visible.
- [ ] **[debt]** **Audio listings left out of / flagged by the spec fill** (audio spec PR) — `/audit-directory --category audio`: `async` (repositioned as a chat-based AI video editor → check category; its old name `podcastle` is archived as a duplicate). **Blocked to automated access:** `alitu` (Cloudflare, no facts), `happyscribe` (marketing/help/trust sites Cloudflare — only API-docs facts; plans/SSO/SOC 2 unverified), `adobe-podcast` (helpx/adobe.com 403). **Drift:** `adobe-podcast` Premium now sold only via Firefly Pro; `audioshake` listed freemium but no permanent free plan found (10 signup credits); `krisp` pricing page shows a 7-day trial then Core $16/user-mo (no permanent free plan — re-check its existing plans) and its FAQ says the Meeting Assistant has no API (re-check existing `api`); `good-tape` free plan → 1-hour free trial (FAQ still says "Good Tape Free"); `gaudio-studio` free trial only, commercial use needs permission; `kits-ai` privacy policy redirects to splice.com (possible Splice acquisition — confirm); `moises` API sold under sister brand Music AI.
- [ ] **[debt]** **Sales listings flagged by the spec fill** (sales spec PR) — `/audit-directory --category sales`: **no facts** — `aomni` (aomni.com 308-redirects to heybento.ai — "Bento", a general AI subscription from Aomni's founder → archive or re-list). **Acquisitions / pivots:** `common-room` (Zoom agreed to acquire — July 2026; all plans via demo), `unify` (relaunched June 2026 as a self-serve chat-first outbound agent), `regie` (now sells RegieGO self-serve app + CRM; RegieOne legacy), `11x` (products renamed: Alice → 11x Outbound, Julian → 11x Inbound), `salesloft` (shared Clari/Salesloft trust center; documents the 2025 Drift incident). **Tier drift:** `unify` + `regie` (listed `paid`; permanent $0 Free plan → `freemium`), `day-ai` (listed freemium; Free tier only inside a paid workspace → `paid`), `rox` ("Start free" — trial vs plan unclear). **Blocked:** trust.11x.ai, trust.artisan.co, trust.nooks.ai (Cloudflare 403).
- [ ] **[debt]** **Support listings flagged by the spec fill** (support spec PR) — `/audit-directory --category support`: **no facts** — `aisera` (aisera.com redirects to Automation Anywhere: "Aisera is now part of Automation Anywhere" → url/vendor). **Acquisitions / renames:** `cognigy` (now "NiCE Cognigy"), `forethought` (its subprocessor page says it is part of the Zendesk Group → vendor/insight). **Pivots:** `crescendo` (now an "AI-native CX platform"; /pricing redirects home), `wonderful` ("The Enterprise AI OS" — its `voice` secondary category may no longer fit), `parahelp` (support system coordinating customer + coding agents; early access), `siena` ("Siena OS" with its own helpdesk), `inkeep` (agent builder; /pricing 404 → docs.inkeep.com/pricing). **Tier drift:** `chatbase` (listed freemium; pricing page shows no free plan → `paid`). **Blocked:** www.ada.cx + security.ada.cx (Cloudflare), devrev.ai (Vercel checkpoint) + security.devrev.ai, support.forethought.ai, trust.aisera.com, trust.asapp.com, trust.cresta.com, trust.parloa.com. Unverified competitor claim: "Fin (now part of Salesforce)" on Lorikeet's pages — Intercom still presents Fin as its own.
- [ ] **[debt]** **Marketing listings flagged by the spec fill** (marketing spec PR) — `/audit-directory --category marketing`: **skipped (identity drift)** — `lavender` (acquired by ZoomInfo, Dec 2026; the email coach retires 2026-12-31 → archive), `mutiny` (CRO/personalization product retired; now a sales notetaker → re-describe or archive). **No facts:** `6sense` (Cloudflare challenge), `renesandro` (TLS reset / 503 on every host → liveness check). **Pivots / ownership:** `writesonic` (now an "AI Search Visibility Platform"), `typeface` ("Orchestration Engine", sales-led), `profound` (self-serve plans retired Sept 2026; Enterprise-only), `topview` ("AI Video Agent"), `copy-ai` (help center under Fullcast → likely acquired), `surfer-seo` (now part of the "Positive" group → vendor field). **Tier drift:** `topview` (listed freemium; no free plan on the pricing page), `airops` (free-plan evidence conflicts). **Dropped prices:** `creatify` (monthly price only inferable from a strike-through), `evertune` ($60 Starter billing period unlabelled). Surfer / Topview / Writesonic prices recorded at the annual-billed rate (monthly figure not in visible text).
- [ ] **[debt]** **Observability listings flagged by the spec fill** (observability spec PR) — `/audit-directory --category observability`: **skipped (identity drift)** — `galileo` (now "Splunk Agent Observability" as of 2026-08-07; galileo.ai 301s to splunk.com, which blocks automated access → rename/re-point or archive). **Acquisitions / successors:** `langfuse` (joined ClickHouse), `helicone` (now part of Experiential Labs), `traceloop` (joining ServiceNow), `wandb-weave` (W&B under CoreWeave; docs call CoreWeave Agent Lens "the successor to Weave"; pricing now "CoreWeave Forge"), `respan` (= renamed Keywords AI; homepage now pitches foundation models). **Shutdowns / pivots:** `evidently-ai` (Evidently Cloud SaaS discontinued — OSS self-host only → tier `free`, deployment `self-host`), `latitude` (V2 is agent observability; V1 prompt manager retiring; site says MIT, repo LICENSE says LGPL-3.0 — license fact dropped), `langtrace` (marketing site 404s; docs/app alive → liveness check; price dropped as possibly stale), `lunary` (repo LICENSE 404 — possibly closed-sourced → re-check `openSource`; free cloud workspace "temporary"). **Tier drift:** `fiddler-ai` (listed paid; pricing page now shows a Free plan → `freemium`), `arize-phoenix` (Phoenix itself is free/ELv2; the paid tier is Arize AX → `free` or explain). LangWatch prices shown only in EUR server-side.
- [ ] **[debt]** **Voice listings left out of the spec fill for identity drift** (PR #412) — run `/audit-directory --category voice` on these before filling them: `lmnt` (lmnt.com says it has shut down → archive), `lovo` (every lovo.ai host returns Vercel `DEPLOYMENT_DISABLED` → verify, likely archive), `hume-ai` (Octave TTS / EVI discontinued; docs redirect to "Audio Decisions" → re-describe or archive), `resemble-ai` (stopped voice generation; now deepfake detection → re-categorize), `podcastle` (rebranded to Async, podcastle.ai → async.com; check overlap with the existing `async` listing → merge or archive), `wonderful` (repositioned), `soundhound-ai` (acquired LivePerson; product now OASYS), `sesame` (now a "personal agents" app with paid Plus/Pro tiers).
- [ ] **[debt]** **Voice pricing-tier drift** surfaced by the spec research (PR #412; `freeTier` was left unset rather than forced): `gladia`, `corti`, `deepgram`, `krisp`, `pyannoteai`, `ace-studio`, `bland-ai`, `respeecher`, `retell-ai`, `smallest-ai`, `speechmatics`, `vapi`, `voiceflow` have no permanent free plan (one-time credits or trials only) → likely `pricing: "paid"`; `synthflow` is now enterprise-only. Also `turboscribe` (site behind a bot challenge; pricing unverified), and vendor changes worth a refresh: `pipecat` (team joining Deepgram), `kits-ai` (part of Splice), `polyai` (now self-serve from $49/mo), `cognigy` (now NiCE Cognigy). Fix via `/audit-directory` with a `changelog` entry each.
- [ ] **[debt]** **Inference listings left out of / flagged by the spec fill** (inference spec PR) — `/audit-directory --category inference`: **skipped** — `portkey` (now "Prisma AIRS AI Gateway" from Palo Alto Networks; pricing redirects to a PANW contact form — rename/re-vendor or archive), `inception-labs` (Mercury API winding down; requests stop after **2026-12-28** → archive then). **Pivots / renames:** `lambda` (Inference API winding down; lambda.ai → lambda.com), `lm-studio` (now "LM Studio Bionic" agent + paid Bionic+/Pro plans → tier `free` → `freemium`), `morph` + `relace` (now general open-weight inference providers, beyond fast-apply), `hyperbolic` (inference rebranded "Flux"; free tier can't use inference → `paid`?), `minimax` (video → H3 family, Hailuo legacy), `liquid-ai` (LEAP deprecated), `replicate` (now part of Cloudflare), `coreweave` (W&B → "CoreWeave Forge", which has a Free plan). **Tier drift (listed `freemium`, no permanent free plan found — one-time credits/PAYG):** `baseten`, `cerebras`, `replicate`, `runware`, `sambanova`, `together-ai`, `tinfoil`, `relace`, `minimax`; check `fal`, `fireworks-ai`. **Blocked:** `morph` (Vercel checkpoint — docs-only facts), Nebius Token Factory price list (Cloudflare). Registry: Crusoe lists NVIDIA Vera Rubin — consider a `rubin` `gpu-types` option.
- [ ] **[debt]** **Science listings left out of / flagged by the spec fill** (science spec PR) — `/audit-directory --category science`: **skipped (identity drift)** — `futurehouse` (platform.futurehouse.org 301s to Edison Scientific, a for-profit spinout; FutureHouse is now a nonprofit lab → archive/re-point), `autoscience` (listing describes the "Carl" AI-scientist lab; now "Mira", an ML-research agent on customer code), `basecamp-research` (listing = protein database; now therapeutic-design models + own pipeline). **Acquisitions / moves:** `evolutionaryscale` (now part of Biohub; models at biohub.ai → url/vendor; ESM3-open now MIT — listing says non-commercial), `bionemo` (url redirects to NVIDIA's HCLS page), `chai-discovery` (free Chai-1 server shuts 2027-02-01; vendor says Chai-1 weights Apache 2.0 — listing says non-commercial), `causaly` (new "Causaly Work"), `potato` (now leads with assay optimization), `profluent` (Design Studio research preview, Dec 2026). **Tier drift:** `benchsci` (listed paid; free Academic plan → `freemium`), `microsoft-discovery` (listed paid; desktop app free to download), `evolutionaryscale` (freemium; only free credits found → `free`?). Availability dropped where it was inferred rather than stated (benchsci, insilico-medicine, periodic-labs, profluent).
- [ ] **[debt]** **Assistant listings left out of the spec fill for identity drift** (assistant spec PR) — `/audit-directory --category assistant` first: `chatgpt-atlas` (OpenAI help: "ChatGPT Atlas has been retired" → archive), `khoj` (Khoj Cloud sunset Apr 15 2026; OSS self-host only → `pricing: "free"`, re-describe), `stepfun` (stepfun.ai now redirects to the developer API platform → re-categorize toward `inference`), `highlight-ai` (repositioned as "Highlight for Work", Pro $35), `leon` (mid-rewrite to 2.0; docs frozen at 1.0 beta).
- [ ] **[debt]** **Assistant pricing-tier / vendor drift** from the same research (`freeTier` left unset where it contradicted the tier): `abacus-ai` (no free plan → `paid`), `cherry-studio` (no self-serve paid tier → `free`), `fellou` (paid plans from $19 → `freemium`), `doubao` (reported paid tiers; unverified), `opera-neon` (now has a free plan → `freemium`), `qwen-chat` (credit plans in the app → `freemium`), `meta-ai` (Meta One paid plans → `freemium`; model is now Muse, not Llama), `sana` (enterprise-only; part of Workday), `genspark` (free credits stop at a lifetime cap). Vendor changes: `onyx` (joining Zoom), `poke` (joining Cognition), `librechat` (joining ClickHouse), `monica` (Butterfly Effect), `microsoft-copilot` (merged with M365 Copilot; copilot.com), `grok` (sold via "The X Subscription"), `maxai` (canonical domain maxai.co), `glarity` (stale model list), `quark` (repositioned as an AI browser). Verify by hand: `gamma` DPA (GDPR annex suspected; page blocks fetchers), `sider` + `merlin-ai` (sites block fetchers; facts from store listings only).
- [ ] **[debt]** **Data-ops listings flagged by the spec fill** (data-ops spec PR) — `/audit-directory --category data-ops`: **pivots / renames / ownership** — `labelbox` (now leads with Recursion/Horizon/Terra; labeling platform lives on under Horizon docs; /pricing 404 — review description/category), `llamaparse` (LlamaCloud renamed to LlamaParse), `crawl4ai` (now "Crawl4AI Cloud", a paid hosted API + free OSS → tier `free` → `freemium`), `snorkel-ai` (now expert data development for frontier labs, not Snorkel Flow), `rossum` (acquired by Coupa), `nanonets` (repositioned as an agent platform; credit billing), `maia` (Matillion's platform), `dvc` (docs link lakeFS as a "sister project" — confirm ownership), `cocoindex` (paid CocoIndex Plus alongside Apache-2.0 core), `lakefs` (Community now under Business Source License — check `openSource`). **Tier drift (listed `freemium`, no permanent free plan found — one-time credits / trial only):** `datalab`, `extend`, `kili-technology`, `mindee`, `nanonets`, `reducto`, `unstructured` (hosted); check `pulse`, `scrapegraphai` (pricing page vs docs disagree: $20 vs $17 Starter). **Blocked:** dvc.org + lakefs.io marketing sites (403 — docs-only facts), security.snorkel.ai (bot challenge).
- [ ] **[debt]** **Real-estate listings left out of / flagged by the spec fill** (real-estate spec PR) — `/audit-directory --category real-estate`:
  - **Skipped (acquired):** `cadastral` — Legora acquired it on 2026-06-02 and cadastral.ai now 301s to legora.com → archive or re-point.
  - **Acquisitions (facts kept):**
    - `cherre` — RealPage, 2026-07-14 → vendor.
    - `matterport` — CoStar; now "Matterport, LLC".
  - **Renames / moves:**
    - `structurely` — now **21X** at 21xai.com, a multi-industry AI-agent platform → name, url, tagline.
    - `virtual-staging-ai` — docs moved to docs.virtualstagingai.app.
    - `saleswise` — single $39 Unlimited plan; pricing lives on the homepage.
  - **Tier drift:**
    - `archistar` — listed paid; its FAQ says there is a free plan → `freemium`.
    - `collov-ai` — listed freemium; only one-time trials → `paid`.
  - **Dropped on review:** `restb-ai` gdpr-dpa — processor clauses in its terms, not a DPA.
  - **Pricing notes:**
    - Archistar's A$95 plan covers Australia only.
    - Housecanary states two property counts (136M vs 122M), so the count is omitted.
  - **Blocked:** `lofty` help site (Cloudflare 403).
  - **Healthcare pages gone:** `eliseai`'s healthcare pages now return 404.
- [ ] **[debt]** **Video listings left out of / flagged by the spec fill** (video spec PR) — `/audit-directory --category video`: `moonvalley` (app.moonvalley.com returns 503 DEPLOYMENT_PAUSED, pricing 404 → verify, likely archive), `odyssey` (odyssey.ml → odyssey.systems; pivoted to "foundation world models" → re-describe/re-categorize), `argil` (pivoted to a video agent "Director"), `hedra` (now an inference/compute company; avatar app = Hedra Play/Studio), `viggle` (now a hub for third-party models), `luma-dream-machine` (Dream Machine name gone → "Luma Agents"; listed `freemium` but no free plan → likely `paid`), `submagic` (no free plan → `paid`), `odyssey` (listed `free`; API is paid). Domain moves: `runway` (runway.com), `google-flow` (flow.google.com). Unverified prices (client-rendered): `kling`, `pixverse`, `hailuo-ai`, `vidu`, `vizard`, `wan`, `hedra`, `genmo`; `tavus` existing `plans` worth a re-check (hidden legacy plan grids on its pricing page).
- [ ] **[polish]** **"What it does" column for fragmented categories** (PR D review): `audio`, `finance` and `real-estate` mix sub-segments (podcast editing vs stems vs transcription; close/accounting vs research; data APIs vs agent CRMs vs staging), so each spec column fills only one slice and the 60% coverage gate hides most of them. Render a capabilities-derived column (primary `capabilities[]` labels) on those category tables so every row still says something comparable. `lib/specs/category-model.ts`.
- [ ] **[polish]** **Velite consistency warnings between spec facts and listing fields** (PR D review): warn when `specs.deployment-options` contradicts the listing `deployment` (cloud/single-tenant only → `cloud`; self-host/library only → `self-host`; local only → `local`; cloud + self-host/byoc/local → `hybrid`), when `mcp-client`/`mcp-server` disagree with `mcp-role` on the same listing, and when a spec feature contradicts a capability (`noise-removal` ↔ `audio-cleanup`, `data-labeling` ↔ `data-labeling`). `velite.config.ts` advisory block.
- [ ] **[debt]** **Eval listings left out of / flagged by the spec fill** (eval spec PR) — `/audit-directory --category eval`: **skipped → archive / re-scope** — `atla` (Atla Insights shut down 2026-02-16 per its own SDK README; site unreachable → archive), `patronus-ai` (eval platform retired — docs say "retired and no longer offered"; now "a behavioral research lab" → archive), `agenta` (v2 pivot to an agent/automation workspace; eval behind "developer mode" → re-scope). **No facts:** `lmarena` (now arena.ai — Cloudflare challenge; rename to Arena + URL), `deepchecks` (deepchecks.com empty replies + docs bot challenge). **Down / unverified:** `freeplay` (freeplay.ai "Site not found" 404 on 2026-12-09; docs live), `athina` (athina.ai TLS failure + 503; docs live — liveness check). **Ownership / renames:** `promptfoo` (now part of OpenAI, stays open source), `maxim-ai` (homepage now Bifrost gateway; evals at getmaxim.ai/evals — URL), `ragas` (org now Vibrant Labs; repo vibrantlabsai/ragas), `inspect-ai` (UK AISI + Meridian Labs), `hamming` ("security layer for voice and chat agents"). **Tier drift:** `iris-eval` (listed freemium; no paid version → `free`), `okareo` (listed freemium; trial only → `paid`), `deepeval` (listed freemium; paid tier is the separate Confident AI → `free`), `promptfoo` (`free` fine; Enterprise by quote).
- [ ] **[debt]** **Search listings left out of / flagged by the spec fill** (search spec PR) — `/audit-directory --category search`: `globe-explorer` (domain now a GoDaddy for-sale page → archive), `wiseone` (no DNS A record; extension page empty → likely archive), `zeroentropy` (domain on a mismatched Squarespace host, 503 → re-check, maybe archive), `phind` (phind.com behind a bot challenge; third parties report the search service ended Jan 2026 → verify, likely archive), `dropbox-dash` ("Dash is retiring on February 12, 2027" → schedule archive). Vendor changes: `jina-ai` (acquired by Elastic), `voyage-ai` (a MongoDB company), `ragie` (acquired by Ticketmaster), `tavily` (part of Nebius), `guru` (sales-only "platform + expertise" package), `yahoo-scout` (Yahoo Search app renamed Scout). Tier drift: `valyu` (listed `paid`; has a permanent free plan → `freemium`), `mixedbread` (free plan is one-time credits → likely `paid`), `kagi` (100-search trial only; `paid` holds). `you-com` blocks automated access — pricing/compliance unverified.
- [ ] **[debt]** **Listing drift spotted while designing the 40 category attribute sets** (PR D) — `/audit-directory` each: `fetcher` (fetcher.ai → juicebox.ai), `vanna` (hosted service shut down; OSS library only), `fabi-ai` (joining Omni), `forethought` (now part of Zendesk), `prompt-security` (now SentinelOne), `charisma-ai` (domain → charismatic.studio, an AI production studio), `freepik` (pricing → magnific.com), `predibase` (→ Rubrik Agent Cloud), `smithery` (part of Arcade; MCP proxy shut down), `klavis` (docs now describe RL environments, not MCP), `lamini` (site returning 503).
- [ ] **[debt]** **Music listings left out of / flagged by the spec fill** (music spec PR) — `/audit-directory --category music`: **skipped (identity drift)** — `riffusion` (riffusion.com 301s via producer.ai to flowmusic.app — now "Google Flow Music" on Lyria 3.5 → rename/re-point or archive). **Shutdowns / no facts:** `soundful` ("Soundful Studio will no longer be available to the public" → archive), `sonauto` (rebranded Treblo; treblo.com Cloudflare-blocks → rename/re-point), `synthesizer-v` (dreamtonics.com Cloudflare challenge), `boomy` (pages render only a title), `endel` (no public pricing; help center 403). **Pivots:** `udio` (after the UMG partnership, downloads of audio/stems are disabled), `cassetteai` (now a developer API from Pixl Technologies, served via fal), `cyanite` (tagging/search/AI-detection, not generation — category fit?). **Tier drift:** `brain-fm` + `cassetteai` + `lemonaide` + `soundraw` (listed freemium; trial/paid only → `paid`), `soundverse` (free = one-time trial tokens), `splice` (listed paid; Splice Create now has a Free plan), `endel` (FAQ treats it as paid). AIVA prices in EUR (annual rate recorded).
- [ ] **[debt]** **Vision listings left out of / flagged by the spec fill** (vision spec PR) — `/audit-directory --category vision`: **skipped** — `hive` (now "Deploy" — thehive.ai banner "Hive is now Deploy", pricing at deploy.com, now leads with open-source LLM inference; rename/re-scope), `bucket-robotics` (now CAD-based part-inspection infrastructure, pilot-only — category fit?), `clarifai` (every host unreachable during research — rerun). **Pivots / changes:** `moondream` (acquired by Prime Intellect; Moondream Cloud shut down 2026-11-13 — open models stay free → tier `freemium` → `free`; pricing page stale), `landing-ai` (pricing now for Agentic Document Extraction; LandingLens is Free/Enterprise only — plans dropped pending a decision on which product the listing covers), `coactive-ai` (now contextual-ad intelligence for media), `memories-ai` (now a robot-training "video datalake"; its pricing pages contradict each other), `move-ai` (now Genesis enterprise on-prem; /pricing 404), `lightly` (LightlyStudio + LightlyTrain, AGPL core — tier `paid` → open-core/freemium?), `twelve-labs` (new plans; migration 2027-01-04). **Tier drift:** `datature` (paid tiers now contact-sales), `vlm-run` + `mixpeek` (listed freemium; one-time credit / no free plan), `voxel51` (paid plans sales-only). **Blocked:** roboflow.com/security (Cloudflare).
- [ ] **[debt]** **Companion listings left out of / flagged by the spec fill** (companion spec PR) — `/audit-directory --category companion`.
  - **No facts recorded:**
    - **Blocked:** `character-ai` (Cloudflare 403), `pi` (Cloudflare 403), `talkie` (Akamai 403).
    - **Unreachable:** `ambi` (mistlabs.ai resets every connection).
    - **Terms forbid automated access:** `delphi` (needs a human-sourced pass; delphi.ai → delphi.co).
    - **JS-only site:** `kindroid` (needs a browser-based pass).
  - **Pricing changes:**
    - `friend`: listing says a $129 one-time pendant; the vendor now sells a $999/mo pendant plan and a $199/mo chat plan, and a free 30-messages/day web chat (→ `freemium`?). Its checkout prices conflict, so startingPrice was dropped.
    - `bee`: now Amazon (©Amazon.com) with a free Bee Basic plan plus Pro at $11.99/mo. The Pioneer hardware was replaced by Frontier/Eclipse, so the listing copy is stale.
    - `replika`: listing says freemium, but you get ~100 messages then need Plus/Max (→ `paid`). The 2026 app rebuild has new Plus/Max yearly plans.
  - **Stale fact:** `chai` revenue figure (vendor now states a $120M run-rate).
  - **Positioning:**
    - `macaron` is now "personal AI agent" (MINDAI PTE. LTD.).
    - `dataing` added Meets, Calendar and a public API.
  - **Dropped on review:** `tolan` trains-on-data (its FAQ and privacy policy conflict).
- [ ] **[debt]** **Agent listings left out of / flagged by the spec fill** (agent spec PR) — `/audit-directory --category agent`:
  - **Identity drift:** `roo-code` — roocode.com now redirects to roomote.dev ("Roomote", by the creators of Roo Code). → re-point or archive.
  - **Blocked:** `genspark` (Cloudflare 403).
  - **Acquired / joining another company:**
    - `conductor` is joining Meta and now leads with cloud agents.
    - `kilo-code` was acquired by Anaconda → vendor.
    - `openhands` is joining micro1 (2026-12-21).
  - **Renames and repositioning:**
    - `open-interpreter` is now "Interpreter". Its home page says Apache 2.0; the listing says AGPL-3.0.
    - `claude-cowork` is "now part of Claude" (merged with chat).
    - `kortix` is now "Kortix CompanyOS", `cua` is now "Cua Spaces" (FSL-1.1-MIT, so check `openSource`), and `strands-agents` is now "Strands Harness SDK".
    - `goose` moved to the Agentic AI Foundation (docs at goose-docs.ai), `hermes-agent` to hermesagent.com, and the `codex` docs to learn.chatgpt.com/docs.
    - `creao`, `amp`, `tessl` and `pokee` have outgrown their listing copy. `qodo` retired its IDE plugin on 2026-10-30. `viktor` now claims 27 native integrations and 9,800+ tools (the listing says 3,200+).
  - **Tier drift:**
    - Listed `paid`, but there is a permanent free plan: `devin`, `beam-ai` → `freemium`.
    - Listed `freemium`, but free use is now only a trial or one-time credits: `qodo`, `kortix`, `viktor`, `voiceflow`, and `v0` for new signups. The `voiceflow` plans on file may be stale.
    - `hermes-agent` is listed `byo-key` but now also sells hosted plans, so its con "No managed turnkey hosting" is wrong.
    - `emergent` states its free credits two different ways, so check the free tier.
  - **Also check:** `intercom-fin` — Salesforce says it signed an agreement in June 2026 to acquire Fin.
  - **Dropped on review:** `viktor` starting price (pricing page says $100, docs say $50); `openhands` starting price (no billing period); `kilo-code` license and build-interface; `open-interpreter` api; `hermes-agent` trains-on-data and mcp-server (hosted portal only); `manus` models; `kombai` deployment-options.
- [ ] **[debt]** **Security listings left out of / flagged by the spec fill** (security spec PR) — `/audit-directory --category security`: **skipped (acquired, product page gone)** — `prompt-security` (now "Prompt Security | From SentinelOne"; /platform, /trust-center, /pricing 404 → repoint to sentinelone.com or archive), `protect-ai` (protectai.com → Palo Alto Networks Prisma AIRS; old product pages 404 → repoint/rename/archive). **Acquisitions:** `pangea` (now CrowdStrike — docs + Falcon console), `pillar-security` (Vanta definitive agreement 2026-11-09), `lakera` (part of Check Point; docs rebranded "Check Point AI Security"), `splx` (part of Zscaler), `zenity` (F5 to acquire — announced). **Dead URLs:** `llm-guard` (listing URL protectai.com/llm-guard 404 → repoint to github.com/protectai/llm-guard; docs last updated 2025-05), `mindgard` (docs.mindgard.ai redirects to homepage). **No facts:** `horizon3-ai` (Cloudflare 403). **Check:** `snyk` (Team "Starting at $25 / month" — per-dev vs flat unclear; price dropped), `splx` ("Everything in Free, plus" hints at an unshown free plan), `noma-security` (SOC 2 report expiry 2026-04-30 still labelled Active). **Blocked:** trust.credal.ai, trust.reco.ai, trust.pangea.cloud, sentinelone.com (bot challenge).
- [ ] **[debt]** **HR listings left out of / flagged by the spec fill** (hr spec PR) — `/audit-directory --category hr`: **skipped (identity drift)** — `micro1` (now a "data lab to train frontier models & evaluate agents"; Zara is its internal recruiter, no employer product → re-categorise to data-ops/eval or archive). **Shutdown:** `fetcher` (fetcher.ai 308s to juicebox.ai; Juicebox bought Fetcher's assets Oct 2026, platform closed 2026-10-16 → archive). **No facts:** `mercor` (Cloudflare 403; trust center JS-only), `paraform` (success-fee pricing; help articles 410). **Acquisitions:** `paradox` (now part of Workday → vendor/insight). **Product changes:** `textio` (/pricing gone; markets "Lavalier" interview intelligence). **Tier drift:** `pin` (listed paid; "Free $0 free forever" plan → `freemium`). **Blocked:** leena.ai + trust.leena.ai (Cloudflare), docs/trust.seekout.com, api.paraform.com; trust.heymilo.ai (429). Dropped on review: hireEZ price (billing unstated), Gem price (startup promo), Alex/Eightfold/Maki language counts (self-contradicting).
- [ ] **[debt]** **Meeting listings left out of / flagged by the spec fill** (meeting spec PR) — `/audit-directory --category meeting`: `nyota` (nyota.ai serves a mismatched \*.netlify.app certificate, help site "inactive" → verify, likely archive), `tana` (tana.inc is now an "agentic meeting platform"; the outliner moved to outliner.tana.inc as Tana Outliner → re-describe/re-categorize), `supernormal` (partial pivot to a team+agents room; meeting bot retired Apr 2026; 63 → 7 languages), `plaud` (site behind bot verification; listing tier `paid` but a free Starter plan ships with the device), `cluely` (Pro price changed; no team/enterprise plan). Data notes: `tldv` prices published in EUR only; `spinach` cheapest plan is per meeting-hour (no schema unit); `grain` repriced Oct 2026 (Starter → single-seat Pro).
- [ ] **[debt]** **Robotics listings left out of / flagged by the spec fill** (robotics spec PR) — `/audit-directory --category robotics`: **skipped (identity drift)** — `sanctuary-ai` (Phoenix humanoid/Carbon gone; now "Physical AI" on existing industrial arms, own hands "in development" → re-describe). **Link fixes:** `dyna-robotics` (dynarobotics.com is a parked GoDaddy domain; live site appears to be dyna.co → re-point), `isaac-gr00t` (moved to nvidia.com/en-us/industries/robotics/isaac-groot/), `genesis` (now "Genesis World"; listing url redirects to GitHub). **Blocked / down:** `physical-intelligence` (Vercel checkpoint 429), `wayve` (Cloudflare 520 — retry), shop.unitree.com (403). **Drift:** `agility-robotics` (now a public company; Digit 5 payload is a pre-production estimate — dropped), `figure-ai` (F.02 decommissioned 2026-09-30; Figure 03 pitched for the home), `skild-ai` (acquired Zebra's robotics division / Fetch, Apr 2026; S1 model), `standard-bots` (lineup now Spark/Core/Thor/Bolt), `unitree` (As2, H2 series, D2 arm, UnifoLM-X1-0), `1x` (NEO $499/mo subscription or $20k ownership).
- [ ] **[debt]** **Translation listings left out of / flagged by the spec fill** (translation spec PR) — `/audit-directory --category translation`: **skipped** — `translated` (ModernMT sunsets end-2026, evolving into Lara Translate — repoint to `lara-translate` or archive), `bureau-works` (rebranded **wxrks**; bureauworks.com → wxrks.com — rename + URL). **Ownership:** `transifex` (joined XTM Group — "XTM Transifex"; pricing now per-word via sales), `unbabel` (part of TransPerfect), `systran` ("SYSTRAN By ChapsVision"), `smartcat` (repositioned around "AI coworkers"), `perso-ai` (now "Perso Dubbing"). **Tier drift:** `papago` (listed `free`; Papago Plus paid tiers → `freemium`), `bureau-works` (listed `paid`; permanent $0 plan), listed `freemium` with trial-only / no free plan → `lokalise`, `lingo-dev`, `maestra`, `perso-ai`, `rask-ai`, `smartcat`, `vozo-ai`, `transifex`; check `smartling` ("Core – Free to Start"), `camb-ai` (existing freeTier is one-time credits). **Blocked:** help.unbabel.com, trust.lilt.com, trust.lingo.dev, trust.translated.com, deepl safebase (403). DeepL served EUR prices to the fetcher — US price unrecorded.
- [ ] **[debt]** **Research-platform listings left out of / flagged by the spec fill** (research-platform spec PR) — `/audit-directory --category research-platform`: **shutdown** — `khoj` (hosted Khoj Cloud shut down 2026-04-15; app.khoj.dev "Service Deprecated"; OSS self-host remains → status/pricing/description). **Skipped:** `paperguide` (Cloudflare challenge on first pass — not consistently accessible), `connected-papers` (site renders only via JS; only stale 2021–22 newsletter facts). **Renames / ownership:** `notebooklm` (now "Gemini Notebook" as of July 2026 → slug/links/description), `researchrabbit` (now run by Litmaps — "Litmap Limited"), `scite` ("now part of Research Solutions"), `edison-scientific` (access model changed May 2026: Kosmos apply-for-access; academic credits now one-time). **Tier drift:** `scite` (listed freemium; 7-day trial only → `paid`). **Content drift:** `consensus` (corpus now 400M+; listing says 200M). Dropped on review: Anara + ResearchRabbit prices (conflicting statements), AnswerThis free tier (lifetime allowance). Paper-corpus counts omitted where a vendor states several (ResearchRabbit, SciSpace, Scite, Semantic Scholar).
- [ ] **[debt]** **Image-gen listings left out of / flagged by the spec fill** (image-gen spec PR) — `/audit-directory --category image-gen`: `freepik` + `magnific` (Freepik rebranded as Magnific; freepik.com/pricing → magnific.com, now the whole former-Freepik suite — the two listings cover one product → merge, re-describe `magnific` beyond "upscaler"), `midjourney`, `nightcafe`, `picsart` (sites refuse automated access — no facts; need a human/browser pass), `clipdrop` (now "part of Jasper"; API no longer self-serve), `flux` (FLUX 3 is now image+video+audio — listing covers image only), `stability-ai` (homepage leads with Stable Audio; pricing page 404), `reve` (OpenAI investment Jul 2026; Teams + video added). Tier drift (`freeTier` left unset): `openart` + `bria` (one-time trial credits only → likely `paid`), `magnific` (has a permanent free plan → `freemium`). Verify by hand: `adobe-firefly` US list price ($9.99 Standard; fetchers only see non-US pricing) and its helpx-only facts (resolution, custom models, video), `remini` pricing (404 / help center blocked), `bria` custom training.
- [ ] **[debt]** **Education listings left out of / flagged by the spec fill** (education spec PR) — `/audit-directory --category education`: **blocked (no facts)** — `brainly` (Cloudflare challenge), `gauth` (gauthmath.com Akamai 403; brand now at gauth.com, ToS names "TikTok USDS Joint Venture" → check url/vendor), `quizlet` (captcha + Cloudflare), `kuraplan` (Vercel checkpoint), `studyfetch` (Cloudflare on docs/privacy), `magicschool-ai` (Cloudflare challenge — skipped as not consistently accessible). **No facts:** `youlearn` (prices/FAQ client-rendered). **Renames / positioning:** `turbo-ai` (now "Turbolearn"), `curipod` (now "Writing Practice Students Love" — ELA writing), `studdy` ("AI Whiteboard Tutor", any subject), `photomath` (Google-owned; help center on support.google.com). **Tier drift:** `speak` (listed freemium; FAQ says 7-day trial then paid → `paid`), `schoolai` (free plan labelled "Free Trial" with a yearly quota — permanent?). Knowunity: no list price (country/store), Max/Family tiers closed to new subscribers.
- [ ] **[debt]** **Healthcare listings left out of / flagged by the spec fill** (healthcare spec PR) — `/audit-directory --category healthcare`: **skipped** — `k-health` (consumer app gone; now "PatientGPT" for health systems, access by request; old /pricing /privacy /security 404 — re-scope or archive), `openevidence` (403 to automated access, no facts). **Pivots / repositioning:** `corti` ("frontier AI lab for critical industries" — sovereign LLM inference + speech APIs; now PAYG credits, no permanent free plan → tier `freemium` → `paid`?), `deepscribe` (oncology/specialty "Ambient Operating System"), `lotus-health` (AI + licensed-physician primary care), `mecha-health` (investigational-device labelling; mecha Glass + Wayfinder; /privacy + /security 404), `glass-health` (now ambient scribe + patient product + API), `freed` (added Front Desk receptionist), `hippocratic-ai` (1,000+ agents, credits/hour). **Ownership:** `sunoh-ai` (healow / eClinicalWorks), `wysa` (Kins is now part of Wysa), `commure` (acquired Elaborate). **Check:** `ash` (listed `free`; terms carry a full subscription-fees section — verify in-app). **Blocked:** trust.abridge.com, aidoc.safebase.us, trust.commure.com, trust.notablehealth.com, trust.sully.ai, trust.tennr.com, trust.corti.ai (Cloudflare 403).
- [ ] **[debt]** **Orchestration listings left out of / flagged by the spec fill** (orchestration spec PR) — `/audit-directory --category orchestration`: **shutdown** — `flowise` (repo README "Flowise has been archived"; flowiseai.com unreachable; acquired by Workday 2025-08 → archive). **Renames / moves:** `llamaindex` (llamaindex.ai is now the LlamaParse site; framework at developers.llamaindex.ai → re-point), `google-adk` (docs moved to adk.dev; Visual Builder deprecated), `pydantic-ai` (docs at pydantic.dev/docs/ai), `vercel-ai-sdk` (sdk.vercel.ai → ai-sdk.dev), `langflow` (DataStax now IBM), `microsoft-agent-framework` (successor to Semantic Kernel + AutoGen), `sim` ("autonomous AI engineer"). **Tier drift:** `agno` (listed free; Pro $150/mo → `freemium`; price dropped until fixed), `langflow` (listed freemium; no paid plan → `free`), `haystack` (free OSS + paid deepset Enterprise Platform). **Licenses:** none recorded this pass — github.com is out of scope for the research session and raw.githubusercontent.com is no longer used.
- [ ] **[debt]** **Listings whose own site refuses automated access** (honest-fetch cleanup PR) — the spec-fill scripts sent a Chrome user agent, which got past some sites' bot blocking. Every published source was re-requested with curl's default user agent on 2026-12-31, and facts that only rest on a refusing page were removed. Refill only from pages that load without a disguise, or by hand:
  - **No spec data left:** `comet`, `consensus`, `pulsemcp`, `rossum`, `scholarcy`, `scite`, `synthesizer-v`, `tactiq`.
  - **Partly removed:** `apollo`, `avoma`, `deepgram` (429), `move-ai`, `perplexity`, `qwen-chat` (405), `salesforge`, `soundraw`, `tripo`, `unsloth`.
  - **Page no longer states the fact:** `hidden-door` (free tier and billing models; its pricing page now pitches rights holders), `glama` (free tier).
  - **Dead or failing source URLs, facts kept:** 404 on some `ace-studio`, `cognigy`, `cranium`, `genspark`, `inkeep`, `junie`, `novita`, `sudowrite` and `surge-ai` sources; server errors on `evolutionaryscale`, `unbabel`, `wysa` and `yahoo-scout`. → re-source in the next audit.
- [ ] **[verify]** **Spec facts sourced from github.com pages** — 30 facts on 8 listings (`anythingllm`, `big-agi`, `cherry-studio`, `crush`, `gemini-cli`, `llm-guard`, `qwen-code`, `tabby`) cite github.com. This environment's proxy blocks GitHub, so they could not be re-checked. Re-check them from a machine with GitHub access, or re-source them to vendor docs.
- [ ] **[verify]** **License facts sourced from raw.githubusercontent.com** — 31 listings on `main` (from earlier spec-fill sessions, e.g. posthog, mlflow, helicone, comfyui) cite a LICENSE file on raw.githubusercontent.com as the `specs.license` source. The facts are correct public LICENSE files, but the research sessions were scoped away from github.com, so re-source these from the vendor's own docs/pricing page where one states the license (or keep, if the GitHub LICENSE is judged an acceptable primary source). Find them: `git grep -l raw.githubusercontent.com -- data/apps`.
- [ ] **[debt]** **Fine-tuning listings left out of / flagged by the spec fill** (fine-tuning spec PR) — `/audit-directory --category fine-tuning`:
  - **Shut down / probably shut down** (no facts recorded → archive):
    - `openpipe`: CoreWeave acquired it. openpipe.ai is now an archive site, and training/inference stopped 2026-07-30.
    - `lamini`: www gives a TLS failure; app/api give Cloudflare "origin offline" 530.
    - `predibase`: since the Rubrik acquisition (Jun 2025), the TLS certificate expired 2026-12-18 and the app is unreachable.
  - **Pricing-tier drift:**
    - `tinker`: listed paid, but has a free Inkling 2 Mini tier → `freemium`?
    - `unsloth`: listed freemium, but /pricing returns 404 and no paid tier is visible → `free`?
  - **Content drift:**
    - `tinker`: its description names models it retired in Jun–Jul 2026, and it added Tinker Serving (beta).
    - `unsloth`: repositioned around Unsloth Desktop (run + train locally).
- [ ] **[debt]** **Writing listings left out of / flagged by the spec fill** (writing spec PR) — `/audit-directory --category writing`: `lex` (lex.page: "no longer accepting new customers" → status/archive decision), `quillbot` (quillbot.com behind a bot challenge — no facts; Learneo-owned, training policy unclear), `grammarly` (company now Superhuman Platform Inc.; Enterprise sold via Superhuman Go), `gptzero` (acquired by Superhuman, Nov 2026), `rytr` (repositioned as an "AI Relationship Manager"), `type` (now long-form creative writing, credit plans), `compose-ai` (footer © 2024, help articles from 2023 → check still alive). Tier drift: `koala-ai` (listed `paid`; has a one-time free allowance the FAQ calls a trial). Prices only rendered client-side (no `startingPrice`): `languagetool`, `paperpal`, `gptzero`, `writefull`, `compose-ai`.
- [ ] **[future]** **Price history** — `/audit-directory` appends a `changelog` "updated" entry on every price change; chart it on app pages ("Cursor Pro: $20 → $25, Mar 2027") and feed it into the Pricing Index on `/insights`.

### Directory expansion — Comparisons / Recipes / Insights (Iteration 11)

> The approved program plan reframes the directory into a verified graph (Comparisons · Recipes ·
> Insights) over one capability substrate. Chunk X (the Comparisons engine — `lib/tools/comparisons.ts`
> and the `/compare` routes) shipped the indexed curated-`alternatives` cohort; Chunk Z (Insights v1 —
> `lib/stats.ts` + `components/insights/*` + `/insights`) shipped the coverage-honest dense core. These
> are the tracked follow-ons.

- [ ] **[future]** **Chunk Y — Comparison OG + in-product discovery.** Per-pair Satori share card via
      `app/(marketing)/compare/[pair]/opengraph-image.tsx` (MUST guard with the same `getComparison()`
      Set check + `notFound()` as the page, then drop the page's `ogImage: "/opengraph-image"` override);
      an `/apps/[slug]` "Compare {name} with…" rail (use `comparisonsForApp(slug)`); a `/compare` entry in
      nav + the ⌘K palette (`command-palette-body.tsx` `PAGES`); a `popular-comparisons.json` slim index;
      and a `comparisons` section in `llms-full.txt`.
- [ ] **[future]** **Mechanical same-category long-tail cohort** — render (not just curate) the
      same-category top-N cross-product as `noindex,follow`, and promote individual pages to indexed only
      on proven Search Console impressions. Deliberately excluded from Chunk X (doorway-page risk); needs
      the GSC feedback loop + a measurement contract first.
- [ ] **[verify]** **Comparison archive-redirect + `-vs-` reverse-order redirect — needs `next.config.ts`
      sign-off (CLAUDE.md §11).** Today an archived app's pairs simply drop out of `generateStaticParams`
      (→ 404 under `dynamicParams=false`), and the non-canonical `B-vs-A` order 404s. Both should instead
      **redirect** (308 archived→surviving `/apps`|`/category`; 301 reverse-order→canonical) to preserve
      inbound link equity — but redirects need a `next.config.ts`/middleware change. Batch both into the
      one §11 config sign-off. Until then: commit a build-time eligible-pair manifest so a future diff can
      drive the archived-pair redirects.
- [ ] **[future]** **Synthesized "when to pick A vs B" prose verdict** on `/compare` — deferred until the
      capability model (Chunk AA) lands; templating off audience-noun `bestFor` produces broken grammar.
      Chunk AC adds it once `capabilities` provides a templatable field.
- [ ] **[verify]** **Chunk Z-2 — Insights embeds + per-metric pages — needs a `headers()` sign-off (§11).**
      The shareable backlink engine: an `/embed/<metric>` iframe surface (`frame-ancestors *`,
      `rel=canonical`→parent) so other sites can embed a self-updating Ignaite chart — requires a
      `next.config.ts` headers change (batch with the comparison-redirect §11 sign-off). Alongside it:
      indexable `/insights/<metric>` pages gated on a curated framing paragraph + an editorial value gate
      (don't spawn thin pages), per-chart Satori OG (spike donut/segmented through `next/og` first — the
      repo's Satori usage is flexbox-only), and an `insights` section in `llms.txt`/`feed.json`.
- [ ] **[future]** **Insights time-series charts (growth / "what's new this quarter") + behavioral
      "most-compared" chart.** Growth/archive-trend deferred until the corpus spans ≥2 `addedAt` quarters
      with real archive history (today it's a single ~6-week window → a one-bar non-chart). The
      "most-compared / most-viewed apps" chart needs a measurement contract (`@vercel/analytics` event
      whitelist) first — which also feeds the "promote long-tail comparisons on GSC/usage demand" gate.
- [x] **[future]** **Chunk AB / AB-2 — capability backfill — ✅ DONE** (#335 Build-cluster pilot →
      #336–#346 eight-cluster fan-out + straggler sweep). Authored web-verified `capabilities` (id-only) + re-scoped `bestFor` to persona across the corpus via the parallel-agent campaign (per cluster:
      web-verify-or-omit author agents → adversarial audit wave → patch-file central merge; mechanically
      verified that **only `capabilities`+`bestFor` changed and `lastVerifiedAt` was never bumped**).
      **100% active coverage — 1,015/1,017** (brain-fm + songscription correctly omitted: no verifiable
      leaf). The routines now author + maintain capabilities so the gap can't regrow:
      `add-app.md`/`discover-apps.md` author them at creation (id-only, web-verify-or-omit, `bestFor`
      persona-only) and `audit-directory.md` re-verifies/backfills them + logs a `changelog` entry on a
      substantive change. _(Two cap interruptions — a per-session then a weekly limit — were fully
      recovered via `resumeFromRunId` / fresh re-runs with zero data loss; nothing degraded reached `main`.)_
- [x] **[future]** **Chunk AC — capability-aware comparisons + insights + UI — ✅ DONE**, split into
      three reviewable PRs: **AC-1** (#349) — the `CapabilityFamily` map (deferred from AA) + the
      grouped, tone-coded **Capabilities** section on `/apps/[slug]`; **AC-2** (#350) — the
      `computeCapabilityOverlap` helper, the capability-overlap row on `/compare`, and the
      deterministic, non-directive "when to pick which" **verdict** (`lib/tools/verdict.ts`, consumes
      the structured field with a strict enrichment-parity gate so a coverage gap is never rendered as a
      differentiator); **AC-3** (this chunk) — the family-level capability-distribution Insights chart,
      the shared `lib/tools/capability-stats.ts`, the `capability → [slug]` index in
      `llms.txt`/`llms-full.txt`/`feed.json`, and the soft `console.warn` coverage advisory in
      `velite.config.ts` (never a build-fail).
- [ ] **[future]** **Clickable capability bars / leaf drill-down on `/insights`** — the AC-3 family
      bars render as plain labels (no `href`) because there's no `capability` facet param/route yet.
      Wire `href` in `lib/stats.ts` `capabilityMix()` (and a leaf-level view) once a `capability`
      member lands in `FacetKey`/`directoryFilterParsers` + a `/capability/<leaf>` route or `?capability=`
      filter. Both depend on the same prerequisite — do them together.
- [ ] **[polish]** **Per-family tone on the Insights capability bars** — they currently paint the
      standard accent like every other chart (the base `BarChart` contract). Tinting each family bar to
      its `CAPABILITY_FAMILY_TONE` would tie the chart to the detail-page chips, but needs a new optional
      `BarChart` prop; deferred to keep the shared component untouched in AC-3.
- [x] **[future]** **Chunk AF-1 — substitution engine + recipe routines — ✅ DONE** (#357). Founder
      chose **engine-first** (the engine ranks on 4 signals — capability `level`, license, cost, platform
      count — and 3 are already 100% populated, so it degrades gracefully + ships useful day one; `level`
      sharpens it as the backfill lands). `lib/tools/recipe-substitution.ts` `substitutesForStep()` — a
      deterministic, build-time, **lexicographic** ranker (fit → license → cost → fewer platforms →
      addedSeq), returns only real active apps that genuinely carry the capability (no fabrication, no
      request-time model). Rendered as a collapsed "Swap this step (N)" `<details>` rail per step on
      `/recipes/[slug]` (0 B route JS; secondary-fit flagged "can also do this", primary "best for this",
      unspecified shows reasons only). Plus the `author-recipes` (human-review PR) + `audit-recipes`
      (auto-merge) routines. **Don't market "fewer signups / swap for free" until the rail is live** — it
      now is, framed honestly as "ranked by license, cost, and platform footprint" (capability-fit added
      to the framing once leveling coverage climbs).
- [x] **[future]** **Chunk AF-2 — the `level` backfill campaign — ✅ COMPLETE** (#359–362, #364)
      (founder-directed: full web-verify, via Ultracode parallel workflows). Populated `capabilities[].level`
      (primary = the 1–2 headline jobs the app is built around / secondary = supporting) across the **whole
      corpus: 1015/1015 capped active listings, 0 unleveled**, ~45% primary (1637 / 2029). Enrichment only —
      **no `lastVerifiedAt` bump, no `changelog`** (AB precedent). **Mechanism:** the **`/level-capabilities
[category]` routine** — fan-out leveling agents → adversarial **primary-inflation** audit → `apply-levels`
      → PR. Shipped as: `agent` pilot that locked the rubric (#359, ~63% primary), three calibration categories
      (#360 assistant 34%, #361 voice 42%, #362 inference 41%), then **one resumable bulk workflow** that
      leveled the remaining 35 categories (799 apps) + a focused re-run of 4 audit-failed categories (63 apps),
      landed in #364. The routine **now no-ops** ("DONE — every active listing is fully leveled"); `/add-app`
      (authors `level` at creation) + `/audit-directory` (re-verifies it) are level-aware and keep the axis
      current going forward — so the campaign cron can be disabled. Audit caught real inflation across the run
      (e.g. surge-ai red-teaming→secondary; rejected a hallucinated labelbox RL add).
- [x] **[future]** **Chunk AH — capability-leaf granularity split — ✅ DONE** (#358). Founder-directed
      first cut: split the 2 highest-confidence compound leaves — **`document-extraction` → `ocr-extraction` + `document-parsing`** and **`workflow-automation` → `workflow-orchestration` + `automation-trigger`**
      — additively (enum + label + family, all completeness-compile-checked; synonym aliases re-pointed),
      then **re-mapped all 174 affected apps** (61 + 113) via an Ultracode parallel campaign (13 hybrid
      author agents → adversarial audit: completeness + no-fabrication + ≤6-cap + marquee spot-checks —
      n8n/Make/Zapier→orchestration, mathpix/photomath→OCR). Distribution: doc 39 parsing / 9 OCR / 13 both;
      wf 44 orchestration / 69 trigger. Old leaves **retired cleanly** (founder's call — no back-compat
      cruft; the enum removal then **hard-fails** any app left behind, so it's the completeness guard for
      free). 0 recipe steps used the split leaves. The free-form `tags` "workflow-automation"/"document-
      extraction" were left (valid search terms, not capability ids). **Deferred** (red-team cut): `speech-
to-text`/`summarization`/`document-qa`/`eval-suite` (axes already covered by existing leaves), and
      `app-builder` (medium-confidence fast-follow). AH landed **before AF-2**, so leveling operates on the
      final vocabulary.
- [ ] **[future]** **AH-bis — `app-builder` split (fast-follow, optional).** The deferred close-call from
      AH: visual/no-code app builders vs code-emitting (v0/Lovable). ~67 apps. `code-generation` (55) +
      `app-deployment` (46) already partly express the boundary, so medium confidence — revisit if the
      substitution engine or a recipe surfaces a real confusion. Same migration machinery as AH (now proven).
- [~] **[future]** **AF-3 — `level`-aware detail/compare polish.** **Detail page DONE (#363):** primary
  ("built for") chips read filled + tone-coloured and lead each family row; secondary ("can also do")
  recede as ghost outline chips, with a filled-vs-hollow dot + legend + `sr-only` level as non-colour
  cues, `note` qualifiers inline, and primary-first ordering (`groupCapabilityEntriesByFamily`).
  **Still deferred:** the `/compare` overlap row + verdict are intentionally **level-blind** (they're
  about leaf-set parity / shared-vs-unique, and `shared` styling would conflict with the ghost
  treatment). Revisit if a "favour primary capabilities in the verdict" framing is wanted — a clean
  follow-up now that detail proves the chip variants. Pure additive.
- [ ] **[future]** **"Fewer signups" substitution tier.** The engine's objective deliberately omits a
      signup-count / onboarding-friction tier — no such data field exists. If a `signupFriction`-style
      signal is ever added (verifiable), slot it into the lexicographic order so the engine can prefer
      lower-friction swaps (the literal "fewer signups" promise). Until then the engine ranks on
      license/cost/platform/fit only.
- [x] **[future]** **Chunk AG — multi-dimensional recipes (parallel + iterative) — ✅ DONE** (#355).
      Extended the linear Recipe to an **optional DAG**, fully additively (the 4 pre-AG recipes validate + render byte-identical): each step may carry `id`, `dependsOn: id[]` (parallel branches + fan-in),
      and `loop: { backTo, until }` (iteration). Founder sign-off picked: **step-level `loop`** (not a
      group `mode` wrapper — would break the flat `steps[]` every consumer iterates); **free-prose
      `until`**; **no new dep** (pure-CSS flow view, 0 B route JS); **authored-graph errors hard-fail
      in-PR** (dup id / dangling ref / cycle / forward-loop), archived-app stays a **soft** stale-demote.
      `lib/tools/recipe-graph.ts` `recipeExecutionOrder()` (Kahn + array-index tie-break) is the single
      deterministic source for the flow `<ol>`, the HowTo linearization, the rank lanes, and the machine
      surfaces. `HowTo` JSON-LD stays linearized (loop → an exit-condition on its step, never a
      duplicated step); the **true graph** rides `feed.json` `_ignaite.recipes` + annotated
      `llms-full.txt`. Shipped with **2 web-verified pilots** — `source-video-to-multilingual-cuts`
      (parallel+fan-in: descript → rask-ai ‖ captions → veed) and `design-spec-to-signed-ui-component`
      (iterative loop: figma-ai → claude → figma-ai ⟲ → claude-code). The substance gate dropped **3
      competitor-marketing refs** (RWS/UXPin/RapidNative — the AD failure mode) and re-sourced
      independent ones. NOTE: _arbitrary_ on-the-fly graph synthesis is the **Recipe Spider's** job
      (below); the stored Recipe entity stays curated + mostly-linear-plus-optional-branches.
- [ ] **[future]** **Interactive flow/graph visualization for recipes (and beyond) — `react-flow` / `mermaid` exploration (founder-requested).** Chunk AG ships the recipe flow view as **pure CSS, 0 B route JS** (rank-grouped lanes + fan-in/loop annotations) — deliberately no dep, per the §11 bar. As a follow-up, evaluate a real graph lib (`@xyflow/react` aka React Flow, or `mermaid`) for a **richer, possibly-interactive** rendering — draggable/zoomable DAGs, animated edges, collapsible branches — and assess where else it earns its weight across the app (e.g. the capability **family map** on `/apps/[slug]`, a `/compare` capability-overlap diagram, an `/insights` relationship graph, and the future **Recipe Spider's** synthesized-path preview). Gated by CLAUDE.md §11 (new dep + bundle cost): it MUST stay a lazy-loaded client island with a reduced-motion + no-JS fallback (the current CSS flow view is exactly that fallback), and must not regress the 0-B-route-JS posture of the static pages — so scope it as an opt-in enhancement layer, not a replacement. Decide React Flow (interactive, heavier, MIT) vs Mermaid (declarative text→SVG, lighter, can pre-render at build) per surface; a build-time Mermaid→SVG render could even keep some surfaces 0-JS.

### The "Recipe Spider" — recipe synthesis over the capability graph (capstone vision)

> The long-horizon endpoint the capability keystone (AA–AF) is built toward: turn the verified
> capability graph into a system that connects apps into multi-app workflows on the fly from a user's
> intent. **Core principle — the graph connects the dots; the model only reads intent** (the model is
> the _lens_, not the _database_). Every proposed recipe is a path through _verified_ capability nodes,
> so the spider inherits the no-fabrication moat: the model selects from the closed `AppCapability` key
> space and can never invent an app. Three tiers, default on-device → escalate to cloud only for the
> hard cases:

- [ ] **[future]** **Tier 0 — deterministic (no model).** Intent→capability via `capability-aliases.ts` + a small keyword classifier, then graph path-finding over the capability index. Offline, zero
      inference cost. This is effectively the Recipes engine (AD/AE) itself — ships first, works alone.
- [ ] **[future]** **Tier 1 — small in-browser model.** An off-the-shelf **embedding model**
      (`transformers.js` / WebGPU) for semantic intent→capability matching over the controlled vocab;
      optionally a tiny generative model (WebLLM) for on-device recipe narration. **Do NOT train from
      scratch** — use stock permissively-licensed weights, optionally distill/fine-tune on our vocab.
      Private, offline, zero marginal cost. Model choice informed by the edge-model survey below.
- [ ] **[future]** **Tier 2 — cloud frontier (Claude), graph-grounded.** For novel / multi-constraint
      requests. Default **Claude Opus 4.8** (`claude-opus-4-8`) for synthesis, **Haiku 4.5** for cheap
      high-volume intent parsing. Three levers that keep it cheap + truthful: **prompt-cache the static
      capability-graph prefix** (~0.1× read cost — the key cost lever); **structured outputs**
      (`output_config.format`) so synthesized recipes validate against the _same_ recipe schema as
      hand-authored ones; **tool-use / MCP** exposing `capability → [slug]` / `alternatives` so Claude
      _traverses the real graph_ instead of recalling apps (eliminates hallucination at the source).
      Nearly free day-one once the machine surface (`capabilities.json` / llms.txt / function-calling,
      Chunk AC) ships — any LLM can already traverse the graph.
- [ ] **[verify]** **Edge-model survey for the Tier-1 browser model — survey DONE; A/B before committing.**
      Deep-research (this session: 20 verified primary sources) + direct re-verification of licenses/specs.
      Picks for the two Spider slots, strict-permissive (Apache-2.0 / MIT) tier:
  - **Embedding (intent → 155 capability labels):** start with **`bge-small-en-v1.5`** (MIT · 33M · 384d ·
    ~35MB · `transformers.js`-native) — ample for matching short intent to the 155 _precomputed_ label
    vectors (you only embed the query at runtime). Upgrade to **`Qwen3-Embedding-0.6B`** (Apache-2.0 ·
    MTEB Eng-v2 **70.70** / multiling **64.33** · MRL 32–1024d · 32K ctx · ONNX port) if multilingual
    intent or more headroom is wanted. `all-MiniLM-L6-v2` is the superseded old default — don't start there.
  - **Generative (recipe narration):** **`SmolLM2-360M-Instruct`** (Apache-2.0 · IFEval 41 ·
    `transformers.js`-native · 95 quantized variants) — smallest viable narrator. Step up to
    **`Qwen2.5-0.5B-Instruct`** (Apache-2.0) if narration reads thin.
  - **License traps flagged (avoid if strict OSI/Apache required):** **EmbeddingGemma-300M** is the best
    quality-per-byte on-device embedder (QAT + MRL→128d) **but is Gemma license, not Apache**, _and_ has no
    fp16 (WebGPU must run f32 → bigger/slower); **Gemma-3-270M** = Gemma terms; **Llama-3.2-1B** = Llama
    Community License _and_ >1B. (The research panel correctly killed a circulating "EmbeddingGemma = Apache-2.0" claim.)
  - **Before committing:** (1) measure the real INT4/INT8 ONNX **download sizes** (model cards omit MB) to set
    the browser first-load budget; (2) **A/B `bge-small` vs `Qwen3-Embedding-0.6B` on the actual 155-label set** —
    if bge-small clears the accuracy bar, the ~10× smaller download wins. Full report in this session's transcript.

### PWA

> The PWA ships with a hand-rolled, **build-stamped** service worker (`app/sw.js/route.ts` — a
> force-static route handler whose cache name embeds the deploy's build id), a custom bottom
> install prompt (`components/pwa/*`, `hooks/use-install-prompt.ts`), manifest
> shortcuts/screenshots, and an `/offline` fallback. These extend it further.

- [ ] **[future]** Revisit **Serwist / Workbox** (`@serwist/next`) if caching needs outgrow the hand-rolled shell SW (precise revisioning, richer runtime strategies, background sync). Gated by CLAUDE.md §11 — requires a new dependency **and** a `next.config.ts` change, so it needs explicit sign-off.
- [ ] **[future]** Aggressive offline — runtime-cache visited `/apps/<slug>` pages + the slim directory search JSON (`@/.velite` `apps-search.json`) so installed users can browse listings offline. More cache-invalidation surface; pair with a SW version bump strategy.

### Workflow

> **Status: `/workflow` is DORMANT (unpublished).** Iteration 5, out-of-sequence product-direction
> change: the section was taken off the live site to keep the homepage directory-focused and the
> detailed agentic-engineering process semi-proprietary. **Nothing was deleted** — the route was
> moved into the Next private folder `app/(marketing)/_workflow/` (underscore = excluded from
> routing), and `components/workflow/*`, `components/claude-chat/*`, `content/workflow/*` (stages +
> 12 artifacts), `hooks/use-workflow-*`, and `types/workflow.ts` all remain in the tree (unreferenced
> by any live route, so excluded from every shipped bundle). The polish items below only matter if/when
> it's republished.
>
> **To republish `/workflow`:**
>
> 1. `git mv "app/(marketing)/_workflow" "app/(marketing)/workflow"`.
> 2. `data/brand.ts` → re-add `{ href: "/workflow", label: "Workflow" }` to `nav` (this restores it in
>    site-nav, the mobile sheet, and the footer Sitemap list).
> 3. `components/command/command-palette-body.tsx` → re-add the `{ label: "Workflow", href: "/workflow" }`
>    entry to `PAGES`.
> 4. `app/sitemap.ts` → re-add the `/workflow` static route entry.
> 5. `components/effects/lenis-provider.tsx` → add `"/workflow"` back to `SMOOTH_ROUTES`.
> 6. Repoint the CTAs if desired: the hero (`components/hero/hero-copy.tsx`) currently links to `#how-we-work` on `/about`; the footer
>    badge (`components/footer/site-footer.tsx`) links to `/about#how-we-work`. Consider whether the
>    new `components/home/how-we-work.tsx` `/about` band should stay alongside a republished `/workflow`.
>
> - [ ] **[future]** Build one or more of the three sample products for real — **Ignaite Brief** (arxiv →
>       paper digest), **Eval Forge** (spec → eval suite), **Edge Memo** (on-device meeting capture) — as
>       actual shipped apps and/or directory entries, rather than illustrative-only workflow narratives.
> - [ ] **[future]** **Remove the dormant `_workflow` tree entirely** (the end-state, _not_ a Velite
>       migration — keep it for reference only, then delete once we've extracted what we need from the
>       artifacts/transcripts). When pulled, delete `app/(marketing)/_workflow/`, `components/workflow/*`,
>       `components/claude-chat/*`, `content/workflow/*`, `hooks/use-workflow-{product,platform}.ts`, and
>       `types/workflow.ts`; drop the now-dead bits (`lenis` is already route-gated off `/workflow`, the
>       `nav`/`PAGES`/`sitemap`/`SMOOTH_ROUTES` entries are already removed — see the republish list above,
>       which becomes the deletion checklist in reverse). **First** grep that nothing live still imports
>       from those paths (the tree is currently unreferenced by any routed page, so this should be clean),
>       and decide whether the `/about` `how-we-work.tsx` band fully supersedes it. Supersedes the
>       republish path above — pick one.

- [ ] **[polish]** Code-reveal Shiki typing animation for inline beat content (the MDX artifact pages already syntax-highlight via `rehype-pretty-code`; this extends it to typing-animation reveals on scroll inside chapter beats).
- [ ] **[polish]** Keyboard navigation between beats + `?` shortcut help dialog.
- [ ] **[polish]** Evaluate GSAP-pinned scrolly chapters. The current sticky-column layout reads well; revisit if the cinematic pinning genuinely adds something.
- [ ] **[polish]** Chapter-1 chat-window streaming animation (currently the 6 messages reveal-via-stagger, not character-by-character).
- [ ] **[polish]** Chapter-2 document-stack hover Flip expansion (currently a simple grid of linked tiles).

### Hero

- [ ] **[polish]** Add ~200 instanced "packet" particles drifting along the flow-field gradient. Plan called for this; deferred so chunk 1 shipped clean.
- [x] **[polish]** Add a faint procedural dot-grid overlay to the hero shader to evoke block structure — landed in Iteration 2 as a 60-cell mask in `components/hero/shaders.ts` (Iteration 2, see Resolved).
- [ ] **[debt]** Migrate hero shaders from inline template literals in `components/hero/shaders.ts` to `shaders/*.glsl` files imported as raw strings (verify Turbopack's `?raw` path or add a loader). Marker: `TODO(debt)` in the file.

### Performance + ops

- [ ] **[polish]** Residual bundle gap after the chunk-2 trim sprint. `/apps` 146 KB, `/apps/[slug]` 134 KB, `/workflow/artifacts/[slug]` 134 KB, `/_not-found` 118 KB. The remaining mass is React 19 + Next 15 runtime + motion library — roughly the modern-Next floor. Further wins would require lazy-loading `motion/react` per feature (large refactor). CLAUDE.md §10 ceilings already updated to reflect realistic targets.
- [ ] **[polish]** Swap the in-memory IP rate limiter (`lib/rate-limit.ts`) for `@upstash/ratelimit` once we want hardened protection against sustained abuse. Today it resets on cold start and doesn't share state across regions — fine for expected volume.
- [ ] **[polish]** Playwright smoke suite for the hero, apps directory filter, workflow, and contact-form happy path. The CI workflow (`.github/workflows/ci.yml`) is ready to host a `test` job once the suite + `@playwright/test` land.
- [ ] **[polish]** **Browse projection** for the homepage's RSC props: `ToolsBrowser` receives all 459 full `App` records (~759 KB raw in the flight payload) but the browse surface only consumes ~480 KB of it (cards + search predicate + sort) — `changelog`/`references`/`pros`/`cons`/`longDescription`/`edge`/`bestFor`/`alternatives` are detail-only. A `BrowseApp = Pick<App, …>` projection passed from `page.tsx` would cut ~80 KB gz off `/`, but ripples prop types across ToolCard / ToolsBrowser / FeaturedCarousel / DirectoryEmpty / RevealToolGrid — its own focused PR. (Measured in Chunk V-1, deferred from #161.)
- [ ] **[debt]** **`recipes.json` co-bundles into the homepage client chunk via the `@/.velite` barrel.** The two homepage client components — `tools-browser.tsx` (imports `sponsored`) and `directory-console.tsx` (imports `apps`) — import the **barrel** `@/.velite`, whose `index.js` re-exports `apps` + `sponsored` + `recipes`. Turbopack does **not** tree-shake the generated barrel, so the full `recipes.json` (incl. the heavy `longSummary` + every `rationale`/`references`) rides into `/`'s ~2 MB apps data chunk even though no client component renders a recipe. Introduced by **AD (#352)** when the `recipes` collection was added to Velite — verified on `main` (it predates the AE routes; AE's own client surface — the ⌘K palette — is clean, importing only the slim `recipes-search.json`). Negligible today (4 recipes) but grows unbounded with the recipe count, which the roadmap intends to scale. **Unwind** (batch with the Browse-projection PR above — same homepage client-data path): have the two client components import the specific generated JSON directly (`@/.velite/apps.json`, `@/.velite/sponsored.json`) with a typed cast, OR emit a slim `apps`/`sponsored` client index in `velite.config.ts` (mirroring `apps-search.json`/`recipes-search.json`) and import that. Either stops `recipes.json` (and the unused sibling dataset) from shipping to every `/` visitor.
- [ ] **[debt]** The `/` **and `/apps/[slug]`** segments have **no route-level `loading.tsx`** — a deliberate workaround for [vercel/next.js#86151](https://github.com/vercel/next.js/issues/86151) (`loading.js` can leave a soft navigation stuck on the fallback forever; repro'd deterministically on prod builds at Fast-4G timing when navigating to `/?category=…` after the query was only ever set shallowly via nuqs `replaceState` — detail-page back-crumb and command-palette category jumps both hit it). The old group-level `app/(marketing)/loading.tsx` was split into per-route `about/loading.tsx` + `contact/loading.tsx`; `/` relies on its page-level `<Suspense>` fallback (real cards) instead, which is LCP-equivalent. The detail segment's `loading.tsx` was removed as the same bug class (couldn't be repro'd locally — 20+ throttled prefetch-blocked detail navs all committed — but the mechanism is identical and prefetched navs never showed that skeleton anyway); `components/detail/app-detail-skeleton.tsx` is retained unreferenced as the restore target. **Unwind**: once the upstream issue is fixed in our Next version, a group-root `loading.tsx` + the detail `loading.tsx` are safe again (drop the comments in `page.tsx` / `about/loading.tsx` / `contact/loading.tsx` / `app-detail-skeleton.tsx` with it). Marker: `vercel/next.js#86151` in those files.
- [ ] **[polish]** Native browser-back to a **deep** grid position clamps short (pre-existing, measured Δ≈3800px on prod main at ~72 cards): on popstate the grid remounts at the first `BATCH_SIZE` batch, so the page is too short when the browser applies its stored offset. The crumb's own restore (per-tab return record in `lib/tools/directory-session.ts`, applied by `tools-browser.tsx`) is exact and is the primary back path. Possible fix if native back ever matters: seed `visibleCount` from the (un-armed) return record whenever its query matches the mount — costs extra cards rendered on some fresh visits; needs a popstate-detection think-through first.

### Directory UX

- [ ] **[polish]** Category cluster picker (`components/tools/category-cluster-picker.tsx`): while a type-ahead query is active, an already-selected category can be filtered out of view. Selection stays visible via the console's active-filter pills + counts, but pinning selected chips above the cluster sections would make it self-evident.
- [ ] **[polish]** The `/contact` compare picker still renders the flat `POPULATED_CATEGORIES` list — adopt `CategoryClusterPicker` (or at least the cluster grouping from `lib/tools/category-clusters.ts`) there for the same scannability win.

### Tooling

- [ ] **[polish]** ESLint flat config doesn't yet enforce import order. Add `eslint-plugin-import` with `import/order` if import churn becomes painful in PR reviews.
- [ ] **[debt]** `lucide-react@1.x` dropped branded icons (Github, Discord, etc.) for trademark reasons — the footer ships hand-rolled inline SVG brand glyphs (`components/footer/site-footer.tsx`); anywhere else falls back to generic icons. Acceptable; could swap to dedicated brand-icon SVGs later if precision matters. (The old `components/apps/card-bits.tsx` glyph set went with the portfolio removal.)
- [ ] **[future]** JSON Schema for editor autocomplete on `data/apps/*.json`. Generate `data/apps/schema.json` from the zod `appSchema` (`lib/apps-schema.ts`) via `zod-to-json-schema` and add a `"$schema"` key per listing so VS Code offers field/enum completion + inline validation while a routine authors an entry. Needs a new dev dep → its own small PR.
- [ ] **[future]** **Portfolio revival path** — the dormant PORTFOLIO (Project) track was **fully removed in Chunk V (#163)**: `app/(marketing)/_portfolio/`, `components/apps/*`, `components/home/stats-strip.tsx`, `data/{projects,chains}.ts`, `lib/projects.ts`, `types/project.ts`. **Archive = git commit `12c3978`** (last commit containing the tree; WebSight OSS seed included). Inbound redirects (`/portfolio/*`, legacy `/apps/<slug>` explorers) remain in `next.config.ts`, and the removed `images.remotePatterns` (glitch/play-lh hosts) + CSP `img-src` entries must be re-added with it. If revived: restore from the archive commit, then migrate `data/projects.ts` → per-file `data/projects/<slug>.json` + a zod `projectSchema` under Velite (mirroring the apps + sponsored data layers) rather than resurrecting the monolith as-is.
- [ ] **[future]** **Revisit / repurpose the retained `_workflow` tree** — `app/(marketing)/_workflow/`, `components/workflow/*`, `components/claude-chat/*`, `content/workflow/*`, `hooks/use-workflow-*`, `types/workflow.ts` are deliberately KEPT in-repo (owner decision, Chunk V) as raw material for a possible future feature (e.g. a "how this directory is managed" interactive, or a new narrative surface). Periodically reassess: republish, repurpose, or — if a year passes untouched — remove like the portfolio (git history archives it either way).
- [ ] **[future]** **Curated tag landing pages** — tag chips on detail pages deep-link to `/?q=<tag>` (Chunk V-2); real `/tag/<slug>` pages were deliberately skipped: 793 distinct free-form tags, 59% used by exactly one app (thin-page risk), top tags duplicating facets (`open-source` = license, `agents`/`mcp` = categories). Precondition for pages: tag taxonomy curation — synonym cleanup, drop facet-duplicates, ≥5-app threshold, an allowlist map (mirroring `category-meta.ts`).
- [ ] **[polish]** Optional `slug === filename` guard in the Velite `complete()` hook (`velite.config.ts`) — catch a listing whose `slug` drifts from its `data/apps/<slug>.json` filename. The hook already throws on **duplicate** slugs/ids (see Resolved); this is the remaining **drift** case. Marginal: the kebab-case slug regex + unique filenames already prevent most drift, and a mismatch is harmless (Velite reads `slug` from content), just confusing. (Velite's `complete` records don't carry the source filename, so this needs a small custom loader or a glob read.)
- [ ] **[future]** **Auto-merge for routine PRs (`/discover-apps` + `/audit-directory`) once CI is green — deferred; revisit after watching a few weeks of routine runs.** Today both routines open a PR and **stop** for human review. Tempting to auto-merge so new listings / audit refreshes go live without manual merge, **but** the strict CI gate validates _form, not truth_: schema/typecheck/lint/build/Lighthouse all pass green on a **fabricated** pricing tier, a hallucinated `insight`, a mischaracterized or scammy app, or a 200-but-wrong link. Auto-merge to `main` = auto-deploy to prod with no human eyes, which also cuts against the site's own model (vibecoding = "human as **architect/reviewer**"). Three options on the table when we revisit:
  1. **Tiered (recommended):** auto-merge **only freshness-only `audit-directory` PRs** (just `lastVerifiedAt` bumps, CI green, no "needs human" flags) — the frequent, tedious, genuinely-safe case; keep `discover-apps` + any audit PR that changes a real field (pricing/archive/links) manual. Highest convenience-to-risk ratio.
  2. **Full auto-merge both** on green — max autonomy, but unreviewed net-new AI content (highest fabrication risk) ships to prod; relies on easy revert + periodic spot-checks.
  3. **Keep review, cut the friction** — no content auto-merge; just enable GitHub one-click auto-merge + repo "auto-delete head branches" so approval is one click and branches self-clean.
     **Mechanism** (whichever we pick): prefer GitHub-native auto-merge (`enable_pr_auto_merge`, squash) so the routine enables-and-exits rather than babysitting CI; require the CI checks via branch protection; enable auto-delete-branch-on-merge. Hard guardrail: never auto-merge a PR carrying a "needs human re-verify / needs human decision" flag. Optional stronger gate: an independent AI fact-check pass as a required check before auto-merge (caveat: AI-checking-AI → correlated blind spots, don't rely on it alone for `discover`).

### Future scope (post-v2)

- [ ] **[future]** Revive the **user layer** (Iteration 12, shelved 2026-12) only if accounts become a
      growth lever. Restore Phase 1 from commit `01a5c01` (`app/(account)/`, `app/(marketing)/sign-in/`,
      `app/auth/`, `components/auth/`, `lib/supabase/`, `lib/auth/`, `middleware.ts`, `supabase/`, the
      design doc + the wire-ins in nav/tool-card/detail-toolbar/command palette), re-add
      `@supabase/supabase-js` + `@supabase/ssr` (§11), and Phase 2a from the closed PR #374 branch.
      Activation still needs a Google OAuth client, the Supabase env vars on Vercel, and the `admins` seed.

- [ ] **[future]** Seed one real `oss-repo` entry in `data/projects.ts` once the first Blokz OSS repo is published. The OSS card variant already ships exercised via the "coming-soon" placeholder.
- [ ] **[future]** Add the first iOS title to `data/projects.ts` once it ships. The workflow page currently surfaces iOS as an aspirational platform tab.
- [ ] **[future]** Per-page OG image generator on `/workflow/artifacts/[slug]` (dormant — inherits the parent route's OG). _(The `/apps/[slug]` half is done — see Resolved.)_
- [ ] **[future]** Public "build log" page that timestamps each commit to the revamp with a short rationale — meta proof of the vibecoding workflow.
- [ ] **[future]** Surface the `addedSeq` accession number in the UI — e.g. a small mono "№ 217" on the detail page (or card hover), leaning into the catalog/registry identity. The data is already there (every listing carries a unique, never-renumbered seq powering the Newest/Oldest sort); this is purely a presentation decision.
- [ ] **[future]** Category quick-jump chip rail above the featured carousel (deep-links the directory filter). Considered during Chunk I and deferred: three category-jump surfaces already sit near the top (filter-bar category row, empty-state recovery chips, ⌘K Categories group), so a fourth risked clutter. Revisit if discovery analytics show users aren't finding the category filter.
- [ ] **[future]** **Google AdSense / programmatic ads — evaluated and deferred (not recommended now).** The sponsored slots are intentionally **curated direct-sold / affiliate** placements (`data/sponsored/*.json` + `SponsoredCard`), which is on-brand for an AI-managed, neutral directory and keeps the privacy-friendly, fast stack intact. AdSense was considered and rejected for v2 because it conflicts with the core constraints: (a) **perf budget** — `adsbygoogle.js` is a heavy third-party script with layout shift, against CLAUDE.md §10 (LCP <2.5s, CLS <0.05, Lighthouse ≥90 / Best-Practices 100); (b) **brand** — programmatic "around the web" units undercut the curated/editorial positioning; (c) **compliance** — personalized ads need a GDPR/ePrivacy **consent banner + CMP** (IAB TCF) and a **privacy-policy page**, none of which exist today; (d) **overhead** — AdSense account + site approval + a root **`ads.txt`** (note: the existing `public/app-ads.txt` is the unrelated Play Store/AdMob file). **If ever revisited:** add it behind an env-gated, lazy-loaded, consent-gated boundary with reserved ad-slot space (protect CLS); config would live in env vars (`NEXT_PUBLIC_ADSENSE_CLIENT` + per-slot ids) + `ads.txt`; the `SponsoredSlot.tracking` `{ impressionPixel, clickPixel }` fields already cover direct-sold measurement without any network.
- [ ] **[future]** Long-form app pages are a wired-but-unused skeleton: the schema declares `hasLongForm` + `longDescription` (`lib/apps-schema.ts`) and `app-detail.tsx` already renders `longDescription` if present, but 0/125 listings set either, there's no `content/apps/` directory, and no `/apps/[slug]` long-form route. Either build it out (author `content/apps/<slug>.mdx` for a few flagship apps + an MDX viewer) or drop the two fields. No-op as-is; decide when the first app warrants a deep dive.

---

## Resolved (rolling archive)

- [x] **[debt]** Vendor changes, 2027-01-01: `cursor` → Grok Build, `windsurf` → Devin Desktop, `cline` joining Replit, `jules` + `marble` shut down (archived), `le-chat` folded into `mistral-vibe` (file removed, `/apps/le-chat` redirects). The outbound recipe dropped its Lavender step.

Iteration 12 — User layer (shelved 2026-12; dropped, not done)

- [x] **[user]** ~~Google OAuth Web client, Supabase env vars on Vercel, `admins` seed, JWT asymmetric-key
      check, Phase-2 CSP `connect-src`, Phase-5 Stripe decision~~ — **dropped**: the user layer was
      removed from `main` and PR #374 closed unmerged. Revival path under Future scope.

Iteration 10 — Performance + SEO (Chunk V)

- [x] **[debt]** SW stale-`/offline`-precache across deploys — fixed in #163 by replacing static `public/sw.js` with the build-stamped `app/sw.js/route.ts` (force-static route handler; cache name embeds `VERCEL_GIT_COMMIT_SHA` → every deploy byte-diffs the worker → reinstall → fresh precache, and the activate sweep deletes the prior cache generation).
- [x] **[verify]** Lighthouse-CI Best-Practices "CSP/COOP header pass to reach a real 100" — shipped in #163 (`next.config.ts` `headers()`: CSP + COOP + Referrer-Policy + nosniff + Permissions-Policy). The CI gate stays `warn 0.95` (NOT promoted to error): the `/_vercel/insights/*` 404 console errors persist on non-Vercel runners and cap the CI score independently of headers; prod on Vercel is clean.

Iteration 8 — Ignaite rebrand + directory product polish (chunks P–S)

- [x] **[polish]** Loaded **Geist Sans + Geist Mono** into the OG image template so social-share cards match the live site's display type. `lib/og-image.tsx` now reads the TTFs from `node_modules/geist/dist/fonts` (Satori's default system sans is gone). Landed with the enriched per-app share card (#128).
- [x] **[future]** Per-app OG image generator on **`/apps/[slug]`** — `app/(marketing)/apps/[slug]/opengraph-image.tsx` renders a dedicated, enriched share card instead of inheriting the parent route's OG (#120–#131). _(The `/workflow/artifacts/[slug]` half stays open + dormant — see Future scope.)_
- [x] **[polish]** Full PWA installability shipped — hand-rolled service worker (`public/sw.js`), custom bottom install prompt (`components/pwa/*`, `hooks/use-install-prompt.ts`), manifest shortcuts, and an `/offline` fallback (#116). _(Supersedes the old "add a service worker if install rate becomes a goal" note; the PWA section header above now documents the shipped shell.)_
- [x] **[debt]** Sonner `<Toaster>` is **mounted and live** — `components/tools/tools-browser.tsx` mounts `<Toaster/>` and `hooks/use-directory-filters.ts` fires the "Filters cleared / Undo" toast on clear-all. The old "never mounted → toast() is a no-op" concern no longer holds; the toast is scoped to the one route (the directory) that has a caller.

Iteration 5 Chunk F — Directory data layer + signals/positioning refresh

- [x] **[debt]** Directory data split from the monolithic `data/apps.ts` array (125 entries — a merge-conflict bottleneck for the weekly `/discover-apps` + `/audit-directory` routines, with no semantic validation) into **one JSON file per listing** at `data/apps/<slug>.json`, validated by a zod schema that is now the single source of truth (`lib/apps-schema.ts`; `App = z.infer<…>`, no hand-maintained interface) and aggregated by **Velite** (`velite.config.ts` → gitignored `.velite/`). The schema enforces what `tsc` can't (kebab slug, tagline ≤100, insight ≤140, ≥1 platform, exactly one primary link, hex colour, ISO dates, and **featured ⇒ accentColor**). A Velite `complete` hook emits a slim `apps-search.json` so the command palette (on every page) ships ~5 fields × 125 instead of full records — verified no full data / zod / velite in any client chunk. `velite build` is prepended to dev/build/typecheck/lint; routines + CLAUDE.md + README updated to author/validate per-file JSON.
- [x] **[polish]** Retired the studio-centric `blokzMark` editorial badge in favour of a **derived license signal** (`lib/tools/license.ts`: open-source / open-core / proprietary from `openSource` + `pricing`) on the card, detail, and Source filter. Proprietary is the intentional unbadged default (see comment in `tool-card.tsx`).
- [x] **[polish]** Authored a per-listing `insight` (the directory's signature signal — ≤140-char, non-obvious, verifiable editorial one-liner) across all 125 listings; rendered on card + detail.
- [x] **[debt]** Brought the **sponsored slots** under the same per-file-JSON + zod + Velite pattern as apps: `data/sponsored.ts` → `data/sponsored/<id>.json` validated by `sponsoredSchema` (`lib/sponsored-schema.ts`, now the source of truth; `Sponsored = z.infer<…>`, `types/sponsored.ts` re-exports it type-only as `SponsoredSlot`). Added a second Velite collection (`velite.config.ts`); the client browser imports the generated array from `@/.velite` (no zod/velite in the client chunk). The schema allows the slot link to be a root-relative path (the `/contact?subject=…` self-promo) as well as absolute http(s). Also **jittered the interleave cadence** from a rigid every-12 to a seeded, deterministic 10–15 gap (`lib/interleave.ts` now takes `number | { min, max, seed }`) — varied spacing that still agrees SSR↔client and stays append-stable across infinite-scroll batches.
- [x] **[verify]** Made the Velite data gate **hard** so bad data from the weekly `/discover-apps` + `/audit-directory` routines fails CI instead of silently vanishing. Previously a schema-invalid `data/apps/*.json` / `data/sponsored/*.json` was dropped from output with the build still **green** (exit 0). **Key finding:** the config-level `strict: true` is a **no-op in Velite 0.3.1** — only the **`--strict` CLI flag** sets a non-zero exit. So `--strict` is now appended to the `velite build` invocations on the CI + pre-push paths in `package.json` (`velite`, `build`, `lint`, `typecheck`, `analyze`); `dev` is left lenient so a half-written file mid-edit doesn't kill the dev server (errors still print). Per-file schema validation can't see cross-file collisions, so the Velite `complete()` hook also **throws on duplicate app slugs / sponsored ids** (a thrown error there exits non-zero too — verified). All 125 apps + the sponsored slot re-validated clean against the stricter gate; tested that a malformed entry and a duplicate slug each exit 1.
- [x] **[polish]** Repositioned the site from "vibecoding studio / AI app studio" to an **AI-managed directory** (`data/brand.ts` hub → hero, SEO, OG, footer colophon "Built & operated by Blokz Development Co.", Organization JSON-LD). Stale `~70`/`Blokz-mark` README copy corrected to `~125`/`license`.

Iteration 5 Chunks L–M — About/Portfolio revamp + global chrome + a11y gate

- [x] **[a11y]** Raised the Lighthouse-CI accessibility gate back to **0.98** (`lighthouserc.json`). Contrast offenders fixed across Chunks L + M: introduced `--color-ink-soft`; removed the sub-AA `text-ink-dim/70` labels in `card-bits` `StatLine`, `scroll-cue`, `project-filter-bar` (L), and the `/contact` placeholder + char-count hint `…ink-dim/60` (M-2). All five audited routes now clear AA on the static audit.
- [x] **[polish]** (M-1) Auto-hiding sticky nav + directory filter-bar pin via a shared `--nav-h`; ⌘K palette trigger (desktop pill + mobile sheet item); active-route highlight (`lib/nav.ts`). (M-2) `100dvh` body + `min-h-dvh` hero + global `scroll-padding-top: var(--nav-h)` (replaced per-section `scroll-mt-24`).

Iteration 5 Chunk K — /workflow redesign (chat-transcript narrative)

- [x] **K-1/K-2** `/workflow` rebuilt from the 5-phase R3F/scrolly narrative into a 4-stage Claude Code **session** (`conceptualize → specify → build → ship`), each rendered as a chat transcript via the reusable `components/claude-chat/*` family (`claude-chat` window, `chat-message`, `tool-block`, `harness-bits` DocGraph/PlanChecklist). Data model moved from `content/workflow/phases.ts` (`Phase`) to `content/workflow/stages.ts` (`Stage` + `ChatMessage[]` transcripts). New `workflow-intro.tsx` (agentic-engineering framing + one-time setup + DocGraph) and `stage-segment.tsx` shell. Deleted: `phase-chapter.tsx`, `chapter-{conceptualize,spec,environment,develop,ship}.tsx`, `build-tunnel.tsx` + fallback. **`/workflow` no longer loads `three`/R3F** — R3F is now hero-only. The 12 MDX artifacts are unchanged and still SSG.
- [x] **K-3** Transcripts revoiced to the founder register ("Natural & direct" — the `you` lines read like a real builder talking to their agent), Specify→Build handoff smoothed. **Platform correctness fixed**: `ChatToolBlock` `run` blocks now accept `cmd: string | Record<WorkflowPlatform, string>`, so the Build verify (`pnpm test` / `gradle test` / `cargo test` / `xcodebuild test`) and Ship deploy (Vercel / fastlane / winget / TestFlight) commands flip with the platform tab — not just the `note` lines.
- [x] **K-3** Dropped the unused `canvas-confetti` + `@types/canvas-confetti` deps (the chapter-5 ship-beat confetti was deleted with the redesign; grep-confirmed no source refs). `-1` runtime dep, `-1` dev dep.
- [x] **K-3** Reconciled `CLAUDE.md` to the redesign — folder map, §2 stack note (R3F hero-only), §5/§12 "add a workflow stage" recipes, §8 motion/3D rules (no R3F or confetti on `/workflow`).

CI — continuous integration gate

- [x] Core CI workflow `.github/workflows/ci.yml` — on every PR + push to `main`: `pnpm install --frozen-lockfile` → `lint` → `typecheck` → `build` (Node from `.nvmrc`, pnpm from `packageManager`, store cached). Gives the "CI green" gate the merge workflow depends on.
- [x] **[polish]** Lighthouse-CI job in the same workflow (`lighthouserc.json`) — audits `/`, `/about`, `/workflow`, `/contact`, and a sample `/apps/<slug>` against the production build. Hard gates: accessibility ≥ 0.98, best-practices = 1.0, SEO = 1.0; performance is a warning (CI runners are too noisy to block on). Reports upload to temporary public storage.

Sub-plan B-2 / B-3 — Workflow artifact fill-in

- [x] **B-2** Eval Forge artifacts fleshed out to Blokz Brief depth — `content/workflow/artifacts/forge/{claude-md,prd,spec,prompt-library}.mdx`. Concept banners, `(sketch)` labels, and "lands with Sub-plan" footers removed; full section sets, tables, and code blocks added (web dashboard + Rust `clap` CLI + emitted Vitest harness + GitHub Action gate; `EvalKind` / `GoldCase` / `RunResult` shapes; meta-eval scorer).
- [x] **B-3** Edge Memo artifacts fleshed out to Blokz Brief depth — `content/workflow/artifacts/memo/{claude-md,prd,spec,prompt-library}.mdx`. Same scaffolding removed; on-device iOS-first pipeline (three quantized Core ML models — transcribe / summarise / extract), privacy-first guardrails (offline by construction, opt-in self-hosted E2EE sync), goldset scored on WER + action-item recall.
- [x] `content/workflow/phases.ts` header comment updated — all three products now carry full beats + artifacts; only voice/tone polish remains (now an active **Pre-launch polish** item).

Iteration 2 — Home page refinement + apps lifecycle (this branch)

- [x] Hero copy refreshed in `data/brand.ts` — title `"AI apps."` / titleAccent `"Built by AI."` / sub leads with research areas (multi-agent, edge inference, memory) and closes on Claude Code. Owns the meta-loop framing (AI building AI) as the brand's distinctive claim; replaces the four-fragment buzzword stack and does not lean on the legacy Android portfolio as identity.
- [x] Hero typography rebalanced in `components/hero/hero-copy.tsx` — title line now Geist Sans medium with tight tracking; accent line keeps Instrument Serif italic. Honors CLAUDE.md §10 "serif for display accents."
- [x] Hero capability strip added — mono `MULTI-AGENT · EDGE INFERENCE · MEMORY ARCHITECTURES · BUILT WITH CLAUDE CODE` between sub and CTAs.
- [x] Hero shader refined in `components/hero/shaders.ts` — saturation knocked down (accent mix `0.85→0.55`, hot `0.55→0.30`, glow `0.12→0.08`) and a 60-cell procedural dot-grid added to evoke block structure. Closes the long-standing BACKLOG hex-lattice item.
- [x] New `components/home/now-next-band.tsx` — a two-column glass band between hero and manifesto framing the studio's pivot: NOW (production Android apps, runway) / NEXT (AI for B2B + B2C, agentic engineering, link to `/workflow`).
- [x] Scroll cue redesigned in `components/hero/scroll-cue.tsx` — replaced the rotated "SCROLL" + vertical line with a "Now · Next" preview label and a small bobbing chevron-down.
- [x] Manifesto header tightened in `components/manifesto/manifesto.tsx` — "Five things we believe." → "What we believe."
- [x] `types/project.ts` `ProjectStatus` union extended with `"deprecated"` (between `coming-soon` and `archived`).
- [x] `components/apps/card-bits.tsx` `STATUS_MAP` extended with a `DEPRECATED` pill (neutral grey variant, dot at 0.7 opacity — same treatment as archived).
- [x] `lib/projects.ts` `statusOrder` extended so deprecated sorts after coming-soon, before archived.
- [x] `data/projects.ts` — **Blockscan** and **SlyFox** marked `status: "deprecated"` and dropped from `featured`. **Etherscan** and **TRON Explorer** flagged `featured: true` so the home-page apps preview keeps three live cards covering distinct chains (Blockchair / Etherscan / TRON Explorer).

Iteration 1 — Brand pivot to the AI frontier (Sub-plan A)

- [x] **[user]** LinkedIn URL fixed — `data/brand.ts` now `linkedin.com/company/blokzdev/`.
- [x] Brand positioning sweep — `data/brand.ts` tagline + positioning + headline (eyebrow + titleAccent + sub) refreshed to lead with AI as the frontier, anchored on shipped work, gesturing at web3/edge/multi-agent as stacks chosen by user pain.
- [x] Manifesto principle 02 — replaced "Decentralization is a UX problem" with "Research-rooted. User-driven." Principle 05 body tweaked to acknowledge AI assistants alongside chain explorers.
- [x] `/apps`, `/contact` page sub-copy refreshed to match new positioning.
- [x] Root OG image — eyebrow `// AI APP STUDIO`, titleB `AI at the frontier.`
- [x] `lib/seo.ts` keywords — dropped web3 emphasis, added AI app studio / applied AI / edge AI / multi-agent systems / memory architectures / B2B AI / B2C AI; kept blockchain + block explorer (real shipped products).
- [x] `data/projects.ts` — seeded an additional `type: "web-app"` `coming-soon` placeholder ("AI app in motion") so the Web card variant also ships exercised.

Sub-plan B (workflow narrative migration) is now an active **Pre-launch polish** item — see below.

Phase 5 chunk 3 (commit `d15a086`)

- [x] **[polish]** `app/icon.tsx` and `app/apple-icon.tsx` — dynamic favicons via `next/og` `ImageResponse`.
- [x] **[future]** Per-page OG image generators on `/`, `/apps`, `/workflow`, `/contact` via the shared `lib/og-image.tsx` template.
- [x] Site-wide `Organization` JSON-LD in `app/layout.tsx`.
- [x] A11y — `aria-hidden` on decorative R3F canvases (hero + build-tunnel).

Phase 5 chunk 2 (commit `4b3134f`)

- [x] **[polish]** Bundle trim — lazy `MobileSheet` (Radix Dialog deferred), scoped `NuqsAdapter` to `/apps`, gated `LenisProvider` to `/` + `/workflow`. ~20 KB off every route's First Load JS; ~10 KB off shared chunks.

Phase 4

- [x] **[polish]** Chapter 1 visual treatment — Mac-style chat window with 6 staggered messages.
- [x] **[polish]** Chapter 2 visual treatment — 3 doc tiles linking to live artifact pages.
- [x] **[polish]** Chapter 3 visual treatment — faux zsh terminal, AnimatePresence-keyed swap per platform tab.
- [x] **[polish]** Chapter 4 visual treatment — R3F build-pipeline tunnel with scroll-driven camera dolly, ring-glow lerp, and reduced-motion SVG fallback.
- [x] **[polish]** Chapter 5 visual treatment — release-train station strip with canvas-confetti burst on the Shipped station.
- [x] **[polish]** MDX pipeline + `/workflow/artifacts/[slug]` route + 4 sample artifacts.

Phase 5 chunk 4 (this commit)

- [x] **[debt]** `README.md` rewritten — project intro, stack, quick start, common commands, what's in the box, project structure pointer, adding a project recipe, deploy notes, license link.
- [x] **[user]** `.env.example` authored with inline comments for `RESEND_API_KEY`, `CONTACT_TO_EMAIL`, `CONTACT_FROM_EMAIL`, `NEXT_PUBLIC_SITE_URL`.
- [x] `CLAUDE.md` §10 perf budget refreshed — ceilings updated to realistic numbers; framework-floor explainer added.

Phase 1–3 (rolling)

- [x] **[debt]** `lucide-react@1.14.0` characterised — confirmed canonical package; brand icons removed by upstream and mitigated with inline GitHub/GitLab SVG.
- [x] **[polish]** Seed an `oss-repo` placeholder card in `data/projects.ts` (status `coming-soon`) so the OSS card variant ships exercised.
