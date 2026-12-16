// Regression tests for credentials/storage integrity (RT-02, RT-03, RT-04,
// RT-07, RT-09 storage, HA-01, HA-07).
// Run with: node token-manager.test.ts
const assert = require('node:assert')
const fs = require('fs')
const os = require('os')
const path = require('path')
const {
  createMemoryBridge,
  CONNECTIONS_KEY,
  LAST_CREDENTIALS_KEY,
  LEGACY_IMPORT_KEY,
  ENTITIES_COLLECTION
} = require('./src/sdk-backend.ts')
const TokenManager = require('./src/auth/tokenManager.ts')

const ENCRYPTION_KEY_STORAGE_KEY = 'smarthome_encryption_key'
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function wrapBridge(base, { storage = {}, collections = {} } = {}) {
  return {
    storage: { ...base.storage, ...storage },
    collections: { ...base.collections, ...collections }
  }
}

async function testKeyReadErrorFailsClosed() {
  const base = createMemoryBridge()
  let keyWrites = 0
  let failKeyReads = 1
  const bridge = wrapBridge(base, {
    storage: {
      get: async (key) => {
        if (key === ENCRYPTION_KEY_STORAGE_KEY && failKeyReads > 0) {
          failKeyReads--
          throw new Error('transient key read')
        }
        return base.storage.get(key)
      },
      set: async (key, value) => {
        if (key === ENCRYPTION_KEY_STORAGE_KEY) keyWrites++
        return base.storage.set(key, value)
      }
    }
  })
  const tm = new TokenManager(bridge)

  await assert.rejects(
    () => tm.saveConnection('test_ha', 'homeassistant', { url: 'http://ha.local:8123', token: 'tok' }, 'HA', 'local'),
    /transient key read/
  )
  assert.strictEqual(keyWrites, 0, 'erro de leitura não pode gerar/gravar chave nova')
  assert.strictEqual(await base.storage.get(ENCRYPTION_KEY_STORAGE_KEY), null)
  assert.strictEqual(tm.encryptionSecret, '', 'chave não fica apenas em memória')
  assert.strictEqual(await base.storage.get(CONNECTIONS_KEY), null, 'nada foi salvo após falha da chave')

  await tm.saveConnection('test_ha', 'homeassistant', { url: 'http://ha.local:8123', token: 'tok' }, 'HA', 'local')
  assert.strictEqual(keyWrites, 1, 'após leitura bem-sucedida a chave é gerada e persistida uma vez')
  const conn = await tm.getConnection('test_ha')
  assert.strictEqual(conn.config.token, 'tok')
  console.log('RT-02 read error fails closed ok')
}

async function testKeyWriteFailurePropagates() {
  const base = createMemoryBridge()
  const bridge = wrapBridge(base, {
    storage: {
      set: async (key, value) => {
        if (key === ENCRYPTION_KEY_STORAGE_KEY) throw new Error('key write refused')
        return base.storage.set(key, value)
      }
    }
  })
  const tm = new TokenManager(bridge)
  await assert.rejects(
    () => tm.saveConnection('test_ha', 'homeassistant', { url: 'http://ha.local:8123', token: 'tok' }, 'HA', 'local'),
    /key write refused/
  )
  assert.strictEqual(await base.storage.get(ENCRYPTION_KEY_STORAGE_KEY), null)
  assert.strictEqual(tm.encryptionSecret, '')
  assert.strictEqual(await base.storage.get(CONNECTIONS_KEY), null)

  const kv = new Map()
  let forceMismatch = false
  const mismatchBridge = {
    storage: {
      async get(key) {
        if (key === ENCRYPTION_KEY_STORAGE_KEY && forceMismatch) return 'different-key'
        return kv.has(key) ? kv.get(key) : null
      },
      async set(key, value) {
        kv.set(key, value)
        if (key === ENCRYPTION_KEY_STORAGE_KEY) forceMismatch = true
      }
    },
    collections: createMemoryBridge().collections
  }
  const tmMismatch = new TokenManager(mismatchBridge)
  await assert.rejects(
    () => tmMismatch.saveConnection('test_ha', 'homeassistant', { url: 'http://ha.local:8123', token: 'tok' }, 'HA', 'local'),
    /não confirmada após escrita/
  )
  assert.strictEqual(tmMismatch.encryptionSecret, '')
  assert.strictEqual(await kv.get(CONNECTIONS_KEY), undefined)
  console.log('RT-02 key write/read-back failure propagates ok')
}

