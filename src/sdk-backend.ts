// SDK-backed persistence for the MomAI Smart Home worker.
//
// All durable state (connections, cached entities, credentials) lives in the
// host-owned store, which is isolated per dev mode. Extensions must persist
// only through momai.storage/collections (see docs/extensions/storage.md):
// this module never opens a database or writes state files of its own. The
// only filesystem read left is the one-time import of the legacy
// last_credentials.json written by versions before the host-owned store.

const fs = require('fs')
const path = require('path')

const CONNECTIONS_KEY = 'smarthome_connections'
const LAST_CREDENTIALS_KEY = 'smarthome_last_credentials'
const LEGACY_IMPORT_KEY = 'smarthome_legacy_imported'
const ENTITIES_COLLECTION = 'cached_entities'

function errorMessage(err) {
  return err && err.message ? err.message : String(err)
}

function defaultDataDir() {
  return (
    process.env.MOMAI_EXTENSION_STORAGE_DIR ||
    process.env.MOMAI_NODE_CORE_DATA_DIR ||
    process.env.MOMAI_DATA_DIR ||
    path.join(__dirname, '..', 'data')
  )
}

function legacyCredentialsPath() {
  return path.join(defaultDataDir(), 'last_credentials.json')
}

// In-memory bridge with the same shape the worker uses (storage get/set plus
// the collections subset TokenManager needs). Used by unit tests and as an
// explicit last-resort fallback under test/development context only.
function createMemoryBridge() {
  const kv = new Map()
  const tables = new Map()
  let seq = 1

  function table(name) {
    if (!tables.has(name)) tables.set(name, [])
    return tables.get(name)
  }

  return {
    storage: {
      storageDir: ':memory:',
      async get(key) {
        return kv.has(key) ? kv.get(key) : null
      },
      async set(key, value) {
        kv.set(key, value)
      },
      async delete(key) {
        kv.delete(key)
      }
    },
    collections: {
      async insert(name, record) {
        const rows = table(name)
        const id = seq++
        rows.push({ _rowId: id, created_at: Date.now(), body: { ...record } })
        return { id }
      },
      async list(name, opts = {}) {
        let rows = table(name).slice()
        const where = opts.where || {}
        const keys = Object.keys(where)
        if (keys.length > 0) {
          rows = rows.filter((row) => keys.every((k) => row.body[k] === where[k]))
        }
        const limit = Math.min(Math.max(Number(opts.limit) || 50, 1), 500)
        const offset = Math.max(Number(opts.offset) || 0, 0)
        return rows.slice(offset, offset + limit).map((row) => ({ ...row.body, _rowId: row._rowId, created_at: row.created_at }))
      },
      async remove(name, id) {
        const rows = table(name)
        const idx = rows.findIndex((row) => row._rowId === id)
        if (idx >= 0) rows.splice(idx, 1)
        return { ok: true }
      },
      async clear(name, opts = {}) {
        const rows = table(name)
        const age = Number(opts.olderThanMs)
        const cutoff = Number.isFinite(age) ? Date.now() - age : Date.now()
        const kept = rows.filter((row) => !(row.created_at < cutoff))
        const removed = rows.length - kept.length
        tables.set(name, kept)
        return { removed }
      }
    }
  }
}

let workerBridge = null
let storageResponseListener = null

// Singleton IPC bridge for the forked worker. Shares one pending map so
// storage responses route to the right caller.
function getWorkerBridge() {
  if (workerBridge) return workerBridge
  const { createIpcSmarthomeStorage } = require('../ipc-storage.ts')
  workerBridge = createIpcSmarthomeStorage({
    send: (msg) => {
      try {
        if (typeof process.send === 'function') process.send(msg)
      } catch (err) {
        console.warn('[sdk-backend] IPC send error:', errorMessage(err))
      }
    },
    onResponse: (fn) => {
      storageResponseListener = fn
    },
    storageDir: path.join(defaultDataDir(), 'extensions', 'momai-smarthome')
  })
  return workerBridge
}

function routeStorageResponse(msg) {
  try {
    if (typeof storageResponseListener === 'function') storageResponseListener(msg)
  } catch (err) {
    console.warn('[sdk-backend] Erro ao rotear storage-response:', errorMessage(err))
  }
}

let memoryFallback = null
const syntheticBridges = new WeakMap()

// Explicit test/development opt-in for the ephemeral memory bridge. Unit tests
// (`*.test.ts`, `test-runner.ts`) are also detected via the entry script name;
// production workers without IPC/momai storage must fail loudly instead of
// silently losing persisted state.
function isTestContext() {
  if (process.env.NODE_ENV === 'test') return true
  if (process.env.MOMAI_SMARTHOME_ALLOW_MEMORY_BRIDGE === '1') return true
  const entry = process.argv[1] ? path.basename(process.argv[1]) : ''
  return /(^|[._-])test([._-]|$)/i.test(entry) || /test-runner/i.test(entry)
}

