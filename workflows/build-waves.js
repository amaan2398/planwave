export const meta = {
  name: 'build-waves',
  description: 'Build a planwave plan wave by wave, verifying each wave before the next. Input: the JSON from scripts/waves.py.',
}

const BUILD = {
  type: 'object',
  required: ['status', 'summary'],
  properties: {
    status: { type: 'string', enum: ['done', 'blocked'] },
    summary: { type: 'string' },
  },
}
const VERIFY = {
  type: 'object',
  required: ['tasks', 'commands_passed', 'notes'],
  properties: {
    tasks: {
      type: 'array',
      items: {
        type: 'object',
        required: ['id', 'result', 'evidence'],
        properties: {
          id: { type: 'string' },
          result: { type: 'string', enum: ['pass', 'fail', 'unverified'] },
          evidence: { type: 'string' },
        },
      },
    },
    commands_passed: { type: 'boolean' },
    notes: { type: 'string' },
  },
}

const plan = typeof args === 'string' ? JSON.parse(args) : args
if (!plan || !Array.isArray(plan.waves) || !plan.waves.length) {
  throw new Error('build-waves needs the output of: python3 scripts/waves.py <plan.json> --json')
}
const commands = plan.verify || []

const buildTask = (task, title, problem) => () =>
  agent(
    [
      `Build this one task. Overall goal: ${plan.goal}`,
      plan.spec ? `The spec, for reference: ${plan.spec}` : '',
      `Task: ${JSON.stringify(task)}`,
      `You may change only: ${task.files.join(', ')}`,
      problem ? `An earlier attempt did not pass. Fix this: ${problem}` : '',
    ].filter(Boolean).join('\n\n'),
    { agentType: 'planwave:builder', label: `${task.id} ${task.title}`, phase: title, schema: BUILD },
  )

const verifyWave = (wave, title, owned, reports) =>
  agent(
    [
      'Verify this wave of finished work. Return one entry in `tasks` for every task.',
      `Tasks: ${JSON.stringify(wave)}`,
      `Builder reports, which may be wrong: ${JSON.stringify(reports)}`,
      commands.length
        ? `Run these commands: ${JSON.stringify(commands)}. Set commands_passed to true only if all of them passed.`
        : 'There are no verify commands. Set commands_passed to true and check each done_when yourself.',
      `Files that tasks so far may have changed: ${owned.join(', ')}`,
      `Changed before the build began, so ignore: ${(plan.preexisting || []).join(', ') || 'none'}`,
      'If a command fails, fail the task that caused it. If no task in this wave did, explain in notes.',
    ].join('\n\n'),
    { agentType: 'planwave:verifier', label: `verify ${title}`, phase: title, schema: VERIFY },
  )

// Anything the verifier didn't clearly pass counts as a problem.
const problems = (wave, reports, check) =>
  wave.flatMap(task => {
    const report = reports[task.id]
    if (!report) return [{ id: task.id, why: 'the builder returned nothing' }]
    if (report.status !== 'done') return [{ id: task.id, why: report.summary }]
    const entry = check && check.tasks.find(t => t.id === task.id)
    if (!entry) return [{ id: task.id, why: 'not verified' }]
    return entry.result === 'pass' ? [] : [{ id: task.id, why: `${entry.result}: ${entry.evidence}` }]
  })

const finished = []
const owned = []
for (let i = 0; i < plan.waves.length; i++) {
  const wave = plan.waves[i]
  const title = `Wave ${i + 1} of ${plan.waves.length}`
  phase(title)
  owned.push(...wave.flatMap(t => t.files))

  const reports = {}
  const first = await parallel(wave.map(t => buildTask(t, title)))
  wave.forEach((t, n) => { reports[t.id] = first[n] })
  let check = await verifyWave(wave, title, owned, reports)
  let open = problems(wave, reports, check)

  if (open.length) {
    log(`${title}: repairing ${open.map(p => p.id).join(', ')}`)
    const retry = wave.filter(t => open.some(p => p.id === t.id))
    const second = await parallel(retry.map(t => buildTask(t, title, open.find(p => p.id === t.id).why)))
    retry.forEach((t, n) => { reports[t.id] = second[n] })
    check = await verifyWave(wave, title, owned, reports)
    open = problems(wave, reports, check)
  }

  if (open.length || !check || !check.commands_passed) {
    log(`${title}: stopped, later waves were not started`)
    return {
      status: 'stopped',
      wave: i + 1,
      finished,
      problems: open,
      notes: check ? check.notes : 'the verifier returned nothing',
      not_started: plan.waves.slice(i + 1).flat().map(t => t.id),
    }
  }
  finished.push(...wave.map(t => t.id))
  log(`${title}: passed`)
}
return { status: 'complete', finished, problems: [], not_started: [] }