async function testConnectionsReadErrorNeverWipesMap() {
  const base = createMemoryBridge()
  const tm = new TokenManager(base)
  await tm.saveConnection('conn_a', 'homeassistant', { url: 'http://a', token: 'token-a' }, 'A', 'local')

  let failConnRead = true
  const bridge = wrapBridge(base, {
    storage: {
      get: async (key) => {
        if (key === CONNECTIONS_KEY && failConnRead) throw new Error('transient connections read')
        return base.storage.get(key)
      }
    }
  })
  const faulty = new TokenManager(bridge)

  await assert.rejects(
    () => faulty.saveConnection('conn_b', 'homeassistant', { url: 'http://b', token: 'token-b' }, 'B', 'local'),
    /transient connections read/
  )
  let stored = await base.storage.get(CONNECTIONS_KEY)
  assert.deepStrictEqual(Object.keys(stored), ['conn_a'])
  assert.strictEqual(stored.conn_a.auto_connect, 1)

  await assert.rejects(() => faulty.removeConnection('conn_a'), /transient connections read/)
  stored = await base.storage.get(CONNECTIONS_KEY)
  assert.ok(stored.conn_a, 'removeConnection não pode apagar o mapa após erro de leitura')

  await assert.rejects(() => faulty.deactivateAllConnections(), /transient connections read/)
  stored = await base.storage.get(CONNECTIONS_KEY)
  assert.strictEqual(stored.conn_a.auto_connect, 1)

  await assert.rejects(() => faulty.listConnections(), /transient connections read/)
  await assert.rejects(() => faulty.getConnection('conn_a'), /transient connections read/)

  failConnRead = false
  await faulty.saveConnection('conn_b', 'homeassistant', { url: 'http://b', token: 'token-b' }, 'B', 'local')
  stored = await base.storage.get(CONNECTIONS_KEY)
  assert.deepStrictEqual(Object.keys(stored).sort(), ['conn_a', 'conn_b'])
  console.log('RT-03 read error throws and aborts writes ok')
}

