// Runs the workflow scripts against a fake runtime, so no model is called.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const AsyncFunction = (async () => {}).constructor

function run(name, args, reply) {
  const source = readFileSync(new URL(`../workflows/${name}.js`, import.meta.url), 'utf8')
    .replace('export const meta', 'const meta')
  const calls = []
  const agent = async (prompt, opts) => {
    calls.push({ prompt, ...opts })
    return reply({ prompt, ...opts }, calls)
  }
  const parallel = jobs => Promise.all(jobs.map(job => job().catch(() => null)))
  const pipeline = (items, fn) => Promise.all(items.map(item => fn(item).catch(() => null)))
  const body = new AsyncFunction('args', 'agent', 'parallel', 'pipeline', 'phase', 'log', source)
  return body(args, agent, parallel, pipeline, () => {}, () => {}).then(result => ({ result, calls }))
}

const task = id => ({ id, title: id, description: 'd', files: [`${id}.py`], depends_on: [], done_when: ['ok'] })
const plan = { goal: 'g', verify: ['true'], waves: [[task('a'), task('b')], [task('c')]] }
const done = { status: 'done', summary: 's' }
const isBuilder = call => call.agentType === 'planwave:builder'
const verdict = (call, failing = []) => ({
  tasks: ['a', 'b', 'c'].filter(id => call.prompt.includes(`"id":"${id}"`))
    .map(id => ({ id, result: failing.includes(id) ? 'fail' : 'pass', evidence: 'e' })),
  commands_passed: !failing.length,
  notes: '',
})

test('builds every wave in order', async () => {
  const { result, calls } = await run('build-waves', plan, c => (isBuilder(c) ? done : verdict(c)))
  assert.equal(result.status, 'complete')
  assert.deepEqual(result.finished, ['a', 'b', 'c'])
  assert.deepEqual(calls.map(c => c.agentType.split(':')[1]), ['builder', 'builder', 'verifier', 'builder', 'verifier'])
})

test('accepts the plan as a JSON string', async () => {
  const { result } = await run('build-waves', JSON.stringify(plan), c => (isBuilder(c) ? done : verdict(c)))
  assert.equal(result.status, 'complete')
})

test('repairs only the failed task, once', async () => {
  let checks = 0
  const { result, calls } = await run('build-waves', plan, c =>
    isBuilder(c) ? done : verdict(c, ++checks === 1 ? ['b'] : []))
  assert.equal(result.status, 'complete')
  assert.deepEqual(calls.filter(isBuilder).map(c => c.label[0]), ['a', 'b', 'b', 'c'])
})

test('stops before later waves when a repair fails', async () => {
  const { result } = await run('build-waves', plan, c => (isBuilder(c) ? done : verdict(c, ['b'])))
  assert.equal(result.status, 'stopped')
  assert.deepEqual(result.problems.map(p => p.id), ['b'])
  assert.deepEqual(result.not_started, ['c'])
})

test('a silent builder or verifier never counts as success', async () => {
  const noBuilder = await run('build-waves', plan, c => (isBuilder(c) ? null : verdict(c)))
  assert.equal(noBuilder.result.status, 'stopped')
  const noVerifier = await run('build-waves', plan, c => (isBuilder(c) ? done : null))
  assert.equal(noVerifier.result.status, 'stopped')
})

test('swarm sorts results and removes repeated files', async () => {
  const input = { instruction: 'i', items: ['x', 'y', 'z', 'x'], mode: 'edit', check: 'lint {item}' }
  const { result, calls } = await run('swarm', input, c => {
    if (isBuilder(c)) return c.label === 'y' ? null : done
    assert.ok(c.prompt.includes(`lint ${c.label.replace('verify ', '')}`))
    return c.label === 'verify z' ? null : { result: 'pass', evidence: 'e' }
  })
  assert.deepEqual(result.passed.map(r => r.item), ['x'])
  assert.deepEqual(result.failed.map(r => r.item), ['y'])
  assert.deepEqual(result.unverified.map(r => r.item), ['z'])
  assert.equal(calls.filter(isBuilder).length, 3)
})

test('report mode never uses an agent that can edit', async () => {
  const input = { instruction: 'i', items: ['x'], mode: 'report' }
  const { calls } = await run('swarm', input, c => (c.agentType === 'planwave:scout' ? done : { result: 'pass', evidence: '' }))
  assert.equal(calls.filter(isBuilder).length, 0)
})

test('swarm refuses bad or oversized input', async () => {
  const many = Array.from({ length: 491 }, (_, i) => `f${i}`)
  await assert.rejects(run('swarm', { instruction: 'i', items: many, mode: 'edit' }, () => done), /split/)
  await assert.rejects(run('swarm', { instruction: 'i', items: ['x'] }, () => done), /mode/)
})
