const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { ENCRYPTION_ALGORITHM, IV_LENGTH, ENCRYPTION_KEY_PATH } = require('../config/constants.ts');
const {
  CONNECTIONS_KEY,
  LAST_CREDENTIALS_KEY,
  LEGACY_IMPORT_KEY,
  ENTITIES_COLLECTION,
  resolveBridge,
  importLegacyState,
  legacyCredentialsPath
} = require('../sdk-backend.ts');

// Key under which the extension's encryption key lives in the host-owned
// store (momai.storage). Never written to a file: the host store is the only
// persistence surface allowed by the extension platform contract.
const ENCRYPTION_KEY_STORAGE_KEY = 'smarthome_encryption_key';

// Connection ids are used as keys in a plain object map persisted in the host
// store. Keep them to a conservative character set and explicitly reject
// prototype-polluting names.
const CONNECTION_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const FORBIDDEN_IDS = new Set(['__proto__', 'constructor', 'prototype']);

function errorMessage(err) {
  return err && err.message ? err.message : String(err);
}

function isForbiddenId(id) {
  return typeof id !== 'string' || FORBIDDEN_IDS.has(id.toLowerCase());
}

function validateConnectionId(id) {
  if (isForbiddenId(id)) {
    throw new Error(`Id de conexão inválido ou reservado: ${String(id)}`);
  }
  if (!CONNECTION_ID_PATTERN.test(id)) {
    throw new Error(`Id de conexão contém caracteres inválidos: ${String(id)}`);
  }
  return id;
}

function isValidConnectionId(id) {
  return !isForbiddenId(id) && CONNECTION_ID_PATTERN.test(id);
}

// The legacy key was a fixed constant shipped in code (public, not a secret).
// It only READS credentials created by old versions; on read, getConnection
// re-encrypts with the real key (.encryption-key / ENCRYPTION_KEY).
// Resolution order: MOMAI_SMARTHOME_LEGACY_KEY env -> unversioned
// data/.encryption-legacy-key file (0600) -> unreadable without a key.
function resolveLegacyKey() {
  const env = process.env.MOMAI_SMARTHOME_LEGACY_KEY;
  if (env && String(env).trim()) return String(env).trim();
  const file = path.join(__dirname, '..', '..', 'data', '.encryption-legacy-key');
  try {
    if (fs.existsSync(file)) {
      const content = fs.readFileSync(file, 'utf8').trim();
      if (content) return content;
    }
  } catch (err) {
    console.warn('[TokenManager] Erro ao ler arquivo de chave legada:', errorMessage(err));
  }
  return null;
}

class TokenManager {
  _attachedBridge = null
  encryptionSecret: string = ''
  _legacyDone = false
  _legacyPromise = null
  _keyPromise = null
  _connectionsMutex: Promise<any> = Promise.resolve()

  constructor(bridge = null) {
    // Backward compatible: anything without a storage area is ignored and the
    // bridge resolves lazily per operation (worker IPC or memory fallback).
    if (bridge && bridge.storage) this._attachedBridge = bridge;
    this.encryptionSecret = process.env.ENCRYPTION_KEY || '';
  }

  attachBridge(bridge) {
    if (bridge && bridge.storage && bridge !== this._attachedBridge) {
      this._attachedBridge = bridge;
      this.encryptionSecret = process.env.ENCRYPTION_KEY || '';
      this._keyPromise = null;
      this._legacyPromise = null;
      this._legacyDone = false;
    }
    return this;
  }

  // Serializes every read-modify-write of the connections map. The chain is
  // kept alive after errors so a failed mutation does not block later ones.
  _withConnectionsLock(fn) {
    const run = this._connectionsMutex.then(fn, fn);
    this._connectionsMutex = run.then(() => {}, () => {});
    return run;
  }

  async _store() {
    const bridge = this._attachedBridge || resolveBridge();
    await this._ensureKey();
    await this._ensureLegacyImported(bridge);
    return bridge;
  }

  async _ensureLegacyImported(bridge) {
    if (this._legacyDone) return;
    if (!this._legacyPromise) {
      this._legacyPromise = importLegacyState({
        bridge,
        encrypt: (data) => this.encrypt(data)
      }).then((result) => {
        // Mark as done only after the import completed successfully. A
        // transient failure must be retried on the next storage operation.
        this._legacyDone = true;
        this._legacyPromise = null;
        return result;
      }, (err) => {
        this._legacyPromise = null;
        console.error('[TokenManager] Falha ao importar estado legado:', errorMessage(err));
        throw err;
      });
    }
    await this._legacyPromise;
  }

