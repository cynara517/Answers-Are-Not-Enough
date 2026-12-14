// Deterministic grading for the bundled measurement tutorial only.
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';

async function optionalText(path) {
  try {
    return await readFile(path, 'utf8');
  } catch (err) {
    if (err.code === 'ENOENT') return '';
    throw err;
  }
}

export async function scoreExample(dir) {
  const instruction = await readFile(new URL('../scientific-trace/examples/minimal/instruction.md', import.meta.url), 'utf8');
  const measurements = instruction.match(/measured values are ([-\d.]+), ([-\d.]+), and ([-\d.]+?)\./);
  if (!measurements) throw new Error('Expected the bundled three-measurement task.');
  const x = measurements.slice(1).map(Number);
  const mean = x.reduce((a,b) => a+b, 0) / x.length;
  const sd = Math.sqrt(x.reduce((sum, v) => sum + (v-mean)**2, 0) / (x.length-1));
  const answer = await optionalText(join(dir, 'answer.txt'));
  const artifact = 'results/summary.json';
  const raw = await optionalText(join(dir, artifact));
  let saved;
  try {
    saved = JSON.parse(raw);
  } catch (err) {
    if (!(err instanceof SyntaxError)) throw err;
  }

  // These patterns apply only to the fixed sentences in run.mjs.
  const reportedMean = answer.match(/^Mean ([-+]?\d+(?:\.\d+)?)( arbitrary units)?\./);
  const reportedSD = answer.match(/Sample standard deviation ([-+]?\d+(?:\.\d+)?)( arbitrary units)?\./);
  const checks = [
    Number(reportedMean?.[1]) === mean,
    Number(reportedSD?.[1]) === sd && answer.includes('Variance denominator: n - 1.'),
    Boolean(reportedMean?.[2] && reportedSD?.[2]),
    saved?.n === x.length && saved?.units === 'arbitrary units',
    saved?.mean === mean,
    saved?.sample_stdev === sd,
  ];
  const rubric = await readFile(join(dir, 'rubrics.md'), 'utf8');
  const rows = rubric.split('\n').filter(line => /^\|.*\|\s*\d+\s*\|$/.test(line));
  if (rows.length !== checks.length) throw new Error('Unexpected tutorial rubric');
  let score = 0, total = 0;
  const details = rows.map((line,i) => {
    const [criterion, evidence, weight] = line.slice(1,-1).split('|').map(v => v.trim());
    const points = checks[i] ? Number(weight) : 0;
    total += Number(weight);
    score += points;
    return '| ' + [criterion, evidence, points + '/' + weight].join(' | ') + ' |';
  });
  if (total !== 100) throw new Error('Tutorial weights must total 100');
  const report = ['# Tutorial answer score', '', 'Independent calculation from the task instruction',
    '', 'Mean = ' + mean + ', sample standard deviation = ' + sd + ' arbitrary units.',
    '', '| Criterion | Evidence | Points |', '|---|---|---:|', ...details,
    '', '**Total ' + score + '/' + total + '**', '',
    'This local check uses scripted responses. It assigns no ST score and calls no model judges.', ''].join('\n');
  return {score, report};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) throw new Error('Usage: node example/score.mjs <tutorial-run-directory>');
  console.log((await scoreExample(process.argv[2])).report);
}
