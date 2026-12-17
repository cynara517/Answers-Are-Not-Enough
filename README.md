# Answers Are Not Enough: Process-Aware Evaluation of Large Language Model Chemistry Agents

A chemistry agent can submit a plausible answer even when its calculations lack validation. We evaluate the final answer and the documented research process separately. [Dynamic Scientific Rubrics (DSRs)](dsr/) define task-specific criteria for the answer. [Scientific Trace](scientific-trace/) records the agent’s plans, tool calls, and observations for independent process evaluation.

We evaluated eight models on [ChemHorizon](ChemHorizon/), a collection of 60 tasks across five areas of chemistry. The number of scored tasks ranged from 34 to 60 per model.

## Community polls · 在线投票

<table>
<tr>
<td width="50%" valign="top">
<a href="https://cynara517.github.io/Answers-Are-Not-Enough/?lang=zh"><img src="scientific-ai-vote/model-vote.svg" width="400" alt="科研模型投票 · Vote on research models"></a>
<p><strong>做科研时，你最信任哪个模型？</strong></p>
<p>规划研究、调用工具、核查证据，你会把每一步交给哪个模型？不确定的可以跳过。</p>
<p>Scientific Trace follows how an agent plans, uses tools and checks evidence. Which model do you trust most at each step?</p>
<p><a href="https://cynara517.github.io/Answers-Are-Not-Enough/?lang=zh"><strong>GitHub 投票</strong></a> · <a href="https://cynara517.github.io/Answers-Are-Not-Enough/?lang=en"><strong>Vote in English</strong></a></p>
<p><a href="https://wj.qq.com/s2/29111267/yyso/"><strong>微信模型投票 · Tencent Survey ↗</strong></a></p>
<p><a href="https://cynara517.github.io/Answers-Are-Not-Enough/?board&amp;lang=zh">模型榜单</a> · <a href="https://cynara517.github.io/Answers-Are-Not-Enough/?board&amp;lang=en">Model results</a></p>
</td>
<td width="50%" valign="top">
<a href="https://cynara517.github.io/Answers-Are-Not-Enough/review.html?lang=zh"><img src="scientific-ai-vote/rubric-review.svg" width="400" alt="评分细则盲评 · Compare two rubrics"></a>
<p><strong>同一道光化学题，你会用哪套标准打分？</strong></p>
<p>哪套更科学？你更愿意采用哪套？选好后可查看专家量表和 DSR 量表的来源与解析。</p>
<p>Compare an expert rubric with a DSR on one photochemistry problem. Choose before learning which is which.</p>
<p><a href="https://cynara517.github.io/Answers-Are-Not-Enough/review.html?lang=zh"><strong>GitHub 盲评</strong></a> · <a href="https://cynara517.github.io/Answers-Are-Not-Enough/review.html?lang=en"><strong>Review in English</strong></a></p>
<p><a href="https://wj.qq.com/s2/29111281/2h3k/"><strong>微信光化学盲评 · Tencent Survey ↗</strong></a></p>
<p><a href="https://cynara517.github.io/Answers-Are-Not-Enough/review.html?board&amp;lang=zh">盲评统计</a> · <a href="https://cynara517.github.io/Answers-Are-Not-Enough/review.html?board&amp;lang=en">Review results</a></p>
</td>
</tr>
</table>

请选择一个入口参与。看板合并 GitHub 和腾讯问卷票次，不跨平台去重。两项投票各自计算，两端合计每新增至少 5 票更新选项分布。

Use one channel per poll. Results combine GitHub and Tencent Survey submissions without cross-platform deduplication. Each poll releases a new breakdown after at least five more ballots across both channels.

**GitHub 投票**　选择上方表格内的入口，选好后登录 GitHub，在预填页面点击 **Create**。请保留标题和密文原样。返回投票页即可核对回执。

**Voting on GitHub**　Choose a poll, sign in to GitHub and click **Create** on the prefilled issue. Leave the encrypted text unchanged and return to check your receipt.

GitHub 会公开参与账号与加密选票。每项投票每个账号限一次。[了解计票和隐私规则](scientific-ai-vote/online/)

GitHub shows the participant’s account and encrypted ballot. Each account can vote once per poll. [Counting and privacy](scientific-ai-vote/online/)

These voluntary polls report community preferences. On GitHub, participants may add other models by name. For the paper’s results, see the [eight-model benchmark](ChemHorizon/) and [rubric agreement across 15 questions](dsr/).

两项投票展示参与者的个人偏好。GitHub 入口可补填列表外的模型，新增模型仅参与社区投票，单题盲评结果不能推算论文中的整体评分一致率。

## Where to start

Inspect a trace in [example/](example/). Read the two scoring prompts in [judge/](judge/). Recalculate the benchmark results in [ChemHorizon/](ChemHorizon/) and the rubric validation statistics in [dsr/](dsr/). See [scientific-trace/](scientific-trace/) for the plugin and its adapters.

| Paper | Repository materials |
|---|---|
| §2.2, §3.4.1, Table 6 and Figure 7 | [Rubric validation using Table S8](dsr/) |
| §2.3 and Figure 1C | [Scientific Trace workflow](scientific-trace/) and [offline example](example/) |
| §2.4 and Tables S14–S15 | [Answer and trace evaluation prompts](judge/) |
| §2.5, Table 1, Figure 2 and Tables S2, S11–S12 | [Task scores, coverage and aggregation precision](ChemHorizon/) |

## Offline checks

Use Python 3.10 or later for the analyses. For the example and plugin tests, also install Node.js 24.9 or later with npm and make python3 available on PATH. Run these commands from the repository root.

```sh
python3 ChemHorizon/benchmark.py
python3 dsr/validate.py
node example/run.mjs
python3 -m unittest discover -s tests
(cd scientific-trace && npm test)
```

The example uses scripted model decisions, a real Python tool and a small teaching
rubric. It prints an itemized score and the path to the generated trace.
All five commands work without an API key.

## Scope

This release supports inspection of the scoring protocol and recalculation of selected results from archived scores. It excludes the full task environments, raw model runs, unreleased task rubrics, the original Codex CLI launch configuration, and the fine-tuning pipeline.

## License

See [LICENSE](LICENSE) for the MIT License. Third-party materials remain subject to their respective terms.
