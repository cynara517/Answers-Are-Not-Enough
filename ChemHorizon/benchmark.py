"""Recompute main scores from archived task-level ANS and ST (0–100)."""
import json
from collections import Counter, defaultdict
from decimal import Decimal, ROUND_HALF_UP
from pathlib import Path
from statistics import mean

SIZES = dict(retrosynthesis=25, computational=11, images=8, medicinal_materials=10, coupling=6)
SUBSETS = {
    'Full': set(SIZES),
    'Text': set(SIZES) - {'images'},
    'Modeling': set(SIZES) - {'retrosynthesis'},
    'Synthesis': {'retrosynthesis', 'medicinal_materials', 'coupling'},
}


def rounded(x, places=1):
    # Suppress binary export noise at exact decimal ties, e.g. 45.65.
    return round(Decimal(x), 10).quantize(Decimal(1).scaleb(-places), rounding=ROUND_HALF_UP)


def display(x, places=1):
    return str(rounded(x, places))


def load(path=Path(__file__).with_name('task_scores.json')):
    rows = json.loads(path.read_text(encoding='utf-8'), parse_float=Decimal, parse_int=Decimal)
    tasks = {}
    models = defaultdict(dict)
    for row in rows:
        domain, task, model = row['domain'], row['task'], row['model']
        if tasks.setdefault(task, domain) != domain or task in models[model]:
            raise ValueError(f'Conflicting or duplicate task {model} {task}')
        pair = row['ANS'], row['ST']
        if pair != (None, None) and not all(isinstance(x, Decimal) and 0 <= x <= 100 for x in pair):
            raise ValueError(f'Invalid scores for {model} {task}')
        models[model][task] = pair
    if Counter(tasks.values()) != SIZES or len(models) != 8:
        raise ValueError('Unexpected domain or model coverage')
    if any(scores.keys() != tasks.keys() for scores in models.values()):
        raise ValueError('Missing rows must be explicit')
    return tasks, models


def summarize(tasks, scores):
    groups = defaultdict(list)
    for task, pair in scores.items():
        if pair[0] is not None:
            groups[tasks[task]].append(pair)
    pairs = [p for group in groups.values() for p in group]
    available = (len(pairs), mean(p[0] for p in pairs), mean(p[1] for p in pairs))
    domains = {d: (mean(a for a, _ in v), mean(s for _, s in v)) for d, v in groups.items()}
    # Table 1 subset columns use domain ANS at the precision shown in Table S2.
    domain_ans = {d: rounded(pair[0]) for d, pair in domains.items()}
    subsets = {}
    for name, required in SUBSETS.items():
        if required <= groups.keys():
            count = sum(len(groups[d]) for d in required)
            weighted = sum(domain_ans[d] * len(groups[d]) for d in required) / count
            macro = mean(domain_ans[d] for d in required)
            subsets[name] = (count, weighted, macro)
    return available, domains, subsets


def main():
    tasks, models = load()
    print('Table 1 and Figure 2A | available n ANS/ST | subset n ANS/Macro')
    print('Model | Available | ' + ' | '.join(SUBSETS))
    def fmt(result):
        if result is None:
            return '—'
        n, a, b = result
        return f'{n} {display(a)}/{display(b)}'

    for model, scores in models.items():
        available, _, subsets = summarize(tasks, scores)
        print(model, fmt(available), *(fmt(subsets.get(k)) for k in SUBSETS), sep=' | ')
    print('\nTable S2 and Figure 2B | domain ANS/ST')
    print('Model | ' + ' | '.join(SIZES))
    for model, scores in models.items():
        _, domains, _ = summarize(tasks, scores)
        print(model, *('/'.join(map(display, domains[d])) if d in domains else '—' for d in SIZES), sep=' | ')
    for index, label in enumerate(('S11 ANS', 'S12 ST')):
        print(f'\nTable {label} | stages 1–6 | mean')
        for model, scores in models.items():
            stages = [scores[f'sub_{i:02}'][index] for i in range(1, 7)]
            print(model, *map(display, stages), display(mean(stages), 2), sep=' | ')


if __name__ == '__main__':
    main()
