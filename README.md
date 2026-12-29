# Planwave

A Claude Code plugin that plans first, has the plan reviewed by an agent with no memory of the discussion, then builds it in parallel waves.

```
interview → pick a technique → spec → cold review → your approval → waves of builders, each wave verified
```

## Install

In Claude Code:

```
/plugin marketplace add amaan2398/planwave
/plugin install planwave@planwave
```

Needs Python 3.9 or later. The parallel builds use Claude Code's [dynamic workflows](https://code.claude.com/docs/en/workflows), which need a paid plan or API access; on Pro, turn them on in `/config`.

## Use

| Command | What it does |
| :- | :- |
| `/planwave:plan <idea>` | Interviews you, writes a spec, gets it reviewed, and slices it into tasks |
| `/planwave:build <plan.json>` | Builds the plan wave by wave and stops if a wave fails |
| `/planwave:swarm <change>` | Makes one change across many independent files, after a pilot on three |
| `/planwave:technique <work>` | Recommends how to plan it: waterfall, sprints, spike, waves and so on |

## Agents

| Agent | Job | Can edit? |
| :- | :- | :- |
| `scout` | Maps the codebase before planning | No |
| `goldfish` | Reviews the spec with no background | No |
| `slicer` | Turns the spec into tasks with owned files | Only the plan |
| `builder` | Builds one task | Only its task's files |
| `verifier` | Runs the checks and looks for faked success | No |
| `ai-reviewer` | Reviews agents, tools, RAG and prompts | No |
| `ts-bridge` | Explains TypeScript to Python developers | No |

"Can edit" is partly enforced by the tools each agent is given. `builder`, `verifier` and `ai-reviewer` have shell access, so for them it is an instruction, and the verifier checks for changes outside the plan.

## How the waves work

`scripts/waves.py` reads the plan and works out the waves in plain code, not with a model. A task waits for what it depends on, and two tasks that own the same file never run together. After each wave a verifier runs your commands. Failed tasks get one repair attempt. If that fails, the build stops before the next wave.

Try it: `python3 scripts/waves.py examples/plan.json`

## How many agents?

Claude Code allows 1,000 agents per workflow run and runs up to 16 at once by default, which you can raise to 256. For thousands, run swarms one batch after another. Every agent uses your plan's limits, and dependencies cap the speed of most projects long before the agent count does. See [docs/techniques.md](docs/techniques.md).

## Limits

- Builders share one checkout, so start from a clean branch.
- Nothing is committed or pushed unless you ask.
- The tests run the workflow scripts against a fake runtime. They check the orchestration, not the quality of what a model writes.

## Develop

```bash
python3 -m unittest discover -s tests
node --test tests/workflows.test.mjs
claude plugin validate . --strict
claude --plugin-dir .   # try your local copy
```

## Credits

The elephant and goldfish idea comes from Dave Rensin and Google's [Elephant-Goldfish Model](https://github.com/google/elephant-goldfish-model). Planwave is an independent project and uses none of its code.

MIT licensed.
