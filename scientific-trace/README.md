# Scientific Trace

Scientific Trace records observable actions and model outputs during a four-stage workflow. It links tool selections to execution records and preserves the final response for separate evaluation.

The main study used Codex CLI. This release includes a DeepSeek Harness plugin, a Harbor agent adapter, and a standalone runner. The checkpoint controls execution. The process judge evaluates the completed record separately.

## Workflow

1. Interpret the task and produce an initial plan.
2. Select a tool and specify its arguments, or submit the final answer.
3. Execute the selected tool in a Python worker and record its output.
4. Save a checkpoint and determine whether to continue or stop.

The [default prompts](src/prompts.js) request planning fields such as a rationale.
These fields may be absent. See [the scoring protocol](../judge/) for the independent evaluation.

Match call_id in tool_selection_trace and execution_trace to tool_call_id and source_call_id in trajectory.json. If result_truncated is true, consult the corresponding tool event in science-events.jsonl.

## Setup

For the offline example, run `node example/run.mjs` from the repository root. For live runs, configure a model provider and separate task and log directories. Use a fresh task copy for each run. Run untrusted task code in an isolated environment.

The two host integrations share the same core. A standalone runner is also available.

| | **1 · Harbor** | **2 · DeepSeek Harness** |
|---|---|---|
| What it is | A Harbor custom agent (`-a scitrace_harbor.agent:ScientificTraceAgent`) | A Harness plugin registering the `scientific_run` tool |
| Takes as input | Any **standard Harbor task package** (`instruction.md` + `task.toml` + `environment/` + `tests/`) | A task directory in the plugin's own contract (below) |
| Model access | Any OpenAI-compatible endpoint, configured per run | The model route the Harness user already selected |
| Output | ATIF `trajectory.json` for Harbor **plus** `scientific_trace.json` | The same two files under `logRoot/<run-id>/` |
| Grading | Harbor verifier (task's own `tests/`) | External; `answer_correct` stays `null` |

Both paths share the same core (`src/core.js`, `src/python-tools.js`, `src/task.js`,
`python/worker.py`). Nothing is duplicated; only the way the model is reached and the
way the task is loaded differ.

---

## 1 · Harbor: run a standard task package

**Requirements.** Docker, and Harbor ≥ 0.26 (`uv tool install harbor`; needs
Python ≥ 3.12). Node.js is installed *inside* the task container by the agent.

```sh
# From the repository root
# SCI_BASE_URL and SCI_API_KEY must be set in your local environment.
GATEWAY_HOST="$(python3 -c 'import sys,urllib.parse; print(urllib.parse.urlsplit(sys.argv[1]).hostname)' "$SCI_BASE_URL")"
export PYTHONPATH="$PWD/scientific-trace/harbor"

harbor run -p /path/to/catalaphile-harbor \
  -a scitrace_harbor.agent:ScientificTraceAgent \
  -m openai/claude-fable-5.1 --ak model_key=claude-fable-5.1 \
  --ae HARBOR_TASK_DIR=/path/to/catalaphile-harbor \
  --ae SCI_BASE_URL="$SCI_BASE_URL" --ae SCI_API_KEY="$SCI_API_KEY" \
  --allow-agent-host "$GATEWAY_HOST"
```

What happens:

1. **install** — the agent puts Node 22 and this plugin under `/installed-agent/` in the task container.
2. **convert** — `bin/harbor-task-to-scitrace.py` turns the Harbor package into a plugin task directory: `instruction.md` verbatim, plus the generic tool set from `tasks/harbor-generic/` (`python_exec`, `write_file`, `read_file`, `shell_exec`). Task data is not copied; the Harbor image already has it in the container workdir.
3. **run** — `bin/run-scitrace.mjs` drives the core with the given model. Tools execute with `cwd` = the task's workdir (`/app`), so `answer.json` and other deliverables land where `task.toml` `artifacts` collects them.
4. **verify** — Harbor runs the task's own `tests/` as usual.

Harbor's trial directory then contains, under `agent/`:

```text
trajectory.json          ATIF-v1.0  (what Harbor and other tools read)
scientific_trace.json    the four-stage scientific record
science-events.jsonl     full tool results and model-attempt boundaries
answer.txt               the final answer (string or JSON object)
run_meta.json, agent_status.json, run.log      run-level summary
```

Agent options (`--ak key=value`): `model_key`, `wire_model`, `question`,
`max_iterations` (250), `run_timeout_sec` (21000), `tool_timeout_sec` (7200),
`request_timeout_sec` (600), `max_tokens` (16384), `reasoning_effort`, `workdir`
(/app), `task_adapter_dir` (skip conversion and use a prepared task dir),
`plugin_dir` (default: this checkout).

Network: Harbor tasks are often `network_mode = "no-network"`. `--allow-agent-host`
opens only the inference endpoint during the agent phase. If the Node download in
*install* is blocked, add `--allow-environment-host nodejs.org`, or bake Node into the
task image and pass `--ak skip_install=true`.

`harbor/run_catalaphile.sh` runs one trial per model for an external task;
`harbor/collect_runs.py` reorganises Harbor job output into
`bench_runs_<n>/<model>/<question>/` with `reward × 100` as the answer score.

Repeated trials are stored in separate `bench_runs_<n>` folders in sorted trial-path
order for each model and question. Use a fresh collection directory. The CSV records
the source trial path. The catalaphile package is external. For an included
[offline example](../example/), use the repository root.

### Standalone (no Harbor, no Harness)

From `scientific-trace/`, use an OpenAI-compatible endpoint with a trusted task and a prepared work directory:

```sh
python3 bin/harbor-task-to-scitrace.py /path/to/harbor-task /tmp/task --workdir /tmp/app
SCI_PLUGIN_DIR=$PWD SCI_TASK_DIR=/tmp/task SCI_LOG_DIR=/tmp/log \
SCI_MODEL=claude-fable-5.1 SCI_BASE_URL="$SCI_BASE_URL" SCI_API_KEY="$SCI_API_KEY" \
node bin/run-scitrace.mjs
```

All knobs are environment variables; the header of `bin/run-scitrace.mjs` lists them.

---

## 2 · DeepSeek Harness: install as a plugin

**Requirements.** Node.js ≥ 24.9, DeepSeek Harness 0.2.2-rc.1 (manifest also accepts
0.2.1-rc.2 and later 0.2.x), Python ≥ 3.10 with whatever the task tools import, and a
model provider already configured in the Harness.

From a Git checkout with an HTTPS origin, set `DSH_PROFILE` to your profile name. Select a commit available on that remote.

```sh
repo="$(git remote get-url origin)"
commit="$(git rev-parse HEAD)"
dsh plugin --profile "$DSH_PROFILE" add "git+$repo#$commit&path:/scientific-trace"
```

`path:/scientific-trace` selects this directory of the monorepo. Pin a full commit.

**Configure** (required) — add a row override to the profile's `cordis.patch.yml`:

```yaml
- id: scientific-agent
  config:
    taskRoot: /absolute/path/to/trusted-tasks
    logRoot: /absolute/path/to/scientific-logs
    python: python3
```

| Key | Required | Meaning |
|---|---|---|
| `taskRoot` | yes | Directory holding task folders; paths leaving it are rejected. |
| `logRoot` | yes | Receives `scientific_trace.json`, `trajectory.json`, `science-events.jsonl` per run. |
| `python` | no | Interpreter, default `python3`. |
| `maxIterations` | no | Planning iterations, default 15. |
| `parseRetries` | no | Model-output parse retries, default 3. |
| `requestTimeoutMs` / `toolTimeoutMs` / `runTimeoutMs` | no | 300 000 / 120 000 / 1 800 000. |
| `provider`, `model`, `reasoningEffort`, `maxTokens` | no | Override the calling agent's route. Omit to inherit it. |

**Try it.** Copy `examples/minimal/` into `taskRoot` as `minimal`, then call the tool:

```json
{"task": "minimal"}
```

It computes the mean and sample standard deviation of 3, 6, 9 and writes
`results/summary.json` in the task directory. Use a fresh task copy per run to keep outputs separate. An optional `run_id` resumes a
previous run. Credentials stay in the Harness; never pass them as tool arguments.

---

## Task contract (what the core loads)

Both paths end up loading a directory of this shape — written by hand for the Harness
path, generated by `bin/harbor-task-to-scitrace.py` for the Harbor path:

```text
my-task/
  instruction.md             the task text
  tool_definitions.json      [{name, description, module, function_name, parameters}]
  tools.py                   Python implementations (module named in each tool)
  data/                      optional input data (fingerprinted)
  prompt_templates.json      optional {experience, planning} templates
  reference_cases.json       optional [{"id": ...}]
  scientific-agent.json      optional {taskDomain, taskType, requiredArtifacts, workdir}
```

Tool argument schemas support primitives, objects, arrays, `required` and `enum`;
undeclared parameters and unknown tools are rejected rather than filtered. Python
module state persists across calls (a task-local REPL). `requiredArtifacts` are JSON
files inside the task directory that must exist and parse before a final answer is
accepted.

`tasks/harbor-generic/` holds the generic tool set and the prompt templates used for
Harbor runs. The [Harbor templates](tasks/harbor-generic/prompt_templates.json) differ from the
[default templates](src/prompts.js). Record which templates were used when comparing runs.

## Traces and recovery

Each run has a UUID and a directory under the log root:

* `scientific_trace.json` — experience planning, per-step planning / tool selection / execution records, summary metrics, status.
* `trajectory.json` — ATIF-v1.0 for Harbor-compatible consumers.
* `science-events.jsonl` — model-attempt boundaries and full canonical tool results.
* `checkpoint.json` — authoritative atomic checkpoint with task fingerprint.
* `answer.txt` — the final answer; a string, or a JSON object serialised as given.

Every parsing attempt is retained and counted. Resume with `{"task": ..., "run_id": ...}`;
fingerprint, model and iteration budget must agree, completed tool calls are not
replayed, and a tool interrupted with unknown side effects blocks automatic resume.

## Execution boundary

Task tools are trusted Python with local process privileges. The task-root check stops
a run from selecting another task's directory; it does not sandbox Python. Use a Harbor
container (path 1) or another external boundary for untrusted tasks. The worker receives
a small environment allowlist without model credentials.

## Verification

```sh
npm test                                           # 18 core tests
DSH_HOST_DIR=/path/to/test-host node test/host-integration.mjs
```

Run the commands above from `scientific-trace/`. The second command requires a
separate Harness host. [VERIFICATION.json](VERIFICATION.json) records historical
checks on a specific build. It does not certify a fresh Docker or Codex CLI run.

## Layout

```text
src/core.js, python-tools.js, task.js, prompts.js   shared core
python/worker.py                                     Python tool worker
src/plugin.js, host-model.js, cordis.patch.yml       DeepSeek Harness adapter
bin/run-scitrace.mjs                                 standalone runner (OpenAI-compatible endpoint)
bin/harbor-task-to-scitrace.py                       Harbor package → task directory
tasks/harbor-generic/                                generic tools + benchmark prompt templates
harbor/scitrace_harbor/                              Harbor custom agent
harbor/run_catalaphile.sh, collect_runs.py           batch run / collect helpers
examples/minimal/                                    smallest hand-written task
```

Distributed from Git, not npm. Never commit API keys, task answers or run artefacts.
MIT License.
