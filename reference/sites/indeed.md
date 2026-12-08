# Indeed (https://dk.indeed.com/)

Found-on dot: 🔴. Queue tab: "Queue – Indeed". Profile: `indeed-profile`.

## Searching
- Search the user's area from PROFILE.md, newest first, for the wanted job types.
- Indeed copies many Jobindex and Jobnet ads. Check duplicates against the other queue tabs: mark copies 🔁, and do not queue them as 🆕.
- Read the full ad before deciding. Write the deadline as YYYY-MM-DD, or "not stated".
- **Daily scan is done by the sweep** on `indeed-profile`, when the daily scan messages it. Indeed shows a bot check to new browser sessions: ask the user once per session to tap it ("When the browser is blocked" in `reference/browser-and-logins.md`), then load pages one at a time: result pages about 8 to 12 seconds apart, ad pages as normal page loads about 20 to 25 seconds apart, never with scripted `fetch()` calls and never in bursts. On a "too many requests" page, pause 5 minutes, then 15; still blocked = stop, note where you stopped (page and offset) and continue from there next time.

## Applying and login
- Indeed Apply needs an Indeed account. The user signs in or creates it in the sign-in window (`open-login.ps1 -Site indeed`).
- Indeed often shows human checks to automated browsers. Never solve them: follow "When the browser is blocked". If it cannot be passed, hold the ad (⏸️) and tell the control panel.
