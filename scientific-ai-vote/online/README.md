# ChemHorizon community polls

[Vote on models](https://cynara517.github.io/Answers-Are-Not-Enough/?lang=en) · [Compare rubrics](https://cynara517.github.io/Answers-Are-Not-Enough/review.html?lang=en) · [模型投票](https://cynara517.github.io/Answers-Are-Not-Enough/?lang=zh) · [评分细则盲评](https://cynara517.github.io/Answers-Are-Not-Enough/review.html?lang=zh)

## Research model poll

The first eight entries in `public/models.json` match the paper. Additional choices include [GPT-6.3 Astra](https://help.openai.com/en/articles/9624314-model-release-notes), [Gemini 4 Neon](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/), [Kimi K3.1 Pro](https://www.moonshot.ai/), [Qwen4-Max](https://qwen.ai/blog/qwen4-max) and [GLM-5.4](https://z.ai/blog/glm-5.4). The poll and benchmark have separate results.

You may add up to eight names. Write-in names stay in the browser. All write-ins count as one “Other” category per question. The model catalog is append-only. Never reorder the existing entries because each encrypted ballot uses model indices.

## Blind rubric review

The public case adapts one FrontierScience question on photochemical decomposition. The expert and DSR criteria are condensed in English and Chinese. Each new visit randomizes their order. Language changes preserve the assignment. The visitor can reveal the explanation without submitting or consent to two choices being counted. Counts describe preferences on this case only. See [the separate agreement analysis](../../dsr/) for the study’s validation protocol.

## 计票和隐私

每项投票每个 GitHub 账号计第一份有效选票。请在新建 Issue 页面点击 Create，保留预填标题和密文。返回投票页点击“核对回执”。自动关闭 Issue 仅表示已处理，回执确认才表示收票成功。请勿编辑或删除选票。每项投票合并两端，每新增至少 5 票公布一次分布。GitHub 自填模型名称保留在本机，统一按其他模型统计。研究方向和模型偏好分别汇总。

公开信息包括 GitHub 账号、投票时间、密文和回执。浏览器使用公钥加密，私钥保存在仓库的 GitHub Actions Secrets 中。计票时工作流会解密选票，有权更改工作流的管理员具备访问明文的能力。少量参与者或一致选择仍可能暴露个人偏好。汇总发布后无法逐票撤回。

## How counting works

The first valid submission from each GitHub account counts once per poll. The browser uses RSA-OAEP with SHA-256 and a 3072-bit public key. An issue contains a fixed-size encrypted ballot. The account, submission time, ciphertext and receipt are public. A GitHub Actions job uses the repository secret CHEMHORIZON_BALLOT_V1 to decrypt in memory. Workflow administrators can change that job and could access plaintext. Small or unanimous groups can reveal individual choices.

The workflow checks all matching issues including closed ones, rejects duplicate accounts and ciphertext, then writes counts, receipt digests and issue references to [online-results](https://github.com/cynara517/Answers-Are-Not-Enough/blob/online-results/totals.json). Do not edit or delete pending issues. Published batches of five are final. Closing an issue records processing. Check the receipt on the poll page to verify acceptance.

The GitHub Pages client uses GitHub Issues and GitHub-hosted totals. The earlier Worker and SQLite tests are retained for the older service only. Run `node verify.mjs` to test the GitHub flow locally with disposable keys.

## 微信投票和合计 · WeChat and combined totals

[模型投票](https://wj.qq.com/s2/29111267/yyso/) · [光化学评分细则盲评](https://wj.qq.com/s2/29111281/2h3k/)

请选择一个渠道。微信端的“其他模型”可填写名称和版本，原文由问卷管理者查看，GitHub 只统计“其他模型”。微信端通过腾讯问卷填写，使用浏览器 Cookie 限制重复提交，更换浏览器可能再次投票。两个平台不匹配身份。问卷管理者能查看答卷，GitHub 只读取有密码保护的统计图表。腾讯问卷使用固定的两套匿名摘要顺序，GitHub 随机排序。模型投票请至少评价一个维度，跳过不计入该维度。总票次包含完整提交的问卷，不代表独立参与人数。

The dashboard adds submitted questionnaires and GitHub ballots. It does not link identities across services. Tencent uses a browser cookie to discourage duplicates and fixed rubric order. GitHub randomizes the order. The survey owner can see responses. Only protected chart aggregates are read by GitHub. Each poll releases its breakdown when both platforms together have added at least five votes since its last release. Small or unanimous groups may still reveal preferences.

The scheduled workflow requests both charts every five minutes. GitHub may delay or skip runs. A successful GitHub ballot count triggered by an issue or a manual count also requests a chart refresh. This extra trigger does not require any software on a personal computer. The board distinguishes the most recent successful sync from the time the published totals changed. Cumulative snapshots replace earlier ones. Unchanged counts refresh the timestamp at most hourly. Invalid data or a drop in totals preserves the previous snapshot. The combined field in totals.json is authoritative. Intermediate aggregate counters are encrypted. The old wechat.json is an inactive snapshot. Free-text names are never added to the repository. Renew the protected chart links before 17 December 2027 and update the repository secret WJ_OFFICIAL_CHARTS with the same survey IDs and option order. Never commit chart links or passwords.