async function testMutexAndIdValidation() {
  const base = createMemoryBridge()
  let concurrent = 0
  let maxConcurrent = 0
  const bridge = wrapBridge(base, {
    storage: {
      get: async (key) => {
        if (key === CONNECTIONS_KEY) {
          concurrent++
          maxConcurrent = Math.max(maxConcurrent, concurrent)
          await delay(5)
          const value = await base.storage.get(key)
          concurrent--
          return value
        }
        return base.storage.get(key)
      },
      set: async (key, value) => {
        if (key === CONNECTIONS_KEY) {
          concurrent++
          maxConcurrent = Math.max(maxConcurrent, concurrent)
          await delay(5)
          const result = await base.storage.set(key, value)
          concurrent--
          return result
        }
        return base.storage.set(key, value)
      }
    }
  })
  const tm = new TokenManager(bridge)
  await tm.saveConnection('seed_conn', 'homeassistant', { url: 'http://seed', token: 'seed-token' }, 'Seed', 'local')

  maxConcurrent = 0
  await Promise.all([
    tm.saveConnection('test_a', 'homeassistant', { url: 'http://a', token: 'a' }, 'A', 'local'),
    tm.saveConnection('test_b', 'homeassistant', { url: 'http://b', token: 'b' }, 'B', 'local'),
    tm.saveConnection('test_c', 'homeassistant', { url: 'http://c', token: 'c' }, 'C', 'local')
  ])
  assert.strictEqual(maxConcurrent, 1, 'mutações do mapa de conexões são serializadas')
  let stored = await base.storage.get(CONNECTIONS_KEY)
  assert.deepStrictEqual(Object.keys(stored).sort(), ['seed_conn', 'test_a', 'test_b', 'test_c'])

  await Promise.all([
    tm.removeConnection('seed_conn'),
    tm.saveConnection('test_d', 'homeassistant', { url: 'http://d', token: 'd' }, 'D', 'local')
  ])
  stored = await base.storage.get(CONNECTIONS_KEY)
  assert.deepStrictEqual(Object.keys(stored).sort(), ['test_a', 'test_b', 'test_c', 'test_d'])

  for (const badId of ['__proto__', 'constructor', 'prototype', 'bad id', 'a/b', '', '..']) {
    await assert.rejects(
      () => tm.saveConnection(badId, 'homeassistant', { url: 'http://x', token: 'x' }, 'X', 'local'),
      /inválido|caracteres inválidos/
    )
  }
  await assert.rejects(() => tm.getConnection('constructor'), /inválido|caracteres inválidos/)
  await assert.rejects(() => tm.removeConnection('__proto__'), /inválido|caracteres inválidos/)
  assert.strictEqual(({}).polluted, undefined)

  await tm.saveConnection('ok.test_id-1', 'homeassistant', { url: 'http://ok', token: 'ok' }, 'OK', 'local')
  assert.strictEqual((await tm.getConnection('ok.test_id-1')).config.token, 'ok')

  // Migration write from getConnection also participates in the mutex and
  // cannot overwrite a concurrently saved connection.
  const base2 = createMemoryBridge()
  const tm2 = new TokenManager(base2)
  await tm2.saveConnection('base_conn', 'homeassistant', { url: 'http://base', token: 'base' }, 'Base', 'local')
  const map2 = await base2.storage.get(CONNECTIONS_KEY)
  map2.legacy_plain = {
    id: 'legacy_plain',
    provider_type: 'homeassistant',
    name: 'Legacy',
    user_email: 'local',
    config: JSON.stringify({ url: 'http://legacy', token: 'legacy-token' }),
    auto_connect: 1,
    updated_at: '2026-01-01T00:00:00.000Z'
  }
  await base2.storage.set(CONNECTIONS_KEY, map2)
  await Promise.all([
    tm2.getConnection('legacy_plain'),
    tm2.saveConnection('test_new', 'homeassistant', { url: 'http://new', token: 'new' }, 'New', 'local')
  ])
  const stored2 = await base2.storage.get(CONNECTIONS_KEY)
  assert.deepStrictEqual(Object.keys(stored2).sort(), ['base_conn', 'legacy_plain', 'test_new'])
  assert.ok(stored2.legacy_plain.config.encryptedData, 'migração reescreveu a conexão legada criptografada')

  // Prototype-like keys already present in storage are ignored on read.
  const currentStored = await base.storage.get(CONNECTIONS_KEY)
  const malicious = JSON.parse(
    '{"ok.test_id-1":' +
      JSON.stringify(currentStored['ok.test_id-1']) +
      ',"__proto__":{"id":"__proto__"},"constructor":{"id":"constructor"}}'
  )
  await base.storage.set(CONNECTIONS_KEY, malicious)
  const listed = await tm.listConnections()
  assert.deepStrictEqual(listed.map((c) => c.id).sort(), ['ok.test_id-1'])
  console.log('RT-07 mutex and id validation ok')
}

