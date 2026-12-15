# Answers Are Not Enough: Process-Aware Evaluation of Large Language Model Chemistry Agents

A chemistry agent can submit a plausible answer even when its calculations lack validation. We evaluate the final answer and the documented research process separately. Dynamic Scientific Rubrics (DSRs) define task-specific criteria for the answer. Scientific Trace records the agent’s plans, tool calls, and observations for independent process evaluation.

We evaluated eight models on ChemHorizon, a collection of 60 tasks across five areas of chemistry. The number of scored tasks ranged from 34 to 60 per model.

## Community poll · 科研模型投票

[中文投票](https://cynara517.github.io/Answers-Are-Not-Enough/?lang=zh) · [实时看板](https://cynara517.github.io/Answers-Are-Not-Enough/?board&lang=zh) · [Vote in English](https://cynara517.github.io/Answers-Are-Not-Enough/?lang=en) · [Live results](https://cynara517.github.io/Answers-Are-Not-Enough/?board&lang=en)

Which model would you trust to plan a study, use research tools, or check evidence? Choose one familiar model per question. You can skip any question. The [poll](scientific-ai-vote/online/) reports voluntary preferences separately from the benchmark scores.

欢迎按自己的研究领域投票。每个维度选一个熟悉的模型，也可以跳过。看板统计参与者的主观偏好，和论文中的实测分数分开展示。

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

This release supports inspection of the scoring protocol and recalculation of selected results from archived scores. It excludes the full task environments, raw model runs, hidden task rubrics, the original Codex CLI launch configuration, and the fine-tuning pipeline.

## License

See [LICENSE](LICENSE) for the MIT License. Third-party materials remain subject to their respective terms.
