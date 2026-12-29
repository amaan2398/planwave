---
name: technique
description: Recommend a planning technique (waterfall, sprints, spec-driven, elephant-goldfish, waves, spikes and others) for a piece of work. Use when the user asks how to plan or structure a project.
argument-hint: "[describe the work]"
---
# Choose a technique

Work: $ARGUMENTS

Read `${CLAUDE_PLUGIN_ROOT}/docs/techniques.md`.

If they aren't clear already, ask at most three questions: how settled are the requirements, how costly is a mistake, and how independent are the pieces?

Then answer in this order:
1. Your recommendation: one technique for what to build when, plus one for how to execute it.
2. Why it fits this work, in two sentences.
3. What its first three steps look like for this work.
4. The runner-up, and what would make you switch.

Don't list techniques you aren't recommending unless asked.