async function testLastCredentialsEncryptionAndLegacyImport() {
  const legacyDir = fs.mkdtempSync(path.join(os.tmpdir(), 'momai-token-manager-'))
  const previousDataDir = process.env.MOMAI_DATA_DIR
  process.env.MOMAI_DATA_DIR = legacyDir
  try {
    const credsPath = path.join(legacyDir, 'last_credentials.json')
    const legacyCreds = { url: 'http://legacy.local:8123', token: 'legacy-secret-token', name: 'Legacy HA' }
    fs.writeFileSync(credsPath, JSON.stringify(legacyCreds))

    const bridge = createMemoryBridge()
    const tm = new TokenManager(bridge)
    const imported = await tm.getLastCredentials()
    assert.deepStrictEqual(imported, legacyCreds)
    assert.strictEqual(fs.existsSync(credsPath), false, 'last_credentials.json legado é removido após import')
    const storedRaw = await bridge.storage.get(LAST_CREDENTIALS_KEY)
    assert.ok(storedRaw && storedRaw.iv && storedRaw.encryptedData && storedRaw.authTag, 'credencial importada é criptografada')
    assert.strictEqual(storedRaw.token, undefined)
    assert.ok(!JSON.stringify(storedRaw).includes('legacy-secret-token'))
    assert.strictEqual(await bridge.storage.get(LEGACY_IMPORT_KEY), true)

    const restarted = new TokenManager(bridge)
    assert.deepStrictEqual(await restarted.getLastCredentials(), legacyCreds)

    const bridge2 = createMemoryBridge()
    const tm2 = new TokenManager(bridge2)
    const nextCreds = { url: 'http://next.local:8123', token: 'next-secret', name: 'Next' }
    await tm2.setLastCredentials(nextCreds)
    const savedRaw = await bridge2.storage.get(LAST_CREDENTIALS_KEY)
    assert.ok(savedRaw && savedRaw.iv && savedRaw.encryptedData && savedRaw.authTag)
    assert.ok(!JSON.stringify(savedRaw).includes('next-secret'))
    assert.deepStrictEqual(await tm2.getLastCredentials(), nextCreds)

    // Plaintext legacy value already in the store is readable and migrated.
    await bridge2.storage.set(LAST_CREDENTIALS_KEY, { url: 'http://plain.local:8123', token: 'plain-token', name: 'Plain' })
    const plainRead = await tm2.getLastCredentials()
    assert.strictEqual(plainRead.token, 'plain-token')
    const migratedRaw = await bridge2.storage.get(LAST_CREDENTIALS_KEY)
    assert.ok(migratedRaw && migratedRaw.iv && migratedRaw.encryptedData && migratedRaw.authTag)
    assert.ok(!JSON.stringify(migratedRaw).includes('plain-token'))

    await tm2.clearLastCredentials()
    assert.strictEqual(await bridge2.storage.get(LAST_CREDENTIALS_KEY), null)
    assert.strictEqual(await tm2.getLastCredentials(), null)
  } finally {
    process.env.MOMAI_DATA_DIR = previousDataDir
    fs.rmSync(legacyDir, { recursive: true, force: true })
  }
  console.log('RT-04 last_credentials encryption/import ok')
}

async function testEntityCacheAbove500AndTwoSyncs() {
  const bridge = createMemoryBridge()
  const tm = new TokenManager(bridge)
  const makeEntities = (count, prefix) =>
    Array.from({ length: count }, (_, i) => ({
      id: `light.${prefix}_${i}`,
      name: `Light ${i}`,
      domain: 'light',
      type: 'light',
      room: `Room ${i % 5}`,
      state: { on: i % 2 === 0 },
      attributes: {},
      online: true
    }))

  await tm.cacheEntities('conn_cache', makeEntities(620, 'first'))
  let cached = await tm.getCachedEntities('conn_cache')
  assert.strictEqual(cached.length, 620)
  assert.strictEqual(new Set(cached.map((e) => e.id)).size, 620)

  await tm.cacheEntities('conn_cache', makeEntities(640, 'second'))
  cached = await tm.getCachedEntities('conn_cache')
  assert.strictEqual(cached.length, 640, 'dois syncs não duplicam entidades acima de 500')
  assert.strictEqual(new Set(cached.map((e) => e.id)).size, 640)
  assert.ok(cached.some((e) => e.id === 'light.second_0'))
  assert.ok(!cached.some((e) => e.id === 'light.first_0'))

  let totalRows = 0
  let offset = 0
  for (;;) {
    const rows = await bridge.collections.list(ENTITIES_COLLECTION, {
      where: { connection_id: 'conn_cache' },
      limit: 500,
      offset
    })
    totalRows += rows.length
    if (rows.length < 500) break
    offset += rows.length
  }
  assert.strictEqual(totalRows, 640)

  await tm.removeConnection('conn_cache')
  assert.deepStrictEqual(await tm.getCachedEntities('conn_cache'), [])
  console.log('HA-01 cache above 500 and two syncs ok')
}