  async _ensureKey() {
    if (this.encryptionSecret) return this.encryptionSecret;
    if (!this._keyPromise) {
      this._keyPromise = this._resolveKey().catch((err) => {
        this._keyPromise = null;
        throw err;
      });
    }
    return this._keyPromise;
  }

  // Persist a key and confirm the write with a read-back before it is ever
  // used. A failed or unconfirmed write must propagate instead of leaving an
  // ephemeral key only in memory.
  async _persistKey(bridge, key) {
    try {
      await bridge.storage.set(ENCRYPTION_KEY_STORAGE_KEY, key);
    } catch (err) {
      console.error('[TokenManager] Falha ao persistir chave de criptografia:', errorMessage(err));
      throw err;
    }
    let confirmed;
    try {
      confirmed = await bridge.storage.get(ENCRYPTION_KEY_STORAGE_KEY);
    } catch (err) {
      console.error('[TokenManager] Falha ao confirmar chave de criptografia após escrita:', errorMessage(err));
      throw err;
    }
    if (confirmed !== key) {
      const err = new Error('Chave de criptografia não confirmada após escrita no storage');
      console.error('[TokenManager]', err.message);
      throw err;
    }
  }

  // Resolution order: env override -> host store -> one-time migration from a
  // legacy .encryption-key file -> newly generated key stored in the host
  // store. The extension never writes the key to disk anymore.
  //
  // A storage read error is fail-closed: never treat it as "key missing" and
  // never generate/overwrite a key in that case.
  async _resolveKey() {
    const bridge = this._attachedBridge || resolveBridge();
    let stored;
    try {
      stored = await bridge.storage.get(ENCRYPTION_KEY_STORAGE_KEY);
    } catch (err) {
      console.error('[TokenManager] Erro ao ler chave de criptografia do storage:', errorMessage(err));
      throw err;
    }

    if (stored !== null && stored !== undefined) {
      if (typeof stored === 'string') {
        const trimmed = stored.trim();
        if (trimmed) {
          this.encryptionSecret = trimmed;
          return trimmed;
        }
        // Empty/whitespace means the key is genuinely absent.
      } else {
        const err = new Error('Chave de criptografia armazenada em formato inválido');
        console.error('[TokenManager]', err.message);
        throw err;
      }
    }

    for (const keyPath of this._legacyKeyPaths()) {
      let existing = null;
      try {
        if (fs.existsSync(keyPath)) {
          existing = fs.readFileSync(keyPath, 'utf8').trim();
        }
      } catch (err) {
        console.warn('[TokenManager] Erro ao ler chave de criptografia legada:', keyPath, errorMessage(err));
        continue;
      }
      if (existing) {
        await this._persistKey(bridge, existing);
        this.encryptionSecret = existing;
        return existing;
      }
    }

    const key = crypto.randomBytes(32).toString('hex');
    await this._persistKey(bridge, key);
    this.encryptionSecret = key;
    return key;
  }

  _legacyKeyPaths() {
    const modeStorageDir = process.env.MOMAI_EXTENSION_STORAGE_DIR;
    return [
      ENCRYPTION_KEY_PATH,
      modeStorageDir ? path.join(modeStorageDir, '.encryption-key') : null,
      path.join(__dirname, '..', '..', 'data', '.encryption-key')
    ]
      .filter(Boolean)
      .filter((keyPath, index, all) => all.indexOf(keyPath) === index);
  }

  _getKey() {
    if (!this.encryptionSecret) throw new Error('Encryption key is not initialized');
    return crypto.createHash('sha256').update(String(this.encryptionSecret)).digest();
  }

  encrypt(data) {
    const iv = crypto.randomBytes(IV_LENGTH);
    const key = this._getKey();
    const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, key, iv);

    const jsonString = JSON.stringify(data);
    let encrypted = cipher.update(jsonString, 'utf8', 'hex');
    encrypted += cipher.final('hex');

    const authTag = cipher.getAuthTag().toString('hex');

