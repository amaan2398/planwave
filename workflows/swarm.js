export const meta = {
  name: 'swarm',
  description: 'Apply one instruction to many independent files, with a builder and a verifier for each. Input: {instruction, items, mode, check}.',
}

const MAX_ITEMS = 490 // two agents each, under the limit of 1,000 agents per run

const RESULT = {
  type: 'object',
  required: ['status', 'summary'],
  properties: {
    status: { type: 'string', enum: ['done', 'blocked'] },
    summary: { type: 'string' },
  },
}
const VERDICT = {
  type: 'object',
  required: ['result', 'evidence'],
  properties: {
    result: { type: 'string', enum: ['pass', 'fail', 'unverified'] },
    evidence: { type: 'string' },
  },
}

const input = typeof args === 'string' ? JSON.parse(args) : args
if (!input || !input.instruction || !Array.isArray(input.items) || !input.items.length) {
  throw new Error('swarm needs {instruction, items: [files], mode: "edit" | "report"}')
}
if (!['edit', 'report'].includes(input.mode)) throw new Error('mode must be "edit" or "report"')
const items = [...new Set(input.items)]
if (items.length > MAX_ITEMS) {
  throw new Error(`${items.length} files is over the limit of ${MAX_ITEMS} per run; split the list into batches`)
}
const reportOnly = input.mode === 'report'

phase('Swarm')
const results = await pipeline(items, async item => {
  const work = await agent(
    [
      input.instruction,
      `Your file: ${item}`,
      reportOnly
        ? 'Report only. Do not change any file. Put your findings, with line numbers, in summary.'
        : 'Change only this file.',
    ].join('\n\n'),
    { agentType: reportOnly ? 'planwave:scout' : 'planwave:builder', label: item, phase: 'Swarm', schema: RESULT },
  )
  if (!work) return { item, result: 'fail', evidence: 'the agent returned nothing' }
  if (work.status !== 'done') return { item, result: 'fail', evidence: work.summary }

  const verdict = await agent(
    [
      reportOnly ? 'Check whether this report is accurate by reading the file.' : 'Check this finished edit by reading the file.',
      `Instruction that was given: ${input.instruction}`,
      `File: ${item}`,
      `What the agent reported, which may be wrong: ${work.summary}`,
      input.check ? `Also run: ${input.check.split('{item}').join(item)}` : '',
      'Other agents are changing other files, so ignore changes elsewhere.',
    ].filter(Boolean).join('\n\n'),
    { agentType: 'planwave:verifier', label: `verify ${item}`, phase: 'Swarm', schema: VERDICT },
  )
  return verdict
    ? { item, summary: work.summary, ...verdict }
    : { item, summary: work.summary, result: 'unverified', evidence: 'the verifier returned nothing' }
})

const all = results.map((r, i) => r || { item: items[i], result: 'fail', evidence: 'stopped before finishing' })
const pick = kind => all.filter(r => r.result === kind)
log(`${pick('pass').length} passed, ${pick('fail').length} failed, ${pick('unverified').length} unverified`)
return { passed: pick('pass'), failed: pick('fail'), unverified: pick('unverified') }
