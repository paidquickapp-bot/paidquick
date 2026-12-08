#!/usr/bin/env node
// biome-ignore-all lint/suspicious/noConsole: CLI script, console output is the point
// IndexNow ping for paidquickapp.com.
//
// Tells Bing (and other IndexNow engines: Yandex, Naver, Seznam, Yep) that pages
// were added or changed, so they recrawl in days instead of weeks. Google does
// not use IndexNow; it keeps reading /sitemap.xml.
//
// Run AFTER a push has deployed (the key file must be live first):
//   node scripts/indexnow-ping.mjs /invoice-template/drywall /es/plantilla-factura
//   node scripts/indexnow-ping.mjs https://www.paidquickapp.com/some-page
//   node scripts/indexnow-ping.mjs --all          # every URL in the live sitemap
//   node scripts/indexnow-ping.mjs --dry-run ...  # print what would be sent
//
// Read-only for the site: it touches no app code, no /invoice flow and no tracking.

const HOST = 'www.paidquickapp.com';
const ORIGIN = `https://${HOST}`;
const KEY = 'a717d7b675c450e920185364ff27af75';
const KEY_LOCATION = `${ORIGIN}/${KEY}.txt`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const MAX_URLS = 10000; // IndexNow limit per request

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const all = args.includes('--all');
const inputs = args.filter((a) => !a.startsWith('--'));

function toUrl(input) {
  const url = input.startsWith('http')
    ? new URL(input)
    : new URL(input.startsWith('/') ? input : `/${input}`, ORIGIN);
  if (url.host !== HOST) throw new Error(`Not a ${HOST} URL: ${input}`);
  return url.toString();
}

async function sitemapUrls() {
  const res = await fetch(`${ORIGIN}/sitemap.xml`);
  if (!res.ok) throw new Error(`Could not read sitemap: HTTP ${res.status}`);
  const xml = await res.text();
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
}

async function main() {
  let urls = inputs.map(toUrl);
  if (all) urls = urls.concat(await sitemapUrls());
  urls = [...new Set(urls)].slice(0, MAX_URLS);

  if (urls.length === 0) {
    console.error(
      'Give page paths or URLs, or --all. Example: node scripts/indexnow-ping.mjs /invoice-template/drywall',
    );
    process.exit(1);
  }

  const body = { host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList: urls };
  console.log(`IndexNow: ${urls.length} URL(s)`);
  for (const u of urls) console.log(`  ${u}`);
  if (dryRun) return;

  // Check the key file is live, or the engines will reject the ping.
  const keyRes = await fetch(KEY_LOCATION);
  const keyText = keyRes.ok ? (await keyRes.text()).trim() : '';
  if (keyText !== KEY) {
    console.error(
      `Key file not live yet at ${KEY_LOCATION} (HTTP ${keyRes.status}). Wait for the deploy to finish, then retry.`,
    );
    process.exit(1);
  }

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body),
  });
  // 200 = accepted, 202 = accepted (key check pending). Anything else is a problem.
  if (res.status === 200 || res.status === 202) {
    console.log(`Accepted (HTTP ${res.status}).`);
  } else {
    console.error(`Rejected: HTTP ${res.status} ${await res.text()}`);
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
