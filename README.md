# Answers Are Not Enough: Process-Aware Evaluation of Large Language Model Chemistry Agents

A chemistry agent can submit a plausible answer even when its calculations lack validation. We evaluate the final answer and the documented research process separately. [Dynamic Scientific Rubrics (DSRs)](dsr/) define task-specific criteria for the answer. [Scientific Trace](scientific-trace/) records the agent’s plans, tool calls, and observations for independent process evaluation.

We evaluated eight models on [ChemHorizon](ChemHorizon/), a collection of 60 tasks across five areas of chemistry. The number of scored tasks ranged from 34 to 60 per model.

## Take part in ChemHorizon · 参与两项投票

<table>
<tr>
<td width="50%" valign="top">
<a href="https://cynara517.github.io/Answers-Are-Not-Enough/?lang=zh"><img src="scientific-ai-vote/model-vote.svg" width="400" alt="科研模型投票 · Vote on research models"></a>
<p><strong>做科研时，你最信任哪个模型？</strong></p>
<p>规划研究、调用工具、核查证据，你会把每一步交给哪个模型？不确定的可以跳过。</p>
<p>Scientific Trace follows how an agent plans, uses tools and checks evidence. Which model do you trust most at each step?</p>
<p><a href="https://cynara517.github.io/Answers-Are-Not-Enough/?lang=zh"><strong>开始投票</strong></a> · <a href="https://cynara517.github.io/Answers-Are-Not-Enough/?lang=en"><strong>Vote in English</strong></a></p>
<p><a href="https://cynara517.github.io/Answers-Are-Not-Enough/?board&amp;lang=zh">模型榜单</a> · <a href="https://cynara517.github.io/Answers-Are-Not-Enough/?board&amp;lang=en">Live rankings</a></p>
</td>
<td width="50%" valign="top">
<a href="https://cynara517.github.io/Answers-Are-Not-Enough/review.html?lang=zh"><img src="scientific-ai-vote/rubric-review.svg" width="400" alt="评分细则盲评 · Compare two rubrics"></a>
<p><strong>同一道光化学题，你会用哪套标准打分？</strong></p>
<p>哪套更科学？你更愿意采用哪套？提交后揭晓哪套由专家编写，哪套由 DSR 生成。</p>
<p>Compare an expert rubric with a DSR on one photochemistry problem. Choose before learning which is which.</p>
<p><a href="https://cynara517.github.io/Answers-Are-Not-Enough/review.html?lang=zh"><strong>开始盲评</strong></a> · <a href="https://cynara517.github.io/Answers-Are-Not-Enough/review.html?lang=en"><strong>Review in English</strong></a></p>
<p><a href="https://cynara517.github.io/Answers-Are-Not-Enough/review.html?board&amp;lang=zh">盲评统计</a> · <a href="https://cynara517.github.io/Answers-Are-Not-Enough/review.html?board&amp;lang=en">Live preferences</a></p>
</td>
</tr>
</table>

**[查看会场投票汇总 · View forum results ↗](https://github.com/cynara517/Answers-Are-Not-Enough/tree/forum-results)**

现场请连接同一 Wi-Fi，扫描主持电脑上的二维码投票，无需登录。电脑即时计票，每两分钟检查并同步新票。现场与线上投票分别统计，仓库只显示汇总，自填模型合并展示。

At the poster, join the same Wi-Fi and scan the codes on the host laptop. No sign-in is needed. Local results update immediately. The host checks for new votes every two minutes and publishes on-site totals separately, with write-ins grouped together.

These voluntary polls report community preferences. Participants may add other models by name. For the paper’s results, see the [eight-model benchmark](ChemHorizon/) and [rubric agreement across 15 questions](dsr/).

两项投票展示参与者的个人偏好。可补填列表外的模型，新增模型仅参与社区投票，单题盲评结果不能推算论文中的整体评分一致率。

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
