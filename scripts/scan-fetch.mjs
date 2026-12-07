#!/usr/bin/env node
// scan-fetch.mjs: polite, deterministic fetcher for the job-search daily scan.
// No dependencies (Node 18+). It only FETCHES and SAVES pages; the scan session parses the saved files.
//
// Usage:
//   node scan-fetch.mjs --urls <url-file> --out <folder> [--pace host=seconds ...] [--backoff 30,60,120]
//
// <url-file>: one URL per line; blank lines and lines starting with # are ignored; duplicates are dropped.
// <folder>:   per-source scratch folder. Gets one file per page (full body, never truncated),
//             index.tsv (n, url, status, file) and requests.log ("<UTC> <url> <status> <seconds>").
//
// Rules it enforces:
// - one request at a time, with a minimum gap per host (defaults below; override with --pace)
// - on 429 or 503 it pauses ALL requests (30, 60, then 120 s by default) and retries the same URL;
//   if it is still throttled after the last pause it stops and exits with code 2
// - redirects are NOT followed (a 303 to a login or captcha page is logged, not fetched)
// Exit codes: 0 all pages 2xx, 1 some pages failed (not throttled), 2 stopped by throttling, 3 bad arguments.

import { readFileSync, writeFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const DEFAULT_PACE = { 'jobindex.dk': 9, 'linkedin.com': 20 };
const FALLBACK_PACE = 9;
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0 Safari/537.36';

function parseArgs(argv) {
  const a = { pace: { ...DEFAULT_PACE }, backoff: [30, 60, 120] };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i], v = argv[i + 1];
    if (k === '--urls') { a.urls = v; i++; }
    else if (k === '--out') { a.out = v; i++; }
    else if (k === '--pace') { const [h, s] = String(v).split('='); a.pace[h] = Number(s); i++; }
    else if (k === '--backoff') { a.backoff = String(v).split(',').map(Number); i++; }
    else { console.error(`Unknown argument: ${k}`); process.exit(3); }
  }
  if (!a.urls || !a.out) { console.error('Usage: node scan-fetch.mjs --urls <file> --out <folder> [--pace host=seconds] [--backoff 30,60,120]'); process.exit(3); }
  return a;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function paceFor(host, pace) {
  const keys = Object.keys(pace).sort((x, y) => y.length - x.length);
  for (const k of keys) if (host === k || host.endsWith('.' + k)) return pace[k];
  return FALLBACK_PACE;
}

function slug(url, n) {
  const s = url.replace(/^https?:\/\//, '').replace(/[^a-zA-Z0-9]+/g, '-').slice(0, 80);
  return `${String(n).padStart(4, '0')}-${s}.html`;
}

const args = parseArgs(process.argv.slice(2));
const urls = [...new Set(readFileSync(args.urls, 'utf8').split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith('#')))];
mkdirSync(args.out, { recursive: true });
const logFile = join(args.out, 'requests.log');
const indexFile = join(args.out, 'index.tsv');
writeFileSync(indexFile, 'n\turl\tstatus\tfile\n');

const lastByHost = new Map();
let failed = 0;

for (let n = 1; n <= urls.length; n++) {
  const url = urls[n - 1];
  const host = new URL(url).hostname.replace(/^www\./, '');
  const gapMs = paceFor(host, args.pace) * 1000;
  let attempt = 0;
  for (;;) {
    const last = lastByHost.get(host);
    if (last !== undefined) { const wait = last + gapMs - Date.now(); if (wait > 0) await sleep(wait); }
    const t0 = Date.now();
    let status = 0, body = '';
    try {
      const res = await fetch(url, { redirect: 'manual', headers: { 'User-Agent': UA, 'Accept-Language': 'en,da;q=0.8' }, signal: AbortSignal.timeout(60000) });
      status = res.status;
      body = await res.text();
      if (status >= 300 && status < 400) body = `REDIRECT ${status} -> ${res.headers.get('location') || ''}\n`;
    } catch (e) {
      status = 0; body = `ERROR ${e.message}\n`;
    }
    lastByHost.set(host, Date.now());
    const secs = ((Date.now() - t0) / 1000).toFixed(1);
    appendFileSync(logFile, `${new Date().toISOString()} ${url} ${status} ${secs}\n`);
    if (status === 429 || status === 503) {
      if (attempt >= args.backoff.length) {
        console.error(`Throttled on ${url} after ${attempt} pauses; stopping.`);
        appendFileSync(indexFile, `${n}\t${url}\t${status}\t\n`);
        process.exit(2);
      }
      const pause = args.backoff[attempt++];
      console.error(`${status} on ${url}: pausing ALL requests for ${pause} s`);
      await sleep(pause * 1000);
      continue;
    }
    const file = slug(url, n);
    writeFileSync(join(args.out, file), body);
    appendFileSync(indexFile, `${n}\t${url}\t${status}\t${file}\n`);
    if (status < 200 || status >= 300) failed++;
    console.log(`${n}/${urls.length} ${status} ${url}`);
    break;
  }
}
process.exit(failed ? 1 : 0);
