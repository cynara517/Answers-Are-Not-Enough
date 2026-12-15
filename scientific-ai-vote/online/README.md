# ChemHorizon community vote

Bilingual preference survey and live board. Open the root for voting or `?board&lang=en` for results. The public deployment contains no exam prompts, answers, private contact information or benchmark runs.

Node 24 or later. Run `node bundle.mjs` and `node test.mjs` to test against an in-memory SQLite database. The Worker uses a D1 binding named DB with schema in drizzle. Daily per-field counts are independent of benchmark scores. Random browser receipts expire after 24 hours and are purged on a subsequent submission. This is a convenience poll. Changing device or clearing local storage can lead to multiple responses. No individual identity is verified.

## On-site blind review

The generic viewer at `review.html` requires a session link from the presenter. Questions, rubric text, and the invitation are excluded from this repository. The browser reads the supplied URL fragment locally. Treat the link and QR code as confidential because anyone with a copy can read the content. Avoid sharing via messaging services that preview or log links.

The order is randomized on each opening. A participant can reveal the explanation without submitting. With consent, the client submits only the normalized choices and a random receipt. `review.html?board` shows totals for each question separately. The model poll excludes all review submissions. A preference on one selected case does not measure agreement across a benchmark.