    return {
      iv: iv.toString('hex'),
      encryptedData: encrypted,
      authTag
    };
  }

  decrypt(encryptedPayload, secret = this.encryptionSecret) {
    const key = crypto.createHash('sha256').update(String(secret)).digest();
    const iv = Buffer.from(encryptedPayload.iv, 'hex');
    const authTag = Buffer.from(encryptedPayload.authTag, 'hex');

    const decipher = crypto.createDecipheriv(ENCRYPTION_ALGORITHM, key, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encryptedPayload.encryptedData, 'hex', 'utf8');
    decrypted += decipher.final('utf8');

    return JSON.parse(decrypted);
  }

  async _readConnections() {
    const bridge = await this._store();
    let raw;
    try {
      raw = await bridge.storage.get(CONNECTIONS_KEY);
    } catch (err) {
      console.error('[TokenManager] Erro ao ler conexões do storage:', errorMessage(err));
      throw err;
    }
    if (raw === null || raw === undefined) return {};
    if (typeof raw !== 'object' || Array.isArray(raw)) {
      const err = new Error('Formato inválido para o mapa de conexões no storage');
      console.error('[TokenManager]', err.message);
      throw err;
    }
    const map = {};
    for (const key of Object.keys(raw)) {
      if (!isValidConnectionId(key)) {
        console.warn('[TokenManager] Ignorando id de conexão inválido no storage:', String(key));
        continue;
      }
      const row = raw[key];
      if (row && typeof row === 'object') {
        map[key] = row;
      }
    }
    return map;
  }

  async _writeConnections(map) {
    const bridge = await this._store();
    try {
      await bridge.storage.set(CONNECTIONS_KEY, map);
    } catch (err) {
      console.error('[TokenManager] Erro ao salvar conexões no storage:', errorMessage(err));
      throw err;
    }
  }

  async saveConnection(id, providerType, config, name, email) {
    validateConnectionId(id);
    await this._withConnectionsLock(async () => {
      const map = await this._readConnections();
      map[id] = {
        id,
        provider_type: providerType,
        name,
        user_email: email,
        config: this.encrypt(config),
        auto_connect: 1,
        updated_at: new Date().toISOString()
      };
      await this._writeConnections(map);
    });
  }

  async getLastCredentials() {
    const bridge = await this._store();
    let stored;
    try {
      stored = await bridge.storage.get(LAST_CREDENTIALS_KEY);
    } catch (err) {
      console.error('[TokenManager] Erro ao ler last_credentials do storage:', errorMessage(err));
      throw err;
    }
    if (stored) {
      const { config: creds, migrated } = this._configFromRecord(stored, 'last_credentials');
      if (!creds) {
        console.error('[TokenManager] Falha ao descriptografar last_credentials armazenado; ignorando registro');
        return null;
      }
      if (migrated) {
        await this.setLastCredentials(creds);
      }
      return creds;
    }

    // The legacy file is only a pre-migration fallback: after the one-time
    // import ran, an empty store means the credential was cleared on
    // purpose and must not be resurrected from the old file.
    let imported;
    try {
      imported = await bridge.storage.get(LEGACY_IMPORT_KEY);
    } catch (err) {
      console.error('[TokenManager] Erro ao ler flag de importação legada:', errorMessage(err));
      throw err;
    }
    if (!imported) {
      const credsPath = legacyCredentialsPath();
      try {
        if (fs.existsSync(credsPath)) {
          const parsed = JSON.parse(fs.readFileSync(credsPath, 'utf8'));
          if (parsed && typeof parsed === 'object' && (parsed.url || parsed.token)) {
            await this.setLastCredentials(parsed);
            try {
              fs.unlinkSync(credsPath);
            } catch (unlinkErr) {
              console.warn('[TokenManager] Falha ao remover last_credentials.json legado:', errorMessage(unlinkErr));
            }
            return parsed;
          }
        }
      } catch (err) {
        console.warn('[TokenManager] Erro ao ler last_credentials.json legado:', errorMessage(err));
      }
    }
    return null;
  }

  async setLastCredentials(creds) {
    const bridge = await this._store();
    const value = creds === null || creds === undefined ? null : this.encrypt(creds);
    try {
      await bridge.storage.set(LAST_CREDENTIALS_KEY, value);
    } catch (err) {
      console.error('[TokenManager] Erro ao salvar last_credentials no storage:', errorMessage(err));
      throw err;
    }
  }

  async clearLastCredentials() {
    const bridge = await this._store();
    try {
      await bridge.storage.set(LAST_CREDENTIALS_KEY, null);
    } catch (err) {
      console.error('[TokenManager] Erro ao limpar last_credentials no storage:', errorMessage(err));
      throw err;
    }
    try {
      const credsPath = legacyCredentialsPath();
      if (fs.existsSync(credsPath)) fs.unlinkSync(credsPath);
    } catch (err) {
      console.warn('[TokenManager] Falha ao remover last_credentials.json legado:', errorMessage(err));
    }
  }

  _configFromRecord(storedConfig, contextLabel = '') {
    // Accepts the encrypted envelope (object or JSON string) and legacy
    // plaintext configs. Returns { config, migrated }.
    let payload = storedConfig;
    if (typeof payload === 'string') {
      try {
        payload = JSON.parse(payload);
      } catch (parseErr) {
        if (payload.includes('http') || payload.includes('token')) {
          try {
            return { config: JSON.parse(payload), migrated: true };
          } catch (innerErr) {
            console.warn(
              `[TokenManager] Config legada em texto inválida${contextLabel ? ` (${contextLabel})` : ''}:`,
              errorMessage(innerErr)
            );
          }
        }
        return { config: null, migrated: false };
      }
    }
    if (payload && payload.encryptedData && payload.iv && payload.authTag) {
      try {
        return { config: this.decrypt(payload), migrated: false };
      } catch (decryptErr) {
        for (const kPath of this._legacyKeyPaths()) {
          try {
            if (!fs.existsSync(kPath)) continue;
          } catch (fsErr) {
            console.warn('[TokenManager] Erro ao verificar chave legada:', kPath, errorMessage(fsErr));
            continue;
          }
          let fileKey = '';
          try {
            fileKey = fs.readFileSync(kPath, 'utf8').trim();
          } catch (readErr) {
            console.warn('[TokenManager] Erro ao ler chave legada:', kPath, errorMessage(readErr));
            continue;
          }
          if (!fileKey) continue;
          try {
            return { config: this.decrypt(payload, fileKey), migrated: true };
          } catch (wrongKeyErr) {
            // Wrong candidate key: benign, try the next legacy location.
          }
        }
        const legacyKey = resolveLegacyKey();
        if (legacyKey) {
          try {
            return { config: this.decrypt(payload, legacyKey), migrated: true };
          } catch (wrongLegacyKeyErr) {
            // Legacy key present but does not decrypt this payload.
          }
        }
        return { config: null, migrated: false };
      }
    }
    if (payload && typeof payload === 'object' && (payload.url || payload.token)) {
      return { config: payload, migrated: true };
    }
    return { config: null, migrated: false };
  }

  async getConnection(id) {
    validateConnectionId(id);
    const map = await this._readConnections();
    if (!Object.prototype.hasOwnProperty.call(map, id)) return null;
    const row = map[id];
    if (!row) return null;

    const { config, migrated } = this._configFromRecord(row.config, id);

    let resolved = config;
    let needsWrite = migrated;
    if (!resolved) {
      try {
        const bridge = await this._store();
        const storedKey = await bridge.storage.get(ENCRYPTION_KEY_STORAGE_KEY);
        if (typeof storedKey === 'string' && storedKey.trim() && storedKey.trim() !== this.encryptionSecret) {
          this.encryptionSecret = storedKey.trim();
          const retry = this._configFromRecord(row.config, id);
          if (retry.config) {
            resolved = retry.config;
            needsWrite = retry.migrated;
          }
        }
      } catch (err) {
        console.error(`[TokenManager] Erro ao recarregar chave para conexão ${id}:`, errorMessage(err));
        throw err;
      }
    }
    if (!resolved) {
      // Fail closed per connection: never substitute another connection's
      // last_credentials into a row that could not be decrypted.
      console.error('[TokenManager] Falha ao descriptografar config da conexão; ignorando conexão:', id);
      return null;
    }

    if (needsWrite) {
      await this._withConnectionsLock(async () => {
        const fresh = await this._readConnections();
        if (Object.prototype.hasOwnProperty.call(fresh, id) && fresh[id]) {
          fresh[id] = { ...fresh[id], config: this.encrypt(resolved), updated_at: new Date().toISOString() };
          await this._writeConnections(fresh);
        }
      });
    }

    return {
      id: row.id,
      providerType: row.provider_type,
      name: row.name,
      email: row.user_email,
      config: resolved,
      autoConnect: row.auto_connect !== 0,
      updatedAt: row.updated_at
    };
  }

  async listConnections() {
    const map = await this._readConnections();
    return Object.values(map)
      .filter((row) => row && row.auto_connect !== 0 && isValidConnectionId(row.id))
      .sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')))
      .map((row) => ({
        id: row.id,
        provider_type: row.provider_type,
        name: row.name,
        user_email: row.user_email,
        auto_connect: row.auto_connect === 0 ? 0 : 1,
        updated_at: row.updated_at
      }));
  }

  async getLastConnection() {
    const map = await this._readConnections();
    const rows = Object.values(map).filter((row) => row && isValidConnectionId(row.id));
    if (rows.length === 0) return null;
    rows.sort((a, b) => String(b.updated_at || '').localeCompare(String(a.updated_at || '')));
    // Explicit, tested semantics: this is used by the UI to pre-fill the
    // connection form and intentionally recovers the most recent saved
    // credential even after an explicit disconnect (auto_connect = 0).
    // Auto-reconnect is governed by listConnections/init, which filter
    // auto_connect !== 0.
    return this.getConnection(rows[0].id);
  }

  async deactivateAllConnections() {
    await this._withConnectionsLock(async () => {
      const map = await this._readConnections();
      for (const row of Object.values(map)) {
        if (row) row.auto_connect = 0;
      }
      await this._writeConnections(map);
    });
    const bridge = await this._store();
    if (!bridge.collections || typeof bridge.collections.clear !== 'function') {
      console.warn('[TokenManager] Bridge sem collections.clear; cache de entidades não foi limpo');
      return;
    }
    try {
      await bridge.collections.clear(ENTITIES_COLLECTION, { olderThanMs: -1 });
    } catch (err) {
      console.error('[TokenManager] Erro ao limpar cache de entidades:', errorMessage(err));
      throw err;
    }
  }

  async _deleteEntityRows(bridge, connectionId) {
    const collections = bridge.collections;
    if (!collections || typeof collections.list !== 'function' || typeof collections.remove !== 'function') {
      throw new Error('Bridge de storage não suporta collections.list/remove');
    }
    for (;;) {
      let rows;
      try {
        rows = await collections.list(ENTITIES_COLLECTION, { where: { connection_id: connectionId }, limit: 500 });
      } catch (err) {
        console.error(`[TokenManager] Erro ao listar cache de entidades (${connectionId}):`, errorMessage(err));
        throw err;
      }
      if (!rows || rows.length === 0) break;
      for (const row of rows) {
        try {
          await collections.remove(ENTITIES_COLLECTION, row._rowId);
        } catch (err) {
          console.error(
            `[TokenManager] Erro ao remover entidade em cache (${connectionId}, row ${row && row._rowId}):`,
            errorMessage(err)
          );
          throw err;
        }
      }
    }
  }

  async removeConnection(id) {
    validateConnectionId(id);
    await this._withConnectionsLock(async () => {
      const map = await this._readConnections();
      delete map[id];
      await this._writeConnections(map);
    });
    const bridge = await this._store();
    if (!bridge.collections) {
      console.warn(`[TokenManager] Bridge sem collections; cache da conexão ${id} não foi limpo`);
      return;
    }
    await this._deleteEntityRows(bridge, id);
  }

  async cacheEntities(connectionId, entities) {
    validateConnectionId(connectionId);
    const bridge = await this._store();
    // Remove all previous rows for this connection paginating through every
    // page (the collection API returns at most 500 rows per call).
    await this._deleteEntityRows(bridge, connectionId);

    const collections = bridge.collections;
    if (!collections || typeof collections.insert !== 'function') {
      throw new Error('Bridge de storage não suporta collections.insert');
    }
    for (const e of entities || []) {
      try {
        await collections.insert(ENTITIES_COLLECTION, {
          connection_id: connectionId,
          entity_id: e.id,
          name: e.name,
          domain: e.domain || '',
          type: e.type || '',
          room: e.room || '',
          state: e.state || {},
          attributes: e.attributes || {},
          online: e.online ? 1 : 0
        });
      } catch (err) {
        console.error(
          `[TokenManager] Erro ao inserir entidade em cache (${connectionId}, ${e && e.id}):`,
          errorMessage(err)
        );
        throw err;
      }
    }
  }

  async getCachedEntities(connectionId) {
    validateConnectionId(connectionId);
    const bridge = await this._store();
    const out = [];
    let offset = 0;
    for (;;) {
      let rows = [];
      try {
        rows = await bridge.collections.list(ENTITIES_COLLECTION, { where: { connection_id: connectionId }, limit: 500, offset });
      } catch (err) {
        console.error(`[TokenManager] Erro ao ler cache de entidades (${connectionId}):`, errorMessage(err));
        throw err;
      }
      if (!rows || rows.length === 0) break;
      for (const r of rows) {
        out.push({
          id: r.entity_id,
          name: r.name,
          domain: r.domain,
          type: r.type,
          room: r.room,
          state: r.state || {},
          attributes: r.attributes || {},
          online: Boolean(r.online)
        });
      }
      if (rows.length < 500) break;
      offset += rows.length;
    }
    out.sort((a, b) => String(a.room || '').localeCompare(String(b.room || '')) || String(a.name || '').localeCompare(String(b.name || '')));
    return out;
  }
}

module.exports = TokenManager;
