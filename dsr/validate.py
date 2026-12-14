"""Recalculate ranking and agreement statistics from SI Table S8."""
import json
import random
from itertools import combinations
from pathlib import Path

GENERATORS = ('Claude', 'GPT', 'Glm')
COLUMNS = ('Glm', 'Claude', 'GPT', 'Expert', 'C1', 'C2')


def load(path=Path(__file__).with_name('table_s8.json')):
    data = json.loads(path.read_text(encoding='utf-8'))
    groups = [[] for _ in range(15)]
    models = {row['model'] for row in data}
    for row in data:
        if not 1 <= row['question'] <= 15 or not all(0 <= row[k] <= 1 for k in COLUMNS):
            raise ValueError('Invalid Table S8 record')
        groups[row['question'] - 1].append(row)
    if len(models) != 9 or any(len(g) != 9 or {r['model'] for r in g} != models for g in groups):
        raise ValueError('Expected the same nine answering models for each question')
    return groups


def agreement(groups, reference, other):
    same = total = 0
    for group in groups:
        for x, y in combinations(group, 2):
            a, b = x[reference] - y[reference], x[other] - y[other]
            if a == 0 or (reference != 'Expert' and b == 0):
                continue
            same += a * b > 0
            total += 1
    return same, total


def ranks(groups):
    sums = {x['model']: [0] * len(COLUMNS) for x in groups[0]}
    for group in groups:
        for row in group:
            for i, col in enumerate(COLUMNS):
                # Midrank, with the highest score first.
                rank = 1 + sum(x[col] > row[col] for x in group)
                rank += (sum(x[col] == row[col] for x in group) - 1) / 2
                sums[row['model']][i] += rank
    return {m: [v / len(groups) for v in values] for m, values in sums.items()}


def icc(groups):
    """Two-way random effects, absolute agreement, single measurement."""
    x = [[r[c] for c in GENERATORS] for g in groups for r in g]
    n, k = len(x), len(GENERATORS)
    rows = [sum(r) / k for r in x]
    cols = [sum(c) / n for c in zip(*x)]
    grand = sum(rows) / n
    ms_row = k * sum((r - grand)**2 for r in rows) / (n - 1)
    ms_col = n * sum((c - grand)**2 for c in cols) / (k - 1)
    residual = sum((v - r - c + grand)**2 for row, r in zip(x, rows) for v, c in zip(row, cols))
    ms_err = residual / ((n - 1) * (k - 1))
    return (ms_row - ms_err) / (ms_row + (k - 1)*ms_err + k*(ms_col - ms_err)/n)


def bootstrap(groups, repeats=10000, seed=0):
    rng = random.Random(seed)
    estimates = sorted(icc(rng.choices(groups, k=len(groups))) for _ in range(repeats))
    return estimates[int(.025 * repeats)], estimates[int(.975 * repeats)]


if __name__ == '__main__':
    data = load()
    print('Tables S6 and S7 | Figure 7')
    for a, b in [('Expert', k) for k in COLUMNS if k != 'Expert'] + list(combinations(GENERATORS, 2)):
        hits, count = agreement(data, a, b)
        print(f'{a} vs {b} | {hits}/{count} | {100*hits/count:.2f}%')
    low, high = bootstrap(data)
    print(f'ICC(2,1) {icc(data):.3f} | question bootstrap 95% CI [{low:.2f}, {high:.2f}]')
    print('\nTable 6 | mean rank')
    print('Model', *COLUMNS, sep=' | ')
    for model, values in ranks(data).items():
        print(model, *(f'{x:.2f}' for x in values), sep=' | ')
