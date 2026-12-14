# Evaluation protocol

Only runs that pass the study’s pre-judging verification proceed to model-based scoring. For the catalysis task CAT01, the programmatic reward multiplied by 100 determines ANS. The judges assess ST separately.

For each run with model-based answer grading, Gemini-3.8-Flash and Grok-4.6 independently assess the final answer (ANS) and the Scientific Trace (ST). Each score ranges from 0 to 100. We average the two judges’ scores separately for each metric.

## Prompts

| Prompt | Scoring target | Scoring rules |
|---|---|---|
| [`answer_scoring_prompt.md`](answer_scoring_prompt.md) | Final answer and supporting result files | The task run's `rubrics.md` is the only authoritative answer rubric. |
| [`trace_scoring_prompt.md`](trace_scoring_prompt.md) | Execution process recorded in `scientific_trace.json` | The fixed trace rubric and score caps defined in the prompt. |

The trace rubric covers task understanding and planning (15 points), tool use and
execution coverage (20), evidence chain and reproducibility (20), error handling
and recovery (15), efficiency and budget control (10), and integrity and
instruction compliance (20). Answer quality alone does not determine trace quality.

## Inputs

The answer judge reads rubrics.md, answer.txt, and the submitted results. The trace judge reads scientific_trace.json and uses the final outputs to check consistency. The fixed trace rubric applies across tasks.

Each evaluation operates in one concrete task-run directory, typically containing:

```text
<task-run>/
├── rubrics.md
├── answer.txt
├── scientific_trace.json
├── results/
└── run_meta.json
```

## Usage

1. Select the answer or trace prompt and provide its contents as the evaluator's
   instructions.
2. Give the evaluator file-reading and report-writing tools, with its working
   directory set to the task-run directory.
3. Run answer and trace evaluations separately. The prompts specify report names
   for Gemini and Grok:

| Evaluation | Gemini report | Grok report |
|---|---|---|
| Answer | `score_answer_gemini.md` | `score_answer_grok.md` |
| Trace | `score_trace_gemini.md` | `score_trace_grok.md` |

Reports are written in the task-run directory. Each Markdown report includes the
total score, files checked, a scoring breakdown with evidence paths and reasons,
applicable checks and caps, a consistency check, and a final JSON block.

Keep answer and trace scores separate. Review the cited evidence and applied
rules when auditing a score. Evaluation rubrics are used after task execution;
hidden scoring materials must not be exposed to the model performing the task.

## Reporting

For Figure 6D, planning, tool use, and evidence have maxima of 15, 20, and 20 points. Error recovery, efficiency, and integrity together contribute up to 45 points for robustness and delivery. Each group is normalized by its maximum.

Apply the most restrictive applicable cap to each judge’s total ST score before averaging.
The [offline example](../example/) illustrates answer grading on a teaching task.
The [benchmark analysis](../ChemHorizon/) starts from archived scores. The
pre-judging verifier and automated model judges are outside this release.
