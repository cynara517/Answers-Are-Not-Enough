#!/usr/bin/env python3
"""Reorganise Harbor job output into the legacy bench_runs layout + score CSV.

    python3 collect_runs.py <jobs_dir> <out_dir>

Produces  <out_dir>/bench_runs_<n>/<model_key>/<question>/{scientific_trace.json,
trajectory.json, answer.txt, run_meta.json, agent_status.json, run.log,
results/answer.json, results/geometries/*.xyz, reward.json}
and <out_dir>/score_summary.csv with reward (0-1) and answer_score_100.
"""
from collections import Counter
from decimal import Decimal
import csv
import json
import shutil
import sys
from pathlib import Path

jobs_dir, out_dir = Path(sys.argv[1]), Path(sys.argv[2])
rows = []
# Number trials within each model/question in stable path order.
counts = Counter()
trials = sorted({p.parent for pattern in ("*/*/result.json", "*/*/results.json")
                 for p in jobs_dir.glob(pattern)})
if not trials:
    sys.exit("No Harbor trial results found under <jobs_dir>/<job>/<trial>/")
if (out_dir / "score_summary.csv").exists():
    sys.exit("Choose a fresh output directory to preserve earlier runs")
for trial in trials:
    results = trial / "results.json"
    if not results.exists():
        results = trial / "result.json"
    res = json.loads(results.read_text())
    cfg = json.loads((trial / "config.json").read_text())
    kw = (cfg.get("agent") or {}).get("kwargs") or {}
    model_key = kw.get("model_key") or (cfg.get("agent") or {}).get("model_name", "unknown").split("/")[-1]
    question = kw.get("question", "catalaphile")
    for part in (model_key, question):
        if not part or part in (".", "..") or Path(part).name != part:
            raise ValueError(f"Invalid model or question label: {part!r}")
    counts[model_key, question] += 1
    run = counts[model_key, question]
    dst = out_dir / f"bench_runs_{run}" / model_key / question
    dst.mkdir(parents=True, exist_ok=False)
    (dst / "results").mkdir()
    agent_dir = trial / "agent"
    for name in ("scientific_trace.json", "trajectory.json", "answer.txt", "run_meta.json",
                 "agent_status.json", "run.log", "science-events.jsonl", "runner.stdout.log"):
        if (agent_dir / name).exists():
            shutil.copy2(agent_dir / name, dst / name)
    # artifacts: /app/answer.json and /app/geometries (mirrored under artifacts/app/)
    art = trial / "artifacts"
    for cand in (art / "app" / "answer.json", art / "answer.json"):
        if cand.exists():
            shutil.copy2(cand, dst / "results" / "answer.json")
            break
    for cand in (art / "app" / "geometries", art / "geometries"):
        if cand.is_dir():
            shutil.copytree(cand, dst / "results" / "geometries", dirs_exist_ok=True)
            break
    reward = None
    vr = trial / "verifier" / "reward.json"
    if vr.exists():
        reward = json.loads(vr.read_text(), parse_float=Decimal).get("reward")
        shutil.copy2(vr, dst / "reward.json")
    for extra in ("verifier/test-stdout.txt", "verifier/report.json", "verifier/checker.log"):
        if (trial / extra).exists():
            shutil.copy2(trial / extra, dst / Path(extra).name)
    meta = {}
    if (dst / "run_meta.json").exists():
        meta = json.loads((dst / "run_meta.json").read_text())
    rows.append({
        "model": model_key, "question": question, "run": run,
        "reward": reward, "answer_score_100": None if reward is None else Decimal(str(reward)) * 100,
        "outcome": meta.get("outcome"), "steps_used": meta.get("steps_used"),
        "wall_sec": meta.get("wall_sec"), "exception": (res.get("exception_info") or {}).get("exception_type"),
        "trial_dir": str(trial),
    })
out_dir.mkdir(parents=True, exist_ok=True)
with (out_dir / "score_summary.csv").open("w", newline="") as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys()) if rows else ["model"])
    w.writeheader(); w.writerows(rows)
for r in rows:
    print(f"{r['model']:<20} reward={r['reward']}  score100={r['answer_score_100']}  outcome={r['outcome']} steps={r['steps_used']}")
print(f"\nwritten: {out_dir/'score_summary.csv'}")
