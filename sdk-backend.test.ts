// Failing-first test: TokenManager on the SDK backend (host storage +
// collections) with no better-sqlite3 involved.
// Run with: node sdk-backend.test.ts
const assert = require('node:assert')
const { spawnSync } = require('node:child_process')
const { createMemoryBridge, resolveBridge } = require('./src/sdk-backend.ts')
const TokenManager = require('./src/auth/tokenManager.ts')

async function main() {
  const bridge = createMemoryBridge()
  const tm = new TokenManager(bridge)

  await tm.saveConnection('test_ha', 'homeassistant', { url: 'http://ha.local:8123', token: 'secret-token' }, 'Test HA', 'test@local')
  const conn = await tm.getConnection('test_ha')
  assert.ok(conn, 'getConnection returns the saved connection')
  assert.strictEqual(conn.id, 'test_ha')
  assert.strictEqual(conn.providerType, 'homeassistant')
  assert.deepStrictEqual(conn.config, { url: 'http://ha.local:8123', token: 'secret-token' })

  const list = await tm.listConnections()
  assert.ok(Array.isArray(list) && list.length === 1, 'listConnections returns one row')

  await tm.cacheEntities('test_ha', [
    { id: 'light.sala', name: 'Sala', domain: 'light', type: 'light', room: 'Sala', state: { on: true }, attributes: {}, online: true }
  ])
  const cached = await tm.getCachedEntities('test_ha')
  assert.strictEqual(cached.length, 1)
  assert.strictEqual(cached[0].id, 'light.sala')
  assert.deepStrictEqual(cached[0].state, { on: true })

  await tm.removeConnection('test_ha')
  assert.strictEqual(await tm.getConnection('test_ha'), null)
  assert.deepStrictEqual(await tm.getCachedEntities('test_ha'), [])

  // RT-11: synthetic collections are memoized per momai instance.
  const kv = new Map()
  const storageOnlyMomai = {
    storage: {
      async get(key) { return kv.has(key) ? kv.get(key) : null },
      async set(key, value) { kv.set(key, value) },
      async delete(key) { kv.delete(key) }
    }
  }
  const syntheticA = resolveBridge(storageOnlyMomai)
  const syntheticB = resolveBridge(storageOnlyMomai)
  assert.strictEqual(syntheticA, syntheticB, 'synthetic bridge is memoized per momai')
  assert.strictEqual(syntheticA.collections, syntheticB.collections)
  await syntheticA.collections.insert('demo', { value: 1 })
  const demoRows = await syntheticB.collections.list('demo')
  assert.strictEqual(demoRows.length, 1, 'synthetic collections keep state across resolveBridge calls')

  const fullBridge = createMemoryBridge()
  assert.strictEqual(resolveBridge(fullBridge), fullBridge, 'explicit momai with collections is returned as-is')

  // RT-11: test fallback remains available and stable in test context.
  assert.strictEqual(resolveBridge(), resolveBridge())

  // RT-11: outside test context (no momai storage, no worker IPC), resolveBridge
  // refuses to silently fall back to an ephemeral memory bridge.
  const child = spawnSync(
    process.execPath,
    [
      '-e',
      "const { resolveBridge } = require('./src/sdk-backend.ts'); try { resolveBridge(); console.log('NO_THROW'); process.exitCode = 3; } catch (err) { console.log('THREW:' + err.message); }"
    ],
    {
      cwd: __dirname,
      env: { ...process.env, NODE_ENV: 'production', MOMAI_SMARTHOME_ALLOW_MEMORY_BRIDGE: '' },
      encoding: 'utf8'
    }
  )
  assert.strictEqual(child.status, 0, child.stderr)
  assert.match(child.stdout, /THREW:/, 'resolveBridge must fail loudly outside tests without IPC')

  console.log('sdk-backend roundtrip ok')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
