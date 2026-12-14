# Dynamic Scientific Rubrics

Dynamic Scientific Rubrics translate a reviewed domain framework into criteria for a specific task. Analysts propose requirements. A consolidator combines them, an auditor checks the criteria, and a refiner revises the scoring rules and weights.

SI Sections S2.1–S2.4 describe the procedure and a worked photochemistry audit.
The [answer judge](../judge/answer_scoring_prompt.md) takes a finished `rubrics.md` as input.

## Validation data

[Table S8](table_s8.json) reports normalized scores for nine models answering 15 FrontierScience chemistry questions under six rubric conditions. The scores are given to four decimal places. These 135 responses form a separate validation set. The questions come from FrontierScience (SI reference S3).

| Field | Meaning |
|---|---|
| Expert | Scores assigned by judges using the expert-authored rubric |
| Claude, GPT, Glm | Chemistry-framework configurations in Table S4 |
| C1 | GPT configuration without a framework |
| C2 | GPT configuration with a medicine or mathematics framework |

## Agreement

Among 540 within-question pairs, the expert rubric distinguished 459. The Glm-generated rubrics preserved the ordering of 349 of those pairs (76.03%). A tie under a generated rubric counts as a disagreement in this comparison. Comparisons between two generators include only pairs distinguished by both.

## Recalculation

Run `python3 dsr/validate.py` to compute mean ranks, pairwise agreement, and ICC(2,1). The script resamples whole questions 10,000 times with seed 0 to estimate a 95% interval. The recalculated ICC is 0.624, with a 95% interval of 0.48–0.75.

The analysis uses within-question midranks, with 1 as the best rank.
It averages ranks over the 15 questions. ICC(2,1) uses 135 targets and
the Claude, GPT and Glm configurations. The seed and replicate count describe
this recalculation. The script operates on judged scores and makes no model calls.
