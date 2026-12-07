# Zoned In: Dallas Code Academy Zoning

An interactive classroom tool for zoning training. Cadets scan a QR code and their phones become controllers. The presenter runs everything from a laptop on the projector.

## Pages
- `index.html` is the cadet page (what the QR code opens).
- `host.html` is the presenter page. The PIN is set in `js/config.js`.

## Activities
| Activity | Pace | What it does |
|---|---|---|
| Quick Check | Presenter | Kahoot-style timed questions, live answer bars, leaderboard |
| Scenario | Presenter | Branching story. Class votes and the presenter picks the path |
| Case Challenge | Self-paced | Read the complaint, find the parcel on the map, research it, decide, answer a follow-up |
| Pre-Test / Post-Test | Self-paced | Same questions both times. Powers the retention report |
| Results | Presenter | Leaderboard, pre vs post growth, printable Impact Report, CSV export |

## Editing content
All content lives in `js/content/`. No coding is needed beyond editing text in quotes.
- `quickchecks.js` has the Quick Check question sets
- `scenarios.js` has the branching scenarios
- `cases.js` has the Case Challenge complaints and answers
- `tests.js` has the pre/post test questions
- `town.js` has the Pecan Grove map: districts, lots, uses, SUP/PD documents
- `usechart.js` has the simplified use chart

**Everything in those files right now is placeholder content and must be verified against Chapter 51A before class.**

## Demo mode
While `FIREBASE_CONFIG` in `js/config.js` is `null`, the site runs in demo mode. Open `host.html` in one tab and the cadet page in other tabs. Each tab acts as a different cadet.

## Going live
1. Paste your Firebase web config into `js/config.js`.
2. In Firebase, go to Realtime Database → Rules and paste the contents of `database.rules.json`.
3. In Firebase, go to Authentication → Settings → Authorized domains and add `YOURNAME.github.io`.
4. Push this folder to a GitHub repo, then go to Settings → Pages → Deploy from branch → `main` / root.
5. The cadet URL will be `https://YOURNAME.github.io/REPO/` and the presenter URL `.../host.html`.

## Class-day tips
- Create one room and reuse it for both sessions so pre/post scores match by name.
- Have cadets use their real first and last names. If someone switches phones, they rejoin with the same name.
- Test on the training room network beforehand. Cellular data is the fallback.
