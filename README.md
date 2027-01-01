# MathQuest AI: how it is built

Plain HTML, CSS and JavaScript. No build step, no server, no API keys. Open `index.html`, or use the published page.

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
| `js/tutor.js` | Tutor service interface with the rule-based tutor |
| `js/visuals.js` | Pictures and parent charts |
| `js/ui.js`, `js/i18n.js`, `css/style.css` | Screens, texts, design |

## Tests
`node tests/engine.test.js` and `node tests/store.test.js`

## Data model (browser storage key `mathquest.v1`)
- `hist`: one row per answered question (day, topic, level, first-try score, tries, seconds, mode)
- `mist`: mistake notebook (question, answers, tries, review stage, next review day)
- `topics`: level per topic. `badges`, `points`, `session` (so a refresh continues where it stopped)
- No name, email, birth date, school or location. The nickname is optional.

## Recommended production version
1. Backend (for example Node with a managed Postgres database in the EU) that holds every secret.
2. Parent account with real sign-in. Child profiles under it, with nickname only.
3. Progress sync: send the `hist` and `mist` rows to the backend, keep local storage as offline cache.
4. Claude API called only from the backend through a provider with the same `ask(intent, context)` interface as `tutor.js`. Send the question, level, answer and language, never personal data. Add rate limits, output checks and a parent switch. Keep scoring in `validator.js`.
5. GDPR: parental consent, export and delete, short log retention.
