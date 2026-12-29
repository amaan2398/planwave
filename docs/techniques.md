# Planning techniques

Three separate questions get mixed up under "planning". Answer each one, then combine.

## Quick pick

| Your situation | Decide what and when | Execute with |
| :- | :- | :- |
| Small, clear change | No plan, just do it | One agent |
| One feature, requirements mostly known | Spec-driven + elephant-goldfish | Waves |
| New product, unsure what users want | Walking skeleton, then sprints | Waves inside each sprint |
| You don't know if it's possible | Spike first, then plan | One agent |
| Fixed scope, regulated or costly to undo | Waterfall with gates, or V-model | Waves inside each phase |
| Big risks, several unknowns | Spiral | One agent per risk, side by side |
| Fixed deadline, flexible scope | Shape Up or MoSCoW | Waves |
| Steady stream of small requests | Kanban | One agent per card |
| Same edit across hundreds of files | Pilot on three, then go | Swarm |
| Bug with a clear symptom | Failing test first (TDD) | One agent |

## 1. What to build, and when

**Waterfall.** Requirements, design, build, test, release, each finished before the next. Good when requirements are settled and late changes are expensive. Fails when you learn something halfway through.

**V-model.** Waterfall with each design level paired to a test level: requirements to acceptance tests, design to integration tests. Good for safety-critical or audited work.

**Spiral.** Loop through plan, analyse risk, build, evaluate, taking the scariest risk first. Good for large projects that could turn out to be impossible.

**Sprints (Scrum).** Fixed periods of one to four weeks, each ending in something usable. Good when feedback will change the plan. With agents a "sprint" can be a day; the point is the review at the end.

**Kanban.** No periods. Work flows across a board with a limit on how much is in progress. Good for maintenance and mixed requests.

**Feature-driven.** List the features, then design and build them one by one. Good when the overall model is understood and value comes feature by feature.

**Shape Up.** Decide how much time the idea is worth, shape a solution to fit, and cut scope rather than extend time. Good for fixed deadlines.

**MoSCoW.** Sort the scope into must, should, could and won't. A sorting tool to use inside any of the others.

**Walking skeleton, or tracer bullet.** First build the thinnest version that runs end to end, then thicken it. Good when integration is the risk, which it often is in agent and RAG systems.

**Spike.** A short, time-boxed experiment that answers one question. Keep the answer and throw away the code.

## 2. How to get the plan right

**Spec-driven development.** Write what the software must do, agree on it, and build from that document. It suits agents because each one starts without your context, so the document has to carry it.

**Elephant-goldfish.** A long session with full context (the elephant) interviews you and writes the design. Fresh sessions with no context (the goldfish) then review the document alone. If a goldfish can't explain the plan back, the document is unclear. Described by Dave Rensin and released by Google as an [open-source plugin](https://opensource.googleblog.com/2026/10/introducing-elephant-goldfish-model-plugin.html). `/planwave:plan` uses a simplified version of the idea; it contains none of Google's code. If you want the full lifecycle, use theirs.

**Test-driven (TDD).** Write a failing test, make it pass, tidy up. A test is the most precise spec an agent can get.

**Pre-mortem.** Imagine it has already failed and list the reasons. Ten minutes, before committing to anything large.

**Several drafts.** Have a few agents plan independently from different angles, then judge. Worth the cost only for decisions that are hard to reverse.

## 3. How to run many agents

**Waves.** Draw which task needs which, then run everything that isn't waiting as one wave. Verify it and start the next. This is the critical path method applied to agents: the longest chain of dependencies sets the time, however many agents you have. See [SPOQ](https://arxiv.org/abs/2606.03115) for a research treatment.

**Swarm, or map-reduce.** The same instruction over many independent items, then combine the results. It scales furthest because nothing waits.

**Specialists.** Different agents look at one thing for different faults, such as security, tests and AI behaviour. More useful for review than for writing.

**Agent team.** Agents that message each other. Useful for debate and for debugging competing theories. Costs more and is harder to follow.

## More agents is not automatically faster

- Ten tasks in a chain take ten steps with one agent or a thousand.
- Two agents editing one file cost more than one agent doing both edits.
- Agents multiply an unclear instruction as readily as a clear one. Hence the pilot.
- Somebody has to review the result. That is usually the real limit.

Before adding agents, remove dependencies: agree the shared types first, split the files, and let everyone build against that.
