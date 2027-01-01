# Math Quest: how it is built

*Becoming the best version of myself*

Plain HTML, CSS and JavaScript. No build step. Open `index.html`, or use the published page. Without sign-in, everything stays in the browser.

## Modules
| File | Job |
|---|---|
| `js/math.js` | Exact fractions, safe expression parser, number format (2.5 / 2,5) |
| `js/curriculum.js` | 6 areas, 24 topics, learning goals, Lgr22 summaries |
| `js/templates-a.js`, `js/templates-b.js` | 157 question templates, English and Swedish |
| `js/generator.js` | Fills templates, avoids repeats |
| `js/validator.js` | Scores answers and finds likely causes of mistakes |
| `js/working.js` | Checks step-by-step working line by line |
| `js/store.js` | Progress, adaptive levels, spaced review, points, badges, statistics |
| `js/config.js` | Supabase address, publishable key, and which registration fields to ask for |
| `js/cloud.js` | Google sign-in, student registration, sync with the database |
| `js/vendor/supabase.js` | Official Supabase library 2.121.0 (MIT), stored here so nothing loads from a CDN |
| `supabase/setup.sql` | Database tables and access rules |
| `js/tutor.js` | Tutor service interface with the rule-based tutor |
| `js/visuals.js` | Pictures and parent charts |
| `js/ui.js`, `js/i18n.js`, `css/style.css` | Screens, texts, design |

## Tests
`node tests/engine.test.js` and `node tests/store.test.js`

## Data model (browser storage key `mathquest.v1`)
- `hist`: one row per answered question (day, topic, level, first-try score, tries, seconds, mode)
- `mist`: mistake notebook (question, answers, tries, review stage, next review day)
- `topics`: level per topic. `badges`, `points`, `session` (so a refresh continues where it stopped)
- Without sign-in nothing leaves the browser.

## Sign-in and shared database
Each student signs in with a Google account and registers once together with a parent. The app saves in the browser first and then copies to Supabase, so it also works offline.

1. Supabase, **SQL Editor**: paste `supabase/setup.sql` and click **Run**.
2. Supabase, **Authentication > URL Configuration**: put the address of the published app in Site URL and Redirect URLs.
3. Google Cloud: create a **Web application** client. Origin: `https://USERNAME.github.io`. Redirect URI: the callback URL shown on Supabase's Google provider page.
4. Supabase, **Authentication > Providers > Google**: paste client ID and secret, switch it on.
5. Put the Project URL and the **publishable** key in `js/config.js`. Never commit the secret key, database password or Google client secret.

Tables: `students` (registration, levels, points), `answers`, `mistakes`. Row level security lets an account reach only its own rows. The project owner can read everything in the Supabase dashboard.

Children under 13 in Sweden need a guardian's consent for this kind of storage. The form asks for it, but a tick box does not prove who ticked it.

## Recommended production version
1. Verify the parent's email address and consent.
2. Regular database backups (not included in Supabase's free plan).
3. Written privacy information and a contact address.
4. Claude API called only from the backend through a provider with the same `ask(intent, context)` interface as `tutor.js`. Send the question, level, answer and language, never personal data. Add rate limits, output checks and a parent switch. Keep scoring in `validator.js`.
5. GDPR: parental consent, export and delete, short log retention.