// Explicit momai (pool-style callers and tests) wins when it carries a usable
// key-value area, otherwise the worker IPC singleton or an ephemeral memory
// bridge. Storage-dir-only fallbacks ({ storage: { storageDir } }) do not
// count as usable and fall through.
function resolveBridge(explicitMomai) {
  const usable =
    explicitMomai &&
    explicitMomai.storage &&
    typeof explicitMomai.storage.get === 'function' &&
    typeof explicitMomai.storage.set === 'function'
  if (usable && explicitMomai.collections) return explicitMomai
  if (usable) {
    // Memoize the synthetic collections per momai instance: a fresh in-memory
    // collection on every call would silently drop cached entities.
    let cached = syntheticBridges.get(explicitMomai)
    if (!cached) {
      const memory = createMemoryBridge()
      cached = { storage: explicitMomai.storage, collections: memory.collections }
      syntheticBridges.set(explicitMomai, cached)
      console.warn('[sdk-backend] momai.storage sem collections; usando collections sintéticas em memória para esta instância')
    }
    return cached
  }
  if (typeof process.send === 'function') return getWorkerBridge()
  if (!isTestContext()) {
    throw new Error(
      'Nenhum bridge de storage MomAI disponível (momai.storage ou IPC do worker ausente); recusando fallback silencioso para memória'
    )
  }
  if (!memoryFallback) memoryFallback = createMemoryBridge()
  return memoryFallback
}

// One-time import of the legacy JSON credentials file into the SDK store.
// The old better-sqlite3 database is deliberately not read: extensions must
// persist only through the host-owned store.
//
// `encrypt` is supplied by TokenManager so the imported credential is stored
// with the same encrypted envelope as the connections. Without it (direct
// legacy callers/tests) the parsed value is kept as-is. The legacy plaintext
// file is removed after a successful import.
async function importLegacyState({ bridge, encrypt } = {}) {
  if (!bridge || !bridge.storage) {
    throw new Error('importLegacyState requer um bridge com storage')
  }
  const store = bridge.storage
  let imported
  try {
    imported = await store.get(LEGACY_IMPORT_KEY)
  } catch (err) {
    console.error('[sdk-backend] Erro ao ler flag de importação legada:', errorMessage(err))
    throw err
  }
  if (imported) return { imported: false, reason: 'already' }

  let existing
  try {
    existing = await store.get(LAST_CREDENTIALS_KEY)
  } catch (err) {
    console.error('[sdk-backend] Erro ao verificar last_credentials no storage:', errorMessage(err))
    throw err
  }

  let importedCredentials = false
  const credsPath = legacyCredentialsPath()
  if (!existing) {
    let raw = null
    try {
      if (fs.existsSync(credsPath)) raw = fs.readFileSync(credsPath, 'utf8')
    } catch (err) {
      console.warn('[sdk-backend] Erro ao ler last_credentials.json legado:', errorMessage(err))
    }
    if (raw) {
      let parsed = null
      try {
        parsed = JSON.parse(raw)
      } catch (err) {
        console.error('[sdk-backend] last_credentials.json legado inválido:', errorMessage(err))
      }
      if (parsed && typeof parsed === 'object') {
        let value = parsed
        if (typeof encrypt === 'function') {
          try {
            value = encrypt(parsed)
          } catch (err) {
            console.error('[sdk-backend] Erro ao criptografar credencial legada:', errorMessage(err))
            throw err
          }
        }
        try {
          await store.set(LAST_CREDENTIALS_KEY, value)
        } catch (err) {
          console.error('[sdk-backend] Erro ao salvar credencial legada no storage:', errorMessage(err))
          throw err
        }
        importedCredentials = true
        try {
          fs.unlinkSync(credsPath)
        } catch (err) {
          console.warn('[sdk-backend] Falha ao remover last_credentials.json legado:', errorMessage(err))
        }
      }
    }
  } else {
    // Store already has credentials: remove any stale legacy plaintext file.
    try {
      if (fs.existsSync(credsPath)) fs.unlinkSync(credsPath)
    } catch (err) {
      console.warn('[sdk-backend] Falha ao remover last_credentials.json legado:', errorMessage(err))
    }
  }

  try {
    await store.set(LEGACY_IMPORT_KEY, true)
  } catch (err) {
    console.error('[sdk-backend] Erro ao salvar flag de importação legada:', errorMessage(err))
    throw err
  }
  return { imported: importedCredentials }
}

module.exports = {
  CONNECTIONS_KEY,
  LAST_CREDENTIALS_KEY,
  LEGACY_IMPORT_KEY,
  ENTITIES_COLLECTION,
  createMemoryBridge,
  getWorkerBridge,
  routeStorageResponse,
  resolveBridge,
  isTestContext,
  importLegacyState,
  legacyCredentialsPath
}
