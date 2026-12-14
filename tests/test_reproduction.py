import csv
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from ChemHorizon import benchmark
from dsr import validate

ROOT = Path(__file__).resolve().parents[1]


class BenchmarkTests(unittest.TestCase):
    def setUp(self):
        self.tasks, self.models = benchmark.load()

    def test_available_scores(self):
        expected = {
            'GPT-6-astra': (60, '58.2', '86.4'),
            'Kimi-k3': (60, '46.0', '79.0'),
            'Hy4-preview': (60, '35.3', '73.3'),
            'Qwen3.8-max': (60, '35.1', '73.2'),
            'Glm-5.3': (52, '43.4', '76.0'),
            'Deepseek-v4-pro': (52, '27.9', '71.4'),
            'Claude-opus-5': (41, '65.9', '85.4'),
            'Claude-fable-5-1': (34, '60.4', '68.2'),
        }
        settings = json.loads((ROOT / 'ChemHorizon/study_settings.json').read_text(encoding='utf-8'))
        self.assertEqual(self.models.keys(), settings['models'].keys())
        self.assertEqual(self.models.keys(), expected.keys())
        for model, scores in self.models.items():
            (n, ans, st), _, _ = benchmark.summarize(self.tasks, scores)
            self.assertEqual((n, benchmark.display(ans), benchmark.display(st)), expected[model])

    def test_zeros_and_missing(self):
        _, domains, subsets = benchmark.summarize(self.tasks, self.models['Deepseek-v4-pro'])
        self.assertEqual(domains['retrosynthesis'][0], 0)
        self.assertNotIn('images', domains)
        self.assertNotIn('Full', subsets)
        self.assertEqual(subsets['Text'][0], 52)
        _, _, subsets = benchmark.summarize(self.tasks, self.models['Claude-fable-5-1'])
        self.assertEqual(subsets['Modeling'][0], 34)
        self.assertEqual(self.models['Claude-fable-5-1']['CAT01'], (None, None))

    def test_table1_subsets(self):
        columns = ('Full', 'Text', 'Modeling', 'Synthesis')
        expected = {
            'GPT-6-astra':      ('58.2/59.8', '55.8/56.3', '65.7/62.9', '56.6/57.6'),
            'Kimi-k3':          ('46.0/53.9', '40.9/47.6', '61.5/61.4', '43.4/53.0'),
            'Hy4-preview':      ('35.3/40.0', '37.5/44.8', '48.8/45.9', '36.7/46.2'),
            'Qwen3.8-max':      ('35.1/47.7', '27.5/38.5', '60.2/59.6', '27.0/41.4'),
            'Glm-5.3':          (None,        '43.4/50.0', None,        '48.8/58.9'),
            'Deepseek-v4-pro':  (None,        '27.9/38.9', None,        '26.4/40.7'),
            'Claude-opus-5':    (None,        None,        None,        '65.9/72.4'),
            'Claude-fable-5-1': (None,        None,        '60.4/58.2', None),
        }
        for model, row in expected.items():
            subsets = benchmark.summarize(self.tasks, self.models[model])[2]
            for column, pair in zip(columns, row):
                with self.subTest(model=model, subset=column):
                    if pair is None:
                        self.assertNotIn(column, subsets)
                        continue
                    count, ans, macro = subsets[column]
                    sizes = {'Full': 60, 'Text': 52, 'Modeling': 35, 'Synthesis': 41}
                    if model == 'Claude-fable-5-1':
                        sizes['Modeling'] = 34
                    self.assertEqual(count, sizes[column])
                    self.assertEqual(f'{benchmark.display(ans)}/{benchmark.display(macro)}', pair)

    def test_agreement(self):
        groups = validate.load()
        for rubric, numerator in zip(('Glm', 'Claude', 'GPT', 'C1', 'C2'), (349, 301, 336, 337, 314)):
            self.assertEqual(validate.agreement(groups, 'Expert', rubric), (numerator, 459))
        self.assertEqual(validate.agreement(groups, 'Claude', 'GPT'), (372, 433))
        self.assertEqual(validate.agreement(groups, 'Claude', 'Glm'), (377, 449))
        self.assertEqual(validate.agreement(groups, 'GPT', 'Glm'), (382, 476))
        self.assertEqual(round(validate.icc(groups), 3), 0.624)
        self.assertEqual([round(v, 2) for v in validate.ranks(groups)['Kimi-k3']],
                         [1.73, 1.87, 2.00, 3.00, 1.83, 2.13])


class CollectionTests(unittest.TestCase):
    def test_trials_are_separate(self):
        with tempfile.TemporaryDirectory() as tmp:
            jobs, out = Path(tmp, 'jobs'), Path(tmp, 'out')
            for i in range(1, 4):
                trial = jobs / 'job' / f'trial_{i}'
                (trial / 'agent').mkdir(parents=True)
                (trial / 'verifier').mkdir()
                (trial / 'agent/answer.txt').write_text(str(i))
                (trial / 'config.json').write_text(json.dumps({
                    'agent': {'kwargs': {'model_key': 'test', 'question': 'fixture'}}}))
                (trial / ('result.json' if i == 1 else 'results.json')).write_text('{}')
                if i != 3:
                    (trial / 'verifier/reward.json').write_text(json.dumps({'reward': 0 if i == 1 else 0.91636248}))
            cmd = [sys.executable, ROOT / 'scientific-trace/harbor/collect_runs.py', jobs, out]
            subprocess.run(cmd, capture_output=True, check=True)
            with (out / 'score_summary.csv').open() as f:
                rows = list(csv.DictReader(f))
            self.assertEqual([r['run'] for r in rows], ['1', '2', '3'])
            self.assertEqual([r['answer_score_100'] for r in rows], ['0', '91.63624800', ''])
            for i in range(1, 4):
                self.assertEqual((out / f'bench_runs_{i}/test/fixture/answer.txt').read_text(), str(i))
            self.assertNotEqual(subprocess.run(cmd, capture_output=True).returncode, 0)
