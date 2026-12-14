# Inspect a trace and an answer score offline

Run `node example/run.mjs` from the repository root with Node.js 24.9+ and
Python 3.10+ on PATH. Scripted model responses drive a real Python tool.
The example checks the saved statistics and links the tool call to its
observation. It prints the temporary directory containing the files.

## What to inspect

1. Read the [task instruction](../scientific-trace/examples/minimal/instruction.md).
   For measurements 3, 6 and 9, the mean is 6. The sum of squared deviations
   is 18. Dividing by 2 and taking the square root gives a sample standard
   deviation of 3.
2. Open `scientific_trace.json`. Match the selected tool and its `call_id`
   to the execution record and the observation in `trajectory.json`.
   The event log `science-events.jsonl` contains the full tool return.
3. Compare `answer.txt` with `results/summary.json`. After execution, the
   script copies the [teaching rubric](rubrics.md) into the run directory.
   The [tutorial scorer](score.mjs) independently recalculates both statistics
   in JavaScript and applies the six rows in order.
4. Open `tutorial_score.md`. The three answer checks contribute 70 points and
   the three file checks contribute 30. The complete fixture earns 100/100.

## Missing evidence

The same command creates a second directory, `missing-file/`, with the identical
answer and rubric but no `results/summary.json`. The score falls to 70/100.
Compare the two `tutorial_score.md` reports. The original run stays intact.
To check either directory again, use `node example/score.mjs <directory>`.

The checker recognizes only this example’s sentence formats, including the
stated sample variance denominator. It is independent of the 60 benchmark
tasks. It does not invoke a study verifier or a model judge. No ST score is
assigned. See the [study prompts](../judge/) for the actual evaluation protocol.
