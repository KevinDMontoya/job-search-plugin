# Jobindex (https://www.jobindex.dk/)

Denmark's largest job board. Found-on dot: 🟠. Queue tab: "Queue – Jobindex". Profile: `jobindex-profile`.

## Searching
- Search by region and category. The user's region comes from PROFILE.md (Copenhagen area = Region Hovedstaden, path `storkoebenhavn`).
  - Example: `https://www.jobindex.dk/jobsoegning/storkoebenhavn?jobage=2&sort=date` (jobage = ads from the last N days; use 30 for a first backlog, and for the daily scan the smallest N that covers the scan window, at least 1).
- ALWAYS add `sort=date` (newest first). The default order is relevance (`sort=score`), which mixes old and new ads and makes a scan read the list twice (checked 2026-12-07).
- Lists show 20 ads per page (`&page=N`). Jobindex shows at most 50 pages (1,000 ads): page 51 answers "page not found" (checked 2026-12-07). If a query has more hits than that (the page's `"hitcount"`), split it so nothing is lost, for example by working hours `&workinghours_type=1` (full time) and `&workinghours_type=2` (part time), or by employment type `&employment_type=<n>` (both checked 2026-12-07).
- Stop paging a query when two pages in a row contain only ads already in `SEEN_ADS.txt` from the last 30 days.
- Ad ids start with `h` (ads placed on Jobindex, for example `h1722388`) or `r` (ads Jobindex collected from other sites, for example `r10000001`).
- Read the result list from the JSON embedded in the list page, not from the HTML cards: each ad there has `tid`, `headline`, `companytext`, `area`, `firstdate`, `apply_deadline` and `share_url`. The card attribute `data-beacon-tid` is on only some cards, so a card-only parser misses ads (checked 2026-12-08).
- **Ad pages are read by the sweep.** Jobindex throttles fast readers, so the daily scan only fetches list pages and writes new candidates to `PENDING_JOBINDEX_READS.md`; the Jobindex sweep reads those ads at its own pace.
- Categories are `subid` numbers in the URL, for example `&subid=74&subid=83`. Setup picks the subids that match the user's wanted jobs.
  - To find them, open the search page's category filter and read each category's subid from the filter links.
  - Store the list in `jobsearch-config.json` under `site_settings.jobindex.subids`.
- Full ad text: `https://www.jobindex.dk/c?t=<tid>&ctx=w`, where `<tid>` is the ad id. For an `r` ad, the `vis-job` page shows only a teaser: read the full text at `https://www.jobindex.dk/jobannonce/<tid>/<slug>` (the `share_url`) or on the original site it links to (checked 2026-12-08).
- The ad page's "Se jobbet" link is the employer's own route (often a recruiting system with a web form); the other "Se jobbet" links lower down are other ads.
- Read the full text of any title that might fit before deciding.
- A Jobagent popup and an "add categories" modal can hide the results. Close them.

## Applying
- Ads link to the employer's site, an email address, or Jobindex's own form.
- Jobindex's form and saved profile need a Jobindex account. The user creates it in the sign-in window (`open-login.ps1 -Site jobindex`).
- Letters: if the ad asks where the job was found, say "which I found on Jobindex".

## Login
Optional. Needed only for Jobindex's own application form and the user's Jobindex profile.
