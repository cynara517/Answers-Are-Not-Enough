# ChemHorizon community polls

[Vote on models](https://cynara517.github.io/Answers-Are-Not-Enough/?lang=en) · [Compare rubrics](https://cynara517.github.io/Answers-Are-Not-Enough/review.html?lang=en) · [模型投票](https://cynara517.github.io/Answers-Are-Not-Enough/?lang=zh) · [评分细则盲评](https://cynara517.github.io/Answers-Are-Not-Enough/review.html?lang=zh)

## Research model poll

The first eight entries in `public/models.json` match the paper. Additional choices include [GPT-6.3 Astra](https://help.openai.com/en/articles/9624314-model-release-notes), [Gemini 4 Neon](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/), [Kimi K3.1 Pro](https://www.moonshot.ai/), [Qwen4-Max](https://qwen.ai/blog/qwen4-max) and [GLM-5.4](https://z.ai/blog/glm-5.4). The poll and benchmark have separate results.

You may add up to eight names. Write-in names stay in the browser. All write-ins count as one “Other” category per question. The model catalog is append-only. Never reorder the existing entries because each encrypted ballot uses model indices.

## Blind rubric review

The public case adapts one FrontierScience question on photochemical decomposition. The expert and DSR criteria are condensed in English and Chinese. Each new visit randomizes their order. Language changes preserve the assignment. The visitor can reveal the explanation without submitting or consent to two choices being counted. Counts describe preferences on this case only. See [the separate agreement analysis](../../dsr/) for the study’s validation protocol.

## 计票和隐私

每项投票每个 GitHub 账号计第一份有效选票。请在新建 Issue 页面点击 Create，保留预填标题和密文。返回投票页点击“核对回执”。自动关闭 Issue 仅表示已处理，回执确认才表示收票成功。请勿编辑或删除选票。每项累计 5 份新票后公布一次选项分布。自填模型名称保留在本机，统一按其他模型统计。研究方向和模型偏好分别汇总。

公开信息包括 GitHub 账号、投票时间、密文和回执。浏览器使用公钥加密，私钥保存在仓库的 GitHub Actions Secrets 中。计票时工作流会解密选票，有权更改工作流的管理员具备访问明文的能力。少量参与者或一致选择仍可能暴露个人偏好。汇总发布后无法逐票撤回。

## How counting works

The first valid submission from each GitHub account counts once per poll. The browser uses RSA-OAEP with SHA-256 and a 3072-bit public key. An issue contains a fixed-size encrypted ballot. The account, submission time, ciphertext and receipt are public. A GitHub Actions job uses the repository secret CHEMHORIZON_BALLOT_V1 to decrypt in memory. Workflow administrators can change that job and could access plaintext. Small or unanimous groups can reveal individual choices.

The workflow checks all matching issues including closed ones, rejects duplicate accounts and ciphertext, then writes counts, receipt digests and issue references to [online-results](https://github.com/cynara517/Answers-Are-Not-Enough/blob/online-results/totals.json). Do not edit or delete pending issues. Published batches of five are final. Closing an issue records processing. Check the receipt on the poll page to verify acceptance.

The GitHub Pages client uses GitHub Issues and GitHub-hosted totals. The earlier Worker and SQLite tests are retained for the older service only. Run `node verify.mjs` to test the GitHub flow locally with disposable keys.
