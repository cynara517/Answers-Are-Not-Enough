# ChemHorizon

ChemHorizon comprises 25 retrosynthesis tasks, 11 computational chemistry tasks, 8 chemical image analysis tasks, 10 medicinal and materials chemistry tasks, and 6 stages of a C–N coupling study. Each stage is scored as a separate task.

Run `python3 ChemHorizon/benchmark.py` to calculate the available-task scores, subset comparisons, domain means, and C–N stage scores. The analysis starts from archived task scores. It cannot recover individual judge votes.

## Data and provenance

Each row of [task_scores.json](task_scores.json) identifies one model and one task. ANS and ST contain the archived task-level scores. Of 480 model–task combinations, 419 have scores and 61 have null values. A numeric zero contributes to the mean. A null value is excluded.

The [settings file](study_settings.json) records the model settings and reported
time budgets. The study text does not map every budget to a task ID. The example
runner defaults are independent of these historical settings.

The task-level archive pairs each answer row with the following trace row.
The export standardizes model and domain names and retains the available
score precision. `IIWU…` and `NHIL…` are distinct abbreviated task labels.
CAT01 uses the verifier reward multiplied by 100 for ANS.

| Domain key | Tasks | Table 1 subsets besides Full |
|---|---:|---|
| retrosynthesis | 25 | Text, Synthesis |
| computational | 11 | Text, Modeling |
| images | 8 | Modeling |
| medicinal_materials | 10 | Text, Modeling, Synthesis |
| coupling | 6 | Text, Modeling, Synthesis |

## Aggregation

The task-weighted mean gives each scored task equal weight. The domain-macro mean gives each included domain equal weight. For Ex52, the benchmark uses the archived task score. Table S9 examines the first-ranked route separately.

In Modeling & Analysis, Claude-fable-5-1 has no score for CAT01 and contributes 34 tasks. Each other eligible model contributes 35.

## Reproducing Table 1

The Available column averages archived task scores directly for ANS and ST.
For the four subset columns, the script first rounds each domain's mean ANS
to one decimal place, as in Table S2. It weights these means by the number of
scored tasks in each domain for ANS and gives each domain equal weight for
Macro. Table 1 reports both results to one decimal place using half-up rounding.
