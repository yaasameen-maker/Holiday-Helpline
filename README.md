# Holiday Helpline

An online marketplace for suicide prevention in NYC. It connects people under housing, cold and hunger stress with practical help, and connects people who want to give with the organizations that need it.

> **If you or someone you know is in crisis:** call or text **988** (Suicide & Crisis Lifeline). In immediate danger, call **911**. For a shelter bed tonight, call **311**.

This is not a crisis service and does not replace one.

It is a small static web app that combines three ideas:

1. **Eviction-risk to help router.** Enter a ZIP code and see how it compares with other NYC ZIPs on recent residential evictions and serious (Class C) housing violations, with a path to help and giving options.
2. **Cold-night giving trigger.** When the National Weather Service has a cold alert for NYC, a banner appears with a call-to-action and the organizations responding.
3. **Food giving.** Today this links to food-relief organizations. Letting people offer food directly (pickup, matching to pantries) is not built yet.

A crisis bar (988 Suicide & Crisis Lifeline, 911, 311) is on every screen. It needs no sign-in and nothing is logged.

## Safety and privacy principles

- Crisis resources appear on every screen and never require a login.
- Never show eviction risk for an identifiable person or address. The signal is per ZIP only.
- Do not infer or score anyone's suicide risk from this data.
- Collect the minimum personal information, and ask for consent first.
- Have a mental health professional review user-facing wording before launch.

## CI/CD

- **CI** (`.github/workflows/ci.yml`): runs the unit tests and checks that `data/orgs.json` is valid and every link is https. Runs on pull requests and non-main branches.
- **CD** (`.github/workflows/deploy.yml`): on pushes to `main`, runs CI, then publishes `index.html`, `app.js`, `lib.js`, `styles.css` and `data/` to GitHub Pages.

One-time setup: in the repo, go to **Settings > Pages** and set **Source** to **GitHub Actions**. Pages on a private repo needs a paid GitHub plan.

## Run it

No build step and no backend.

```bash
npm start        # serves the folder (uses npx serve)
npm test         # unit tests for the scoring logic (Node 20+)
```

Any static host works (Netlify, GitHub Pages, Vercel).

## Data

| Use | Source | ID |
|---|---|---|
| Evictions by ZIP | NYC Open Data, Evictions | `6z8x-wfk4` |
| Serious violations by ZIP | NYC Open Data, Housing Maintenance Code Violations | `wvxf-dwi5` |
| Citywide shelter census | NYC Open Data, DHS Daily Report | `k46n-sa2m` |
| Cold alerts | National Weather Service `api.weather.gov/alerts/active?area=NY` | n/a |
| Giving list | `data/orgs.json`, from IRS 990 records via Kindora | n/a |

## Caveats

- The ZIP signal is relative (percentile vs other NYC ZIPs). It is not a prediction about any household, and it should not be used to make decisions about individuals.
- The NWS alert call was not tested from the build environment (network-blocked). Verify it in a browser and look at the console.
- Confirm each organization's website and donation page before launch.
- Not yet built: ACS rent burden (needs a free Census API key), direct food donation, a food-pantry locator, and a community-district map.

## Ideas for next steps

- Add rent burden by ZIP (Census ACS B25070) to the score.
- Add a pantry and soup kitchen finder.
- Add a map layer so a ZIP click shows nearby legal-help and giving options.

## Database (Supabase)

1. In the Supabase SQL Editor, run `supabase/migrations/001_food_places.sql`, then `supabase/seed_food_places.sql` (536 pantries and soup kitchens from the NYC Facilities Database).
2. `config.js` holds the project URL and publishable key. These are safe to publish. Row Level Security is what protects the data.
3. The "Add a food place" form writes to `food_place_submissions`, which the public cannot read. Review each entry in the Table Editor, copy approved ones into `food_places`, then delete the submission.

Not yet done: farmers markets and SNAP centers in the seed (the city's farmers market data has no ZIP), structured hours for an "open now" filter, and bot protection beyond a honeypot field.
