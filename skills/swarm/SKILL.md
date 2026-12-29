---
name: swarm
description: Run the same instruction across many independent files with one builder and one verifier per file. Use for migrations, audits and repetitive edits, not for work where the pieces depend on each other.
argument-hint: "[what to do to which files]"
disable-model-invocation: true
---
# Swarm

Request: $ARGUMENTS

1. Turn the request into one instruction that works for any single file, and a list of files. Find the files with a real command and show the count.
2. Check that it is swarm-shaped: each file can be finished alone. If the pieces depend on each other, recommend `/planwave:plan`.
3. Ask whether to change files or only report. Audits are report-only.
4. **Pilot first.** Run the `planwave:swarm` workflow on three varied files, with `args`:

   ```json
   { "instruction": "...", "items": ["a.py", "b.py", "c.py"], "mode": "edit", "check": "optional command, {item} is the file" }
   ```

   `mode` is `"edit"` or `"report"`. Show the results and improve the instruction if needed.
5. State the size of the full run (two agents per file) and get a yes. One run takes at most 490 files, because Claude Code allows 1,000 agents per run. For more, split the list and run the batches one after another.
6. Run the rest. Afterwards run the project's full test suite once, then report done, failed and unverified files separately.

Claude Code runs up to 16 workflow agents at a time by default, fewer on small machines. `CLAUDE_CODE_WORKFLOW_MAX_CONCURRENT_AGENTS` raises that to at most 256. Raising it hits usage limits sooner, so suggest it only when the pilot went well.

Don't commit or push unless the user asks.
