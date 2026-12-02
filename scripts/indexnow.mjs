#!/usr/bin/env node
// IndexNow ping — tells Bing (and Yandex, Seznam, Naver via the shared
// api.indexnow.org endpoint) which URLs changed in a deploy, so they recrawl in
// hours instead of weeks. Bing results also feed ChatGPT search and Copilot.
//
// Run by .github/workflows/indexnow.yml after a successful PRODUCTION deploy.
// It maps the files changed in the deployed commit to public URLs:
//   data/apps/<slug>.json    → /apps/<slug> + that app's category pages
//   data/recipes/<slug>.json → /recipes/<slug>
//   anything under app/, components/, lib/, data/ → also the hub pages
// The key is public by design (IndexNow verifies ownership by fetching
// /<key>.txt from the site): it lives in public/<32-hex>.txt.
//
// Usage: node scripts/indexnow.mjs [--base <sha>] [--head <sha>] [--all] [--dry-run]
//   --all submits every listing, category, recipe and hub page (a one-off full
//   submission, e.g. right after verifying the site in Bing Webmaster Tools).
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : fallback;
};
const DRY = args.includes("--dry-run");
const SITE = (process.env.SITE_URL ?? "https://www.ignaite.app").replace(/\/$/, "");
const head = arg("--head", "HEAD");
const base = arg("--base", `${head}~1`);

const keyFile = readdirSync("public").find((f) => /^[a-f0-9]{32}\.txt$/.test(f));
if (!keyFile) throw new Error("No IndexNow key file (public/<32-hex>.txt) found.");
const key = keyFile.replace(/\.txt$/, "");

const ALL = args.includes("--all");
const changed = ALL
  ? ["data/apps", "data/recipes"].flatMap((d) =>
      readdirSync(d)
        .filter((f) => f.endsWith(".json"))
        .map((f) => `${d}/${f}`),
    )
  : execFileSync("git", ["diff", "--name-only", base, head], { encoding: "utf8" })
      .split("\n")
      .filter(Boolean);

const urls = new Set();
const HUBS = ["/", "/categories", "/compare", "/recipes", "/insights"];
for (const file of changed) {
  const app = file.match(/^data\/apps\/([a-z0-9-]+)\.json$/);
  if (app) {
    urls.add(`/apps/${app[1]}`);
    if (existsSync(file)) {
      const data = JSON.parse(readFileSync(file, "utf8"));
      for (const c of [data.category, ...(data.secondaryCategories ?? [])])
        urls.add(`/category/${c}`);
    }
    continue;
  }
  const recipe = file.match(/^data\/recipes\/([a-z0-9-]+)\.json$/);
  if (recipe) {
    urls.add(`/recipes/${recipe[1]}`);
    continue;
  }
  if (/^(app|components|lib|data)\//.test(file)) HUBS.forEach((u) => urls.add(u));
}
if (urls.size > 0) HUBS.forEach((u) => urls.add(u));

const urlList = [...urls].map((u) => `${SITE}${u === "/" ? "" : u}`);
console.log(`IndexNow: ${changed.length} changed file(s) → ${urlList.length} URL(s)`);
if (!urlList.length) process.exit(0);
if (DRY) {
  console.log(urlList.join("\n"));
  process.exit(0);
}

// The protocol accepts up to 10,000 URLs per request.
for (let i = 0; i < urlList.length; i += 10_000) {
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(SITE).host,
      key,
      keyLocation: `${SITE}/${key}.txt`,
      urlList: urlList.slice(i, i + 10_000),
    }),
  });
  console.log(`IndexNow: HTTP ${res.status} ${res.statusText}`);
  // 200 OK / 202 Accepted are success; anything else is worth failing loudly.
  if (res.status !== 200 && res.status !== 202) {
    console.error(await res.text());
    process.exit(1);
  }
}