async function testFullyFailClosedDecryptAndSemantics() {
  const bridge = createMemoryBridge()
  const tm = new TokenManager(bridge)
  await tm.saveConnection('conn_a', 'homeassistant', { url: 'http://a', token: 'token-a' }, 'A', 'local')
  await tm.saveConnection('conn_b', 'homeassistant', { url: 'http://b', token: 'token-b' }, 'B', 'local')
  await tm.setLastCredentials({ url: 'http://b', token: 'token-b', name: 'B' })

  const map = await bridge.storage.get(CONNECTIONS_KEY)
  map.conn_a = {
    ...map.conn_a,
    config: { iv: '00'.repeat(12), encryptedData: '00', authTag: '00'.repeat(16) }
  }
  await bridge.storage.set(CONNECTIONS_KEY, map)

  let errors = 0
  const originalError = console.error
  console.error = () => {
    errors++
  }
  let result
  try {
    result = await tm.getConnection('conn_a')
  } finally {
    console.error = originalError
  }
  assert.strictEqual(result, null, 'falha de decrypt retorna null')
  assert.ok(errors >= 1, 'falha de decrypt é logada')
  const after = await bridge.storage.get(CONNECTIONS_KEY)
  assert.deepStrictEqual(after.conn_a.config, map.conn_a.config, 'não substitui por last_credentials de outra conexão')
  const connB = await tm.getConnection('conn_b')
  assert.strictEqual(connB.config.token, 'token-b')

  // Explicit, tested semantics: auto_connect=0 excludes from listConnections
  // (auto-reconnect) while getLastConnection still recovers the last saved row
  // for UI pre-fill.
  const cleanBridge = createMemoryBridge()
  const cleanTm = new TokenManager(cleanBridge)
  await cleanTm.saveConnection('conn_x', 'homeassistant', { url: 'http://x', token: 'token-x' }, 'X', 'local')
  await cleanTm.deactivateAllConnections()
  assert.deepStrictEqual(await cleanTm.listConnections(), [])
  const lastConnection = await cleanTm.getLastConnection()
  assert.ok(lastConnection && lastConnection.config.token === 'token-x')
  assert.strictEqual(lastConnection.autoConnect, false)
  console.log('HA-07 fail-closed decrypt and auto_connect semantics ok')
}

async function testLegacyDoneRetriesAndStorageErrorsPropagate() {
  const base = createMemoryBridge()
  let failLegacyFlagReads = 1
  const bridge = wrapBridge(base, {
    storage: {
      get: async (key) => {
        if (key === LEGACY_IMPORT_KEY && failLegacyFlagReads > 0) {
          failLegacyFlagReads--
          throw new Error('legacy flag read failed')
        }
        return base.storage.get(key)
      }
    }
  })
  const tm = new TokenManager(bridge)
  await assert.rejects(
    () => tm.saveConnection('retry_conn', 'homeassistant', { url: 'http://r', token: 'retry-token' }, 'R', 'local'),
    /legacy flag read failed/
  )
  assert.strictEqual(await base.storage.get(CONNECTIONS_KEY), null)
  await tm.saveConnection('retry_conn', 'homeassistant', { url: 'http://r', token: 'retry-token' }, 'R', 'local')
  const saved = await tm.getConnection('retry_conn')
  assert.strictEqual(saved.config.token, 'retry-token', 'import legado é tentado de novo após falha transitória')

  const base2 = createMemoryBridge()
  let failInserts = 1
  const bridgeInsertFail = wrapBridge(base2, {
    collections: {
      insert: async (name, record) => {
        if (failInserts > 0) {
          failInserts--
          throw new Error('insert failed')
        }
        return base2.collections.insert(name, record)
      }
    }
  })
  const tmInsert = new TokenManager(bridgeInsertFail)
  await assert.rejects(
    () => tmInsert.cacheEntities('conn_x', [{ id: 'light.x', name: 'X', domain: 'light' }]),
    /insert failed/
  )

  const bridgeListFail = wrapBridge(base2, {
    collections: {
      list: async () => {
        throw new Error('list failed')
      }
    }
  })
  const tmList = new TokenManager(bridgeListFail)
  await assert.rejects(() => tmList.getCachedEntities('conn_x'), /list failed/)
  console.log('RT-09 legacy retry and storage errors propagate ok')
}

async function main() {
  await testKeyReadErrorFailsClosed()
  await testKeyWriteFailurePropagates()
  await testConnectionsReadErrorNeverWipesMap()
  await testMutexAndIdValidation()
  await testLastCredentialsEncryptionAndLegacyImport()
  await testEntityCacheAbove500AndTwoSyncs()
  await testFullyFailClosedDecryptAndSemantics()
  await testLegacyDoneRetriesAndStorageErrorsPropagate()
  console.log('token-manager tests ok')
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
