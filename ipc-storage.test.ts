// Failing-first test: smarthome IPC storage bridge (host SQLite, per-mode).
// Run with: node ipc-storage.test.ts
const assert = require('node:assert')
const { createIpcSmarthomeStorage } = require('./ipc-storage.ts')

async function main() {
  const sent = []
  const holder = { current: null }
  const bridge = createIpcSmarthomeStorage({
    send: (msg) => sent.push(msg),
    onResponse: (fn) => {
      holder.current = fn
    },
    storageDir: '/tmp/smarthome-display-only'
  })

  const pendingGet = bridge.storage.get('actions-state_changed')
  assert.strictEqual(sent.length, 1)
  assert.strictEqual(sent[0].type, 'storage-request')
  assert.strictEqual(sent[0].method, 'storage.get')
  assert.ok(Array.isArray(sent[0].args))
  assert.strictEqual(sent[0].args[0], 'actions-state_changed')

  holder.current({
    type: 'storage-response',
    requestId: sent[0].requestId,
    result: { ok: true, value: [] }
  })
  assert.deepStrictEqual(await pendingGet, [])

  sent.length = 0
  const pendingSet = bridge.storage.set('actions-state_changed', [])
  assert.strictEqual(sent.length, 1)
  assert.strictEqual(sent[0].method, 'storage.set')
  holder.current({
    type: 'storage-response',
    requestId: sent[0].requestId,
    result: { ok: true, value: undefined }
  })
  assert.strictEqual(await pendingSet, undefined)

  // RT-10: abortAll rejects and clears every pending request.
  assert.strictEqual(typeof bridge.abortAll, 'function')
  sent.length = 0
  const p1 = bridge.storage.get('key-1')
  const p2 = bridge.storage.set('key-2', 'value')
  const p3 = bridge.collections.list('demo', { limit: 10 })
  assert.strictEqual(sent.length, 3)
  const abortError = new Error('worker shutdown')
  const aborted = bridge.abortAll(abortError)
  assert.strictEqual(aborted, 3)
  await assert.rejects(p1, (err) => err === abortError)
  await assert.rejects(p2, (err) => err === abortError)
  await assert.rejects(p3, (err) => err === abortError)
  // Late responses for aborted requests are ignored and do not throw.
  holder.current({
    type: 'storage-response',
    requestId: sent[0].requestId,
    result: { ok: true, value: 'late' }
  })
  // A string reason becomes a coded error, and the bridge keeps working.
  sent.length = 0
  const p4 = bridge.storage.get('after-abort')
  assert.strictEqual(bridge.abortAll(), 1)
  await assert.rejects(p4, (err) => err && err.code === 'storage_aborted')
  const p5 = bridge.storage.get('after-abort-2')
  holder.current({
    type: 'storage-response',
    requestId: sent[sent.length - 1].requestId,
    result: { ok: true, value: 'ok' }
  })
  assert.strictEqual(await p5, 'ok')

  console.log('ipc-storage roundtrip ok')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
