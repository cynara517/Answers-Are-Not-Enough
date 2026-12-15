# ChemHorizon community polls

[Vote on models](https://cynara517.github.io/Answers-Are-Not-Enough/?lang=en) · [Compare rubrics](https://cynara517.github.io/Answers-Are-Not-Enough/review.html?lang=en) · [模型投票](https://cynara517.github.io/Answers-Are-Not-Enough/?lang=zh) · [评分细则盲评](https://cynara517.github.io/Answers-Are-Not-Enough/review.html?lang=zh)

## Research model poll

The first eight entries in `public/models.json` match the paper. Additional choices include [GPT-6.3 Astra](https://help.openai.com/en/articles/9624314-model-release-notes), [Gemini 4 Neon](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/), [Kimi K3.1 Pro](https://www.moonshot.ai/), [Qwen4-Max](https://qwen.ai/blog/qwen4-max) and [GLM-5.4](https://z.ai/blog/glm-5.4). The poll and benchmark have separate results.

Participants can add up to eight model names per ballot. Enter only a public model name and version. Custom entries are self-reported and can appear in aggregate results. The browser and service share `public/names.js` for validation and normalization. Names are compared without case, spacing or hyphen differences. Adding a catalog entry requires updating both the static client and the counting service.

## Blind rubric review

The public case adapts one FrontierScience question on photochemical decomposition. The expert and DSR criteria are condensed in English and Chinese. Each new visit randomizes their order. Language changes preserve the assignment. The visitor can reveal the explanation without submitting or consent to two choices being counted. Counts describe preferences on this case only. See [the separate agreement analysis](../../dsr/) for the study’s validation protocol.

## Running checks

Use Node 24 or later. Run `node bundle.mjs` and `node test.mjs` to check the voting service with in-memory SQLite. The Worker uses a D1 binding named DB with the schema in `drizzle/`. GitHub Pages serves `public/`. Both polls report aggregate counts. Random receipt hashes are retained for 24 hours and purged on a subsequent submission. Changing devices or clearing browser storage may lead to duplicate responses. No participant identity is verified.
