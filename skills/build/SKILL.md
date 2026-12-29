---
name: build
description: Build an approved planwave plan in parallel waves, verifying each wave before the next begins. Use when a plan.json exists and the user wants it built.
argument-hint: "[path to plan.json]"
disable-model-invocation: true
---
# Build

Plan: $ARGUMENTS

1. If no path was given, list `docs/plans/*.json` and ask which one.
2. Run `git status --short`. If there are uncommitted changes, show them and ask whether to go on, because the agents work in this checkout. If the current branch is the default branch, offer to create a feature branch.
3. Run:

   ```bash
   python3 "${CLAUDE_PLUGIN_ROOT}/scripts/waves.py" <plan> --json
   ```

   If it reports an error, stop and explain it.
4. Tell the user how many tasks, waves and agents this means. Expect about one agent per task plus one verifier per wave, and more if repairs are needed. Large runs use a lot of their plan's limit.
5. Run the `planwave:build-waves` workflow. Pass the script's JSON output as `args`, as an object, unchanged except for one added key, `preexisting`: the list of paths that `git status --short` showed in step 2.
6. If workflows aren't available, do the same by hand: for each wave, start one `planwave:builder` per task in parallel, wait for all of them, then run one `planwave:verifier`. Allow one repair round, and don't start the next wave until this one passes.
7. When it ends, read the diff yourself and run the plan's verify commands once more. Report what was built, what failed, and what wasn't verified.

Don't commit or push unless the user asks.
