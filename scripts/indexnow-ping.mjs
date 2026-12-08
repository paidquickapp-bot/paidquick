#!/usr/bin/env node
// @polsia:user-owned — tell IndexNow search engines (Bing, and through Bing: Yahoo, DuckDuckGo,
// MSN/Edge, Ecosia; also Yandex, Seznam, Naver) that pages were added or changed.
//
// Run after a push has gone live:
//   npm run indexnow -- /invoice-template/drywall /es/plantilla-factura/drywall
//   npm run indexnow -- --sitemap          (every URL in the live sitemap.xml)
//   npm run indexnow -- --dry-run /invoice (print the request, send nothing)
//
// The key file public/<INDEXNOW_KEY>.txt must be live at https://www.paidquickapp.com/<key>.txt
// for engines to accept the ping. The key is public by design (it only proves we own the host).
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const INDEXNOW_KEY = '35caff3b432195218089ed260de77fad';
export const INDEXNOW_HOST = 'www.paidquickapp.com';
export const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/indexnow';
const ORIGIN = `https://${INDEXNOW_HOST}`;

/** Turns paths or full URLs into absolute https://www.paidquickapp.com URLs; rejects other hosts. */
export function normalizeUrls(inputs) {
  const urls = new Set();
  for (const raw of inputs) {
    const value = String(raw).trim();
    if (!value) continue;
    const url = new URL(value, ORIGIN);
    if (url.host === 'paidquickapp.com') url.host = INDEXNOW_HOST;
    if (url.protocol !== 'https:' || url.host !== INDEXNOW_HOST) {
      throw new Error(`Not a ${INDEXNOW_HOST} URL: ${value}`);
    }
    url.hash = '';
    urls.add(url.toString());
  }
  return [...urls];
}

/** The JSON body IndexNow expects (max 10,000 URLs per request). */
export function buildPayload(urls) {
  if (urls.length === 0) throw new Error('No URLs to submit.');
  if (urls.length > 10000) throw new Error('IndexNow accepts at most 10,000 URLs per request.');
  return {
    host: INDEXNOW_HOST,
    key: INDEXNOW_KEY,
    keyLocation: `${ORIGIN}/${INDEXNOW_KEY}.txt`,
    urlList: urls,
  };
}

/** Reads the <loc> entries from sitemap XML. */
export function urlsFromSitemap(xml) {
  return [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((match) => match[1]);
}

async function main(argv) {
  const dryRun = argv.includes('--dry-run');
  const useSitemap = argv.includes('--sitemap');
  const args = argv.filter((arg) => !arg.startsWith('--'));

  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const keyFile = path.join(root, 'public', `${INDEXNOW_KEY}.txt`);
  if (!existsSync(keyFile) || readFileSync(keyFile, 'utf8').trim() !== INDEXNOW_KEY) {
    throw new Error(`Key file missing or wrong: public/${INDEXNOW_KEY}.txt`);
  }

  let inputs = args;
  if (useSitemap) {
    const response = await fetch(`${ORIGIN}/sitemap.xml`);
    if (!response.ok) throw new Error(`sitemap.xml returned ${response.status}`);
    inputs = [...inputs, ...urlsFromSitemap(await response.text())];
  }
  const payload = buildPayload(normalizeUrls(inputs));

  if (dryRun) {
    console.log(JSON.stringify(payload, null, 2));
    return;
  }
  const keyCheck = await fetch(payload.keyLocation);
  if (!keyCheck.ok || (await keyCheck.text()).trim() !== INDEXNOW_KEY) {
    throw new Error(`${payload.keyLocation} is not live yet; push and wait for the deploy first.`);
  }
  const response = await fetch(INDEXNOW_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });
  // 200 = accepted, 202 = accepted (key check pending). Anything else is an error.
  console.log(`IndexNow ${response.status} for ${payload.urlList.length} URL(s)`);
  if (response.status !== 200 && response.status !== 202) {
    console.error(await response.text());
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
