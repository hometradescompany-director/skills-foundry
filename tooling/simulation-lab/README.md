# Foundry Simulation Laboratory

Run from repository root: `node tooling/simulation-lab/lab.mjs > trials.json` and `node --test tooling/simulation-lab/lab.test.mjs`.

Generates 156 planned trials from existing public canonical fixtures and skill bodies. Baseline and skill conditions share the same task; pressure and missing infrastructure are exploratory conditions, not matched controls. An external isolated model runner must execute prompts and return actual output/runtime to receipt(). Independent reviewers must assess results. No model calls, network, production writes or private plugin payloads. Generated plans contain skill text; keep local. This is a planning and observation harness, not a completed behavioural benchmark.
