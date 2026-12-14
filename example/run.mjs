// A local fixture with scripted model decisions and a real Python tool.
import {scoreExample} from './score.mjs';
import assert from 'node:assert/strict';
import {copyFile, mkdir, mkdtemp, readFile, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {runScientificAgent} from '../scientific-trace/src/core.js';
import {loadTask} from '../scientific-trace/src/task.js';
import {PythonTools} from '../scientific-trace/src/python-tools.js';

const root = await mkdtemp(join(tmpdir(), 'chemhorizon-'));
const taskDir = join(root, 'task');
const logDir = join(root, 'run');
await mkdir(taskDir);
await mkdir(logDir);
for (const file of ['instruction.md', 'tools.py', 'tool_definitions.json', 'scientific-agent.json']) {
  await copyFile(new URL('../scientific-trace/examples/minimal/' + file, import.meta.url), join(taskDir, file));
}
const task = await loadTask(taskDir);
const worker = new PythonTools(taskDir);
const decisions = [
  {initial_plan: 'Compute the sample statistics and check the saved values.', reference_cases_used: []},
  {current_objective: 'Summarize the three measurements.', selected_tool: 'summarize',
   selection_reasoning: 'This tool reads back its JSON output.', call_params: {values: [3, 6, 9]}},
  {final_answer: 'Mean 6 arbitrary units. Sample standard deviation 3 arbitrary units. Variance denominator: n - 1.'},
];
try {
  await worker.ready;
  await runScientificAgent({...task, logDir, model: 'fixture/offline', executionMode: 'fixture',
    complete: async () => ({text: JSON.stringify(decisions.shift()), finishReason: 'stop'}),
    execute: (name, params) => worker.execute(name, params)});
} finally {
  await worker.close();
}

const readJson = async file => JSON.parse(await readFile(file, 'utf8'));
const trace = await readJson(join(logDir, 'scientific_trace.json'));
assert.equal(trace.status, 'completed');
assert.equal(trace.execution_trace.length, 1);
const [event] = trace.execution_trace;
assert.ok(event.call_id);
assert.equal(event.call_id, trace.tool_selection_trace[0].call_id);
const atif = await readJson(join(logDir, 'trajectory.json'));
const step = atif.steps.find(s => s.tool_calls);
assert.equal(event.call_id, step.tool_calls[0].tool_call_id);
assert.equal(event.call_id, step.observation.results[0].source_call_id);
const result = await readJson(join(taskDir, 'results/summary.json'));
assert.deepEqual(result, {n: 3, mean: 6, sample_stdev: 3, units: 'arbitrary units'});
assert.deepEqual(JSON.parse(event.result_summary), result);
assert.equal(await readFile(join(logDir, 'answer.txt'), 'utf8'), trace.final_answer);

// Collect the task output and add the teaching rubric only after execution.
await mkdir(join(logDir, 'results'));
await copyFile(join(taskDir, 'results/summary.json'), join(logDir, 'results/summary.json'));
await copyFile(new URL('rubrics.md', import.meta.url), join(logDir, 'rubrics.md'));
await writeFile(join(logDir, 'run_meta.json'), JSON.stringify({
  mode: 'scripted tutorial', status: trace.status, trace_id: trace.trace_id,
  benchmark_run: false, verifier_status: 'not run',
}, null, 2) + '\n');
const {score, report} = await scoreExample(logDir);
assert.equal(score, 100);
await writeFile(join(logDir, 'tutorial_score.md'), report);
console.log(report);
// Demonstrate missing evidence without editing any original run file.
const incompleteDir = join(root, 'missing-file');
await mkdir(incompleteDir);
for (const file of ['answer.txt', 'rubrics.md']) {
  await copyFile(join(logDir, file), join(incompleteDir, file));
}
const incomplete = await scoreExample(incompleteDir);
assert.equal(incomplete.score, 70);
await writeFile(join(incompleteDir, 'tutorial_score.md'), incomplete.report);
console.log('Same answer without results/summary.json:', incomplete.score + '/100');
console.log('Missing-file example:', incompleteDir);
console.log('Checked the Python result, trace, ATIF call ID and final answer.');
console.log('Tutorial files:', logDir);
