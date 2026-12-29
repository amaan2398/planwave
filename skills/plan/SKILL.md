---
name: plan
description: Interview the user, pick a planning technique, write a spec, have it reviewed cold, and slice it into a plan that agents can build in parallel. Use when starting a feature or project, or when the user asks to plan before building.
argument-hint: "[what you want to build]"
---
# Plan

Goal: $ARGUMENTS

You are the elephant: you hold the whole context. Write no product code during this skill.

## 1. Look, then ask
If there is code here, send the `planwave:scout` agent to map what the goal touches. Don't ask the user anything the code can answer.

Then interview the user, one to three questions at a time, most important first. Suggest an answer with each. Cover only what is still open:
- Who is it for, and what will they be able to do afterwards?
- How will we know it works?
- What is out of scope?
- What can't change: deadline, stack, data, cost, security?

Stop when further answers wouldn't change the plan. If the user says "you decide", decide, and record it as an assumption.

If the job is small (about one file, clear outcome), say a plan would be overhead and offer to just do it.

## 2. Pick the technique
Read `${CLAUDE_PLUGIN_ROOT}/docs/techniques.md`. Recommend one technique for deciding what to build and when, and say why in two sentences. Name the runner-up. Let the user change it.

## 3. Write the spec
Write `docs/specs/<slug>.md`: goal, users, behaviour including errors, out of scope, technical approach with real file paths, alternatives rejected and why, assumptions, and how it will be verified. Two pages is usually enough.

## 4. Goldfish review
Start a fresh `planwave:goldfish` agent. Give it only the spec's path. Don't add background; if it needs background, the spec is missing something.

If the change involves model calls, retrieval or agents, also start `planwave:ai-reviewer` on the spec.

Fix each blocker in the spec, asking the user where the answer is theirs to give. Then use a **new** goldfish, since the old one now remembers. Stop at `GO`, or after three rounds bring what's left to the user.

## 5. Approval
Show the user a short summary, the assumptions and any open risk. Wait for a clear yes before slicing.

## 6. Slice
Have `planwave:slicer` write `docs/plans/<slug>.json` from the spec. Then run:

```bash
python3 "${CLAUDE_PLUGIN_ROOT}/scripts/waves.py" docs/plans/<slug>.json
```

Fix anything it rejects. If nearly every task has its own wave, look for dependencies that aren't real. Show the waves and say that `/planwave:build docs/plans/<slug>.json` builds them.
