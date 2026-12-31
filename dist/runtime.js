var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __esm = (fn, res) => function __init() {
  return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
};
var __commonJS = (cb, mod) => function __require() {
  return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
};
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/config/constants.ts
var require_constants = __commonJS({
  "src/config/constants.ts"(exports2, module2) {
    var path2 = require("path");
    function fallbackDataDir() {
      const base = path2.basename(__dirname) === "dist" ? path2.join(__dirname, "..") : path2.join(__dirname, "..", "..");
      return path2.join(base, "data");
    }
    function storageBaseDir() {
      return process.env.MOMAI_EXTENSION_STORAGE_DIR || process.env.MOMAI_NODE_CORE_DATA_DIR || process.env.MOMAI_DATA_DIR || fallbackDataDir();
    }
    var HA_DEFAULT_URL = "http://homeassistant.local:8123";
    function isPrivateOrLocalHost(hostname) {
      let host = String(hostname || "").toLowerCase().replace(/^\[|\]$/g, "");
      if (!host) return false;
      if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".local")) return true;
      if (host.includes(":")) {
        if (host === "::1") return true;
        if (/^f[cd][0-9a-f]{2}:/.test(host) || /^fe[89ab][0-9a-f]:/.test(host)) return true;
        const mapped = host.match(/^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/);
        if (mapped) return isPrivateOrLocalHost(mapped[1]);
        return false;
      }
      const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
      if (ipv4) {
        const octets = ipv4.slice(1).map(Number);
        if (octets.some((o) => o < 0 || o > 255)) return false;
        const [a, b] = octets;
        if (a === 127) return true;
        if (a === 10) return true;
        if (a === 172 && b >= 16 && b <= 31) return true;
        if (a === 192 && b === 168) return true;
        if (a === 169 && b === 254) return true;
        return false;
      }
      if (!host.includes(".")) return true;
      return false;
    }
    function normalizeBaseUrl(input) {
      const raw = typeof input === "string" ? input.trim() : "";
      if (!raw) {
        throw new Error("URL do Home Assistant inv\xE1lida: informe uma URL http:// ou https://.");
      }
      let parsed;
      try {
        parsed = new URL(raw);
      } catch {
        throw new Error(`URL do Home Assistant inv\xE1lida: ${raw}`);
      }
      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        throw new Error("A URL do Home Assistant deve usar http:// ou https://.");
      }
      if (parsed.username || parsed.password) {
        throw new Error("A URL do Home Assistant n\xE3o pode conter credenciais (usu\xE1rio/senha).");
      }
      if (parsed.search || parsed.hash || raw.includes("?") || raw.includes("#")) {
        throw new Error("A URL do Home Assistant n\xE3o pode conter query string ou fragmento (#).");
      }
      if (!parsed.hostname) {
        throw new Error("URL do Home Assistant inv\xE1lida: host ausente.");
      }
      if (parsed.protocol === "http:" && !isPrivateOrLocalHost(parsed.hostname)) {
        throw new Error(
          `Conex\xE3o sem TLS n\xE3o permitida para o host p\xFAblico ${parsed.hostname}. Use https:// para Home Assistant remoto (http:// s\xF3 \xE9 aceito em loopback, IP privado ou host .local).`
        );
      }
      let pathname = parsed.pathname.replace(/\/+$/, "");
      if (pathname === "/") pathname = "";
      return `${parsed.protocol}//${parsed.host}${pathname}`;
    }
    module2.exports = {
      get ENCRYPTION_KEY_PATH() {
        return process.env.ENCRYPTION_KEY_PATH || path2.join(storageBaseDir(), ".encryption-key");
      },
      HA_DEFAULT_URL,
      normalizeBaseUrl,
      isPrivateOrLocalHost,
      ENCRYPTION_ALGORITHM: "aes-256-gcm",
      IV_LENGTH: 12,
      AUTH_TAG_LENGTH: 16
    };
  }
});

// ipc-storage.ts
var require_ipc_storage = __commonJS({
  "ipc-storage.ts"(exports2, module2) {
    function codedError(code, message) {
      const err = new Error(message);
      err.code = code;
      return err;
    }
    function createIpcSmarthomeStorage({ send, onResponse, storageDir, timeoutMs = 3e4 } = {}) {
      let seq = 0;
      const pending = /* @__PURE__ */ new Map();
      onResponse((msg) => {
        if (!msg || msg.type !== "storage-response" || !msg.requestId) return;
        const entry = pending.get(msg.requestId);
        if (!entry) return;
        pending.delete(msg.requestId);
        clearTimeout(entry.timer);
        const result = msg.result || {};
        if (result.ok === false) {
          entry.reject(codedError(result.errorCode || "storage_error", result.error || "storage request failed"));
          return;
        }
        entry.resolve(result.value);
      });
      function call(method, args) {
        return new Promise((resolve, reject) => {
          const requestId = "smarthome-" + Date.now() + "." + seq++;
          const timer = setTimeout(() => {
            pending.delete(requestId);
            reject(new Error("storage IPC timeout: " + method));
          }, timeoutMs);
          if (timer.unref) timer.unref();
          pending.set(requestId, { resolve, reject, timer });
          try {
            send({ type: "storage-request", requestId, method, args, extensionId: "momai-smarthome" });
          } catch (err) {
            pending.delete(requestId);
            clearTimeout(timer);
            reject(err);
          }
        });
      }
      function abortAll(reason) {
        const entries = Array.from(pending.values());
        pending.clear();
        const err = reason instanceof Error ? reason : codedError("storage_aborted", reason ? String(reason) : "storage IPC aborted");
        for (const entry of entries) {
          clearTimeout(entry.timer);
          entry.reject(err);
        }
        return entries.length;
      }
      function area(prefix, methods) {
        return Object.fromEntries(methods.map((name) => [name, (...args) => call(prefix + "." + name, args)]));
      }
      const storageMethods = area("storage", ["get", "set", "getMany", "setMany", "delete", "listKeys", "migrate"]);
      return {
        storage: {
          storageDir,
          get: storageMethods.get,
          set: async (key, value, opts) => {
            await call("storage.set", opts === void 0 ? [key, value] : [key, value, opts]);
          },
          getMany: storageMethods.getMany,
          setMany: storageMethods.setMany,
          delete: async (key, opts) => {
            await call("storage.delete", opts === void 0 ? [key] : [key, opts]);
          },
          listKeys: storageMethods.listKeys,
          migrate: storageMethods.migrate
        },
        collections: area("collections", ["insert", "list", "count", "search", "remove", "clear", "upsert", "upsertMany"]),
        sessionFiles: area("sessionFiles", ["write", "read", "list", "remove"]),
        abortAll
      };
    }
    module2.exports = {
      createIpcSmarthomeStorage
    };
  }
});

// src/sdk-backend.ts
var require_sdk_backend = __commonJS({
  "src/sdk-backend.ts"(exports2, module2) {
    var fs2 = require("fs");
    var path2 = require("path");
    var CONNECTIONS_KEY = "smarthome_connections";
    var LAST_CREDENTIALS_KEY = "smarthome_last_credentials";
    var LEGACY_IMPORT_KEY = "smarthome_legacy_imported";
    var ENTITIES_COLLECTION = "cached_entities";
    function errorMessage(err) {
      return err && err.message ? err.message : String(err);
    }
    function defaultDataDir() {
      return process.env.MOMAI_EXTENSION_STORAGE_DIR || process.env.MOMAI_NODE_CORE_DATA_DIR || process.env.MOMAI_DATA_DIR || path2.join(__dirname, "..", "data");
    }
    function legacyCredentialsPath() {
      return path2.join(defaultDataDir(), "last_credentials.json");
    }
    function createMemoryBridge() {
      const kv = /* @__PURE__ */ new Map();
      const tables = /* @__PURE__ */ new Map();
      let seq = 1;
      function table(name) {
        if (!tables.has(name)) tables.set(name, []);
        return tables.get(name);
      }
      return {
        storage: {
          storageDir: ":memory:",
          async get(key) {
            return kv.has(key) ? kv.get(key) : null;
          },
          async set(key, value) {
            kv.set(key, value);
          },
          async delete(key) {
            kv.delete(key);
          }
        },
        collections: {
          async insert(name, record) {
            const rows = table(name);
            const id = seq++;
            rows.push({ _rowId: id, created_at: Date.now(), body: { ...record } });
            return { id };
          },
          async list(name, opts = {}) {
            let rows = table(name).slice();
            const where = opts.where || {};
            const keys = Object.keys(where);
            if (keys.length > 0) {
              rows = rows.filter((row) => keys.every((k) => row.body[k] === where[k]));
            }
            const limit = Math.min(Math.max(Number(opts.limit) || 50, 1), 500);
            const offset = Math.max(Number(opts.offset) || 0, 0);
            return rows.slice(offset, offset + limit).map((row) => ({ ...row.body, _rowId: row._rowId, created_at: row.created_at }));
          },
          async remove(name, id) {
            const rows = table(name);
            const idx = rows.findIndex((row) => row._rowId === id);
            if (idx >= 0) rows.splice(idx, 1);
            return { ok: true };
          },
          async clear(name, opts = {}) {
            const rows = table(name);
            const age = Number(opts.olderThanMs);
            const cutoff = Number.isFinite(age) ? Date.now() - age : Date.now();
            const kept = rows.filter((row) => !(row.created_at < cutoff));
            const removed = rows.length - kept.length;
            tables.set(name, kept);
            return { removed };
          }
        }
      };
    }
    var workerBridge = null;
    var storageResponseListener = null;
    function getWorkerBridge2() {
      if (workerBridge) return workerBridge;
      const { createIpcSmarthomeStorage } = require_ipc_storage();
      workerBridge = createIpcSmarthomeStorage({
        send: (msg) => {
          try {
            if (typeof process.send === "function") process.send(msg);
          } catch (err) {
            console.warn("[sdk-backend] IPC send error:", errorMessage(err));
          }
        },
        onResponse: (fn) => {
          storageResponseListener = fn;
        },
        storageDir: path2.join(defaultDataDir(), "extensions", "momai-smarthome")
      });
      return workerBridge;
    }
    function routeStorageResponse2(msg) {
      try {
        if (typeof storageResponseListener === "function") storageResponseListener(msg);
      } catch (err) {
        console.warn("[sdk-backend] Erro ao rotear storage-response:", errorMessage(err));
      }
    }
    var memoryFallback = null;
    var syntheticBridges = /* @__PURE__ */ new WeakMap();
    function isTestContext() {
      if (process.env.NODE_ENV === "test") return true;
      if (process.env.MOMAI_SMARTHOME_ALLOW_MEMORY_BRIDGE === "1") return true;
      const entry = process.argv[1] ? path2.basename(process.argv[1]) : "";
      return /(^|[._-])test([._-]|$)/i.test(entry) || /test-runner/i.test(entry);
    }
    function resolveBridge2(explicitMomai) {
      const usable = explicitMomai && explicitMomai.storage && typeof explicitMomai.storage.get === "function" && typeof explicitMomai.storage.set === "function";
      if (usable && explicitMomai.collections) return explicitMomai;
      if (usable) {
        let cached = syntheticBridges.get(explicitMomai);
        if (!cached) {
          const memory = createMemoryBridge();
          cached = { storage: explicitMomai.storage, collections: memory.collections };
          syntheticBridges.set(explicitMomai, cached);
          console.warn("[sdk-backend] momai.storage sem collections; usando collections sint\xE9ticas em mem\xF3ria para esta inst\xE2ncia");
        }
        return cached;
      }
      if (typeof process.send === "function") return getWorkerBridge2();
      if (!isTestContext()) {
        throw new Error(
          "Nenhum bridge de storage MomAI dispon\xEDvel (momai.storage ou IPC do worker ausente); recusando fallback silencioso para mem\xF3ria"
        );
      }
      if (!memoryFallback) memoryFallback = createMemoryBridge();
      return memoryFallback;
    }
    async function importLegacyState({ bridge, encrypt } = {}) {
      if (!bridge || !bridge.storage) {
        throw new Error("importLegacyState requer um bridge com storage");
      }
      const store = bridge.storage;
      let imported;
      try {
        imported = await store.get(LEGACY_IMPORT_KEY);
      } catch (err) {
        console.error("[sdk-backend] Erro ao ler flag de importa\xE7\xE3o legada:", errorMessage(err));
        throw err;
      }
      if (imported) return { imported: false, reason: "already" };
      let existing;
      try {
        existing = await store.get(LAST_CREDENTIALS_KEY);
      } catch (err) {
        console.error("[sdk-backend] Erro ao verificar last_credentials no storage:", errorMessage(err));
        throw err;
      }
      let importedCredentials = false;
      const credsPath = legacyCredentialsPath();
      if (!existing) {
        let raw = null;
        try {
          if (fs2.existsSync(credsPath)) raw = fs2.readFileSync(credsPath, "utf8");
        } catch (err) {
          console.warn("[sdk-backend] Erro ao ler last_credentials.json legado:", errorMessage(err));
        }
        if (raw) {
          let parsed = null;
          try {
            parsed = JSON.parse(raw);
          } catch (err) {
            console.error("[sdk-backend] last_credentials.json legado inv\xE1lido:", errorMessage(err));
          }
          if (parsed && typeof parsed === "object") {
            let value = parsed;
            if (typeof encrypt === "function") {
              try {
                value = encrypt(parsed);
              } catch (err) {
                console.error("[sdk-backend] Erro ao criptografar credencial legada:", errorMessage(err));
                throw err;
              }
            }
            try {
              await store.set(LAST_CREDENTIALS_KEY, value);
            } catch (err) {
              console.error("[sdk-backend] Erro ao salvar credencial legada no storage:", errorMessage(err));
              throw err;
            }
            importedCredentials = true;
            try {
              fs2.unlinkSync(credsPath);
            } catch (err) {
              console.warn("[sdk-backend] Falha ao remover last_credentials.json legado:", errorMessage(err));
            }
          }
        }
      } else {
        try {
          if (fs2.existsSync(credsPath)) fs2.unlinkSync(credsPath);
        } catch (err) {
          console.warn("[sdk-backend] Falha ao remover last_credentials.json legado:", errorMessage(err));
        }
      }
      try {
        await store.set(LEGACY_IMPORT_KEY, true);
      } catch (err) {
        console.error("[sdk-backend] Erro ao salvar flag de importa\xE7\xE3o legada:", errorMessage(err));
        throw err;
      }
      return { imported: importedCredentials };
    }
    module2.exports = {
      CONNECTIONS_KEY,
      LAST_CREDENTIALS_KEY,
      LEGACY_IMPORT_KEY,
      ENTITIES_COLLECTION,
      createMemoryBridge,
      getWorkerBridge: getWorkerBridge2,
      routeStorageResponse: routeStorageResponse2,
      resolveBridge: resolveBridge2,
      isTestContext,
      importLegacyState,
      legacyCredentialsPath
    };
  }
});

// src/auth/tokenManager.ts
var require_tokenManager = __commonJS({
  "src/auth/tokenManager.ts"(exports2, module2) {
    var crypto = require("crypto");
    var fs2 = require("fs");
    var path2 = require("path");
    var { ENCRYPTION_ALGORITHM, IV_LENGTH, ENCRYPTION_KEY_PATH } = require_constants();
    var {
      CONNECTIONS_KEY,
      LAST_CREDENTIALS_KEY,
      LEGACY_IMPORT_KEY,
      ENTITIES_COLLECTION,
      resolveBridge: resolveBridge2,
      importLegacyState,
      legacyCredentialsPath
    } = require_sdk_backend();
    var ENCRYPTION_KEY_STORAGE_KEY = "smarthome_encryption_key";
    var CONNECTION_ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
    var FORBIDDEN_IDS = /* @__PURE__ */ new Set(["__proto__", "constructor", "prototype"]);
    function errorMessage(err) {
      return err && err.message ? err.message : String(err);
    }
    function isForbiddenId(id) {
      return typeof id !== "string" || FORBIDDEN_IDS.has(id.toLowerCase());
    }
    function validateConnectionId(id) {
      if (isForbiddenId(id)) {
        throw new Error(`Id de conex\xE3o inv\xE1lido ou reservado: ${String(id)}`);
      }
      if (!CONNECTION_ID_PATTERN.test(id)) {
        throw new Error(`Id de conex\xE3o cont\xE9m caracteres inv\xE1lidos: ${String(id)}`);
      }
      return id;
    }
    function isValidConnectionId(id) {
      return !isForbiddenId(id) && CONNECTION_ID_PATTERN.test(id);
    }
    function resolveLegacyKey() {
      const env = process.env.MOMAI_SMARTHOME_LEGACY_KEY;
      if (env && String(env).trim()) return String(env).trim();
      const file = path2.join(__dirname, "..", "..", "data", ".encryption-legacy-key");
      try {
        if (fs2.existsSync(file)) {
          const content = fs2.readFileSync(file, "utf8").trim();
          if (content) return content;
        }
      } catch (err) {
        console.warn("[TokenManager] Erro ao ler arquivo de chave legada:", errorMessage(err));
      }
      return null;
    }
    var TokenManager = class {
      constructor(bridge = null) {
        this._attachedBridge = null;
        this.encryptionSecret = "";
        this._legacyDone = false;
        this._legacyPromise = null;
        this._keyPromise = null;
        this._connectionsMutex = Promise.resolve();
        if (bridge && bridge.storage) this._attachedBridge = bridge;
        this.encryptionSecret = process.env.ENCRYPTION_KEY || "";
      }
      attachBridge(bridge) {
        if (bridge && bridge.storage && bridge !== this._attachedBridge) {
          this._attachedBridge = bridge;
          this.encryptionSecret = process.env.ENCRYPTION_KEY || "";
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
        this._connectionsMutex = run.then(() => {
        }, () => {
        });
        return run;
      }
      async _store() {
        const bridge = this._attachedBridge || resolveBridge2();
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
            this._legacyDone = true;
            this._legacyPromise = null;
            return result;
          }, (err) => {
            this._legacyPromise = null;
            console.error("[TokenManager] Falha ao importar estado legado:", errorMessage(err));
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
          console.error("[TokenManager] Falha ao persistir chave de criptografia:", errorMessage(err));
          throw err;
        }
        let confirmed;
        try {
          confirmed = await bridge.storage.get(ENCRYPTION_KEY_STORAGE_KEY);
        } catch (err) {
          console.error("[TokenManager] Falha ao confirmar chave de criptografia ap\xF3s escrita:", errorMessage(err));
          throw err;
        }
        if (confirmed !== key) {
          const err = new Error("Chave de criptografia n\xE3o confirmada ap\xF3s escrita no storage");
          console.error("[TokenManager]", err.message);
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
        const bridge = this._attachedBridge || resolveBridge2();
        let stored;
        try {
          stored = await bridge.storage.get(ENCRYPTION_KEY_STORAGE_KEY);
        } catch (err) {
          console.error("[TokenManager] Erro ao ler chave de criptografia do storage:", errorMessage(err));
          throw err;
        }
        if (stored !== null && stored !== void 0) {
          if (typeof stored === "string") {
            const trimmed = stored.trim();
            if (trimmed) {
              this.encryptionSecret = trimmed;
              return trimmed;
            }
          } else {
            const err = new Error("Chave de criptografia armazenada em formato inv\xE1lido");
            console.error("[TokenManager]", err.message);
            throw err;
          }
        }
        for (const keyPath of this._legacyKeyPaths()) {
          let existing = null;
          try {
            if (fs2.existsSync(keyPath)) {
              existing = fs2.readFileSync(keyPath, "utf8").trim();
            }
          } catch (err) {
            console.warn("[TokenManager] Erro ao ler chave de criptografia legada:", keyPath, errorMessage(err));
            continue;
          }
          if (existing) {
            await this._persistKey(bridge, existing);
            this.encryptionSecret = existing;
            return existing;
          }
        }
        const key = crypto.randomBytes(32).toString("hex");
        await this._persistKey(bridge, key);
        this.encryptionSecret = key;
        return key;
      }
      _legacyKeyPaths() {
        const modeStorageDir = process.env.MOMAI_EXTENSION_STORAGE_DIR;
        return [
          ENCRYPTION_KEY_PATH,
          modeStorageDir ? path2.join(modeStorageDir, ".encryption-key") : null,
          path2.join(__dirname, "..", "..", "data", ".encryption-key")
        ].filter(Boolean).filter((keyPath, index, all) => all.indexOf(keyPath) === index);
      }
      _getKey() {
        if (!this.encryptionSecret) throw new Error("Encryption key is not initialized");
        return crypto.createHash("sha256").update(String(this.encryptionSecret)).digest();
      }
      encrypt(data) {
        const iv = crypto.randomBytes(IV_LENGTH);
        const key = this._getKey();
        const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, key, iv);
        const jsonString = JSON.stringify(data);
        let encrypted = cipher.update(jsonString, "utf8", "hex");
        encrypted += cipher.final("hex");
        const authTag = cipher.getAuthTag().toString("hex");
        return {
          iv: iv.toString("hex"),
          encryptedData: encrypted,
          authTag
        };
      }
      decrypt(encryptedPayload, secret = this.encryptionSecret) {
        const key = crypto.createHash("sha256").update(String(secret)).digest();
        const iv = Buffer.from(encryptedPayload.iv, "hex");
        const authTag = Buffer.from(encryptedPayload.authTag, "hex");
        const decipher = crypto.createDecipheriv(ENCRYPTION_ALGORITHM, key, iv);
        decipher.setAuthTag(authTag);
        let decrypted = decipher.update(encryptedPayload.encryptedData, "hex", "utf8");
        decrypted += decipher.final("utf8");
        return JSON.parse(decrypted);
      }
      async _readConnections() {
        const bridge = await this._store();
        let raw;
        try {
          raw = await bridge.storage.get(CONNECTIONS_KEY);
        } catch (err) {
          console.error("[TokenManager] Erro ao ler conex\xF5es do storage:", errorMessage(err));
          throw err;
        }
        if (raw === null || raw === void 0) return {};
        if (typeof raw !== "object" || Array.isArray(raw)) {
          const err = new Error("Formato inv\xE1lido para o mapa de conex\xF5es no storage");
          console.error("[TokenManager]", err.message);
          throw err;
        }
        const map = {};
        for (const key of Object.keys(raw)) {
          if (!isValidConnectionId(key)) {
            console.warn("[TokenManager] Ignorando id de conex\xE3o inv\xE1lido no storage:", String(key));
            continue;
          }
          const row = raw[key];
          if (row && typeof row === "object") {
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
          console.error("[TokenManager] Erro ao salvar conex\xF5es no storage:", errorMessage(err));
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
            updated_at: (/* @__PURE__ */ new Date()).toISOString()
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
          console.error("[TokenManager] Erro ao ler last_credentials do storage:", errorMessage(err));
          throw err;
        }
        if (stored) {
          const { config: creds, migrated } = this._configFromRecord(stored, "last_credentials");
          if (!creds) {
            console.error("[TokenManager] Falha ao descriptografar last_credentials armazenado; ignorando registro");
            return null;
          }
          if (migrated) {
            await this.setLastCredentials(creds);
          }
          return creds;
        }
        let imported;
        try {
          imported = await bridge.storage.get(LEGACY_IMPORT_KEY);
        } catch (err) {
          console.error("[TokenManager] Erro ao ler flag de importa\xE7\xE3o legada:", errorMessage(err));
          throw err;
        }
        if (!imported) {
          const credsPath = legacyCredentialsPath();
          try {
            if (fs2.existsSync(credsPath)) {
              const parsed = JSON.parse(fs2.readFileSync(credsPath, "utf8"));
              if (parsed && typeof parsed === "object" && (parsed.url || parsed.token)) {
                await this.setLastCredentials(parsed);
                try {
                  fs2.unlinkSync(credsPath);
                } catch (unlinkErr) {
                  console.warn("[TokenManager] Falha ao remover last_credentials.json legado:", errorMessage(unlinkErr));
                }
                return parsed;
              }
            }
          } catch (err) {
            console.warn("[TokenManager] Erro ao ler last_credentials.json legado:", errorMessage(err));
          }
        }
        return null;
      }
      async setLastCredentials(creds) {
        const bridge = await this._store();
        const value = creds === null || creds === void 0 ? null : this.encrypt(creds);
        try {
          await bridge.storage.set(LAST_CREDENTIALS_KEY, value);
        } catch (err) {
          console.error("[TokenManager] Erro ao salvar last_credentials no storage:", errorMessage(err));
          throw err;
        }
      }
      async clearLastCredentials() {
        const bridge = await this._store();
        try {
          await bridge.storage.set(LAST_CREDENTIALS_KEY, null);
        } catch (err) {
          console.error("[TokenManager] Erro ao limpar last_credentials no storage:", errorMessage(err));
          throw err;
        }
        try {
          const credsPath = legacyCredentialsPath();
          if (fs2.existsSync(credsPath)) fs2.unlinkSync(credsPath);
        } catch (err) {
          console.warn("[TokenManager] Falha ao remover last_credentials.json legado:", errorMessage(err));
        }
      }
      _configFromRecord(storedConfig, contextLabel = "") {
        let payload = storedConfig;
        if (typeof payload === "string") {
          try {
            payload = JSON.parse(payload);
          } catch (parseErr) {
            if (payload.includes("http") || payload.includes("token")) {
              try {
                return { config: JSON.parse(payload), migrated: true };
              } catch (innerErr) {
                console.warn(
                  `[TokenManager] Config legada em texto inv\xE1lida${contextLabel ? ` (${contextLabel})` : ""}:`,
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
                if (!fs2.existsSync(kPath)) continue;
              } catch (fsErr) {
                console.warn("[TokenManager] Erro ao verificar chave legada:", kPath, errorMessage(fsErr));
                continue;
              }
              let fileKey = "";
              try {
                fileKey = fs2.readFileSync(kPath, "utf8").trim();
              } catch (readErr) {
                console.warn("[TokenManager] Erro ao ler chave legada:", kPath, errorMessage(readErr));
                continue;
              }
              if (!fileKey) continue;
              try {
                return { config: this.decrypt(payload, fileKey), migrated: true };
              } catch (wrongKeyErr) {
              }
            }
            const legacyKey = resolveLegacyKey();
            if (legacyKey) {
              try {
                return { config: this.decrypt(payload, legacyKey), migrated: true };
              } catch (wrongLegacyKeyErr) {
              }
            }
            return { config: null, migrated: false };
          }
        }
        if (payload && typeof payload === "object" && (payload.url || payload.token)) {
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
            if (typeof storedKey === "string" && storedKey.trim() && storedKey.trim() !== this.encryptionSecret) {
              this.encryptionSecret = storedKey.trim();
              const retry = this._configFromRecord(row.config, id);
              if (retry.config) {
                resolved = retry.config;
                needsWrite = retry.migrated;
              }
            }
          } catch (err) {
            console.error(`[TokenManager] Erro ao recarregar chave para conex\xE3o ${id}:`, errorMessage(err));
            throw err;
          }
        }
        if (!resolved) {
          console.error("[TokenManager] Falha ao descriptografar config da conex\xE3o; ignorando conex\xE3o:", id);
          return null;
        }
        if (needsWrite) {
          await this._withConnectionsLock(async () => {
            const fresh = await this._readConnections();
            if (Object.prototype.hasOwnProperty.call(fresh, id) && fresh[id]) {
              fresh[id] = { ...fresh[id], config: this.encrypt(resolved), updated_at: (/* @__PURE__ */ new Date()).toISOString() };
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
        return Object.values(map).filter((row) => row && row.auto_connect !== 0 && isValidConnectionId(row.id)).sort((a, b) => String(b.updated_at || "").localeCompare(String(a.updated_at || ""))).map((row) => ({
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
        rows.sort((a, b) => String(b.updated_at || "").localeCompare(String(a.updated_at || "")));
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
        if (!bridge.collections || typeof bridge.collections.clear !== "function") {
          console.warn("[TokenManager] Bridge sem collections.clear; cache de entidades n\xE3o foi limpo");
          return;
        }
        try {
          await bridge.collections.clear(ENTITIES_COLLECTION, { olderThanMs: -1 });
        } catch (err) {
          console.error("[TokenManager] Erro ao limpar cache de entidades:", errorMessage(err));
          throw err;
        }
      }
      async _deleteEntityRows(bridge, connectionId) {
        const collections = bridge.collections;
        if (!collections || typeof collections.list !== "function" || typeof collections.remove !== "function") {
          throw new Error("Bridge de storage n\xE3o suporta collections.list/remove");
        }
        for (; ; ) {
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
          console.warn(`[TokenManager] Bridge sem collections; cache da conex\xE3o ${id} n\xE3o foi limpo`);
          return;
        }
        await this._deleteEntityRows(bridge, id);
      }
      async cacheEntities(connectionId, entities) {
        validateConnectionId(connectionId);
        const bridge = await this._store();
        await this._deleteEntityRows(bridge, connectionId);
        const collections = bridge.collections;
        if (!collections || typeof collections.insert !== "function") {
          throw new Error("Bridge de storage n\xE3o suporta collections.insert");
        }
        for (const e of entities || []) {
          try {
            await collections.insert(ENTITIES_COLLECTION, {
              connection_id: connectionId,
              entity_id: e.id,
              name: e.name,
              domain: e.domain || "",
              type: e.type || "",
              room: e.room || "",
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
        for (; ; ) {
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
        out.sort((a, b) => String(a.room || "").localeCompare(String(b.room || "")) || String(a.name || "").localeCompare(String(b.name || "")));
        return out;
      }
    };
    module2.exports = TokenManager;
  }
});

// src/auth/haAuth.ts
var require_haAuth = __commonJS({
  "src/auth/haAuth.ts"(exports2, module2) {
    var { HA_DEFAULT_URL, normalizeBaseUrl } = require_constants();
    var HomeAssistantAuth = class {
      constructor(options = {}) {
        this.url = "";
        this.token = "";
        const initialUrl = options.url || process.env.HA_URL || HA_DEFAULT_URL;
        this.url = normalizeBaseUrl(initialUrl);
        this.token = options.token || process.env.HA_TOKEN || "";
      }
      setCredentials(url, token) {
        this.url = url ? normalizeBaseUrl(url) : "";
        this.token = token ? String(token) : "";
      }
      getUrl() {
        return this.url;
      }
      getToken() {
        return this.token;
      }
    };
    module2.exports = HomeAssistantAuth;
  }
});

// src/integrations/provider.ts
var require_provider = __commonJS({
  "src/integrations/provider.ts"(exports2, module2) {
    var { EventEmitter } = require("events");
    var BaseProvider = class extends EventEmitter {
      constructor(config = {}) {
        super();
        this.config = config;
        this.type = config.type || "generic";
        this.connected = false;
        this.name = "generic";
        this.lastError = null;
      }
      async connect() {
        throw new Error("connect() must be implemented by subclass");
      }
      async disconnect() {
        throw new Error("disconnect() must be implemented by subclass");
      }
      async listDevices(providerType) {
        throw new Error("listDevices() must be implemented by subclass");
      }
      async getDeviceState(deviceId, providerType) {
        throw new Error("getDeviceState() must be implemented by subclass");
      }
      async turnOn(deviceId, params = {}) {
        throw new Error("turnOn() must be implemented by subclass");
      }
      async turnOff(deviceId, params = {}) {
        throw new Error("turnOff() must be implemented by subclass");
      }
      async toggle(deviceId) {
        return { success: false, error: "toggle() n\xE3o suportado por este provider" };
      }
      async sendRemoteCommand(deviceId, command, extra = {}) {
        return { success: false, error: "sendRemoteCommand() n\xE3o suportado por este provider" };
      }
      async controlMedia(deviceId, action, value) {
        return { success: false, error: "controlMedia() n\xE3o suportado por este provider" };
      }
      async setClimate(deviceId, temperature, hvacMode) {
        return { success: false, error: "setClimate() n\xE3o suportado por este provider" };
      }
      async callService(domain, service, data = {}) {
        throw new Error("callService() must be implemented by subclass");
      }
      getStatus() {
        return { connected: this.connected, name: this.name, type: this.type, lastError: this.lastError };
      }
    };
    module2.exports = BaseProvider;
  }
});

// src/integrations/providers/homeAssistant.ts
var require_homeAssistant = __commonJS({
  "src/integrations/providers/homeAssistant.ts"(exports2, module2) {
    var https = require("https");
    var http = require("http");
    var BaseProvider = require_provider();
    var { HA_DEFAULT_URL, normalizeBaseUrl } = require_constants();
    var WebSocket;
    try {
      WebSocket = require("ws");
    } catch (e) {
      if (typeof globalThis.WebSocket !== "undefined") {
        WebSocket = globalThis.WebSocket;
      }
    }
    var HA_DOMAINS = {
      light: { name: "Light", icon: "lightbulb", services: ["turn_on", "turn_off", "toggle"] },
      switch: { name: "Switch", icon: "switch", services: ["turn_on", "turn_off", "toggle"] },
      fan: { name: "Fan", icon: "fan", services: ["turn_on", "turn_off", "toggle"] },
      cover: { name: "Cover", icon: "curtains", services: ["open_cover", "close_cover", "stop_cover"] },
      lock: { name: "Lock", icon: "lock", services: ["lock", "unlock"] },
      climate: { name: "Climate", icon: "thermostat", services: ["set_temperature", "set_hvac_mode"] },
      sensor: { name: "Sensor", icon: "sensor", services: [] },
      binary_sensor: { name: "Binary Sensor", icon: "motion", services: [] },
      media_player: {
        name: "Media Player",
        icon: "tv",
        services: [
          "turn_on",
          "turn_off",
          "volume_set",
          "volume_mute",
          "media_play",
          "media_pause",
          "media_stop",
          "media_next_track",
          "media_previous_track",
          "play_media",
          "select_source"
        ]
      },
      camera: { name: "Camera", icon: "camera", services: ["turn_on", "turn_off"] },
      vacuum: { name: "Vacuum", icon: "vacuum", services: ["start", "stop", "return_to_base", "turn_on", "turn_off"] },
      scene: { name: "Scene", icon: "palette", services: ["turn_on"] },
      automation: { name: "Automation", icon: "autorenew", services: ["turn_on", "turn_off", "toggle"] },
      alarm_control_panel: { name: "Alarm", icon: "security", services: ["alarm_arm_home", "alarm_arm_away", "alarm_disarm"] },
      sun: { name: "Sun", icon: "sun", services: [] },
      weather: { name: "Weather", icon: "cloud-sun", services: [] },
      remote: { name: "Remote", icon: "remote", services: ["turn_on", "turn_off", "send_command"] }
    };
    var EXCLUDED_DOMAINS = /* @__PURE__ */ new Set([
      "update",
      "person",
      "zone",
      "todo",
      "tts",
      "stt",
      "conversation",
      "event",
      "hacs",
      "device_tracker",
      "input_button",
      "input_select",
      "select",
      "number",
      "input_number",
      "text",
      "input_text",
      "datetime",
      "input_datetime",
      "persistent_notification",
      "button",
      "diagnostics",
      "system_health"
    ]);
    var REQUEST_TIMEOUT_MS = 4e3;
    var SERVICE_TIMEOUT_MS = 1e4;
    var STATE_GUARD_MS = 15e3;
    var TRANSIENT_RETRY_DELAY_MS = 150;
    var TRANSIENT_ERRORS_BEFORE_DISCONNECT = 10;
    var DISCONNECT_PROBE_DELAY_MS = 5e3;
    var WS_RECONNECT_BASE_MS = 1e3;
    var WS_RECONNECT_MAX_MS = 6e4;
    var WS_HANDSHAKE_TIMEOUT_MS = 1e4;
    var WS_PING_INTERVAL_MS = 25e3;
    var WS_PONG_TIMEOUT_MS = 1e4;
    var REST_POLL_INTERVAL_MS = 3e4;
    var NEGATIVE_SOURCE_TTL_MS = 6e4;
    var SOURCE_CONFIRM_TIMEOUT_MS = 2500;
    var SOURCE_POLL_INTERVAL_MS = 300;
    var REMOTE_COMMAND_DEADLINE_MS = 1e4;
    var HA_AUTH_MESSAGE = "Token do Home Assistant inv\xE1lido ou expirado (HTTP 401 Unauthorized)";
    var RELEVANT_STATE_FIELDS = {
      light: ["on", "brightness", "colorTemp", "colorTempKelvin", "rgbColor", "hexColor"],
      climate: ["on", "temperature", "targetTemperature", "hvacMode"],
      cover: ["on", "isOpen", "position"],
      media_player: ["on", "volume", "isMuted", "source", "isPlaying", "mediaTitle"],
      lock: ["on", "locked"],
      vacuum: ["on"],
      switch: ["on"],
      fan: ["on"],
      automation: ["on"],
      remote: ["on"],
      scene: ["on"],
      alarm_control_panel: ["on", "alarmState"]
    };
    function mapDomainOn(domain, rawState) {
      const value = String(rawState || "").toLowerCase().trim();
      switch (domain) {
        case "light":
        case "switch":
        case "fan":
        case "automation":
        case "remote":
        case "binary_sensor":
          return value === "on";
        case "cover":
          return value === "open" || value === "opening";
        case "lock":
          return value === "unlocked" || value === "unlocking";
        case "climate":
          return value !== "" && value !== "off" && value !== "unavailable" && value !== "unknown";
        case "media_player":
          return ["playing", "paused", "on", "buffering", "idle"].includes(value);
        case "vacuum":
          return value === "cleaning" || value === "returning" || value === "on";
        case "alarm_control_panel":
          return value.startsWith("armed_") || value === "armed" || value === "triggered";
        case "camera":
          return value === "streaming" || value === "recording" || value === "on";
        case "sensor":
        case "sun":
        case "weather":
        case "scene":
        default:
          return false;
      }
    }
    function normalizeSourceValue(value) {
      return String(value || "").toLowerCase().trim().replace(/\s+/g, " ");
    }
    function cloneStateValue(value) {
      if (Array.isArray(value)) return value.slice();
      if (value && typeof value === "object") return { ...value };
      return value;
    }
    var COLOR_NAME_TO_RGB = {
      vermelho: [255, 0, 0],
      red: [255, 0, 0],
      verde: [0, 255, 0],
      green: [0, 255, 0],
      azul: [0, 0, 255],
      blue: [0, 0, 255],
      amarelo: [255, 255, 0],
      yellow: [255, 255, 0],
      roxo: [128, 0, 128],
      purple: [128, 0, 128],
      violeta: [238, 130, 238],
      lilas: [200, 160, 255],
      rosa: [255, 192, 203],
      pink: [255, 192, 203],
      laranja: [255, 165, 0],
      orange: [255, 165, 0],
      ciano: [0, 255, 255],
      cyan: [0, 255, 255],
      turquesa: [64, 224, 208],
      magenta: [255, 0, 255],
      branco: [255, 255, 255],
      white: [255, 255, 255],
      quente: "warm",
      frio: "cool"
    };
    function parseColor(color) {
      if (!color || typeof color !== "string") return null;
      const c = color.trim().toLowerCase();
      if (COLOR_NAME_TO_RGB[c]) {
        if (typeof COLOR_NAME_TO_RGB[c] === "string") {
          return { color_temp_kelvin: COLOR_NAME_TO_RGB[c] === "warm" ? 2700 : 6500 };
        }
        return { rgb_color: COLOR_NAME_TO_RGB[c] };
      }
      const hexMatch = c.match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i);
      if (hexMatch) {
        return {
          rgb_color: [
            parseInt(hexMatch[1], 16),
            parseInt(hexMatch[2], 16),
            parseInt(hexMatch[3], 16)
          ]
        };
      }
      return null;
    }
    var HomeAssistantProvider = class extends BaseProvider {
      constructor(config = {}) {
        super(config);
        this.type = "homeassistant";
        this.name = "Home Assistant";
        const rawUrl = config.url || process.env.HA_URL || HA_DEFAULT_URL;
        this.url = normalizeBaseUrl(rawUrl);
        this.token = config.token || process.env.HA_TOKEN || "";
        this.cachedDevices = /* @__PURE__ */ new Map();
        this.lastError = null;
        this._lastConnectAttempt = 0;
        this._warnTimestamps = /* @__PURE__ */ new Map();
        this.ws = null;
        this.wsConnected = false;
        this.wsReconnectTimer = null;
        this.wsMessageId = 0;
        this._wsReconnectAttempts = 0;
        this._wsAuthFailed = false;
        this._wsHandshakeTimer = null;
        this._wsPingTimer = null;
        this._wsPongTimer = null;
        this._restPollTimer = null;
        this._isDisconnecting = false;
        this._transientErrCount = 0;
        this._disconnectCheckTimer = null;
        this._epoch = 0;
        this._activeRequests = /* @__PURE__ */ new Set();
        this._areaByEntity = /* @__PURE__ */ new Map();
        this._entityMetaByEntity = /* @__PURE__ */ new Map();
        this._areasAttempted = false;
        this._wsPending = /* @__PURE__ */ new Map();
        this._noSourceEntities = /* @__PURE__ */ new Map();
        this._deviceCommandState = /* @__PURE__ */ new Map();
      }
      _warnThrottled(key, message, detail, intervalMs = 6e4) {
        const now = Date.now();
        const last = this._warnTimestamps.get(key) || 0;
        if (now - last < intervalMs) return;
        this._warnTimestamps.set(key, now);
        if (detail !== void 0) console.warn(message, detail);
        else console.warn(message);
      }
      async _wsRequest(type, timeoutMs = 5e3) {
        return new Promise((resolve, reject) => {
          if (!this.ws || !this.wsConnected || typeof this.ws.send !== "function") {
            reject(new Error("WebSocket do Home Assistant n\xE3o est\xE1 conectado"));
            return;
          }
          const id = ++this.wsMessageId;
          const timer = setTimeout(() => {
            this._wsPending.delete(id);
            reject(new Error(`Tempo limite na consulta ${type} ao Home Assistant`));
          }, timeoutMs);
          if (timer.unref) timer.unref();
          this._wsPending.set(id, { resolve, reject, timer });
          try {
            this.ws.send(JSON.stringify({ id, type }));
          } catch (err) {
            clearTimeout(timer);
            this._wsPending.delete(id);
            reject(err);
          }
        });
      }
      _rejectPendingWsRequests(reason) {
        for (const [id, pending] of this._wsPending.entries()) {
          clearTimeout(pending.timer);
          this._wsPending.delete(id);
          try {
            pending.reject(new Error(reason));
          } catch {
          }
        }
      }
      // Resolves each entity's room from the HA area/entity/device registries.
      // Best effort: hosts without a WebSocket (or older HA) simply keep room ''.
      async _loadAreaRegistry() {
        if (!this.wsConnected) return;
        try {
          const [areas, entities, devices] = await Promise.all([
            this._wsRequest("config/area_registry/list"),
            this._wsRequest("config/entity_registry/list"),
            this._wsRequest("config/device_registry/list")
          ]);
          const areaNameById = new Map(
            (Array.isArray(areas) ? areas : []).filter((a) => a && a.area_id).map((a) => [a.area_id, a.name || ""])
          );
          const deviceAreaById = new Map(
            (Array.isArray(devices) ? devices : []).filter((d) => d && d.id).map((d) => [d.id, d.area_id || null])
          );
          const next = /* @__PURE__ */ new Map();
          const nextMeta = /* @__PURE__ */ new Map();
          for (const entry of Array.isArray(entities) ? entities : []) {
            if (!entry || !entry.entity_id) continue;
            const areaId = entry.area_id || (entry.device_id ? deviceAreaById.get(entry.device_id) : null);
            const name = areaId ? areaNameById.get(areaId) : null;
            if (name) next.set(entry.entity_id, name);
            if (entry.entity_category || entry.hidden_by) {
              nextMeta.set(entry.entity_id, {
                entityCategory: entry.entity_category || null,
                hiddenBy: entry.hidden_by || null
              });
            }
          }
          this._areaByEntity = next;
          this._entityMetaByEntity = nextMeta;
          this._areasAttempted = true;
        } catch (err) {
          this._areasAttempted = false;
          this._warnThrottled("area_registry", "[HAProvider] N\xE3o foi poss\xEDvel carregar os c\xF4modos:", err?.message || err);
        }
      }
      // Confirms an input switch by reading the media_player's `source` attribute.
      // Returns true (confirmed), false (state changed to something else) or null
      // (cannot verify: no source attribute, no connection, or probe failure).
      _withTimeout(promise, ms, message = "Tempo limite ao comunicar com o Home Assistant") {
        const timeoutMs = Math.max(1, Number(ms) || 1);
        return new Promise((resolve, reject) => {
          let settled = false;
          const timer = setTimeout(() => {
            if (settled) return;
            settled = true;
            const err = new Error(message);
            err.code = "ha_timeout";
            reject(err);
          }, timeoutMs);
          if (timer.unref) timer.unref();
          Promise.resolve(promise).then(
            (value) => {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              resolve(value);
            },
            (err) => {
              if (settled) return;
              settled = true;
              clearTimeout(timer);
              reject(err);
            }
          );
        });
      }
      async _confirmSource(entityId, candidates, timeoutMs = SOURCE_CONFIRM_TIMEOUT_MS) {
        const negativeUntil = this._noSourceEntities.get(entityId);
        if (negativeUntil && Date.now() < negativeUntil) return null;
        if (negativeUntil) this._noSourceEntities.delete(entityId);
        const deadline = Date.now() + Math.max(0, Number(timeoutMs) || SOURCE_CONFIRM_TIMEOUT_MS);
        const check = async () => {
          const remaining = deadline - Date.now();
          if (remaining <= 0) return null;
          let probe;
          try {
            probe = await this._withTimeout(
              this.getDeviceState(entityId, Math.min(REQUEST_TIMEOUT_MS, remaining)),
              remaining,
              "Tempo limite ao confirmar fonte do media_player"
            );
          } catch {
            return null;
          }
          if (!probe) return null;
          if (probe.state?.source == null) {
            this._noSourceEntities.set(entityId, Date.now() + NEGATIVE_SOURCE_TTL_MS);
            return null;
          }
          const current = normalizeSourceValue(probe.state.source);
          if (!current) return null;
          return candidates.some((candidate) => {
            const wanted = normalizeSourceValue(candidate);
            return Boolean(wanted) && current === wanted;
          });
        };
        let verdict = await check();
        if (verdict !== false) return verdict;
        while (Date.now() < deadline) {
          const remaining = deadline - Date.now();
          if (remaining <= 0) break;
          await new Promise((resolve) => {
            const timer = setTimeout(resolve, Math.min(SOURCE_POLL_INTERVAL_MS, remaining));
            if (timer.unref) timer.unref();
          });
          if (Date.now() >= deadline) break;
          verdict = await check();
          if (verdict !== false) return verdict;
        }
        return false;
      }
      _joinBasePath(urlPath) {
        const base = new URL(this.url);
        const basePath = base.pathname.replace(/\/+$/, "");
        const suffix = urlPath.startsWith("/") ? urlPath : `/${urlPath}`;
        return new URL(`${base.origin}${basePath}${suffix}`);
      }
      _getWsUrl() {
        try {
          const parsed = new URL(this.url);
          const protocol = parsed.protocol === "https:" ? "wss:" : "ws:";
          const pathname = parsed.pathname.replace(/\/+$/, "");
          return `${protocol}//${parsed.host}${pathname}/api/websocket`;
        } catch {
          return null;
        }
      }
      _clearWsTimers() {
        if (this._wsHandshakeTimer) {
          clearTimeout(this._wsHandshakeTimer);
          this._wsHandshakeTimer = null;
        }
        if (this._wsPingTimer) {
          clearInterval(this._wsPingTimer);
          this._wsPingTimer = null;
        }
        if (this._wsPongTimer) {
          clearTimeout(this._wsPongTimer);
          this._wsPongTimer = null;
        }
      }
      _connectWebSocket() {
        if (!WebSocket) {
          this._warnThrottled("ws_unavailable", "[HAProvider] WebSocket n\xE3o dispon\xEDvel no ambiente.");
          return;
        }
        if (this._isDisconnecting || this._wsAuthFailed) return;
        const wsUrl = this._getWsUrl();
        if (!wsUrl || !this.token) return;
        const epoch = this._epoch;
        this._closeWebSocket(false);
        this.wsConnected = false;
        this._clearWsTimers();
        try {
          const ws = new WebSocket(wsUrl);
          this.ws = ws;
          this.wsConnected = false;
          this._wsHandshakeTimer = setTimeout(() => {
            if (this.ws !== ws || epoch !== this._epoch) return;
            this._warnThrottled("ws_handshake", "[HAProvider] Tempo limite no handshake do WebSocket; reconectando...");
            this._closeWebSocket(true);
            if (!this._isDisconnecting && !this._wsAuthFailed && epoch === this._epoch) {
              this._scheduleWsReconnect();
            }
          }, WS_HANDSHAKE_TIMEOUT_MS);
          if (this._wsHandshakeTimer.unref) this._wsHandshakeTimer.unref();
          const on = (event, listener) => {
            if (typeof ws.on === "function") {
              ws.on(event, listener);
            } else if (typeof ws.addEventListener === "function") {
              ws.addEventListener(event, (e) => {
                const data = e.data !== void 0 ? e.data : e;
                listener(data);
              });
            }
          };
          on("error", (err) => {
            if (this.ws !== ws || epoch !== this._epoch) return;
            const rawMsg = err && (err.error?.message || err.message) || (typeof err === "string" ? err : "");
            const msg = String(rawMsg || err || "");
            const isAbort = msg.includes("closed before it was established") || msg.includes("closed before the connection was established") || msg.includes("was closed before");
            if (!isAbort) {
              this._warnThrottled("ws_error", "[HAProvider] Erro no WebSocket:", msg || "[object ErrorEvent]", 3e4);
            }
          });
          on("open", () => {
            if (this.ws !== ws || epoch !== this._epoch) return;
          });
          on("message", (raw) => {
            if (this.ws !== ws || epoch !== this._epoch) return;
            try {
              const data = typeof raw === "string" ? raw : raw?.data || raw.toString();
              const msg = JSON.parse(data);
              this._handleWsMessage(msg, ws);
            } catch (err) {
              this._warnThrottled("ws_message", "[HAProvider] Erro ao processar mensagem do WebSocket:", err.message, 3e4);
            }
          });
          on("close", () => {
            if (this.ws !== ws || epoch !== this._epoch) return;
            this._clearWsTimers();
            this.wsConnected = false;
            if (!this._isDisconnecting && !this._wsAuthFailed && this.token && this.url && epoch === this._epoch) {
              this._startRestPolling();
              this._scheduleWsReconnect();
            }
          });
          if (typeof ws.ping === "function") {
            on("pong", () => {
              if (this.ws !== ws || epoch !== this._epoch) return;
              if (this._wsPongTimer) {
                clearTimeout(this._wsPongTimer);
                this._wsPongTimer = null;
              }
            });
            this._wsPingTimer = setInterval(() => {
              if (this.ws !== ws || epoch !== this._epoch || !this.wsConnected) return;
              if (this._wsPongTimer) return;
              try {
                ws.ping();
              } catch {
                this._closeWebSocket(true);
                if (!this._isDisconnecting && !this._wsAuthFailed) this._scheduleWsReconnect();
                return;
              }
              this._wsPongTimer = setTimeout(() => {
                if (this.ws !== ws || epoch !== this._epoch) return;
                this._warnThrottled("ws_pong", "[HAProvider] Sem pong do WebSocket; encerrando socket inativo...");
                this._closeWebSocket(true);
                if (!this._isDisconnecting && !this._wsAuthFailed && epoch === this._epoch) {
                  this._scheduleWsReconnect();
                }
              }, WS_PONG_TIMEOUT_MS);
              if (this._wsPongTimer.unref) this._wsPongTimer.unref();
            }, WS_PING_INTERVAL_MS);
            if (this._wsPingTimer.unref) this._wsPingTimer.unref();
          }
        } catch (err) {
          this._warnThrottled("ws_create", "[HAProvider] Erro ao instanciar WebSocket:", err.message);
          if (!this._isDisconnecting && !this._wsAuthFailed && this.token && this.url && epoch === this._epoch) {
            this._scheduleWsReconnect();
          }
        }
      }
      _setConnected(connected, error = null) {
        const wasConnected = this.connected;
        const changed = wasConnected !== connected || connected && Boolean(error) && this.lastError !== error;
        this.connected = connected;
        if (connected) {
          this.lastError = null;
        }
        if (error) this.lastError = error;
        if (changed) {
          try {
            this.emit("connection_changed", { connected, error: this.lastError });
          } catch (e) {
          }
        }
      }
      // Central auth failure: mark disconnected exactly once and stop reconnect /
      // polling loops until credentials change or connect() is called again.
      _markAuthFailure(message = HA_AUTH_MESSAGE) {
        if (this._isDisconnecting) return;
        this._epoch++;
        this._transientErrCount = 0;
        this._wsAuthFailed = true;
        this._stopRestPolling();
        this._closeWebSocket(true);
        if (this.connected) {
          this._setConnected(false, message);
        } else if (this.lastError !== message) {
          this.lastError = message;
        }
      }
      _isTransientFailureError(err) {
        if (!err) return false;
        if (err.code === "ha_timeout" || err.code === "ha_network") return true;
        if (this._isTransientSocketError(err)) return true;
        const msg = String(err.message || "").toLowerCase();
        return msg.includes("timeout") || msg.includes("tempo limite") || msg.includes("econn");
      }
      _handleRequestFailure(err) {
        if (!err || typeof err !== "object") return;
        if (err.__haHandled) return;
        try {
          err.__haHandled = true;
        } catch {
        }
        const code = err.code;
        if (code === "ha_auth" || err.status === 401 || String(err.message || "").includes("HTTP 401")) {
          this._markAuthFailure(HA_AUTH_MESSAGE);
          return;
        }
        if (code === "ha_forbidden" || err.status === 403 || String(err.message || "").includes("HTTP 403")) {
          this._warnThrottled("ha_forbidden", "[HAProvider] Acesso negado pelo Home Assistant (HTTP 403):", err.message || err);
          return;
        }
        if (this._isTransientFailureError(err) && this.connected) {
          this._handleTransientFailure(err);
        }
      }
      getStatus() {
        return {
          connected: this.connected,
          wsConnected: this.wsConnected,
          name: this.name,
          url: this.url,
          lastError: this.lastError
        };
      }
      // Falha transitória (ha_network/ha_timeout): uma leve queda de rede não deve
      // derrubar a conexão nem mostrar a tela de "desconectado" na UI. Mantém o
      // provider conectado na primeira falha, agenda um probe de recuperação e só
      // marca desconectado quando as falhas consecutivas persistem.
      _handleTransientFailure(err) {
        if (!this.connected) {
          this._transientErrCount = 0;
          return;
        }
        this._transientErrCount++;
        if (this._transientErrCount < TRANSIENT_ERRORS_BEFORE_DISCONNECT) {
          if (this.lastError !== err?.message) this.lastError = err?.message || "Falha ao comunicar com o Home Assistant";
          this._scheduleDisconnectProbe();
          return;
        }
        this._transientErrCount = 0;
        this._setConnected(false, err?.message || "Falha ao comunicar com o Home Assistant");
      }
      _scheduleDisconnectProbe() {
        if (this._disconnectCheckTimer) clearTimeout(this._disconnectCheckTimer);
        const epoch = this._epoch;
        this._disconnectCheckTimer = setTimeout(async () => {
          this._disconnectCheckTimer = null;
          if (!this.connected || this._isDisconnecting || !this.url || !this.token || epoch !== this._epoch) return;
          try {
            await this._get("/api/config");
            if (epoch !== this._epoch) return;
            this._transientErrCount = 0;
            if (this.lastError) {
              this.lastError = null;
              try {
                this.emit("connection_changed", { connected: true, error: null });
              } catch (e) {
              }
            }
          } catch (err) {
            if (epoch !== this._epoch) return;
            if (!err?.__haHandled) this._handleRequestFailure(err);
          }
        }, DISCONNECT_PROBE_DELAY_MS);
        if (this._disconnectCheckTimer && typeof this._disconnectCheckTimer.unref === "function") {
          this._disconnectCheckTimer.unref();
        }
      }
      _shouldDiscoverEntity(entityId) {
        if (typeof entityId !== "string" || !entityId.includes(".")) return false;
        if (entityId.startsWith("sensor.backup_")) return false;
        const domain = entityId.split(".")[0];
        if (!domain || EXCLUDED_DOMAINS.has(domain)) return false;
        return Boolean(HA_DOMAINS[domain]);
      }
      _sendWsSubscribe(ws) {
        if (!ws || typeof ws.send !== "function") return;
        const isOpen = ws.readyState === 1 || WebSocket && ws.readyState === WebSocket.OPEN;
        if (!isOpen) return;
        const id = ++this.wsMessageId;
        const timer = setTimeout(() => {
          if (this._wsPending.delete(id)) {
            this._warnThrottled("ws_subscribe", "[HAProvider] Tempo limite ao assinar state_changed no WebSocket.", void 0, 6e4);
          }
        }, 5e3);
        if (timer.unref) timer.unref();
        this._wsPending.set(id, {
          resolve: () => {
          },
          reject: (err) => {
            this._warnThrottled("ws_subscribe_err", "[HAProvider] Falha ao assinar state_changed no WebSocket:", err?.message || err, 6e4);
          },
          timer
        });
        try {
          ws.send(JSON.stringify({ id, type: "subscribe_events", event_type: "state_changed" }));
        } catch (err) {
          clearTimeout(timer);
          this._wsPending.delete(id);
          this._warnThrottled("ws_subscribe_err", "[HAProvider] Falha ao enviar subscribe_events:", err?.message || err, 6e4);
        }
      }
      _handleWsMessage(msg, sourceWs = null) {
        if (!msg || typeof msg !== "object") return;
        if (sourceWs && this.ws !== sourceWs) return;
        if (msg.type === "result" && msg.id && this._wsPending.has(msg.id)) {
          const pending = this._wsPending.get(msg.id);
          clearTimeout(pending.timer);
          this._wsPending.delete(msg.id);
          if (msg.success) {
            pending.resolve(msg.result);
          } else {
            pending.reject(new Error(msg.error?.message || "Falha na consulta ao Home Assistant"));
          }
          return;
        }
        if (msg.type === "auth_required") {
          const ws = sourceWs || this.ws;
          if (ws && (ws.readyState === 1 || WebSocket && ws.readyState === WebSocket.OPEN)) {
            ws.send(JSON.stringify({ type: "auth", access_token: this.token }));
          }
          return;
        }
        if (msg.type === "auth_ok") {
          if (sourceWs && this.ws !== sourceWs) return;
          this.wsConnected = true;
          this._wsReconnectAttempts = 0;
          this._wsAuthFailed = false;
          if (this._wsHandshakeTimer) {
            clearTimeout(this._wsHandshakeTimer);
            this._wsHandshakeTimer = null;
          }
          this._stopRestPolling();
          this._noSourceEntities.clear();
          this._sendWsSubscribe(sourceWs || this.ws);
          this._areasAttempted = false;
          this._loadAreaRegistry().catch((err) => {
            this._warnThrottled("area_registry", "[HAProvider] Falha ao carregar registros:", err?.message || err);
          }).finally(() => {
            this._reconcileFromRest().catch((err) => {
              this._warnThrottled("ws_reconcile", "[HAProvider] Falha ao reconciliar dispositivos:", err?.message || err);
            });
          });
          return;
        }
        if (msg.type === "auth_invalid") {
          this.wsConnected = false;
          this._rejectPendingWsRequests("Autentica\xE7\xE3o do WebSocket recusada");
          this._warnThrottled("ws_auth_invalid", "[HAProvider] Autentica\xE7\xE3o WebSocket recusada pelo Home Assistant.", msg.message, 6e4);
          this._markAuthFailure(HA_AUTH_MESSAGE);
          return;
        }
        if (msg.type === "event" && msg.event && msg.event.event_type === "state_changed") {
          const eventData = msg.event.data;
          if (eventData && eventData.new_state && eventData.entity_id) {
            if (!this._shouldDiscoverEntity(eventData.entity_id)) return;
            const normalized = this._normalizeEntity(eventData.new_state);
            const guard = this._shouldGuardState(normalized.id, normalized.state?.on, normalized.state);
            if (guard.guarded) {
              return;
            }
            this.cachedDevices.set(normalized.id, normalized);
            this.emit("state_changed", { device: normalized, entityId: normalized.id });
          }
        }
      }
      _scheduleWsReconnect() {
        if (this.wsReconnectTimer) clearTimeout(this.wsReconnectTimer);
        if (this._isDisconnecting || this._wsAuthFailed || !this.url || !this.token) return;
        const attempt = this._wsReconnectAttempts++;
        const exp = Math.min(WS_RECONNECT_MAX_MS, WS_RECONNECT_BASE_MS * Math.pow(2, attempt));
        const delay = Math.max(250, Math.round(exp * (0.5 + Math.random() * 0.5)));
        this._warnThrottled("ws_reconnect", `[HAProvider] WebSocket desconectado; nova tentativa em ${delay}ms.`, void 0, 3e4);
        this._startRestPolling();
        this.wsReconnectTimer = setTimeout(() => {
          this.wsReconnectTimer = null;
          if (!this._isDisconnecting && !this._wsAuthFailed && this.url && this.token) {
            this._connectWebSocket();
          }
        }, delay);
        if (this.wsReconnectTimer && typeof this.wsReconnectTimer.unref === "function") {
          this.wsReconnectTimer.unref();
        }
      }
      _closeWebSocket(resetConnected = true) {
        this._clearWsTimers();
        this._rejectPendingWsRequests("WebSocket do Home Assistant foi encerrado");
        if (this.wsReconnectTimer) {
          clearTimeout(this.wsReconnectTimer);
          this.wsReconnectTimer = null;
        }
        if (this.ws) {
          const socket = this.ws;
          this.ws = null;
          try {
            if (typeof socket.removeAllListeners === "function") {
              socket.removeAllListeners("error");
            }
            if (typeof socket.on === "function") {
              socket.on("error", () => {
              });
            } else if (typeof socket.addEventListener === "function") {
              try {
                socket.addEventListener("error", () => {
                });
              } catch {
              }
            }
            if (typeof socket.terminate === "function") {
              socket.terminate();
            } else if (typeof socket.close === "function") {
              socket.close();
            }
          } catch {
          }
        }
        if (resetConnected) {
          this.wsConnected = false;
        }
      }
      _startRestPolling() {
        if (this._restPollTimer) return;
        if (this._isDisconnecting || this._wsAuthFailed || !this.connected || !this.url || !this.token) return;
        this._restPollTimer = setInterval(() => {
          if (this._isDisconnecting || this._wsAuthFailed || !this.connected || this.wsConnected) return;
          this._reconcileFromRest().catch((err) => {
            this._warnThrottled("rest_poll", "[HAProvider] Falha no polling REST de fallback:", err?.message || err);
          });
        }, REST_POLL_INTERVAL_MS);
        if (this._restPollTimer && typeof this._restPollTimer.unref === "function") {
          this._restPollTimer.unref();
        }
      }
      _stopRestPolling() {
        if (this._restPollTimer) {
          clearInterval(this._restPollTimer);
          this._restPollTimer = null;
        }
      }
      _isTransientSocketError(err) {
        if (!err) return false;
        if (err.code === "ha_timeout" || err.code === "ha_auth" || err.code === "ha_forbidden" || err.code === "ha_http" || err.code === "ha_disconnected") {
          return false;
        }
        const code = String(err.code || "").toUpperCase();
        const msg = String(err.message || "").toLowerCase();
        return code === "ECONNRESET" || code === "EPIPE" || code === "ECONNABORTED" || msg.includes("socket hang up") || msg.includes("econnreset");
      }
      _requestOnce(method, urlPath, payload, timeoutMs = REQUEST_TIMEOUT_MS) {
        return new Promise((resolve, reject) => {
          let settled = false;
          let parsedUrl;
          try {
            parsedUrl = this._joinBasePath(urlPath);
          } catch (err) {
            reject(err);
            return;
          }
          const transport = parsedUrl.protocol === "https:" ? https : http;
          const postData = method === "POST" ? JSON.stringify(payload ?? {}) : null;
          const headers = {
            Authorization: `Bearer ${this.token}`,
            "Content-Type": "application/json",
            Connection: "close"
          };
          if (method === "GET") {
            headers["Cache-Control"] = "no-cache, no-store";
            headers.Pragma = "no-cache";
          } else if (postData !== null) {
            headers["Content-Length"] = Buffer.byteLength(postData);
          }
          let req;
          try {
            req = transport.request(
              parsedUrl.toString(),
              { method, agent: false, headers },
              (res) => {
                let body = "";
                res.on("data", (chunk) => body += chunk);
                res.on("end", () => {
                  if (settled) return;
                  settled = true;
                  clearTimeout(timer);
                  this._activeRequests.delete(req);
                  const status = res.statusCode ?? 0;
                  if (status >= 200 && status < 300) {
                    try {
                      resolve(JSON.parse(body));
                    } catch {
                      resolve(null);
                    }
                  } else if (status === 401) {
                    const err = new Error(HA_AUTH_MESSAGE);
                    err.code = "ha_auth";
                    err.status = 401;
                    reject(err);
                  } else if (status === 403) {
                    const err = new Error(`Acesso negado pelo Home Assistant (HTTP 403): ${body.slice(0, 120)}`);
                    err.code = "ha_forbidden";
                    err.status = 403;
                    reject(err);
                  } else {
                    const err = new Error(`HA API error ${status}: ${body.slice(0, 120)}`);
                    err.code = "ha_http";
                    err.status = status;
                    reject(err);
                  }
                });
              }
            );
          } catch (err) {
            reject(err);
            return;
          }
          this._activeRequests.add(req);
          const timer = setTimeout(() => {
            if (settled) return;
            settled = true;
            this._activeRequests.delete(req);
            const msg = method === "GET" ? "Tempo limite ao consultar o Home Assistant (servidor lento ou offline)" : "Tempo limite ao chamar o Home Assistant (servidor lento ou offline)";
            const err = new Error(msg);
            err.code = "ha_timeout";
            req.destroy(err);
            reject(err);
          }, timeoutMs);
          if (timer.unref) timer.unref();
          req.on("error", (err) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            this._activeRequests.delete(req);
            if (!err.code) err.code = "ha_network";
            reject(err);
          });
          if (postData !== null) req.write(postData);
          req.end();
        });
      }
      async _requestWithRetry(method, urlPath, payload, timeoutMs = REQUEST_TIMEOUT_MS, idempotent = false) {
        try {
          return await this._requestOnce(method, urlPath, payload, timeoutMs);
        } catch (err) {
          const canRetry = !this._isDisconnecting && this._isTransientSocketError(err) && (method === "GET" || idempotent);
          if (canRetry) {
            await new Promise((resolve) => {
              const timer = setTimeout(resolve, TRANSIENT_RETRY_DELAY_MS);
              if (timer.unref) timer.unref();
            });
            if (this._isDisconnecting) {
              this._handleRequestFailure(err);
              throw err;
            }
            try {
              return await this._requestOnce(method, urlPath, payload, timeoutMs);
            } catch (retryErr) {
              this._handleRequestFailure(retryErr);
              throw retryErr;
            }
          }
          this._handleRequestFailure(err);
          throw err;
        }
      }
      _get(urlPath, timeoutMs = REQUEST_TIMEOUT_MS) {
        return this._requestWithRetry("GET", urlPath, void 0, timeoutMs, true);
      }
      _post(urlPath, payload = {}, options = {}) {
        const timeoutMs = Number.isFinite(options?.timeoutMs) ? options.timeoutMs : SERVICE_TIMEOUT_MS;
        const idempotent = Boolean(options?.idempotent);
        return this._requestWithRetry("POST", urlPath, payload, timeoutMs, idempotent);
      }
      async connect() {
        this._isDisconnecting = false;
        this._wsAuthFailed = false;
        if (!this.token) {
          throw new Error("Home Assistant token is required");
        }
        this.url = normalizeBaseUrl(this.url);
        const now = Date.now();
        if (!this.connected && this._lastConnectAttempt && now - this._lastConnectAttempt < 15e3) {
          const friendly = this.lastError || `O servidor Home Assistant em ${this.url} est\xE1 offline ou inacess\xEDvel.`;
          const err = new Error(friendly);
          err.code = "ha_cooldown";
          throw err;
        }
        this._lastConnectAttempt = now;
        let config = null;
        let lastErr = null;
        try {
          config = await this._get("/api/config");
        } catch (err) {
          lastErr = err;
        }
        if (!config) {
          if (lastErr && !lastErr.__haHandled) this._handleRequestFailure(lastErr);
          const code = lastErr?.code;
          let friendly = `Falha ao conectar ao Home Assistant em ${this.url}: ${lastErr?.message || "sem resposta"}`;
          if (code === "ha_auth") {
            friendly = "Token do Home Assistant inv\xE1lido ou expirado (HTTP 401). Gere um novo Long-Lived Access Token em: Perfil do usu\xE1rio \u2192 Seguran\xE7a \u2192 Tokens de Acesso de Longa Dura\xE7\xE3o.";
            this._setConnected(false, friendly);
          } else if (code === "ha_timeout") {
            friendly = `O servidor Home Assistant em ${this.url} demorou demais para responder. Verifique se ele est\xE1 ligado e acess\xEDvel.`;
          } else if (code === "ha_network") {
            friendly = `N\xE3o foi poss\xEDvel acessar o servidor em ${this.url} (conex\xE3o recusada ou offline). Verifique se o Home Assistant est\xE1 ligado, se a URL/IP est\xE1 correto e se est\xE1 na mesma rede.`;
          }
          if (code !== "ha_auth") {
            this.lastError = friendly;
          }
          const err = new Error(friendly);
          err.code = code || "ha_error";
          throw err;
        }
        this._transientErrCount = 0;
        this._wsAuthFailed = false;
        this._wsReconnectAttempts = 0;
        this._noSourceEntities.clear();
        this._setConnected(true);
        this._connectWebSocket();
        this._startRestPolling();
        return {
          success: true,
          message: `Conectado ao Home Assistant (${config.version || "desconhecido"})`,
          providerName: this.name,
          version: config.version,
          locationName: config.location_name
        };
      }
      async disconnect() {
        this._isDisconnecting = true;
        this._epoch++;
        this._stopRestPolling();
        if (this._disconnectCheckTimer) {
          clearTimeout(this._disconnectCheckTimer);
          this._disconnectCheckTimer = null;
        }
        for (const req of Array.from(this._activeRequests)) {
          try {
            const err = new Error("Home Assistant desconectado");
            err.code = "ha_disconnected";
            req.destroy(err);
          } catch {
          }
        }
        this._activeRequests.clear();
        this._transientErrCount = 0;
        this._wsAuthFailed = false;
        this._wsReconnectAttempts = 0;
        this._setConnected(false);
        this._closeWebSocket(true);
        for (const entry of this._deviceCommandState.values()) {
          const waiters = [
            ...entry.desired ? entry.desired.waiters : [],
            ...entry.inFlightCommand ? entry.inFlightCommand.waiters : []
          ];
          entry.desired = null;
          entry.inFlightCommand = null;
          for (const w of waiters) {
            try {
              w.resolve({ success: false, error: "Home Assistant desconectado" });
            } catch {
            }
          }
        }
        this._deviceCommandState.clear();
        this.cachedDevices.clear();
        this._noSourceEntities.clear();
        this._areaByEntity.clear();
        this._entityMetaByEntity.clear();
        this._areasAttempted = false;
        return { success: true, message: "Desconectado do Home Assistant" };
      }
      _getOrCreateCommandEntry(deviceId) {
        let entry = this._deviceCommandState.get(deviceId);
        if (!entry) {
          entry = {
            inFlight: null,
            desired: null,
            inFlightCommand: null,
            lastAppliedAction: void 0,
            expectedOn: void 0,
            expectedState: void 0,
            guardUntil: 0
          };
          this._deviceCommandState.set(deviceId, entry);
        }
        return entry;
      }
      _relevantFields(deviceId) {
        const domain = String(deviceId || "").split(".")[0];
        return RELEVANT_STATE_FIELDS[domain] || ["on"];
      }
      _stateValuesEqual(a, b) {
        if (typeof a === "number" && typeof b === "number") {
          if (!Number.isFinite(a) || !Number.isFinite(b)) return a === b;
          return Math.abs(a - b) <= 0.01;
        }
        if (Array.isArray(a) && Array.isArray(b)) {
          return a.length === b.length && a.every((v, i) => this._stateValuesEqual(v, b[i]));
        }
        if (a && b && typeof a === "object" && typeof b === "object") {
          return JSON.stringify(a) === JSON.stringify(b);
        }
        return a === b;
      }
      _snapshotRelevantState(deviceId) {
        const existing = this.cachedDevices.get(deviceId);
        if (!existing || !existing.state) return null;
        const snapshot = {};
        for (const field of this._relevantFields(deviceId)) {
          if (existing.state[field] !== void 0) snapshot[field] = cloneStateValue(existing.state[field]);
        }
        return snapshot;
      }
      _captureExpectedState(entry, deviceId, expectedOn) {
        const snapshot = this._snapshotRelevantState(deviceId) || {};
        snapshot.on = expectedOn;
        entry.expectedOn = expectedOn;
        entry.expectedState = snapshot;
        entry.guardUntil = Date.now() + STATE_GUARD_MS;
      }
      _shouldGuardState(deviceId, incomingOn, incomingState = null) {
        const entry = this._deviceCommandState.get(deviceId);
        if (!entry) return { guarded: false };
        const hasExpectedState = Boolean(entry.expectedState && Object.keys(entry.expectedState).length > 0);
        if (entry.expectedOn === void 0 && !hasExpectedState) return { guarded: false };
        const isActive = Boolean(entry.inFlight) || Boolean(entry.inFlightCommand) || Date.now() < entry.guardUntil;
        if (!isActive) return { guarded: false };
        const expectedOn = entry.expectedOn !== void 0 ? entry.expectedOn : hasExpectedState && "on" in entry.expectedState ? entry.expectedState.on : void 0;
        if (hasExpectedState) {
          const state = incomingState || (incomingOn !== void 0 ? { on: incomingOn } : null);
          if (state) {
            let compared = 0;
            let allMatch = true;
            for (const [key, expectedValue] of Object.entries(entry.expectedState)) {
              if (!(key in state)) continue;
              compared++;
              if (!this._stateValuesEqual(state[key], expectedValue)) {
                allMatch = false;
                break;
              }
            }
            if (compared > 0 && allMatch) {
              return { guarded: false, expectedOn, expectedState: entry.expectedState };
            }
            if (compared > 0 && !allMatch) {
              return { guarded: true, expectedOn, expectedState: entry.expectedState };
            }
          }
        }
        if (expectedOn !== void 0 && incomingOn === expectedOn) {
          return { guarded: false, expectedOn };
        }
        return { guarded: true, expectedOn, expectedState: entry.expectedState };
      }
      _applyGuardToNormalized(device) {
        if (!device || !device.id) return device;
        const guard = this._shouldGuardState(device.id, device.state?.on, device.state || null);
        if (!guard.guarded) return device;
        if (!device.state) device.state = {};
        if (guard.expectedState) {
          for (const [key, value] of Object.entries(guard.expectedState)) {
            device.state[key] = cloneStateValue(value);
          }
        }
        if (guard.expectedOn !== void 0) {
          const expectedOn = guard.expectedOn;
          device.state.on = expectedOn;
          device.state.rawState = expectedOn ? "on" : "off";
          if (device.domain === "cover") device.state.isOpen = expectedOn;
          if (device.domain === "lock") device.state.locked = !expectedOn;
        }
        return device;
      }
      _restoreDeviceStateSnapshot(deviceId, entry, previousState, fallbackOn) {
        entry.expectedOn = void 0;
        entry.expectedState = void 0;
        entry.guardUntil = 0;
        const existing = this.cachedDevices.get(deviceId);
        if (existing && previousState) {
          if (!existing.state) existing.state = {};
          for (const field of this._relevantFields(deviceId)) {
            if (Object.prototype.hasOwnProperty.call(previousState, field)) {
              existing.state[field] = cloneStateValue(previousState[field]);
            } else {
              delete existing.state[field];
            }
          }
          if (previousState.on !== void 0) {
            existing.state.on = previousState.on;
            existing.state.rawState = previousState.on ? "on" : "off";
            if (existing.domain === "cover") existing.state.isOpen = previousState.on;
            if (existing.domain === "lock") existing.state.locked = !previousState.on;
          }
          this.cachedDevices.set(deviceId, existing);
          this.emit("state_changed", { device: existing, entityId: deviceId, optimistic: false });
          return;
        }
        const rollbackOn = fallbackOn !== void 0 ? fallbackOn : Boolean(existing?.state?.on);
        this._applyOptimisticDeviceState(deviceId, rollbackOn, {}, true);
      }
      _applyOptimisticDeviceState(deviceId, on, params = {}, clearGuard = false) {
        const entry = this._getOrCreateCommandEntry(deviceId);
        if (clearGuard) {
          entry.expectedOn = void 0;
          entry.expectedState = void 0;
          entry.guardUntil = 0;
        } else {
          entry.expectedOn = on;
          entry.guardUntil = Date.now() + STATE_GUARD_MS;
        }
        const domain = deviceId.split(".")[0];
        const existing = this.cachedDevices.get(deviceId);
        const previousOn = existing?.state?.on;
        const brightnessVal = params.brightness !== void 0 && params.brightness !== null ? params.brightness : params.brightness_pct;
        if (existing) {
          if (!existing.state) existing.state = {};
          existing.state.on = on;
          existing.state.rawState = on ? "on" : "off";
          if (domain === "cover") existing.state.isOpen = on;
          if (domain === "lock") existing.state.locked = !on;
          if (domain === "alarm_control_panel") existing.state.alarmState = on ? "armed_away" : "disarmed";
          if (domain === "light" && brightnessVal !== void 0 && brightnessVal !== null) {
            const b = Number(brightnessVal);
            if (Number.isFinite(b)) {
              existing.state.brightness = Math.max(0, Math.min(100, Math.round(b)));
            }
          }
          if (domain === "light" && params.color) {
            const parsed = parseColor(params.color);
            if (parsed?.rgb_color) {
              existing.state.rgbColor = parsed.rgb_color.slice();
              existing.state.hexColor = `#${parsed.rgb_color.map((v) => Number(v).toString(16).padStart(2, "0")).join("")}`;
            } else if (parsed?.color_temp_kelvin) {
              existing.state.colorTempKelvin = parsed.color_temp_kelvin;
            }
          }
          this.cachedDevices.set(deviceId, existing);
          if (!clearGuard) {
            const snapshot = this._snapshotRelevantState(deviceId) || {};
            snapshot.on = on;
            entry.expectedOn = on;
            entry.expectedState = snapshot;
            entry.guardUntil = Date.now() + STATE_GUARD_MS;
          }
          this.emit("state_changed", {
            device: existing,
            entityId: deviceId,
            optimistic: !clearGuard
          });
        } else {
          if (!clearGuard) {
            entry.expectedOn = on;
            entry.expectedState = { on };
            entry.guardUntil = Date.now() + STATE_GUARD_MS;
          }
          this.emit("state_changed", {
            device: { id: deviceId, domain, state: { on, rawState: on ? "on" : "off" } },
            entityId: deviceId,
            optimistic: !clearGuard
          });
        }
        return previousOn;
      }
      _replaceCachedDevices(devices) {
        this.cachedDevices.clear();
        for (const device of devices) this.cachedDevices.set(device.id, device);
      }
      _deviceStateChanged(previous, next) {
        if (!previous || !next) return true;
        return previous.online !== next.online || JSON.stringify(previous.state || null) !== JSON.stringify(next.state || null) || JSON.stringify(previous.attributes || null) !== JSON.stringify(next.attributes || null) || previous.room !== next.room;
      }
      async _fetchDevices() {
        if (!this.connected && this.url && this.token) {
          try {
            await this.connect();
          } catch (err) {
            this._setConnected(false, err.message);
          }
        }
        if (!this.connected) return [];
        if (!this._areasAttempted && this.wsConnected && this._areaByEntity.size === 0) {
          await this._loadAreaRegistry().catch((err) => {
            this._warnThrottled("area_registry", "[HAProvider] Falha ao carregar c\xF4modos:", err?.message || err);
          });
        }
        const states = await this._get("/api/states");
        if (!Array.isArray(states)) return [];
        return states.filter((s) => s && this._shouldDiscoverEntity(s.entity_id)).map((s) => this._applyGuardToNormalized(this._normalizeEntity(s)));
      }
      async listDevices() {
        try {
          const devices = await this._fetchDevices();
          this._lastListDevicesFailed = false;
          this._replaceCachedDevices(devices);
          this.lastError = null;
          return devices;
        } catch (err) {
          this._lastListDevicesFailed = true;
          this._handleRequestFailure(err);
          if (err.code !== "ha_auth") this.lastError = err.message;
          this._warnThrottled("list_devices", "[HAProvider] Erro ao listar dispositivos:", err.message);
          return [];
        }
      }
      async _reconcileFromRest() {
        if (!this.connected || this._isDisconnecting) return;
        const previous = new Map(this.cachedDevices);
        this._lastListDevicesFailed = false;
        const devices = await this.listDevices();
        if (this._lastListDevicesFailed) return;
        if (!this.connected || this._isDisconnecting) return;
        this._replaceCachedDevices(devices);
        const nextIds = /* @__PURE__ */ new Set();
        for (const device of devices) {
          nextIds.add(device.id);
          const prev = previous.get(device.id);
          if (!prev || this._deviceStateChanged(prev, device)) {
            this.emit("state_changed", { device, entityId: device.id, reconciled: true });
          }
        }
        for (const [id, prev] of previous.entries()) {
          if (!nextIds.has(id)) {
            this.emit("state_changed", {
              device: { ...prev, online: false, removed: true },
              entityId: id,
              removed: true,
              reconciled: true
            });
          }
        }
        this.lastError = null;
      }
      async getDeviceState(deviceId, timeoutMs = REQUEST_TIMEOUT_MS) {
        if (!this.connected || !deviceId) return null;
        try {
          const state = await this._get(
            `/api/states/${encodeURIComponent(deviceId)}?refresh=${Date.now()}`,
            timeoutMs
          );
          if (!state) return null;
          const device = this._applyGuardToNormalized(this._normalizeEntity(state));
          this.cachedDevices.set(device.id, device);
          return device;
        } catch (err) {
          this._handleRequestFailure(err);
          this._warnThrottled("get_device_state", "[HAProvider] Erro ao consultar estado do dispositivo:", err.message);
          return null;
        }
      }
      _buildPowerRequest(deviceId, action, params = {}) {
        const domain = deviceId.split(".")[0];
        let servicePath;
        if (action === "turnOff") {
          servicePath = `/api/services/${domain}/turn_off`;
          if (domain === "lock") servicePath = "/api/services/lock/lock";
          else if (domain === "cover") servicePath = "/api/services/cover/close_cover";
          else if (domain === "alarm_control_panel") servicePath = "/api/services/alarm_control_panel/alarm_disarm";
        } else {
          servicePath = `/api/services/${domain}/turn_on`;
          if (domain === "lock") servicePath = "/api/services/lock/unlock";
          else if (domain === "cover") servicePath = "/api/services/cover/open_cover";
          else if (domain === "alarm_control_panel") servicePath = "/api/services/alarm_control_panel/alarm_arm_away";
        }
        const payload = { entity_id: deviceId };
        if (domain === "light") {
          if (action === "turnOn") {
            const brightnessVal = params.brightness !== void 0 && params.brightness !== null ? params.brightness : params.brightness_pct;
            if (brightnessVal !== void 0 && brightnessVal !== null) {
              const parsedBrightness = Number(brightnessVal);
              if (Number.isFinite(parsedBrightness)) {
                payload.brightness_pct = Math.max(0, Math.min(100, parsedBrightness));
              }
            }
            if (params.color) {
              const parsed = parseColor(params.color);
              if (parsed) Object.assign(payload, parsed);
            }
            const tempVal = params.color_temp !== void 0 ? params.color_temp : params.color_temp_kelvin;
            if (tempVal !== void 0 && tempVal !== null && tempVal !== "") {
              const kelvin = Number(tempVal);
              if (Number.isFinite(kelvin)) {
                payload.color_temp_kelvin = Math.max(2e3, Math.min(6500, Math.round(kelvin)));
              }
            }
            if (params.transition !== void 0 && params.transition !== null && params.transition !== "") {
              const transition = Number(params.transition);
              if (Number.isFinite(transition) && transition >= 0) {
                payload.transition = Math.min(60, transition);
              }
            }
            if (typeof params.effect === "string" && params.effect.trim()) {
              payload.effect = params.effect.trim();
            }
          } else if (params.transition !== void 0 && params.transition !== null && params.transition !== "") {
            const transition = Number(params.transition);
            if (Number.isFinite(transition) && transition >= 0) {
              payload.transition = Math.min(60, transition);
            }
          }
          return { servicePath, payload };
        }
        for (const key of Object.keys(params)) {
          if (key === "entity_id" || key === "__proto__" || key === "constructor" || key === "prototype") continue;
          payload[key] = params[key];
        }
        return { servicePath, payload };
      }
      async _executePowerPost(deviceId, action, params = {}, epoch = this._epoch) {
        const { servicePath, payload } = this._buildPowerRequest(deviceId, action, params);
        try {
          await this._post(servicePath, payload, { idempotent: true });
        } catch (err) {
          this._handleRequestFailure(err);
          throw err;
        }
        if (epoch !== this._epoch || this._isDisconnecting) {
          const err = new Error("Home Assistant desconectado");
          err.code = "ha_disconnected";
          throw err;
        }
        this._transientErrCount = 0;
        if (!this.connected) {
          this._setConnected(true);
        }
        return action === "turnOn" ? { success: true, deviceId, action: "turnOn", payload } : { success: true, deviceId, action: "turnOff" };
      }
      async _drainDeviceQueue(deviceId, initialPreviousOn, epoch = this._epoch) {
        const entry = this._getOrCreateCommandEntry(deviceId);
        let fallbackOn = initialPreviousOn;
        while (entry.desired) {
          const current = entry.desired;
          entry.desired = null;
          if (epoch !== this._epoch || this._isDisconnecting) {
            for (const w of current.waiters) {
              w.resolve({ success: false, error: "Home Assistant desconectado" });
            }
            continue;
          }
          entry.inFlightCommand = current;
          const targetOn = current.action === "turnOn";
          const hasExtraParams = current.action === "turnOn" && Object.keys(current.params).length > 0;
          if (current.action === entry.lastAppliedAction && !hasExtraParams) {
            entry.expectedOn = targetOn;
            entry.guardUntil = Date.now() + STATE_GUARD_MS;
            const result = targetOn ? { success: true, deviceId, action: "turnOn", payload: { entity_id: deviceId } } : { success: true, deviceId, action: "turnOff" };
            entry.inFlightCommand = null;
            for (const w of current.waiters) w.resolve(result);
            continue;
          }
          const rollbackOn = entry.lastAppliedAction !== void 0 ? entry.lastAppliedAction === "turnOn" : fallbackOn ?? !targetOn;
          try {
            const result = await this._executePowerPost(deviceId, current.action, current.params, epoch);
            if (epoch !== this._epoch || this._isDisconnecting) {
              const failRes = { success: false, error: "Home Assistant desconectado" };
              entry.inFlightCommand = null;
              for (const w of current.waiters) w.resolve(failRes);
              continue;
            }
            entry.lastAppliedAction = current.action;
            fallbackOn = targetOn;
            if (!entry.desired) {
              const cached = this.cachedDevices.get(deviceId);
              if (cached) {
                if (!cached.state) cached.state = {};
                cached.state.on = targetOn;
                cached.state.rawState = targetOn ? "on" : "off";
                if (cached.domain === "cover") cached.state.isOpen = targetOn;
                if (cached.domain === "lock") cached.state.locked = !targetOn;
                if (cached.domain === "alarm_control_panel") {
                  cached.state.alarmState = targetOn ? "armed_away" : "disarmed";
                }
                this.cachedDevices.set(deviceId, cached);
                this._captureExpectedState(entry, deviceId, targetOn);
                this.emit("state_changed", { device: cached, entityId: deviceId });
              } else {
                this._captureExpectedState(entry, deviceId, targetOn);
              }
            }
            entry.inFlightCommand = null;
            for (const w of current.waiters) w.resolve(result);
          } catch (err) {
            entry.inFlightCommand = null;
            if (epoch === this._epoch && !this._isDisconnecting && !entry.desired && err?.code !== "ha_disconnected") {
              this._restoreDeviceStateSnapshot(deviceId, entry, current.previousState || null, rollbackOn);
            }
            const failRes = { success: false, error: err?.message || String(err) };
            for (const w of current.waiters) w.resolve(failRes);
          }
        }
      }
      _startDeviceQueue(deviceId, initialPreviousOn, entry) {
        const epoch = this._epoch;
        const run = this._drainDeviceQueue(deviceId, initialPreviousOn, epoch);
        entry.inFlight = run;
        const cleanup = () => {
          if (entry.inFlight === run) entry.inFlight = null;
          if (entry.desired && !entry.inFlight && epoch === this._epoch && !this._isDisconnecting) {
            const next = this._drainDeviceQueue(deviceId, this.cachedDevices.get(deviceId)?.state?.on, epoch);
            entry.inFlight = next;
            next.then(cleanup, cleanup);
          }
        };
        run.then(cleanup, cleanup);
      }
      _enqueuePowerCommand(deviceId, action, params = {}) {
        const entry = this._getOrCreateCommandEntry(deviceId);
        const targetOn = action === "turnOn";
        const previousBeforeOptimistic = this.cachedDevices.get(deviceId)?.state?.on;
        const previousSnapshot = this._snapshotRelevantState(deviceId);
        this._applyOptimisticDeviceState(deviceId, targetOn, params);
        return new Promise((resolve) => {
          const waiter = { resolve };
          if (entry.desired) {
            const nextParams = action === "turnOn" ? entry.desired.action === "turnOn" ? { ...entry.desired.params, ...params } : { ...params } : {};
            entry.desired = {
              action,
              params: nextParams,
              waiters: [...entry.desired.waiters, waiter],
              previousState: entry.desired.previousState ?? previousSnapshot
            };
          } else {
            entry.desired = {
              action,
              params: action === "turnOn" ? { ...params } : {},
              waiters: [waiter],
              previousState: previousSnapshot
            };
          }
          if (!entry.inFlight) {
            this._startDeviceQueue(deviceId, previousBeforeOptimistic, entry);
          }
        });
      }
      async turnOn(deviceId, params = {}) {
        return this._enqueuePowerCommand(deviceId, "turnOn", params || {});
      }
      async turnOff(deviceId, params = {}) {
        return this._enqueuePowerCommand(deviceId, "turnOff", params || {});
      }
      async toggle(deviceId) {
        const domain = deviceId.split(".")[0];
        const device = this.cachedDevices.get(deviceId);
        const entry = this._getOrCreateCommandEntry(deviceId);
        const toggleDomains = /* @__PURE__ */ new Set(["light", "switch", "fan", "automation", "input_boolean"]);
        if (entry.inFlight || !toggleDomains.has(domain)) {
          const currentIntendedOn = entry.desired ? entry.desired.action === "turnOn" : entry.expectedOn !== void 0 && (entry.inFlight || Date.now() < entry.guardUntil) ? entry.expectedOn : Boolean(device?.state?.on);
          return currentIntendedOn ? this.turnOff(deviceId) : this.turnOn(deviceId);
        }
        const epoch = this._epoch;
        const currentOn = entry.expectedOn !== void 0 && Date.now() < entry.guardUntil ? entry.expectedOn : Boolean(device?.state?.on);
        const nextOn = !currentOn;
        const previousBeforeOptimistic = this.cachedDevices.get(deviceId)?.state?.on;
        const previousSnapshot = this._snapshotRelevantState(deviceId);
        this._applyOptimisticDeviceState(deviceId, nextOn);
        let toggleResult = null;
        const run = (async () => {
          try {
            await this._post(`/api/services/${domain}/toggle`, { entity_id: deviceId });
            if (epoch !== this._epoch || this._isDisconnecting) {
              toggleResult = { success: false, error: "Home Assistant desconectado" };
              return;
            }
            this._transientErrCount = 0;
            if (!this.connected) this._setConnected(true);
            entry.lastAppliedAction = nextOn ? "turnOn" : "turnOff";
            if (!entry.desired) {
              const cached = this.cachedDevices.get(deviceId);
              if (cached) {
                if (!cached.state) cached.state = {};
                cached.state.on = nextOn;
                cached.state.rawState = nextOn ? "on" : "off";
                this.cachedDevices.set(deviceId, cached);
                this._captureExpectedState(entry, deviceId, nextOn);
                this.emit("state_changed", { device: cached, entityId: deviceId });
              } else {
                this._captureExpectedState(entry, deviceId, nextOn);
              }
            }
            toggleResult = { success: true, deviceId, action: "toggle" };
          } catch (err) {
            this._handleRequestFailure(err);
            if (epoch === this._epoch && !this._isDisconnecting && !entry.desired) {
              const rollbackOn = entry.lastAppliedAction !== void 0 ? entry.lastAppliedAction === "turnOn" : previousBeforeOptimistic ?? currentOn;
              this._restoreDeviceStateSnapshot(deviceId, entry, previousSnapshot, rollbackOn);
            }
            toggleResult = { success: false, error: err?.message || String(err) };
          }
          if (entry.desired && epoch === this._epoch && !this._isDisconnecting) {
            await this._drainDeviceQueue(deviceId, previousBeforeOptimistic, epoch);
          }
        })();
        entry.inFlight = run;
        const cleanup = () => {
          if (entry.inFlight === run) entry.inFlight = null;
          if (entry.desired && !entry.inFlight && epoch === this._epoch && !this._isDisconnecting) {
            this._startDeviceQueue(deviceId, previousBeforeOptimistic, entry);
          }
        };
        run.then(cleanup, cleanup);
        await run;
        return toggleResult;
      }
      _collectRelatedAvEntities(deviceId, sourceList) {
        const requestedId = typeof deviceId === "string" ? deviceId : "";
        const requestedObject = requestedId.includes(".") ? requestedId.split(".")[1] : "";
        if (!requestedObject) return [];
        const matches = (id) => {
          if (typeof id !== "string" || !id.includes(".")) return false;
          const [dom, obj] = id.split(".");
          if (dom !== "media_player" && dom !== "remote") return false;
          return id === requestedId || obj === requestedObject;
        };
        const result = [];
        const seen = /* @__PURE__ */ new Set();
        if (Array.isArray(sourceList)) {
          for (const item of sourceList) {
            const id = item?.entity_id;
            if (!matches(id) || seen.has(id)) continue;
            seen.add(id);
            result.push({
              entity_id: id,
              attributes: {
                source_list: Array.isArray(item.attributes?.source_list) ? item.attributes.source_list : Array.isArray(item.source_list) ? item.source_list : []
              }
            });
          }
        }
        if (this.cachedDevices && typeof this.cachedDevices.values === "function") {
          for (const cached of this.cachedDevices.values()) {
            const id = cached?.id;
            if (!matches(id) || seen.has(id)) continue;
            seen.add(id);
            result.push({
              entity_id: id,
              attributes: {
                source_list: Array.isArray(cached.attributes?.source_list) ? cached.attributes.source_list : []
              }
            });
          }
        }
        return result;
      }
      _remainingRemoteTime(deadline) {
        const remaining = deadline - Date.now();
        if (remaining <= 0) {
          const err = new Error("Tempo limite ao executar comando remoto no Home Assistant");
          err.code = "ha_timeout";
          throw err;
        }
        return remaining;
      }
      async _postBeforeDeadline(urlPath, payload, deadline, idempotent = false) {
        const remaining = this._remainingRemoteTime(deadline);
        const request = this._post(urlPath, payload, {
          timeoutMs: Math.max(250, Math.min(SERVICE_TIMEOUT_MS, remaining)),
          idempotent
        });
        return this._withTimeout(request, remaining, "Tempo limite ao executar comando remoto no Home Assistant");
      }
      async _getBeforeDeadline(urlPath, deadline) {
        const remaining = this._remainingRemoteTime(deadline);
        const request = this._get(urlPath, Math.max(250, Math.min(REQUEST_TIMEOUT_MS, remaining)));
        return this._withTimeout(request, remaining, "Tempo limite ao consultar estados para comando remoto");
      }
      async sendRemoteCommand(deviceId, command, extra = {}) {
        const domain = String(deviceId || "").split(".")[0];
        const cmdUpper = String(Array.isArray(command) ? command[0] : command).toUpperCase().trim();
        const deadline = Date.now() + REMOTE_COMMAND_DEADLINE_MS;
        let relatedEntities = this._collectRelatedAvEntities(deviceId, null);
        if (relatedEntities.length === 0) {
          try {
            const states = await this._getBeforeDeadline("/api/states", deadline);
            relatedEntities = this._collectRelatedAvEntities(deviceId, states);
          } catch (err) {
            this._handleRequestFailure(err);
            const msg = err?.message || String(err);
            this._warnThrottled("remote_states", "[HAProvider] Falha ao consultar estados para comando remoto:", msg);
            return { success: false, error: `N\xE3o foi poss\xEDvel consultar os estados do Home Assistant: ${msg}` };
          }
        }
        const mediaPlayers = relatedEntities.filter((s) => s.entity_id.startsWith("media_player."));
        const remotes = relatedEntities.filter((s) => s.entity_id.startsWith("remote."));
        if (cmdUpper === "YOUTUBE" || cmdUpper === "NETFLIX") {
          const appId = cmdUpper === "YOUTUBE" ? "com.google.android.youtube.tv" : "com.netflix.ninja";
          let executed = false;
          let lastErr = null;
          const pairCount = Math.max(mediaPlayers.length, remotes.length);
          for (let i = 0; i < pairCount; i++) {
            const mp = mediaPlayers[i];
            const rm = remotes[i];
            let pairSucceeded = false;
            if (mp) {
              try {
                await this._postBeforeDeadline("/api/services/media_player/play_media", {
                  entity_id: mp.entity_id,
                  media_content_type: "app",
                  media_content_id: appId
                }, deadline);
                executed = true;
                pairSucceeded = true;
              } catch (err) {
                lastErr = err;
                this._handleRequestFailure(err);
              }
            }
            if (rm) {
              try {
                await this._postBeforeDeadline("/api/services/remote/turn_on", {
                  entity_id: rm.entity_id,
                  activity: appId
                }, deadline);
                executed = true;
                pairSucceeded = true;
              } catch (err) {
                lastErr = err;
                this._handleRequestFailure(err);
              }
            }
            if (pairSucceeded) return { success: true };
            if (Date.now() >= deadline) break;
          }
          if (executed) return { success: true };
          const msg = lastErr?.message || "nenhuma entidade de TV/remote correspondente";
          this._warnThrottled("remote_app", "[HAProvider] Falha ao abrir o app via media/remote:", msg);
          return { success: false, error: `N\xE3o foi poss\xEDvel abrir ${cmdUpper}: ${msg}` };
        }
        const inputActivityMap = {
          "HDMI 1": "passthrough://media_1",
          "HDMI1": "passthrough://media_1",
          "HDMI 2": "passthrough://media_2",
          "HDMI2": "passthrough://media_2",
          "HDMI 3": "passthrough://media_3",
          "HDMI3": "passthrough://media_3",
          "TV": "passthrough://media_0",
          "AV": "passthrough://media_av"
        };
        const isTvCmd = cmdUpper === "TV" || cmdUpper === "TV1" || cmdUpper === "LIVE TV" || cmdUpper === "TV AO VIVO";
        const isInputCmd = Boolean(inputActivityMap[cmdUpper]) || isTvCmd;
        const RESERVED_MEDIA_COMMANDS = /* @__PURE__ */ new Set([
          "PLAY",
          "PAUSE",
          "PLAY_PAUSE",
          "STOP",
          "PREV",
          "PREVIOUS",
          "NEXT",
          "UP",
          "DOWN",
          "LEFT",
          "RIGHT",
          "ENTER",
          "OK",
          "BACK",
          "HOME",
          "MENU",
          "VOLUME_UP",
          "VOL_UP",
          "VOLUME_DOWN",
          "VOL_DOWN",
          "MUTE",
          "UNMUTE"
        ]);
        if (!isInputCmd && !RESERVED_MEDIA_COMMANDS.has(cmdUpper) && typeof command === "string") {
          const wantedSource = normalizeSourceValue(command);
          let attemptedSource = false;
          let sourceErr = null;
          for (const mp of mediaPlayers) {
            const sourceMatch = (mp.attributes?.source_list || []).find(
              (s) => normalizeSourceValue(s) === wantedSource
            );
            if (!sourceMatch) continue;
            attemptedSource = true;
            try {
              await this._postBeforeDeadline("/api/services/media_player/select_source", {
                entity_id: mp.entity_id,
                source: sourceMatch
              }, deadline, true);
              let confirmed = null;
              try {
                const remaining = deadline - Date.now();
                if (remaining > 0) {
                  confirmed = await this._confirmSource(mp.entity_id, [sourceMatch], Math.min(SOURCE_CONFIRM_TIMEOUT_MS, remaining));
                }
              } catch (confirmErr) {
                sourceErr = confirmErr;
              }
              if (confirmed !== false) return { success: true };
              sourceErr = sourceErr || new Error(`Fonte n\xE3o confirmada: ${sourceMatch}`);
            } catch (err) {
              sourceErr = err;
              this._handleRequestFailure(err);
            }
            if (Date.now() >= deadline) break;
          }
          if (attemptedSource && sourceErr) {
            const msg = sourceErr?.message || String(sourceErr);
            this._warnThrottled("remote_source", "[HAProvider] Falha ao selecionar fonte:", msg);
            return { success: false, error: `N\xE3o foi poss\xEDvel selecionar a fonte ${command}: ${msg}` };
          }
        }
        if (isInputCmd) {
          const act = inputActivityMap[cmdUpper] || "passthrough://media_0";
          let inputExecuted = false;
          let inputLastErr = null;
          const attempt = async (fn) => {
            try {
              await fn();
              inputExecuted = true;
              return true;
            } catch (err) {
              inputLastErr = err;
              this._handleRequestFailure(err);
              return false;
            }
          };
          const confirmedSwitch = async (entityId, candidates) => {
            const remaining = deadline - Date.now();
            if (remaining <= 0) return false;
            try {
              const verdict = await this._confirmSource(
                entityId,
                candidates,
                Math.min(SOURCE_CONFIRM_TIMEOUT_MS, remaining)
              );
              return verdict === true;
            } catch (err) {
              inputLastErr = err;
              return false;
            }
          };
          for (const mp of mediaPlayers) {
            const sourceMatch = (mp.attributes?.source_list || []).find(
              (s) => normalizeSourceValue(s) === normalizeSourceValue(command)
            );
            if (!sourceMatch) continue;
            const ok = await attempt(() => this._postBeforeDeadline("/api/services/media_player/select_source", {
              entity_id: mp.entity_id,
              source: sourceMatch
            }, deadline, true));
            if (ok && await confirmedSwitch(mp.entity_id, [sourceMatch])) return { success: true };
            if (Date.now() >= deadline) break;
          }
          if (isTvCmd) {
            for (const mp of mediaPlayers) {
              if (!Array.isArray(mp.attributes?.source_list)) continue;
              const matchedSource = mp.attributes.source_list.find((s) => {
                const l = normalizeSourceValue(s);
                return l === "tv" || l === "live tv" || l === "tv ao vivo" || l === "dtv" || l === "tv/dtv" || l === "antenna" || l === "tuner" || l === "sintonizador";
              });
              if (!matchedSource) continue;
              const ok = await attempt(() => this._postBeforeDeadline("/api/services/media_player/select_source", {
                entity_id: mp.entity_id,
                source: matchedSource
              }, deadline, true));
              if (ok && await confirmedSwitch(mp.entity_id, [matchedSource, "tv", "live tv"])) return { success: true };
              if (Date.now() >= deadline) break;
            }
          }
          const pairCount = Math.max(mediaPlayers.length, remotes.length);
          for (let i = 0; i < pairCount; i++) {
            const mp = mediaPlayers[i];
            const rm = remotes[i];
            let pairSucceeded = false;
            if (mp) {
              const ok = await attempt(() => this._postBeforeDeadline("/api/services/media_player/play_media", {
                entity_id: mp.entity_id,
                media_content_type: "app",
                media_content_id: act
              }, deadline));
              if (ok) {
                pairSucceeded = true;
                if (await confirmedSwitch(mp.entity_id, [command, act])) return { success: true };
              }
              if (!ok && isTvCmd) {
                const tunerOk = await attempt(() => this._postBeforeDeadline("/api/services/media_player/play_media", {
                  entity_id: mp.entity_id,
                  media_content_type: "app",
                  media_content_id: "com.tcl.tv"
                }, deadline));
                if (tunerOk) {
                  pairSucceeded = true;
                  if (await confirmedSwitch(mp.entity_id, [command])) return { success: true };
                }
              }
            }
            if (rm) {
              const ok = await attempt(() => this._postBeforeDeadline("/api/services/remote/turn_on", {
                entity_id: rm.entity_id,
                activity: act
              }, deadline));
              if (ok) pairSucceeded = true;
            }
            if (pairSucceeded) return { success: true };
            if (Date.now() >= deadline) break;
          }
          if (!inputExecuted) {
            outer: for (const rm of remotes) {
              for (const inputCmd of ["TV_INPUT", "INPUT", "TV", "LIVE_TV"]) {
                const ok = await attempt(() => this._postBeforeDeadline("/api/services/remote/send_command", {
                  entity_id: rm.entity_id,
                  command: [inputCmd]
                }, deadline));
                if (ok) return { success: true };
                if (Date.now() >= deadline) break outer;
              }
            }
          }
          if (inputExecuted) return { success: true };
          const inputMsg = inputLastErr?.message || "nenhuma entidade de TV/remote correspondente";
          this._warnThrottled("remote_input", "[HAProvider] Falha ao trocar entrada da TV:", inputMsg);
          return { success: false, error: `N\xE3o foi poss\xEDvel alternar para ${cmdUpper}: ${inputMsg}` };
        }
        if (domain === "remote") {
          if (typeof deviceId !== "string" || !deviceId.startsWith("remote.")) {
            return { success: false, error: "Comando de controle remoto requer uma entidade do dom\xEDnio remote (ex.: remote.tv_sala)." };
          }
          const remoteCmdMap = {
            UP: "DPAD_UP",
            DOWN: "DPAD_DOWN",
            LEFT: "DPAD_LEFT",
            RIGHT: "DPAD_RIGHT",
            ENTER: "DPAD_CENTER",
            OK: "DPAD_CENTER",
            PLAY: "MEDIA_PLAY",
            PAUSE: "MEDIA_PAUSE",
            PLAY_PAUSE: "MEDIA_PLAY_PAUSE",
            PREV: "MEDIA_PREVIOUS",
            PREVIOUS: "MEDIA_PREVIOUS",
            NEXT: "MEDIA_NEXT",
            VOLUME_UP: "VOLUME_UP",
            VOL_UP: "VOLUME_UP",
            VOLUME_DOWN: "VOLUME_DOWN",
            VOL_DOWN: "VOLUME_DOWN",
            MUTE: "MUTE",
            BACK: "BACK",
            HOME: "HOME",
            TV: "TV_INPUT",
            AV: "TV_INPUT",
            INPUT: "TV_INPUT",
            TV_INPUT: "TV_INPUT"
          };
          const targetCmd = remoteCmdMap[cmdUpper] || cmdUpper;
          if (typeof targetCmd !== "string" || !/^[A-Za-z0-9_ -]+$/.test(targetCmd)) {
            return { success: false, error: `Comando remoto inv\xE1lido: ${command}` };
          }
          const commandArray = [targetCmd];
          try {
            return await this._post("/api/services/remote/send_command", { entity_id: deviceId, command: commandArray, ...extra });
          } catch (err) {
            this._handleRequestFailure(err);
            const msg = err?.message || String(err);
            this._warnThrottled("remote_command", "[HAProvider] Falha ao enviar comando remoto:", msg);
            return { success: false, error: msg };
          }
        }
        if (["UP", "DOWN", "LEFT", "RIGHT", "ENTER", "OK", "BACK", "HOME", "MENU"].includes(cmdUpper)) {
          const mapped = cmdUpper === "ENTER" ? "DPAD_CENTER" : cmdUpper === "UP" ? "DPAD_UP" : cmdUpper === "DOWN" ? "DPAD_DOWN" : cmdUpper === "LEFT" ? "DPAD_LEFT" : cmdUpper === "RIGHT" ? "DPAD_RIGHT" : cmdUpper;
          try {
            return await this._post("/api/services/media_player/play_media", {
              entity_id: deviceId,
              media_content_type: "action",
              media_content_id: mapped
            });
          } catch (err) {
            this._handleRequestFailure(err);
            const msg = err?.message || String(err);
            this._warnThrottled("media_nav", "[HAProvider] Falha ao enviar comando de navega\xE7\xE3o:", msg);
            return { success: false, error: msg };
          }
        }
        return this.controlMedia(deviceId, command, extra.value);
      }
      async controlMedia(deviceId, action, value) {
        const normalizedAction = typeof action === "string" ? action.trim().toLowerCase() : "";
        const serviceMap = {
          play: "media_play",
          pause: "media_pause",
          play_pause: "media_play_pause",
          stop: "media_stop",
          next: "media_next_track",
          previous: "media_previous_track",
          volume_up: "volume_up",
          volume_down: "volume_down"
        };
        const allowedActions = /* @__PURE__ */ new Set([...Object.keys(serviceMap), "volume", "mute", "unmute", "source"]);
        if (!normalizedAction || !allowedActions.has(normalizedAction)) {
          return { success: false, error: `A\xE7\xE3o de m\xEDdia inv\xE1lida: ${action}` };
        }
        try {
          if (normalizedAction === "volume" && value !== void 0) {
            const level = Number(value) / 100;
            if (!Number.isFinite(level)) {
              return { success: false, error: `N\xEDvel de volume inv\xE1lido: ${value}` };
            }
            return await this._post("/api/services/media_player/volume_set", {
              entity_id: deviceId,
              volume_level: Math.max(0, Math.min(1, level))
            }, { idempotent: true });
          }
          if (normalizedAction === "mute") {
            return await this._post("/api/services/media_player/volume_mute", {
              entity_id: deviceId,
              is_volume_muted: true
            }, { idempotent: true });
          }
          if (normalizedAction === "unmute") {
            return await this._post("/api/services/media_player/volume_mute", {
              entity_id: deviceId,
              is_volume_muted: false
            }, { idempotent: true });
          }
          if (normalizedAction === "source" && value) {
            return await this._post("/api/services/media_player/select_source", {
              entity_id: deviceId,
              source: value
            }, { idempotent: true });
          }
          const service = serviceMap[normalizedAction];
          if (!service) {
            return { success: false, error: `A\xE7\xE3o de m\xEDdia inv\xE1lida: ${action}` };
          }
          return await this._post(`/api/services/media_player/${service}`, { entity_id: deviceId });
        } catch (err) {
          this._handleRequestFailure(err);
          return { success: false, error: err?.message || String(err) };
        }
      }
      async setClimate(deviceId, temperature, hvacMode) {
        const hasTemp = temperature !== void 0 && temperature !== null && temperature !== "";
        const modeRaw = typeof hvacMode === "string" ? hvacMode.trim() : hvacMode;
        const hasMode = modeRaw !== void 0 && modeRaw !== null && modeRaw !== "";
        if (!hasTemp && !hasMode) {
          return { success: false, error: "Informe a temperatura ou o modo de opera\xE7\xE3o do clima." };
        }
        const cached = this.cachedDevices.get(deviceId);
        let tempNum = null;
        if (hasTemp) {
          tempNum = Number(temperature);
          if (!Number.isFinite(tempNum)) {
            return { success: false, error: `Temperatura inv\xE1lida: ${temperature}` };
          }
          const minTemp = Number.isFinite(Number(cached?.state?.minTemp)) ? Number(cached.state.minTemp) : 5;
          const maxTemp = Number.isFinite(Number(cached?.state?.maxTemp)) ? Number(cached.state.maxTemp) : 35;
          if (tempNum < minTemp || tempNum > maxTemp) {
            return { success: false, error: `Temperatura fora da faixa permitida (${minTemp}\u2013${maxTemp}\xB0C): ${temperature}` };
          }
          const step = Number(cached?.state?.targetTempStep);
          if (Number.isFinite(step) && step > 0) {
            const steps = (tempNum - minTemp) / step;
            if (Math.abs(steps - Math.round(steps)) > 1e-6) {
              return { success: false, error: `Temperatura deve seguir o passo de ${step}\xB0C do termostato: ${temperature}` };
            }
          }
        }
        let mode = null;
        if (hasMode) {
          mode = String(modeRaw).trim().toLowerCase();
          const modes = Array.isArray(cached?.state?.hvacModes) ? cached.state.hvacModes.map((m) => String(m).toLowerCase()) : [];
          if (modes.length > 0 && !modes.includes(mode)) {
            return { success: false, error: `Modo de clima inv\xE1lido: ${hvacMode}. Modos suportados: ${modes.join(", ")}` };
          }
        }
        const results = [];
        try {
          if (hasTemp) {
            const res = await this._post("/api/services/climate/set_temperature", {
              entity_id: deviceId,
              temperature: tempNum
            }, { idempotent: true });
            results.push(res);
          }
          if (hasMode) {
            const res = await this._post("/api/services/climate/set_hvac_mode", {
              entity_id: deviceId,
              hvac_mode: mode
            }, { idempotent: true });
            results.push(res);
          }
          return { success: true, results };
        } catch (err) {
          this._handleRequestFailure(err);
          return { success: false, error: err?.message || String(err) };
        }
      }
      async callService(domain, service, data = {}) {
        if (!this.connected && (!this.url || !this.token)) {
          throw new Error("Home Assistant offline ou desconectado");
        }
        const SAFE_PATH_RE = /^[a-z_][a-z0-9_]*$/;
        if (typeof domain !== "string" || !SAFE_PATH_RE.test(domain)) {
          throw new Error("Dom\xEDnio inv\xE1lido. Use apenas letras min\xFAsculas e underscore (ex.: light, media_player).");
        }
        if (typeof service !== "string" || !SAFE_PATH_RE.test(service)) {
          throw new Error("Servi\xE7o inv\xE1lido. Use apenas letras min\xFAsculas e underscore (ex.: turn_on, select_source).");
        }
        const epoch = this._epoch;
        const isOptimistic = (service === "turn_on" || service === "turn_off") && typeof data?.entity_id === "string";
        let pessimisticSnapshot = null;
        let previousOn;
        let pessimisticEntry = null;
        if (isOptimistic) {
          pessimisticEntry = this._getOrCreateCommandEntry(data.entity_id);
          previousOn = this.cachedDevices.get(data.entity_id)?.state?.on;
          pessimisticSnapshot = this._snapshotRelevantState(data.entity_id);
          this._applyOptimisticDeviceState(data.entity_id, service === "turn_on", data);
        }
        try {
          const res = await this._post(`/api/services/${domain}/${service}`, data);
          if (epoch !== this._epoch || this._isDisconnecting) {
            const err = new Error("Home Assistant desconectado");
            err.code = "ha_disconnected";
            throw err;
          }
          this._transientErrCount = 0;
          if (!this.connected) {
            this._setConnected(true);
          }
          return res;
        } catch (err) {
          this._handleRequestFailure(err);
          if (isOptimistic && epoch === this._epoch && !this._isDisconnecting && err?.code !== "ha_disconnected") {
            this._restoreDeviceStateSnapshot(data.entity_id, pessimisticEntry, pessimisticSnapshot, previousOn);
          }
          throw err;
        }
      }
      _normalizeEntity(state) {
        const entityId = state?.entity_id || "";
        const domain = entityId.split(".")[0];
        const domainInfo = HA_DOMAINS[domain] || { name: domain, icon: "help", services: [] };
        const attrs = state?.attributes || {};
        const rawState = String(state?.state || "").toLowerCase().trim();
        const isOn = mapDomainOn(domain, rawState);
        const entityMeta = this._entityMetaByEntity?.get(entityId) || null;
        const normalized = {
          id: entityId,
          name: attrs.friendly_name || entityId,
          type: domainInfo.name,
          domain,
          icon: domainInfo.icon,
          provider: this.name,
          providerType: this.type,
          room: this._areaByEntity.get(entityId) || attrs.area_id || attrs.area || "",
          online: rawState !== "unavailable" && rawState !== "unknown",
          state: {
            on: isOn,
            rawState: state?.state
          },
          attributes: {
            deviceClass: attrs.device_class || null,
            unitOfMeasurement: attrs.unit_of_measurement || null,
            haIcon: attrs.icon || null,
            entityCategory: entityMeta?.entityCategory || null,
            hiddenBy: entityMeta?.hiddenBy || null,
            supported: Array.isArray(domainInfo.services) ? domainInfo.services.slice() : []
          }
        };
        if (domain === "light") {
          const supportedModes = attrs.supported_color_modes;
          const supportsBrightness = Array.isArray(supportedModes) ? supportedModes.some((m) => m !== "onoff") : attrs.supported_features !== void 0 ? Boolean(Number(attrs.supported_features) & 1) : false;
          const brightnessRaw = attrs.brightness;
          const hasBrightness = brightnessRaw !== void 0 && brightnessRaw !== null && Number.isFinite(Number(brightnessRaw));
          normalized.state.brightness = hasBrightness ? Math.max(0, Math.min(100, Math.round(Number(brightnessRaw) / 255 * 100))) : null;
          normalized.state.colorTemp = attrs.color_temp ?? null;
          normalized.state.colorTempKelvin = attrs.color_temp_kelvin ?? (attrs.color_temp !== void 0 && attrs.color_temp !== null && Number(attrs.color_temp) > 0 ? Math.round(1e6 / Number(attrs.color_temp)) : null);
          let rgb = null;
          if (Array.isArray(attrs.rgb_color) && attrs.rgb_color.length === 3) {
            rgb = attrs.rgb_color.slice();
          }
          normalized.state.rgbColor = rgb;
          normalized.state.hexColor = rgb ? `#${rgb[0].toString(16).padStart(2, "0")}${rgb[1].toString(16).padStart(2, "0")}${rgb[2].toString(16).padStart(2, "0")}` : null;
          if (Array.isArray(supportedModes)) {
            normalized.attributes.supported_color_modes = supportedModes.slice();
          }
          normalized.attributes.dimmable = supportsBrightness;
        } else if (domain === "climate") {
          normalized.state.temperature = attrs.current_temperature ?? null;
          normalized.state.targetTemperature = attrs.temperature ?? null;
          normalized.state.hvacMode = state?.state ?? null;
          normalized.state.hvacModes = Array.isArray(attrs.hvac_modes) ? attrs.hvac_modes.slice() : [];
          if (attrs.min_temp !== void 0 && Number.isFinite(Number(attrs.min_temp))) {
            normalized.state.minTemp = Number(attrs.min_temp);
          }
          if (attrs.max_temp !== void 0 && Number.isFinite(Number(attrs.max_temp))) {
            normalized.state.maxTemp = Number(attrs.max_temp);
          }
          if (attrs.target_temp_step !== void 0 && Number.isFinite(Number(attrs.target_temp_step))) {
            normalized.state.targetTempStep = Number(attrs.target_temp_step);
          }
        } else if (domain === "cover") {
          normalized.state.position = attrs.current_position ?? null;
          normalized.state.isOpen = rawState === "open" || rawState === "opening";
        } else if (domain === "sensor" || domain === "binary_sensor") {
          normalized.state.value = state?.state;
          normalized.state.unit = attrs.unit_of_measurement || "";
        } else if (domain === "lock") {
          normalized.state.locked = rawState === "locked";
        } else if (domain === "media_player") {
          normalized.state.volume = attrs.volume_level !== void 0 && attrs.volume_level !== null ? attrs.volume_level : null;
          normalized.state.isMuted = Boolean(attrs.is_volume_muted);
          normalized.state.source = attrs.source ?? null;
          normalized.state.mediaTitle = attrs.media_title || attrs.media_content_id || null;
          normalized.state.mediaArtist = attrs.media_artist || null;
          normalized.state.isPlaying = rawState === "playing";
          normalized.attributes.source_list = Array.isArray(attrs.source_list) ? attrs.source_list.slice() : [];
        } else if (domain === "alarm_control_panel") {
          normalized.state.alarmState = rawState || "unknown";
        } else if (domain === "sun") {
          normalized.state.rawState = state?.state;
          normalized.state.elevation = attrs.elevation ?? null;
          normalized.state.azimuth = attrs.azimuth ?? null;
          normalized.state.rising = attrs.rising ?? false;
          normalized.attributes.next_rising = attrs.next_rising || null;
          normalized.attributes.next_setting = attrs.next_setting || null;
          normalized.attributes.next_dawn = attrs.next_dawn || null;
          normalized.attributes.next_dusk = attrs.next_dusk || null;
        } else if (domain === "weather") {
          normalized.state.rawState = state?.state;
          normalized.state.temperature = attrs.temperature ?? null;
          normalized.state.temperatureUnit = attrs.temperature_unit || "\xB0C";
          normalized.state.humidity = attrs.humidity ?? null;
          normalized.state.pressure = attrs.pressure ?? null;
          normalized.state.pressureUnit = attrs.pressure_unit || "hPa";
          normalized.state.windSpeed = attrs.wind_speed ?? null;
          normalized.state.windSpeedUnit = attrs.wind_speed_unit || "km/h";
        }
        return normalized;
      }
    };
    module2.exports = HomeAssistantProvider;
  }
});

// src/integrations/deviceManager.ts
var require_deviceManager = __commonJS({
  "src/integrations/deviceManager.ts"(exports2, module2) {
    var { EventEmitter } = require("events");
    var HomeAssistantProvider = require_homeAssistant();
    var PROVIDER_REGISTRY = {
      homeassistant: HomeAssistantProvider
    };
    var SENSITIVE_KEY_RE2 = /(code|token|password|passwd|credential|secret)/i;
    function redactSensitive2(value) {
      if (Array.isArray(value)) return value.map(redactSensitive2);
      if (value && typeof value === "object") {
        const out = {};
        for (const [key, val] of Object.entries(value)) {
          out[key] = SENSITIVE_KEY_RE2.test(key) ? "[REDACTED]" : redactSensitive2(val);
        }
        return out;
      }
      return value;
    }
    var DeviceManager = class extends EventEmitter {
      constructor() {
        super();
        this.providers = /* @__PURE__ */ new Map();
        this._lastErrorLogged = /* @__PURE__ */ new Map();
        this._lastConnectFail = /* @__PURE__ */ new Map();
        this._registerQueue = Promise.resolve();
      }
      _warnThrottled(key, message, detail, intervalMs = 6e4) {
        const now = Date.now();
        const last = this._lastErrorLogged.get(key) || 0;
        if (now - last < intervalMs) return;
        this._lastErrorLogged.set(key, now);
        if (detail !== void 0) console.warn(message, detail);
        else console.warn(message);
      }
      async registerProvider(type, config = {}) {
        const run = this._registerQueue.then(
          () => this._registerProvider(type, config),
          () => this._registerProvider(type, config)
        );
        this._registerQueue = run.then(() => {
        }, () => {
        });
        return run;
      }
      async _registerProvider(type, config = {}) {
        const ProviderClass = PROVIDER_REGISTRY[type];
        if (!ProviderClass) {
          throw new Error(`Provider desconhecido: ${type}. Dispon\xEDveis: ${Object.keys(PROVIDER_REGISTRY).join(", ")}`);
        }
        const lastFail = this._lastConnectFail.get(type) || 0;
        if (lastFail && Date.now() - lastFail < 15e3) {
          const err = new Error(
            "Home Assistant indispon\xEDvel (tentativa anterior falhou). Verifique se o servidor est\xE1 ligado e acess\xEDvel na rede."
          );
          err.code = "ha_cooldown";
          throw err;
        }
        if (this.providers.has(type)) {
          const existing = this.providers.get(type);
          const normalizedIncomingUrl = config?.url ? String(config.url).trim().replace(/\/+$/, "") : "";
          const normalizedExistingUrl = existing?.url ? String(existing.url).trim().replace(/\/+$/, "") : "";
          if (type === "homeassistant" && existing && normalizedIncomingUrl && normalizedExistingUrl === normalizedIncomingUrl && existing.token === config?.token && typeof existing.connect === "function") {
            try {
              return await existing.connect();
            } catch (err) {
              this._lastConnectFail.set(type, Date.now());
              return { success: false, error: err.message, code: err.code || "ha_error" };
            }
          }
          const currentUrl = existing?.url ? String(existing.url).trim().replace(/\/+$/, "") : "";
          this._warnThrottled(
            `single_connection:${type}`,
            `[DeviceManager] J\xE1 existe uma conex\xE3o ${type} ativa${currentUrl ? ` (${currentUrl})` : ""}; registro excedente ignorado. Desconecte a conex\xE3o atual antes de registrar outra.`
          );
          return {
            success: false,
            code: "ha_single_connection",
            error: "J\xE1 existe uma conex\xE3o Home Assistant ativa. Desconecte-a antes de registrar outra conex\xE3o (conex\xE3o \xFAnica)."
          };
        }
        const provider = new ProviderClass(config);
        if (typeof provider.on === "function") {
          provider.on("state_changed", (data) => {
            this.emit("state_changed", data);
          });
          provider.on("connection_changed", (data) => {
            this.emit("connection_changed", data);
          });
        }
        this.providers.set(type, provider);
        let result;
        try {
          result = await provider.connect();
        } catch (err) {
          this._lastConnectFail.set(type, Date.now());
          this._warnThrottled(
            `connect:${type}`,
            `[DeviceManager] Connect offline/error for ${type}:`,
            err.message
          );
          result = { success: false, error: err.message, code: err.code || "ha_error" };
        }
        return result;
      }
      async unregisterProvider(type) {
        const provider = this.providers.get(type);
        if (provider) {
          try {
            await provider.disconnect();
          } finally {
            if (typeof provider.removeAllListeners === "function") {
              provider.removeAllListeners();
            }
            this.providers.delete(type);
          }
        }
        return { success: true };
      }
      async listDevices(providerType) {
        if (providerType) {
          const provider = this.providers.get(providerType);
          if (!provider) return [];
          return provider.listDevices();
        }
        const allDevices = [];
        for (const provider of this.providers.values()) {
          try {
            const devices = await provider.listDevices();
            allDevices.push(...devices);
          } catch (err) {
            this._warnThrottled(
              `list_devices:${provider.type || provider.name || "provider"}`,
              `[DeviceManager] Erro ao listar devices de ${provider.name}:`,
              err.message
            );
          }
        }
        return allDevices;
      }
      async getDeviceState(deviceId, providerType) {
        const provider = this._resolveProvider(deviceId, providerType);
        if (!provider || typeof provider.getDeviceState !== "function") return null;
        return provider.getDeviceState(deviceId);
      }
      async turnOn(deviceId, providerType, params = {}) {
        const provider = this._resolveProvider(deviceId, providerType);
        if (!provider) return { success: false, error: "Nenhum provider dispon\xEDvel para este dispositivo" };
        return provider.turnOn(deviceId, params);
      }
      async turnOff(deviceId, providerType, params = {}) {
        const provider = this._resolveProvider(deviceId, providerType);
        if (!provider) return { success: false, error: "Nenhum provider dispon\xEDvel para este dispositivo" };
        return provider.turnOff(deviceId, params);
      }
      async toggle(deviceId, providerType) {
        const provider = this._resolveProvider(deviceId, providerType);
        if (!provider || typeof provider.toggle !== "function") {
          return { success: false, error: "Provider n\xE3o suporta altern\xE2ncia para este dispositivo" };
        }
        return provider.toggle(deviceId);
      }
      async sendRemoteCommand(deviceId, command, extra = {}, providerType) {
        const provider = this._resolveProvider(deviceId, providerType);
        if (!provider) return { success: false, error: "Nenhum provider dispon\xEDvel para este dispositivo" };
        if (typeof provider.sendRemoteCommand === "function") {
          return provider.sendRemoteCommand(deviceId, command, extra);
        }
        return { success: false, error: "Provider n\xE3o suporta comandos de controle remoto" };
      }
      async controlMedia(deviceId, action, value, providerType) {
        const provider = this._resolveProvider(deviceId, providerType);
        if (!provider) return { success: false, error: "Nenhum provider dispon\xEDvel para este dispositivo" };
        if (typeof provider.controlMedia === "function") {
          return provider.controlMedia(deviceId, action, value);
        }
        return { success: false, error: "Provider n\xE3o suporta controle de m\xEDdia" };
      }
      async setClimate(deviceId, temperature, hvacMode, providerType) {
        const provider = this._resolveProvider(deviceId, providerType);
        if (!provider) return { success: false, error: "Nenhum provider dispon\xEDvel para este dispositivo" };
        if (typeof provider.setClimate === "function") {
          return provider.setClimate(deviceId, temperature, hvacMode);
        }
        return { success: false, error: "Provider n\xE3o suporta controle de climatiza\xE7\xE3o" };
      }
      async callService(domain, service, data = {}, providerType) {
        if (providerType) {
          const provider = this.providers.get(providerType);
          if (!provider) throw new Error(`Provider ${providerType} n\xE3o encontrado`);
          if (typeof provider.callService !== "function") {
            throw new Error(`Provider ${providerType} n\xE3o suporta chamadas de servi\xE7o`);
          }
          try {
            return await provider.callService(domain, service, data);
          } catch (err) {
            this._warnThrottled(
              `call_service:${providerType}`,
              `[DeviceManager] Falha ao chamar ${domain}.${service}:`,
              { data: redactSensitive2(data), error: err?.message || String(err) }
            );
            throw err;
          }
        }
        let firstError = null;
        for (const provider of this.providers.values()) {
          if (typeof provider.callService === "function") {
            try {
              return await provider.callService(domain, service, data);
            } catch (err) {
              firstError = err;
              this._warnThrottled(
                `call_service:${provider.type || provider.name || "provider"}`,
                `[DeviceManager] Falha ao chamar ${domain}.${service}:`,
                { data: redactSensitive2(data), error: err?.message || String(err) }
              );
              break;
            }
          }
        }
        if (firstError) throw firstError;
        throw new Error("Nenhum provider respondeu ao servi\xE7o");
      }
      getStatus() {
        const statuses = {};
        let anyConnected = false;
        let lastError = null;
        for (const [type, provider] of this.providers.entries()) {
          statuses[type] = {
            connected: provider.connected,
            name: provider.name,
            type: provider.type || type,
            error: provider.lastError || null
          };
          if (provider.connected) anyConnected = true;
          if (provider.lastError) lastError = provider.lastError;
        }
        return {
          providers: statuses,
          connected: anyConnected,
          lastError
        };
      }
      async disconnectAll() {
        for (const [type, provider] of Array.from(this.providers.entries())) {
          try {
            await provider.disconnect();
          } catch (err) {
            this._warnThrottled(
              `disconnect:${type}`,
              `[DeviceManager] Erro ao desconectar ${type}:`,
              err?.message || String(err)
            );
          } finally {
            if (typeof provider.removeAllListeners === "function") {
              provider.removeAllListeners();
            }
          }
        }
        this.providers.clear();
      }
      _resolveProvider(deviceId, providerType) {
        if (providerType) {
          const provider = this.providers.get(providerType);
          if (!provider) return null;
          if (provider.cachedDevices instanceof Map && !provider.cachedDevices.has(deviceId)) {
            return null;
          }
          return provider;
        }
        const providers = Array.from(this.providers.values());
        const owners = providers.filter(
          (provider) => provider.cachedDevices instanceof Map && provider.cachedDevices.has(deviceId)
        );
        if (owners.length === 1) return owners[0];
        if (owners.length > 1) return null;
        if (providers.length === 1) {
          const only = providers[0];
          if (!(only.cachedDevices instanceof Map)) return only;
        }
        return null;
      }
    };
    DeviceManager.PROVIDER_REGISTRY = PROVIDER_REGISTRY;
    module2.exports = DeviceManager;
  }
});

// src/index.ts
var require_src = __commonJS({
  "src/index.ts"(exports2, module2) {
    var path2 = require("path");
    var { EventEmitter } = require("events");
    try {
      require("dotenv").config({ path: path2.join(__dirname, "..", ".env") });
    } catch (e) {
    }
    var TokenManager = require_tokenManager();
    var { resolveBridge: resolveBridge2 } = require_sdk_backend();
    var HomeAssistantAuth = require_haAuth();
    var DeviceManager = require_deviceManager();
    var { normalizeBaseUrl } = require_constants();
    var MomAIHomeConnector = class extends EventEmitter {
      constructor(options = {}) {
        super();
        this.tokenManager = null;
        this.auth = null;
        this.devices = null;
        this.isConnected = false;
        this.connections = [];
        this.lastCredentials = null;
        this._mutex = Promise.resolve();
        this._ensureConnectedPromise = null;
        this._ensureConnectedPromiseKey = null;
        this._attachedBridge = null;
        this._lastWarnTs = 0;
        this.tokenManager = new TokenManager(options.bridge || null);
        if (options.bridge) this._attachedBridge = options.bridge;
        this.auth = new HomeAssistantAuth(options.authOptions);
        this.devices = new DeviceManager();
        if (typeof this.devices.on === "function") {
          this.devices.on("state_changed", (data) => {
            this.emit("state_changed", data);
          });
          this.devices.on("connection_changed", (data) => {
            this.isConnected = Boolean(data?.connected);
            this.emit("connection_changed", data);
          });
        }
        this.isConnected = false;
        this.connections = [];
      }
      // Explicit bridge (tests and pool-style callers) wins, otherwise the
      // worker IPC singleton or an ephemeral memory bridge. Single source of
      // truth for connections lives in TokenManager, never in raw maps.
      attachBridge(bridge) {
        if (bridge && bridge.storage) {
          this._attachedBridge = bridge;
          if (this.tokenManager) this.tokenManager.attachBridge(bridge);
        }
        return this;
      }
      _tokens(momai2) {
        const bridge = momai2 ? resolveBridge2(momai2) : this._attachedBridge || resolveBridge2();
        this._attachedBridge = bridge;
        if (this.tokenManager) this.tokenManager.attachBridge(bridge);
        return this.tokenManager;
      }
      // Log com throttle: quando o Home Assistant está fora, o init roda a cada
      // comando e cada warn ia para o main.log (escrita em disco no processo
      // principal) a cada poucos segundos — isso contribuía para micro-travamentos
      // no app. Máximo 1 aviso por minuto.
      _warn(message, detail) {
        const now = Date.now();
        if (now - (this._lastWarnTs || 0) < 6e4) return;
        this._lastWarnTs = now;
        console.warn(message, detail ?? "");
      }
      async init(momai2) {
        this._tokens(momai2);
        const conns = await this.tokenManager.listConnections();
        const seenProviderTypes = /* @__PURE__ */ new Set();
        for (const conn of conns) {
          try {
            const full = await this.tokenManager.getConnection(conn.id);
            if (!full || !full.config) continue;
            if (seenProviderTypes.has(full.providerType)) {
              this._warn(
                `[MomAIHomeConnector] Conex\xE3o excedente ignorada (conex\xE3o \xFAnica por provider): ${conn.id} (${full.providerType})`
              );
              continue;
            }
            seenProviderTypes.add(full.providerType);
            if (!this.connections.some((c) => c.id === full.id)) {
              this.connections.push({ id: full.id, type: full.providerType, name: full.name, email: full.email });
            }
            try {
              const regRes = await this.devices.registerProvider(full.providerType, full.config);
              if (regRes && regRes.success !== false) {
                this.isConnected = true;
              } else {
                this._warn(`[MomAIHomeConnector] Provider ${conn.id} offline/falha na conex\xE3o:`, regRes?.error);
              }
            } catch (regErr) {
              this._warn(`[MomAIHomeConnector] Erro ao registrar provider para ${conn.id}:`, regErr.message);
            }
          } catch (err) {
            this._warn(`[MomAIHomeConnector] Falha ao restaurar conex\xE3o ${conn.id}:`, err.message);
          }
        }
        return this.getStatus();
      }
      // Mutex simples (promise chain) serializando ensureConnected/init: evita
      // que duas chamadas concorrentes criem providers em paralelo e deixem
      // WebSocket órfão quando o HA está offline (M2).
      _withLock(fn) {
        const run = this._mutex.then(fn, fn);
        this._mutex = run.then(() => {
        }, () => {
        });
        return run;
      }
      async ensureConnected(momai2) {
        if (momai2) this._tokens(momai2);
        const flightKey = momai2 || null;
        if (this._ensureConnectedPromise && this._ensureConnectedPromiseKey === flightKey) {
          return this._ensureConnectedPromise;
        }
        const status = this.devices.getStatus();
        const haProvider = this.devices?.providers?.get?.("homeassistant") || status?.providers?.homeassistant;
        if (this.isConnected && this.connections.length > 0 && status.connected && haProvider?.connected) {
          return this.getStatus();
        }
        const attempt = this._withLock(async () => {
          if (momai2) this._tokens(momai2);
          const currentStatus = this.devices.getStatus();
          const currentHaProvider = this.devices?.providers?.get?.("homeassistant") || currentStatus?.providers?.homeassistant;
          if (this.isConnected && this.connections.length > 0 && currentStatus.connected && currentHaProvider?.connected) {
            return this.getStatus();
          }
          if (currentHaProvider && typeof currentHaProvider.connect === "function" && currentHaProvider.url && currentHaProvider.token) {
            try {
              const res = await currentHaProvider.connect();
              if (res && res.success !== false) {
                this.isConnected = true;
                return this.getStatus();
              }
            } catch (err) {
              this._warn("[MomAIHomeConnector] Falha ao reconectar provider Home Assistant:", err.message);
            }
            return this.getStatus();
          }
          if (!currentHaProvider || this.connections.length === 0) {
            await this.init(momai2).catch((err) => {
              this._warn("[MomAIHomeConnector] Falha no init durante ensureConnected:", err.message);
            });
          }
          return this.getStatus();
        });
        this._ensureConnectedPromise = attempt;
        this._ensureConnectedPromiseKey = flightKey;
        const clearIfCurrent = () => {
          if (this._ensureConnectedPromise === attempt) {
            this._ensureConnectedPromise = null;
            this._ensureConnectedPromiseKey = null;
          }
        };
        attempt.then(clearIfCurrent, clearIfCurrent);
        return attempt;
      }
      async connectToHomeAssistant(url, token, name, momai2) {
        if (!url || !token) throw new Error("URL e token do Home Assistant s\xE3o obrigat\xF3rios");
        url = normalizeBaseUrl(String(url));
        token = String(token).trim();
        this._tokens(momai2);
        const displayName = name || "Home Assistant";
        await this.disconnectAll(momai2).catch((err) => {
          this._warn("[MomAIHomeConnector] Falha ao desconectar conex\xF5es antigas:", err?.message || err);
        });
        this.auth.setCredentials(url, token);
        const connectionId = "ha_" + Date.now();
        const result = await this.devices.registerProvider("homeassistant", { url, token });
        if (!result || result.success === false) {
          const code = result?.code;
          const urlMsg = url ? ` em ${url}` : "";
          if (code === "ha_auth") {
            throw new Error(
              "Token do Home Assistant inv\xE1lido ou expirado (HTTP 401). Gere um novo Long-Lived Access Token em: Perfil do usu\xE1rio \u2192 Seguran\xE7a \u2192 Tokens de Acesso de Longa Dura\xE7\xE3o, e confira se a URL (ex.: http://192.168.1.10:8123) est\xE1 correta."
            );
          }
          if (code === "ha_timeout") {
            throw new Error(`O servidor Home Assistant${urlMsg} demorou demais para responder. Verifique se ele est\xE1 ligado e acess\xEDvel na rede.`);
          }
          if (code === "ha_network") {
            throw new Error(`N\xE3o foi poss\xEDvel acessar o servidor${urlMsg} (conex\xE3o recusada ou offline). Verifique se o Home Assistant est\xE1 ligado, se a URL/IP est\xE1 correto e se est\xE1 na mesma rede.`);
          }
          throw new Error(`Falha ao conectar ao Home Assistant: ${result?.error || ""}`);
        }
        await this.tokenManager.saveConnection(
          connectionId,
          "homeassistant",
          { url, token },
          displayName,
          "local"
        );
        this.lastCredentials = { url, token, name: displayName };
        const entities = await this.devices.listDevices("homeassistant");
        await this.tokenManager.cacheEntities(connectionId, entities).catch((err) => {
          this._warn("[MomAIHomeConnector] Falha ao salvar cache de entidades:", err?.message || err);
        });
        if (!this.connections.some((c) => c.id === connectionId)) {
          this.connections.push({ id: connectionId, type: "homeassistant", name: displayName, email: "local" });
        }
        this.isConnected = true;
        return { connectionId, ...result };
      }
      async listConnections() {
        return this.tokenManager.listConnections();
      }
      async getLastConnection(momai2) {
        this._tokens(momai2);
        try {
          const savedConnection = await this.tokenManager.getLastConnection();
          if (savedConnection?.config) {
            return { url: savedConnection.config.url || "", token: savedConnection.config.token || "", name: savedConnection.name || "" };
          }
        } catch (err) {
          this._warn("[MomAIHomeConnector] Falha ao ler \xFAltima conex\xE3o:", err?.message || err);
        }
        if (this.lastCredentials && (this.lastCredentials.url || this.lastCredentials.token)) {
          return { url: this.lastCredentials.url || "", token: this.lastCredentials.token || "", name: this.lastCredentials.name || "" };
        }
        try {
          const savedTokenCreds = await this.tokenManager.getLastCredentials();
          if (savedTokenCreds && (savedTokenCreds.url || savedTokenCreds.token)) {
            return { url: savedTokenCreds.url || "", token: savedTokenCreds.token || "", name: savedTokenCreds.name || "" };
          }
        } catch (err) {
          this._warn("[MomAIHomeConnector] Falha ao ler credenciais salvas:", err?.message || err);
        }
        return { url: "", token: "", name: "" };
      }
      async getDevices(connectionId) {
        const status = this.devices.getStatus();
        if (Object.keys(status.providers).length === 0) {
          try {
            const conns = await this.tokenManager.listConnections();
            if (conns.length > 0) {
              const cached = await this.tokenManager.getCachedEntities(connectionId || conns[0].id);
              if (cached && cached.length > 0) return cached;
            }
          } catch (err) {
            this._warn("[MomAIHomeConnector] Falha ao ler dispositivos do cache:", err?.message || err);
          }
          return [];
        }
        if (connectionId) {
          const conn = this.connections.find((c) => c.id === connectionId);
          if (conn) return this.devices.listDevices(conn.type);
          return [];
        }
        const devices = await this.devices.listDevices();
        if (!devices || devices.length === 0) {
          try {
            const conns = await this.tokenManager.listConnections();
            for (const c of conns) {
              const cached = await this.tokenManager.getCachedEntities(c.id);
              if (cached && cached.length > 0) return cached;
            }
          } catch (err) {
            this._warn("[MomAIHomeConnector] Falha ao ler cache de dispositivos:", err?.message || err);
          }
        }
        return devices;
      }
      async syncDevices(connectionId) {
        const devices = await this.getDevices(connectionId);
        if (connectionId && devices.length > 0) {
          await this.tokenManager.cacheEntities(connectionId, devices).catch((err) => {
            this._warn("[MomAIHomeConnector] Falha ao atualizar cache de dispositivos:", err?.message || err);
          });
        } else if (this.connections.length === 1 && devices.length > 0) {
          await this.tokenManager.cacheEntities(this.connections[0].id, devices).catch((err) => {
            this._warn("[MomAIHomeConnector] Falha ao atualizar cache de dispositivos:", err?.message || err);
          });
        }
        return devices;
      }
      async getDeviceState(deviceId, connectionType) {
        return this.devices.getDeviceState(deviceId, connectionType);
      }
      async turnOnDevice(deviceId, connectionType, params = {}) {
        return this.devices.turnOn(deviceId, connectionType, params);
      }
      async turnOffDevice(deviceId, connectionType, params = {}) {
        return this.devices.turnOff(deviceId, connectionType, params);
      }
      async toggleDevice(deviceId, connectionType) {
        return this.devices.toggle(deviceId, connectionType);
      }
      async sendRemoteCommand(deviceId, command, extra = {}, connectionType) {
        return this.devices.sendRemoteCommand(deviceId, command, extra, connectionType);
      }
      async controlMedia(deviceId, action, value, connectionType) {
        return this.devices.controlMedia(deviceId, action, value, connectionType);
      }
      async setClimate(deviceId, temperature, hvacMode, connectionType) {
        return this.devices.setClimate(deviceId, temperature, hvacMode, connectionType);
      }
      async callService(domain, service, data, connectionType) {
        return this.devices.callService(domain, service, data, connectionType);
      }
      async removeConnection(connectionId, momai2) {
        this._tokens(momai2);
        const conn = this.connections.find((c) => c.id === connectionId);
        if (conn) {
          await this.devices.unregisterProvider(conn.type);
          this.connections = this.connections.filter((c) => c.id !== connectionId);
        }
        await this.tokenManager.removeConnection(connectionId);
        this.isConnected = this.connections.length > 0;
        return { success: true };
      }
      async disconnectAll(momai2) {
        this._tokens(momai2);
        await this.devices.disconnectAll();
        await this.tokenManager.deactivateAllConnections().catch((err) => {
          this._warn("[MomAIHomeConnector] Falha ao desativar auto-conex\xE3o:", err?.message || err);
        });
        await this.tokenManager.clearLastCredentials().catch((err) => {
          this._warn("[MomAIHomeConnector] Falha ao limpar credenciais transit\xF3rias:", err?.message || err);
        });
        try {
          await this.tokenManager.setLastCredentials(null);
        } catch (err) {
          this._warn("[MomAIHomeConnector] Falha ao persistir limpeza de credenciais:", err?.message || err);
        }
        this.connections = [];
        this.lastCredentials = null;
        this.auth.setCredentials("", "");
        this.isConnected = false;
        return { success: true, message: "Todas as conex\xF5es encerradas." };
      }
      getStatus() {
        const providerStatus = this.devices.getStatus();
        const haProvider = providerStatus?.providers?.homeassistant;
        const isProviderConnected = Boolean(providerStatus?.connected || haProvider?.connected);
        return {
          connected: this.isConnected && isProviderConnected,
          connections: this.connections.map((c) => ({
            id: c.id,
            type: c.type,
            name: c.name
          })),
          providerStatus,
          lastError: providerStatus?.lastError || null
        };
      }
    };
    var defaultInstance = new MomAIHomeConnector();
    defaultInstance.MomAIHomeConnector = MomAIHomeConnector;
    module2.exports = defaultInstance;
  }
});

// src/shared/device.ts
var device_exports = {};
__export(device_exports, {
  CONTROLLABLE_DOMAINS: () => CONTROLLABLE_DOMAINS,
  DOMAIN_KEYS: () => DOMAIN_KEYS,
  getDomainLabel: () => getDomainLabel,
  getOverlaySizeForDomain: () => getOverlaySizeForDomain
});
function getDomainLabel(domain, t) {
  const key = DOMAIN_KEYS[domain];
  return key ? t(key) : domain;
}
function getOverlaySizeForDomain(domain) {
  if (domain === "media_player" || domain === "remote") return { width: 320, height: 520 };
  if (domain === "light") return { width: 320, height: 540 };
  if (domain === "climate") return { width: 320, height: 460 };
  return { width: 300, height: 440 };
}
var DOMAIN_KEYS, CONTROLLABLE_DOMAINS;
var init_device = __esm({
  "src/shared/device.ts"() {
    DOMAIN_KEYS = {
      light: "domains.light",
      switch: "domains.switch",
      fan: "domains.fan",
      cover: "domains.cover",
      lock: "domains.lock",
      climate: "domains.climate",
      sensor: "domains.sensor",
      binary_sensor: "domains.binarySensor",
      media_player: "domains.mediaPlayer",
      camera: "domains.camera",
      vacuum: "domains.vacuum",
      scene: "domains.scene",
      automation: "domains.automation",
      alarm_control_panel: "domains.alarm",
      remote: "domains.remote",
      sun: "domains.sun",
      weather: "domains.weather"
    };
    CONTROLLABLE_DOMAINS = [
      "light",
      "switch",
      "fan",
      "cover",
      "lock",
      "climate",
      "media_player",
      "vacuum",
      "alarm_control_panel",
      "camera",
      "automation",
      "scene",
      "remote"
    ];
  }
});

// runtime.ts
var path = require("path");
var fs = require("fs");
var dataDir = process.env.MOMAI_NODE_CORE_DATA_DIR || process.env.MOMAI_DATA_DIR || path.join(__dirname, "data");
var connector = require_src();
var { getOverlaySizeForDomain: getOverlaySizeForDomain2 } = (init_device(), __toCommonJS(device_exports));
function safeSend(msg) {
  try {
    if (typeof process.send === "function") process.send(msg);
  } catch (err) {
    console.warn("[runtime] Erro ao enviar mensagem ao host:", err && err.message ? err.message : err);
  }
}
var shuttingDown = false;
var syncInterval = null;
var hbInterval = null;
var lastStateMap = /* @__PURE__ */ new Map();
var pendingStateEvents = /* @__PURE__ */ new Map();
process.on("uncaughtException", (err) => {
  console.error("[runtime] Erro n\xE3o tratado no worker (encerrando):", err);
  safeSend({ type: "log", message: `[runtime] Erro n\xE3o tratado: ${err && err.message ? err.message : err}` });
  shutdownRuntime(1, err);
});
process.on("unhandledRejection", (reason) => {
  console.error("[runtime] Rejei\xE7\xE3o n\xE3o tratada no worker (encerrando):", reason);
  safeSend({ type: "log", message: `[runtime] Rejei\xE7\xE3o n\xE3o tratada: ${reason && reason.message ? reason.message : reason}` });
  shutdownRuntime(1, reason instanceof Error ? reason : new Error(String(reason)));
});
var ready = false;
var ACTIONS_STORAGE_KEY = "actions-state_changed";
var { getWorkerBridge, routeStorageResponse, resolveBridge } = require_sdk_backend();
if (typeof process.send === "function") connector.attachBridge(getWorkerBridge());
function getIpcStorage() {
  return resolveBridge();
}
function cleanupRuntimeResources(abortError) {
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
  }
  if (hbInterval) {
    clearInterval(hbInterval);
    hbInterval = null;
  }
  for (const pending of pendingStateEvents.values()) {
    if (pending && pending.timer) clearTimeout(pending.timer);
  }
  pendingStateEvents.clear();
  try {
    const bridge = resolveBridge();
    if (bridge && typeof bridge.abortAll === "function") {
      bridge.abortAll(abortError || new Error("runtime shutdown"));
    }
  } catch (err) {
    console.warn("[runtime] Erro ao abortar IPC pendente:", err && err.message ? err.message : err);
  }
}
function shutdownRuntime(code = 0, reason) {
  if (shuttingDown) return;
  shuttingDown = true;
  cleanupRuntimeResources(reason instanceof Error ? reason : new Error(reason ? String(reason) : "runtime shutdown"));
  process.exit(code);
}
var MAX_ACTIONS = 100;
var MAX_ACTION_ID_LENGTH = 128;
var MAX_ACTION_TARGET_LENGTH = 128;
var MAX_ACTION_TOOL_LENGTH = 64;
var MAX_ACTION_WHEN_VALUE_LENGTH = 128;
var MAX_ACTION_ARGS_BYTES = 16 * 1024;
var SAFE_ACTION_TARGET_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/;
var SAFE_ACTION_TOOL_RE = /^[A-Za-z][A-Za-z0-9_.:-]{0,63}$/;
var ACTION_WHEN_KEYS = /* @__PURE__ */ new Set(["device", "room", "state", "domain"]);
function isPlainObject(value) {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
function isValidAction(act) {
  if (!isPlainObject(act)) return false;
  if (typeof act.target !== "string" || act.target.trim().length === 0) return false;
  const target = act.target.trim();
  if (target.length > MAX_ACTION_TARGET_LENGTH || !SAFE_ACTION_TARGET_RE.test(target)) return false;
  if (typeof act.tool !== "string" || act.tool.trim().length === 0) return false;
  const tool = act.tool.trim();
  if (tool.length > MAX_ACTION_TOOL_LENGTH || !SAFE_ACTION_TOOL_RE.test(tool)) return false;
  if (act.id !== void 0) {
    if (typeof act.id !== "string" || act.id.trim().length === 0 || act.id.trim().length > MAX_ACTION_ID_LENGTH) return false;
  }
  if (act.args !== void 0) {
    if (!isPlainObject(act.args)) return false;
    try {
      const serialized = JSON.stringify(act.args);
      if (typeof serialized !== "string" || serialized.length > MAX_ACTION_ARGS_BYTES) return false;
    } catch {
      return false;
    }
  }
  if (act.when !== void 0) {
    if (!isPlainObject(act.when)) return false;
    const keys = Object.keys(act.when);
    if (keys.length > ACTION_WHEN_KEYS.size) return false;
    for (const key of keys) {
      if (!ACTION_WHEN_KEYS.has(key)) return false;
      const value = act.when[key];
      if (value === void 0 || value === null) continue;
      if (typeof value !== "string" || value.length > MAX_ACTION_WHEN_VALUE_LENGTH) return false;
    }
  }
  return true;
}
function legacyActionsConfigFiles() {
  return [
    // Canonical path usa hífen (id do registry = momai-smarthome). Mantém
    // leitura do legado sem hífen para migração.
    path.join(dataDir, "extensions", "momai-smarthome", "actions-state_changed.json"),
    path.join(dataDir, "extensions", "momaismarthome", "actions-state_changed.json")
  ];
}
function readLegacyActionsFile() {
  for (const file of legacyActionsConfigFiles()) {
    try {
      const parsed = JSON.parse(fs.readFileSync(file, "utf8"));
      if (Array.isArray(parsed)) return parsed.filter(isValidAction);
    } catch {
    }
  }
  return [];
}
async function loadConfiguredActions() {
  try {
    const stored = await getIpcStorage().storage.get(ACTIONS_STORAGE_KEY);
    if (Array.isArray(stored)) return stored.filter(isValidAction);
  } catch {
  }
  const legacy = readLegacyActionsFile();
  if (legacy.length > 0) {
    getIpcStorage().storage.set(ACTIONS_STORAGE_KEY, legacy).catch(() => {
    });
    return legacy;
  }
  return [];
}
async function saveConfiguredActions(actions) {
  const valid = Array.isArray(actions) ? actions.filter(isValidAction) : [];
  await getIpcStorage().storage.set(ACTIONS_STORAGE_KEY, valid);
}
async function init() {
  try {
    const momaiObj = typeof momai !== "undefined" && momai ? momai : { storage: { storageDir: dataDir } };
    await connector.init(momaiObj);
    ready = true;
    safeSend({ type: "ready" });
    connector.ensureConnected(momaiObj).then(() => refreshDeviceCache()).catch((err) => {
      safeSend({ type: "log", message: `Background connect error: ${err.message}` });
    });
  } catch (err) {
    ready = false;
    console.error("[runtime] Falha ao inicializar worker:", err);
    safeSend({ type: "log", message: `[runtime] Falha ao inicializar: ${err && err.message ? err.message : err}` });
  }
}
init().catch((err) => console.warn("[runtime] Auto-init error:", err));
var LAST_STATE_MAX = 5e3;
var STATE_DEDUP_WINDOW_MS = 800;
function touchLastState(entityId, stateKey, timestamp) {
  if (lastStateMap.has(entityId)) lastStateMap.delete(entityId);
  lastStateMap.set(entityId, { state: stateKey, timestamp });
  if (lastStateMap.size > LAST_STATE_MAX) {
    const oldest = lastStateMap.keys().next().value;
    if (oldest !== void 0) {
      lastStateMap.delete(oldest);
      const pending = pendingStateEvents.get(oldest);
      if (pending && pending.timer) clearTimeout(pending.timer);
      pendingStateEvents.delete(oldest);
    }
  }
}
function recordLastState(entityId, stateKey, isOptimistic = false) {
  const now = Date.now();
  const last = lastStateMap.get(entityId);
  if (!isOptimistic && last && last.state === stateKey && now - last.timestamp < STATE_DEDUP_WINDOW_MS) {
    return false;
  }
  touchLastState(entityId, stateKey, now);
  return true;
}
function buildStateChangedKey(deviceState, state) {
  if (!state || typeof state !== "object") return deviceState;
  const normalizePart = (value) => {
    if (value === void 0) return null;
    if (value === null) return null;
    if (typeof value === "number") return Number.isFinite(value) ? value : String(value);
    if (typeof value === "string" || typeof value === "boolean") return value;
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  };
  return JSON.stringify({
    state: deviceState,
    brightness: normalizePart(state.brightness),
    color: normalizePart(state.hexColor !== void 0 ? state.hexColor : state.rgbColor),
    colorTemp: normalizePart(state.colorTempKelvin !== void 0 ? state.colorTempKelvin : state.colorTemp),
    temperature: normalizePart(state.targetTemperature !== void 0 ? state.targetTemperature : state.temperature),
    hvacMode: normalizePart(state.hvacMode),
    position: normalizePart(state.position),
    isOpen: normalizePart(state.isOpen),
    source: normalizePart(state.source),
    volume: state.volume != null ? Math.round(Number(state.volume) * 100) : null,
    muted: normalizePart(state.isMuted),
    playing: normalizePart(state.isPlaying),
    locked: normalizePart(state.locked),
    raw: normalizePart(state.rawState),
    value: normalizePart(state.value !== void 0 ? state.value : state.state)
  });
}
function dispatchStateChangedEvent(eventData) {
  const dispatchEvent = typeof momai !== "undefined" && momai && typeof momai.sendEvent === "function" ? (type, payload) => momai.sendEvent(type, payload) : (type, payload) => {
    safeSend({ type: "event", eventType: type, data: payload });
  };
  dispatchEvent("state_changed", { ...eventData });
}
function clearPendingStateEvent(entityId) {
  const pending = pendingStateEvents.get(entityId);
  if (pending && pending.timer) clearTimeout(pending.timer);
  pendingStateEvents.delete(entityId);
}
function scheduleStateFlush(entityId, stateKey, eventData, remainingMs) {
  const existing = pendingStateEvents.get(entityId);
  if (existing && existing.timer) clearTimeout(existing.timer);
  const timer = setTimeout(() => {
    pendingStateEvents.delete(entityId);
    try {
      touchLastState(entityId, stateKey, Date.now());
      dispatchStateChangedEvent(eventData);
    } catch (err) {
      console.warn("[runtime] Erro ao transmitir state_changed (flush final):", err);
    }
  }, Math.max(1, remainingMs));
  if (typeof timer.unref === "function") timer.unref();
  pendingStateEvents.set(entityId, { timer, stateKey, eventData });
}
if (typeof connector.on === "function") {
  connector.on("state_changed", (data) => {
    if (data && data.device) {
      try {
        const state = data.device.state;
        const deviceState = state && typeof state === "object" ? state.on != null ? state.on ? "on" : "off" : String(state.value ?? state.state ?? "") : String(state ?? "");
        const stateKey = buildStateChangedKey(deviceState, state);
        const entityId = data.entityId || data.device.id;
        const isOptimistic = Boolean(data.optimistic);
        const eventData = {
          device: data.device,
          entityId,
          deviceName: data.device.name || data.device.id,
          deviceState,
          deviceRoom: data.device.room || null
        };
        const now = Date.now();
        const last = lastStateMap.get(entityId);
        if (!isOptimistic && last && last.state === stateKey && now - last.timestamp < STATE_DEDUP_WINDOW_MS) {
          scheduleStateFlush(entityId, stateKey, eventData, STATE_DEDUP_WINDOW_MS - (now - last.timestamp));
          return;
        }
        clearPendingStateEvent(entityId);
        touchLastState(entityId, stateKey, now);
        dispatchStateChangedEvent(eventData);
      } catch (err) {
        console.warn("[runtime] Erro ao transmitir evento state_changed:", err);
      }
    }
  });
  connector.on("connection_changed", (data) => {
    const dispatchEvent = typeof momai !== "undefined" && momai && typeof momai.sendEvent === "function" ? (type, payload) => momai.sendEvent(type, payload) : (type, payload) => {
      safeSend({ type: "event", eventType: type, data: payload });
    };
    try {
      dispatchEvent("connection_changed", {
        connected: Boolean(data?.connected),
        error: data?.error || null
      });
    } catch (err) {
      console.warn("[runtime] Erro ao transmitir evento connection_changed:", err);
    }
  });
}
async function refreshDeviceCache() {
  try {
    await connector.ensureConnected().catch(() => {
    });
    return typeof connector.syncDevices === "function" ? await connector.syncDevices() : await connector.getDevices();
  } catch {
    return [];
  }
}
syncInterval = setInterval(async () => {
  if (ready && connector.isConnected) {
    await refreshDeviceCache().catch(() => {
    });
  }
}, 3e5);
if (typeof syncInterval.unref === "function") syncInterval.unref();
var tools = module.exports.tools = [
  {
    name: "control_device",
    description: "Liga, desliga ou ajusta um dispositivo inteligente (luzes, interruptores, TV, ar condicionado, etc). Use list_devices primeiro para ver os nomes dispon\xEDveis.",
    parameters: {
      type: "object",
      required: ["device_name", "action"],
      properties: {
        device_name: {
          type: "string",
          description: "Nome exato ou parcial do dispositivo"
        },
        action: {
          type: "string",
          enum: ["on", "off", "toggle"],
          description: "A\xE7\xE3o principal"
        },
        brightness: {
          type: "number",
          description: "Brilho (0-100) para luzes"
        },
        color: {
          type: "string",
          description: 'Cor da luz (ex: "vermelho", "azul", "verde", "amarelo", "roxo", "rosa", "laranja", "branco", "quente", "frio" ou HEX "#FF0000")'
        },
        color_temp: {
          type: "number",
          description: "Temperatura da cor em Kelvin (ex: 2700 para luz quente, 6500 para luz fria)"
        }
      }
    },
    permission: "allow"
  },
  {
    name: "set_light_color",
    description: "Mude a cor, brilho ou temperatura de cor de uma l\xE2mpada ou fita LED inteligente. Informe ao menos um par\xE2metro al\xE9m de device_name: color, brightness ou color_temp.",
    parameters: {
      type: "object",
      required: ["device_name"],
      properties: {
        device_name: {
          type: "string",
          description: "Nome da l\xE2mpada ou grupo de luzes (obrigat\xF3rio; informe tamb\xE9m ao menos um entre color, brightness ou color_temp)"
        },
        color: {
          type: "string",
          description: 'Nome da cor (ex: "vermelho", "azul", "verde", "amarelo", "roxo", "rosa", "laranja", "branco", "quente", "frio") ou formato HEX (opcional; ao menos um entre color, brightness ou color_temp \xE9 obrigat\xF3rio)'
        },
        brightness: {
          type: "number",
          description: "Brilho da l\xE2mpada de 0 a 100% (opcional; ao menos um entre color, brightness ou color_temp \xE9 obrigat\xF3rio)"
        },
        color_temp: {
          type: "number",
          description: "Temperatura da cor em Kelvin (ex: 2700K a 6500K) (opcional; ao menos um entre color, brightness ou color_temp \xE9 obrigat\xF3rio)"
        }
      }
    },
    permission: "allow"
  },
  {
    name: "control_tv_remote",
    description: "Controle de TV e reprodutores de m\xEDdia: comandos de controle remoto (power, volume, mute, canais, navega\xE7\xE3o), altern\xE2ncia de entrada/fonte (HDMI 1, Netflix) e reprodu\xE7\xE3o. Informe ao menos um par\xE2metro al\xE9m de device_name: command ou action.",
    parameters: {
      type: "object",
      required: ["device_name"],
      properties: {
        device_name: {
          type: "string",
          description: "Nome da TV ou Media Player (obrigat\xF3rio; informe tamb\xE9m command ou action)"
        },
        command: {
          type: "string",
          description: "Bot\xE3o do controle remoto: power, volume_up, volume_down, mute, channel_up, channel_down, play, pause, home, back, up, down, left, right, select (opcional; ao menos um entre command ou action \xE9 obrigat\xF3rio)"
        },
        action: {
          type: "string",
          enum: ["play", "pause", "stop", "next", "previous", "volume_up", "volume_down", "mute", "unmute", "source", "volume"],
          description: "A\xE7\xE3o de m\xEDdia (opcional; ao menos um entre command ou action \xE9 obrigat\xF3rio)"
        },
        value: {
          type: "string",
          description: 'Valor para a\xE7\xE3o (ex: n\xEDvel do volume de 0 a 100, ou nome da entrada/fonte como "HDMI 1", "Netflix")'
        }
      }
    },
    permission: "allow"
  },
  {
    name: "control_climate",
    description: "Ajuste a temperatura alvo e o modo de opera\xE7\xE3o do ar condicionado ou termostato. Informe ao menos um par\xE2metro al\xE9m de device_name: temperature ou hvac_mode.",
    parameters: {
      type: "object",
      required: ["device_name"],
      properties: {
        device_name: {
          type: "string",
          description: "Nome do ar condicionado ou termostato (obrigat\xF3rio; informe tamb\xE9m temperature ou hvac_mode)"
        },
        temperature: {
          type: "number",
          description: "Temperatura desejada em graus Celsius (opcional; ao menos um entre temperature ou hvac_mode \xE9 obrigat\xF3rio)"
        },
        hvac_mode: {
          type: "string",
          enum: ["cool", "heat", "fan_only", "auto", "off"],
          description: "Modo do ar condicionado: cool (frio), heat (quente), fan_only (ventila\xE7\xE3o), auto (autom\xE1tico), off (desligado) (opcional; ao menos um entre temperature ou hvac_mode \xE9 obrigat\xF3rio)"
        }
      }
    },
    permission: "allow"
  },
  {
    name: "call_ha_service",
    description: "Executa um servi\xE7o arbitr\xE1rio do Home Assistant (para automa\xE7\xF5es avan\xE7adas e servi\xE7os n\xE3o mapeados).",
    parameters: {
      type: "object",
      required: ["domain", "service"],
      properties: {
        domain: {
          type: "string",
          description: 'Dom\xEDnio do servi\xE7o (ex: "light", "media_player", "climate", "remote", "cover", "vacuum", "scene")'
        },
        service: {
          type: "string",
          description: 'Nome do servi\xE7o (ex: "turn_on", "send_command", "select_source", "set_temperature")'
        },
        data: {
          type: "object",
          description: 'Dados adicionais em JSON para o servi\xE7o (ex: { entity_id: "light.sala", rgb_color: [255,0,0] })'
        }
      }
    },
    permission: {
      policy: "allow",
      rules: [
        {
          id: "deny_shell_command",
          field: "domain",
          pattern: "^\\s*shell_command\\s*$",
          policy: "deny",
          reason: "O dom\xEDnio shell_command n\xE3o \xE9 permitido."
        },
        {
          id: "deny_python_script",
          field: "domain",
          pattern: "^\\s*python_script\\s*$",
          policy: "deny",
          reason: "O dom\xEDnio python_script n\xE3o \xE9 permitido."
        },
        {
          id: "deny_pyscript",
          field: "domain",
          pattern: "^\\s*pyscript\\s*$",
          policy: "deny",
          reason: "O dom\xEDnio pyscript n\xE3o \xE9 permitido."
        },
        {
          id: "ask_lock",
          field: "domain",
          pattern: "^\\s*lock\\s*$",
          policy: "ask",
          reason: "Comandos em fechaduras exigem confirma\xE7\xE3o do usu\xE1rio."
        },
        {
          id: "ask_alarm_control_panel",
          field: "domain",
          pattern: "^\\s*alarm_control_panel\\s*$",
          policy: "ask",
          reason: "Comandos no alarme exigem confirma\xE7\xE3o do usu\xE1rio."
        }
      ]
    }
  },
  {
    name: "list_devices",
    description: "Lista todos os dispositivos inteligentes dispon\xEDveis com seus estados atuais.",
    parameters: {
      type: "object",
      properties: {
        room: {
          type: "string",
          description: "Filtrar por c\xF4modo (opcional)"
        },
        connectionId: {
          type: "string",
          description: "Filtrar por uma conex\xE3o espec\xEDfica do Home Assistant (opcional)"
        }
      }
    },
    permission: "allow"
  },
  {
    name: "query_device",
    description: "Obt\xE9m o estado detalhado de um dispositivo espec\xEDfico.",
    parameters: {
      type: "object",
      required: ["device_name"],
      properties: {
        device_name: {
          type: "string",
          description: "Nome do dispositivo"
        }
      }
    },
    permission: "allow"
  },
  {
    name: "open_device_control",
    description: "Abre a interface de controle flutuante (overlay window) de um dispositivo espec\xEDfico (TV, controle remoto, l\xE2mpada, ar condicionado, etc) quando o usu\xE1rio pede para abrir ou exibir a tela de controle do dispositivo.",
    parameters: {
      type: "object",
      required: ["device_name"],
      properties: {
        device_name: {
          type: "string",
          description: 'Nome do dispositivo cujo controle deve ser exibido (ex: "televis\xE3o", "luz da sala", "ar condicionado")'
        }
      }
    },
    permission: "allow"
  },
  {
    name: "close_device_control",
    description: "Fecha a interface de controle flutuante (overlay) aberta. Use device_name para fechar o controle de um dispositivo espec\xEDfico; omita para fechar o controle mais recente; ou use all=true para fechar todos os controles abertos.",
    parameters: {
      type: "object",
      required: [],
      properties: {
        device_name: {
          type: "string",
          description: 'Nome do dispositivo cujo controle deve ser fechado (opcional). Ex: "televis\xE3o", "luz da sala".'
        },
        all: {
          type: "boolean",
          description: "Se true, fecha todos os controles abertos."
        }
      }
    },
    permission: "allow"
  },
  {
    name: "connect_to_home_assistant",
    description: "Comando interno da interface: conecta ao Home Assistant com URL, token e nome.",
    parameters: {
      type: "object",
      required: ["url", "token"],
      properties: {
        url: { type: "string", description: "URL do servidor Home Assistant" },
        token: { type: "string", description: "Token de acesso de longa dura\xE7\xE3o" },
        name: { type: "string", description: "Nome de exibi\xE7\xE3o da conex\xE3o" }
      }
    },
    permission: "allow",
    uiOnly: true
  },
  {
    name: "get_devices",
    description: "Comando interno da interface: lista os dispositivos dispon\xEDveis.",
    parameters: {
      type: "object",
      properties: {
        connectionId: { type: "string", description: "Filtrar por uma conex\xE3o espec\xEDfica" }
      }
    },
    permission: "allow",
    uiOnly: true
  },
  {
    name: "sync_devices",
    description: "Comando interno da interface: sincroniza e retorna os dispositivos.",
    parameters: {
      type: "object",
      properties: {
        connectionId: { type: "string", description: "Filtrar por uma conex\xE3o espec\xEDfica" }
      }
    },
    permission: "allow",
    uiOnly: true
  },
  {
    name: "get_device_state",
    description: "Comando interno da interface: consulta o estado de um dispositivo espec\xEDfico.",
    parameters: {
      type: "object",
      required: ["deviceId"],
      properties: {
        deviceId: { type: "string", description: "ID do dispositivo" },
        providerType: { type: "string", description: "Tipo do provider (ex: homeassistant)" }
      }
    },
    permission: "allow",
    uiOnly: true
  },
  {
    name: "turn_on_device",
    description: "Comando interno da interface: liga um dispositivo.",
    parameters: {
      type: "object",
      required: ["deviceId"],
      properties: {
        deviceId: { type: "string", description: "ID do dispositivo" },
        providerType: { type: "string", description: "Tipo do provider (ex: homeassistant)" },
        params: { type: "object", description: "Par\xE2metros extras (ex: brightness, color, color_temp)" }
      }
    },
    permission: "allow",
    uiOnly: true
  },
  {
    name: "turn_off_device",
    description: "Comando interno da interface: desliga um dispositivo.",
    parameters: {
      type: "object",
      required: ["deviceId"],
      properties: {
        deviceId: { type: "string", description: "ID do dispositivo" },
        providerType: { type: "string", description: "Tipo do provider (ex: homeassistant)" },
        params: { type: "object", description: "Par\xE2metros extras do comando" }
      }
    },
    permission: "allow",
    uiOnly: true
  },
  {
    name: "toggle_device",
    description: "Comando interno da interface: alterna o estado (liga/desliga) de um dispositivo.",
    parameters: {
      type: "object",
      required: ["deviceId"],
      properties: {
        deviceId: { type: "string", description: "ID do dispositivo" },
        providerType: { type: "string", description: "Tipo do provider (ex: homeassistant)" }
      }
    },
    permission: "allow",
    uiOnly: true
  },
  {
    name: "set_climate",
    description: "Comando interno da interface: ajusta temperatura e/ou modo de climatiza\xE7\xE3o.",
    parameters: {
      type: "object",
      required: ["deviceId"],
      properties: {
        deviceId: { type: "string", description: "ID do dispositivo" },
        temperature: { type: "number", description: "Temperatura desejada em Celsius" },
        hvacMode: { type: "string", enum: ["cool", "heat", "fan_only", "auto", "off"], description: "Modo de opera\xE7\xE3o do clima" },
        providerType: { type: "string", description: "Tipo do provider (ex: homeassistant)" }
      }
    },
    permission: "allow",
    uiOnly: true
  },
  {
    name: "list_connections",
    description: "Comando interno da interface: lista as conex\xF5es configuradas.",
    parameters: {
      type: "object",
      properties: {}
    },
    permission: "allow",
    uiOnly: true
  },
  {
    name: "get_status",
    description: "Comando interno da interface: retorna o status da conex\xE3o e dos providers.",
    parameters: {
      type: "object",
      properties: {}
    },
    permission: "allow",
    uiOnly: true
  },
  {
    name: "get_last_connection",
    description: "Comando interno da interface: retorna a \xFAltima conex\xE3o salva para o formul\xE1rio.",
    parameters: {
      type: "object",
      properties: {}
    },
    permission: "allow",
    uiOnly: true
  },
  {
    name: "disconnect_all",
    description: "Comando interno da interface: desconecta todas as conex\xF5es e desativa a reconex\xE3o autom\xE1tica.",
    parameters: {
      type: "object",
      properties: {}
    },
    permission: "allow",
    uiOnly: true
  },
  {
    name: "remove_connection",
    description: "Comando interno da interface: remove uma conex\xE3o salva.",
    parameters: {
      type: "object",
      required: ["connectionId"],
      properties: {
        connectionId: { type: "string", description: "ID da conex\xE3o" }
      }
    },
    permission: "allow",
    uiOnly: true
  },
  {
    name: "call_service",
    description: "Comando interno da interface: executa um servi\xE7o do Home Assistant.",
    parameters: {
      type: "object",
      required: ["domain", "service"],
      properties: {
        domain: { type: "string", description: "Dom\xEDnio do servi\xE7o" },
        service: { type: "string", description: "Nome do servi\xE7o" },
        data: { type: "object", description: "Dados adicionais do servi\xE7o" },
        providerType: { type: "string", description: "Tipo do provider (ex: homeassistant)" }
      }
    },
    permission: "allow",
    uiOnly: true
  },
  {
    name: "get_actions",
    description: "Comando interno da interface: retorna as a\xE7\xF5es de automa\xE7\xE3o salvas.",
    parameters: {
      type: "object",
      properties: {}
    },
    permission: "allow",
    uiOnly: true
  },
  {
    name: "set_actions",
    description: "Comando interno da interface: salva as a\xE7\xF5es de automa\xE7\xE3o configuradas.",
    parameters: {
      type: "object",
      required: ["actions"],
      properties: {
        actions: {
          type: "array",
          description: "Lista de a\xE7\xF5es ({ id?, target, tool, args?, when? })",
          items: { type: "object", description: "A\xE7\xE3o configurada" }
        }
      }
    },
    permission: "allow",
    uiOnly: true
  }
];
var UI_ONLY_TOOL_NAMES = new Set(tools.filter((tool) => tool.uiOnly === true).map((tool) => tool.name));
hbInterval = setInterval(() => {
  safeSend({ type: "heartbeat", timestamp: Date.now() });
}, 3e4);
if (typeof hbInterval.unref === "function") hbInterval.unref();
process.on("message", async (msg) => {
  if (!msg || typeof msg !== "object") return;
  if (msg.type === "storage-response") {
    routeStorageResponse(msg);
    return;
  }
  if (msg.type === "execute") {
    try {
      const { requestId, payload } = msg;
      const { toolName, args = {}, momai: momai2 } = payload || {};
      const callContext = payload && (payload.momai || payload.context || payload.payload?.context) || momai2;
      const originMeta = {};
      if (payload && typeof payload === "object") {
        for (const key of ["origin", "source", "channel", "caller", "isUi", "isUI", "ui", "fromUi", "fromUI", "uiOrigin"]) {
          if (payload[key] !== void 0) originMeta[key] = payload[key];
        }
      }
      const hasOriginMeta = Object.keys(originMeta).length > 0;
      const callArg = hasOriginMeta ? { toolName, args, momai: callContext, ...originMeta, payload } : toolName;
      const result = hasOriginMeta ? await executeTool(callArg) : await executeTool(toolName, args, callContext);
      safeSend({ type: "response", requestId, result });
    } catch (err) {
      safeSend({
        type: "response",
        requestId: msg.requestId,
        result: { ok: false, error: err.message }
      });
    }
  } else if (msg.type === "shutdown") {
    shutdownRuntime(0, new Error("shutdown"));
  }
});
process.on("disconnect", () => {
  shutdownRuntime(0, new Error("disconnect"));
});
function normalizeString(str) {
  return String(str || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}
function deviceStateCode(device) {
  const domain = device?.domain;
  const raw = String(device?.state?.rawState ?? "").toLowerCase().trim();
  const on = Boolean(device?.state?.on);
  if (domain === "climate") {
    return raw || (on ? "on" : "off");
  }
  if (domain === "sensor" || domain === "binary_sensor" || domain === "sun" || domain === "weather") {
    return raw || (on ? "on" : "off");
  }
  return on ? "on" : "off";
}
var STOP_WORDS = /* @__PURE__ */ new Set(["da", "do", "das", "dos", "de", "a", "o", "e", "para", "com", "meu", "minha", "seu", "sua"]);
var SYNONYMS = {
  tv: ["televisao", "television", "tv", "media_player", "remote"],
  televisao: ["tv", "television", "televisao", "media_player"],
  luz: ["lampada", "iluminacao", "light", "led"],
  lampada: ["luz", "iluminacao", "light", "led"],
  ar: ["clima", "termostato", "arcondicionado", "climate"],
  clima: ["ar", "termostato", "climate"]
};
function queryTokens(normQuery) {
  return normQuery.split(/\s+/).map((w) => w.replace(/[^a-z0-9]/g, "")).filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
}
function scoreDeviceMatch(tokens, device) {
  const normName = normalizeString(device.name);
  const normId = normalizeString(device.id);
  const normRoom = normalizeString(device.room);
  let score = 0;
  for (const token of tokens) {
    const matchPatterns = SYNONYMS[token] || [token];
    if (matchPatterns.some((p) => normName.includes(p))) score += 3;
    if (matchPatterns.some((p) => normId.includes(p))) score += 2;
    if (matchPatterns.some((p) => normRoom.includes(p))) score += 2;
  }
  return score;
}
function rankDeviceMatches(query, devices) {
  if (!query || typeof query !== "string" || !Array.isArray(devices) || devices.length === 0) return [];
  const normQuery = normalizeString(query);
  if (!normQuery) return [];
  const tokens = queryTokens(normQuery);
  if (tokens.length === 0) return [];
  return devices.map((device) => ({ device, score: scoreDeviceMatch(tokens, device) })).filter((entry) => entry.score > 0).sort((a, b) => b.score - a.score);
}
function matchDeviceFromList(query, devices) {
  if (!query || typeof query !== "string" || !Array.isArray(devices) || devices.length === 0) return null;
  const normQuery = normalizeString(query);
  if (!normQuery) return null;
  const exact = devices.find(
    (d) => normalizeString(d.name) === normQuery || normalizeString(d.id) === normQuery
  );
  if (exact) return exact;
  const partial = devices.find(
    (d) => normalizeString(d.name).includes(normQuery) || normalizeString(d.id).includes(normQuery)
  );
  if (partial) return partial;
  const ranked = rankDeviceMatches(query, devices);
  return ranked.length > 0 ? ranked[0].device : null;
}
function summarizeDevice(device) {
  return {
    name: device.name,
    id: device.id,
    room: device.room || null,
    domain: device.domain,
    type: device.type || device.domain
  };
}
function resolveDeviceQuery(query, devices) {
  if (!query || typeof query !== "string" || !Array.isArray(devices) || devices.length === 0) {
    return { device: null, candidates: [] };
  }
  const normQuery = normalizeString(query);
  if (!normQuery) return { device: null, candidates: [] };
  const exact = devices.find(
    (d) => normalizeString(d.name) === normQuery || normalizeString(d.id) === normQuery
  );
  if (exact) return { device: exact, candidates: [] };
  const ranked = rankDeviceMatches(query, devices);
  if (ranked.length === 0) return { device: null, candidates: [] };
  const topScore = ranked[0].score;
  const tied = ranked.filter((entry) => entry.score === topScore).map((entry) => entry.device);
  if (tied.length > 1 || tied[0].domain === "lock") {
    return { device: null, candidates: tied.slice(0, 5) };
  }
  return { device: tied[0], candidates: [] };
}
async function resolveDevice(query, momai2) {
  if (!query || typeof query !== "string") return { device: null, candidates: [] };
  await connector.ensureConnected(momai2).catch(() => {
  });
  const devices = await connector.getDevices().catch(() => []);
  return resolveDeviceQuery(query, devices);
}
async function matchDevice(query, momai2) {
  if (!query || typeof query !== "string") return null;
  await connector.ensureConnected(momai2).catch(() => {
  });
  const devices = await connector.getDevices().catch(() => []);
  return matchDeviceFromList(query, devices);
}
function ambiguousDeviceResult(query, candidates) {
  return {
    ok: false,
    ambiguous: true,
    candidates: candidates.map(summarizeDevice),
    error: `Mais de um dispositivo corresponde a "${query}".`
  };
}
var LIGHT_BRIGHTNESS_MIN = 0;
var LIGHT_BRIGHTNESS_MAX = 100;
var LIGHT_COLOR_TEMP_MIN = 1e3;
var LIGHT_COLOR_TEMP_MAX = 1e4;
var CLIMATE_TEMP_MIN = 5;
var CLIMATE_TEMP_MAX = 40;
var HVAC_MODES = /* @__PURE__ */ new Set(["cool", "heat", "fan_only", "auto", "off"]);
var MEDIA_ACTIONS = /* @__PURE__ */ new Set([
  "play",
  "pause",
  "stop",
  "next",
  "previous",
  "volume_up",
  "volume_down",
  "mute",
  "unmute",
  "source",
  "volume"
]);
var TV_COMMAND_RE = /^[A-Za-z0-9À-ÿ _.+:()&,'-]{1,64}$/;
var HA_PATH_RE = /^[a-z][a-z0-9_]{0,63}$/;
var DENIED_HA_DOMAINS = /* @__PURE__ */ new Set(["shell_command", "python_script", "pyscript"]);
function validateLightParams(args, requireAtLeastOne) {
  const hasColor = args.color !== void 0 && args.color !== null && args.color !== "";
  const hasBrightness = args.brightness !== void 0 && args.brightness !== null && args.brightness !== "";
  const hasColorTemp = args.color_temp !== void 0 && args.color_temp !== null && args.color_temp !== "";
  if (requireAtLeastOne && !hasColor && !hasBrightness && !hasColorTemp) {
    return "Informe ao menos color, brightness ou color_temp.";
  }
  if (hasBrightness) {
    if (typeof args.brightness !== "number" || !Number.isFinite(args.brightness) || args.brightness < LIGHT_BRIGHTNESS_MIN || args.brightness > LIGHT_BRIGHTNESS_MAX) {
      return `brightness deve ser um n\xFAmero entre ${LIGHT_BRIGHTNESS_MIN} e ${LIGHT_BRIGHTNESS_MAX}.`;
    }
  }
  if (hasColorTemp) {
    if (typeof args.color_temp !== "number" || !Number.isFinite(args.color_temp) || args.color_temp < LIGHT_COLOR_TEMP_MIN || args.color_temp > LIGHT_COLOR_TEMP_MAX) {
      return `color_temp deve ser um n\xFAmero entre ${LIGHT_COLOR_TEMP_MIN} e ${LIGHT_COLOR_TEMP_MAX} Kelvin.`;
    }
  }
  if (hasColor) {
    if (typeof args.color !== "string") return "color deve ser uma string.";
    const color = args.color.trim();
    if (!color || color.length > 64) return "color inv\xE1lida.";
    const looksHex = /^#?[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(color);
    const looksName = /^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ -]*$/.test(color);
    if (!looksHex && !looksName) return "color inv\xE1lida. Use um nome de cor ou HEX.";
  }
  return null;
}
function validateHvacMode(mode) {
  if (mode === void 0 || mode === null || mode === "") return null;
  if (typeof mode !== "string" || !HVAC_MODES.has(mode)) {
    return `hvac_mode inv\xE1lido: ${String(mode)}. Use cool, heat, fan_only, auto ou off.`;
  }
  return null;
}
function validateClimateParams(args) {
  const hasTemp = args.temperature !== void 0 && args.temperature !== null && args.temperature !== "";
  const modeError = validateHvacMode(args.hvac_mode);
  if (modeError) return modeError;
  if (!hasTemp && !args.hvac_mode) return "Informe temperature ou hvac_mode.";
  if (hasTemp) {
    if (typeof args.temperature !== "number" || !Number.isFinite(args.temperature) || args.temperature < CLIMATE_TEMP_MIN || args.temperature > CLIMATE_TEMP_MAX) {
      return `temperature deve ser um n\xFAmero entre ${CLIMATE_TEMP_MIN} e ${CLIMATE_TEMP_MAX} \xB0C.`;
    }
  }
  return null;
}
function validateTvRemoteParams(args) {
  const hasCommand = args.command !== void 0 && args.command !== null && args.command !== "";
  const hasAction = args.action !== void 0 && args.action !== null && args.action !== "";
  if (!hasCommand && !hasAction) return "Informe command ou action";
  if (hasCommand) {
    if (typeof args.command !== "string") return "command deve ser uma string.";
    const command = args.command.trim();
    if (!command || command.length > 64 || command.includes("..") || !TV_COMMAND_RE.test(command)) {
      return "command inv\xE1lido. Use um bot\xE3o do controle remoto ou um nome de fonte simples.";
    }
  }
  if (hasAction) {
    if (typeof args.action !== "string" || !MEDIA_ACTIONS.has(args.action)) {
      return `action inv\xE1lida: ${String(args.action)}.`;
    }
  }
  const hasValue = args.value !== void 0 && args.value !== null && args.value !== "";
  if (hasAction && (args.action === "volume" || args.action === "source") && !hasValue) {
    return `Informe value para a a\xE7\xE3o ${args.action}.`;
  }
  if (hasValue) {
    if (hasAction && args.action === "volume") {
      const numeric = typeof args.value === "number" ? args.value : Number(String(args.value).trim());
      if (!Number.isFinite(numeric) || numeric < 0 || numeric > 100) {
        return "value para volume deve ser um n\xFAmero entre 0 e 100.";
      }
    } else if (hasAction && args.action === "source") {
      if (typeof args.value !== "string" || args.value.trim().length === 0 || args.value.length > 128) {
        return "value para source deve ser um nome de fonte n\xE3o vazio (at\xE9 128 caracteres).";
      }
    } else if (typeof args.value !== "string" && typeof args.value !== "number") {
      return "value deve ser uma string ou n\xFAmero.";
    } else if (String(args.value).length > 128) {
      return "value muito longo.";
    }
  }
  return null;
}
function validateHaServiceCall(domain, service, data) {
  if (!domain || !service) return { ok: false, error: "Informe domain e service" };
  if (typeof domain !== "string" || !HA_PATH_RE.test(domain)) {
    return { ok: false, error: "Dom\xEDnio inv\xE1lido. Use apenas letras min\xFAsculas, n\xFAmeros e underscore." };
  }
  if (typeof service !== "string" || !HA_PATH_RE.test(service)) {
    return { ok: false, error: "Servi\xE7o inv\xE1lido. Use apenas letras min\xFAsculas, n\xFAmeros e underscore." };
  }
  if (DENIED_HA_DOMAINS.has(domain)) {
    return { ok: false, error: `Dom\xEDnio "${domain}" n\xE3o \xE9 permitido.` };
  }
  if (data !== void 0 && data !== null) {
    if (!isPlainObject(data)) {
      return { ok: false, error: "data deve ser um objeto JSON." };
    }
    try {
      if (JSON.stringify(data).length > 65536) {
        return { ok: false, error: "data excede o tamanho m\xE1ximo permitido." };
      }
    } catch {
      return { ok: false, error: "data n\xE3o \xE9 serializ\xE1vel em JSON." };
    }
  }
  return { ok: true, data: isPlainObject(data) ? data : {} };
}
var SENSITIVE_KEY_RE = /(token|password|passwd|secret|credential|code|pin|authorization|api[_-]?key)/i;
function redactSensitive(value, depth = 0, seen = /* @__PURE__ */ new WeakSet()) {
  if (value === null || value === void 0) return value;
  if (typeof value !== "object") return value;
  if (depth > 6) return "[truncated]";
  if (seen.has(value)) return "[circular]";
  seen.add(value);
  if (Array.isArray(value)) {
    return value.slice(0, 50).map((entry) => redactSensitive(entry, depth + 1, seen));
  }
  const out = {};
  let count = 0;
  for (const key of Object.keys(value)) {
    if (count >= 50) {
      out["..."] = "[truncated]";
      break;
    }
    count++;
    if (SENSITIVE_KEY_RE.test(key)) out[key] = "[REDACTED]";
    else out[key] = redactSensitive(value[key], depth + 1, seen);
  }
  return out;
}
function safeLogJson(value, maxLength = 2e3) {
  let serialized;
  try {
    serialized = JSON.stringify(redactSensitive(value));
  } catch {
    serialized = String(value);
  }
  if (serialized === void 0) serialized = "undefined";
  return serialized.length > maxLength ? serialized.slice(0, maxLength) + "\u2026" : serialized;
}
var NON_UI_ORIGINS = /* @__PURE__ */ new Set([
  "model",
  "llm",
  "assistant",
  "chat",
  "automation",
  "tool",
  "tool_call",
  "tool-call",
  "non-ui",
  "non_ui",
  "system",
  "agent"
]);
function isExplicitNonUiCall(meta, depth = 0, seen = /* @__PURE__ */ new WeakSet()) {
  if (!meta || typeof meta !== "object" || depth > 3) return false;
  if (seen.has(meta)) return false;
  seen.add(meta);
  for (const key of ["origin", "source", "channel", "caller", "callerType", "invokedBy", "via"]) {
    if (typeof meta[key] === "string" && NON_UI_ORIGINS.has(meta[key].toLowerCase().trim())) return true;
  }
  for (const key of ["isUi", "isUI", "ui", "fromUi", "fromUI", "uiOrigin"]) {
    if (meta[key] === false) return true;
  }
  if (meta.clientType === "model" || meta.clientType === "llm") return true;
  for (const key of ["context", "momai", "payload"]) {
    const nested = meta[key];
    if (nested && typeof nested === "object" && nested !== meta && isExplicitNonUiCall(nested, depth + 1, seen)) return true;
  }
  return false;
}
async function executeTool(toolName, args, momai2) {
  let callMeta = momai2 && typeof momai2 === "object" ? momai2 : null;
  if (typeof toolName === "object" && toolName !== null) {
    const opts = toolName;
    toolName = opts.toolName || opts.name || opts.tool;
    args = opts.args || opts.parameters || opts.payload?.args || {};
    momai2 = opts.momai || opts.context || opts.payload?.context || momai2;
    callMeta = opts;
  }
  args = args || {};
  if (typeof args !== "object" || Array.isArray(args)) {
    return { ok: false, error: "Argumentos da ferramenta devem ser um objeto." };
  }
  if (UI_ONLY_TOOL_NAMES.has(toolName) && isExplicitNonUiCall(callMeta)) {
    const errorMsg = `Ferramenta interna "${toolName}" s\xF3 pode ser chamada pela interface da extens\xE3o.`;
    return { ok: false, error: errorMsg, instruction: errorMsg };
  }
  const DIRECT_ACTION_TOOLS = /* @__PURE__ */ new Set(["turn_on_device", "turn_off_device", "toggle_device", "call_service", "call_ha_service"]);
  const existingHaProvider = connector.devices?.providers?.get?.("homeassistant");
  const hasConfiguredProvider = Boolean(existingHaProvider && existingHaProvider.url && existingHaProvider.token);
  const skipPreflight = toolName === "connect_to_home_assistant" || toolName === "get_actions" || toolName === "set_actions" || DIRECT_ACTION_TOOLS.has(toolName) && hasConfiguredProvider;
  if (!skipPreflight) {
    await connector.ensureConnected(momai2).catch(() => {
    });
  }
  switch (toolName) {
    case "control_device": {
      if (!args.device_name || !args.action) {
        const all = await connector.getDevices().catch(() => []);
        const names = all.map((d) => d.name).join(", ");
        return {
          ok: false,
          error: `Informe device_name e action. Dispositivos dispon\xEDveis: ${names || "Nenhum conectado"}`,
          instruction: `Erro: Informe device_name e action. Dispositivos dispon\xEDveis: ${names || "Nenhum conectado"}`
        };
      }
      if (!["on", "off", "toggle"].includes(args.action)) {
        return { ok: false, error: `A\xE7\xE3o inv\xE1lida: ${args.action}. Use on, off ou toggle.` };
      }
      const lightParamError = validateLightParams(args, false);
      if (lightParamError) return { ok: false, error: lightParamError, instruction: lightParamError };
      const resolution = await resolveDevice(args.device_name, momai2);
      if (resolution.candidates.length > 0) return ambiguousDeviceResult(args.device_name, resolution.candidates);
      const device = resolution.device;
      if (!device) {
        const all = await connector.getDevices();
        const errorMsg = `Dispositivo "${args.device_name}" n\xE3o encontrado. Dispon\xEDveis: ${all.map((d) => d.name).join(", ")}`;
        return { ok: false, error: errorMsg, instruction: errorMsg };
      }
      let result;
      const provider = device.provider?.toLowerCase().replace(/\s+/g, "");
      if (args.action === "toggle") {
        result = await connector.toggleDevice(device.id, provider);
      } else if (args.action === "on") {
        result = await connector.turnOnDevice(device.id, provider, {
          brightness: args.brightness,
          color: args.color,
          color_temp: args.color_temp
        });
      } else {
        result = await connector.turnOffDevice(device.id, provider);
      }
      if (result && result.success === false) {
        const errorMsg = `Falha ao ${args.action === "on" ? "ligar" : "desligar"} "${device.name}": ${result.error || "erro desconhecido"}`;
        return { ok: false, error: errorMsg, instruction: errorMsg };
      }
      const successMsg = `Dispositivo "${device.name}" foi ${args.action === "on" ? "ligado" : args.action === "off" ? "desligado" : "alternado"} com sucesso.`;
      return { ok: true, device: device.name, action: args.action, result, instruction: successMsg };
    }
    case "set_light_color": {
      if (!args.device_name) return { ok: false, error: "Informe device_name", instruction: "Informe device_name" };
      const lightParamError = validateLightParams(args, true);
      if (lightParamError) return { ok: false, error: lightParamError, instruction: lightParamError };
      const resolution = await resolveDevice(args.device_name, momai2);
      if (resolution.candidates.length > 0) return ambiguousDeviceResult(args.device_name, resolution.candidates);
      const device = resolution.device;
      if (!device) {
        const all = await connector.getDevices();
        const errorMsg = `Dispositivo "${args.device_name}" n\xE3o encontrado. Dispon\xEDveis: ${all.map((d) => d.name).join(", ")}`;
        return { ok: false, error: errorMsg, instruction: errorMsg };
      }
      const provider = device.provider?.toLowerCase().replace(/\s+/g, "");
      const result = await connector.turnOnDevice(device.id, provider, {
        color: args.color,
        brightness: args.brightness,
        color_temp: args.color_temp
      });
      if (result && result.success === false) return { ok: false, error: result.error || "Falha ao atualizar a luz", instruction: result.error || "Falha ao atualizar a luz" };
      const successMsg = `Luz "${device.name}" ajustada com sucesso.`;
      return { ok: true, device: device.name, result, instruction: successMsg };
    }
    case "control_tv_remote": {
      if (!args.device_name) return { ok: false, error: "Informe device_name", instruction: "Informe device_name" };
      const tvParamError = validateTvRemoteParams(args);
      if (tvParamError) return { ok: false, error: tvParamError, instruction: tvParamError };
      const resolution = await resolveDevice(args.device_name, momai2);
      if (resolution.candidates.length > 0) return ambiguousDeviceResult(args.device_name, resolution.candidates);
      const device = resolution.device;
      if (!device) {
        const all = await connector.getDevices();
        const errorMsg = `Dispositivo "${args.device_name}" n\xE3o encontrado. Dispon\xEDveis: ${all.map((d) => d.name).join(", ")}`;
        return { ok: false, error: errorMsg, instruction: errorMsg };
      }
      const provider = device.provider?.toLowerCase().replace(/\s+/g, "");
      let result;
      if (args.command) {
        result = await connector.sendRemoteCommand(device.id, args.command, { value: args.value }, provider);
      } else {
        result = await connector.controlMedia(device.id, args.action, args.value, provider);
      }
      if (result && result.success === false) return { ok: false, error: result.error || "Falha ao controlar a m\xEDdia", instruction: result.error || "Falha ao controlar a m\xEDdia" };
      const successMsg = `Comando enviado para a TV/Media "${device.name}" com sucesso.`;
      return { ok: true, device: device.name, result, instruction: successMsg };
    }
    case "control_climate": {
      if (!args.device_name) return { ok: false, error: "Informe device_name", instruction: "Informe device_name" };
      const climateParamError = validateClimateParams(args);
      if (climateParamError) return { ok: false, error: climateParamError, instruction: climateParamError };
      const resolution = await resolveDevice(args.device_name, momai2);
      if (resolution.candidates.length > 0) return ambiguousDeviceResult(args.device_name, resolution.candidates);
      const device = resolution.device;
      if (!device) {
        const all = await connector.getDevices();
        const errorMsg = `Dispositivo "${args.device_name}" n\xE3o encontrado. Dispon\xEDveis: ${all.map((d) => d.name).join(", ")}`;
        return { ok: false, error: errorMsg, instruction: errorMsg };
      }
      const provider = device.provider?.toLowerCase().replace(/\s+/g, "");
      const result = await connector.setClimate(device.id, args.temperature, args.hvac_mode, provider);
      if (result && result.success === false) return { ok: false, error: result.error || "Falha ao controlar a climatiza\xE7\xE3o", instruction: result.error || "Falha ao controlar a climatiza\xE7\xE3o" };
      const successMsg = `Climatiza\xE7\xE3o do dispositivo "${device.name}" ajustada com sucesso.`;
      return { ok: true, device: device.name, result, instruction: successMsg };
    }
    case "call_ha_service": {
      const validated = validateHaServiceCall(args.domain, args.service, args.data);
      if (!validated.ok) {
        safeSend({ type: "log", message: `[call_ha_service] REJECTED domain=${String(args.domain)} service=${String(args.service)} data=${safeLogJson(args.data)} error=${validated.error}` });
        return { ok: false, error: validated.error, instruction: validated.error };
      }
      safeSend({ type: "log", message: `[call_ha_service] domain=${args.domain} service=${args.service} data=${safeLogJson(validated.data)}` });
      const result = await connector.callService(args.domain, args.service, validated.data);
      const successMsg = `Servi\xE7o ${args.domain}.${args.service} executado com sucesso.`;
      return { ok: true, result, instruction: successMsg };
    }
    case "list_devices": {
      await connector.ensureConnected(momai2).catch(() => {
      });
      if (!connector.isConnected) {
        const conns = await connector.listConnections().catch(() => []);
        if (conns.length === 0) {
          return {
            ok: false,
            error: "Nenhuma conex\xE3o do Home Assistant configurada. Configure a integra\xE7\xE3o no painel.",
            instruction: "Erro: Nenhuma conex\xE3o do Home Assistant configurada. Por favor, adicione sua URL e Token no painel do MomAI Smart Home."
          };
        }
        return {
          ok: false,
          error: "Falha ao conectar com o Home Assistant. Verifique a URL e o token de acesso.",
          instruction: "Erro: N\xE3o foi poss\xEDvel se conectar ao Home Assistant. Verifique a URL, token ou status da rede."
        };
      }
      const devices = await connector.getDevices(args.connectionId);
      const filtered = args.room ? devices.filter((d) => normalizeString(d.room) === normalizeString(args.room)) : devices;
      const list = filtered.map((d) => ({
        name: d.name,
        id: d.id,
        type: d.domain,
        room: d.room || null,
        state: deviceStateCode(d),
        value: d.domain === "sensor" ? d.state.value : null,
        temperature: d.state.temperature || d.state.targetTemperature || null,
        brightness: d.state.brightness || null
      }));
      const textList = list.map((d) => `- ${d.name} (${d.type}, estado: ${d.state}${d.room ? ", c\xF4modo: " + d.room : ""})`).join("\n");
      return {
        ok: true,
        devices: list,
        instruction: `Aqui est\xE3o os ${list.length} dispositivos encontrados:
${textList}
Responda apresentando essa lista ao usu\xE1rio de forma clara.`
      };
    }
    case "query_device": {
      if (!args.device_name) return { ok: false, error: "Informe device_name", instruction: "Informe device_name" };
      const resolution = await resolveDevice(args.device_name, momai2);
      if (resolution.candidates.length > 0) return ambiguousDeviceResult(args.device_name, resolution.candidates);
      const device = resolution.device;
      if (!device) {
        const all = await connector.getDevices().catch(() => []);
        const names = all.map((d) => d.name).join(", ");
        const errorMsg = `Dispositivo "${args.device_name}" n\xE3o encontrado.${names ? " Dispon\xEDveis: " + names : ""}`;
        return { ok: false, error: errorMsg, instruction: errorMsg };
      }
      return { ok: true, device, instruction: JSON.stringify({ ok: true, device }) };
    }
    case "open_device_control": {
      await connector.ensureConnected(momai2).catch(() => {
      });
      const allDevices = await connector.getDevices().catch(() => []);
      const status = typeof connector.getStatus === "function" ? connector.getStatus() : null;
      const connected = Boolean(connector.isConnected && status?.connected);
      if (!connected) {
        const conns = await connector.listConnections().catch(() => []);
        if (!conns || conns.length === 0) {
          const message2 = "Smart Home desconectado: nenhuma conex\xE3o do Home Assistant configurada. Abra o painel do MomAI Smart Home, informe a URL do Home Assistant (ex.: http://192.168.1.10:8123) e um Token de Acesso de Longa Dura\xE7\xE3o (Perfil do usu\xE1rio \u2192 Seguran\xE7a \u2192 Tokens de Acesso de Longa Dura\xE7\xE3o), conecte e tente novamente. Nenhum painel foi aberto.";
          return { ok: false, error: message2, instruction: message2 };
        }
        const message = "Smart Home desconectado: n\xE3o foi poss\xEDvel alcan\xE7ar o Home Assistant. Verifique se ele est\xE1 ligado e na mesma rede, confira a URL e o token, reconecte no painel do MomAI Smart Home e tente novamente. Nenhum painel foi aberto.";
        return { ok: false, error: message, instruction: message };
      }
      const resolution = resolveDeviceQuery(args.device_name, allDevices);
      if (resolution.candidates.length > 0) return ambiguousDeviceResult(args.device_name, resolution.candidates);
      const device = resolution.device;
      if (!device) {
        const names = allDevices.map((d) => d.name).join(", ");
        const errorMsg = `Dispositivo "${args.device_name}" n\xE3o encontrado.${names ? " Dispon\xEDveis: " + names : ""}`;
        return { ok: false, error: errorMsg, instruction: errorMsg };
      }
      const overlayPayload = {
        skillId: "momai-smarthome",
        panel: "dist/panel.js",
        panelType: "momaismarthome-panel",
        strategy: "replace",
        overlayId: device.id,
        overlaySize: getOverlaySizeForDomain2(device.domain),
        structuredResponse: {
          type: "momaismarthome-panel",
          data: {
            device,
            allDevices
          }
        }
      };
      const dispatchEvent = momai2 && typeof momai2.sendEvent === "function" ? (type, payload) => momai2.sendEvent(type, payload) : (type, payload) => {
        safeSend({ type: "event", eventType: type, data: payload });
      };
      try {
        dispatchEvent("open_overlay", overlayPayload);
      } catch (err) {
        console.warn("[runtime] Erro ao enviar sendEvent:", err);
      }
      return {
        ok: true,
        tool: "open_device_control",
        directResponse: `Abri o controle de "${device.name}" no overlay flutuante.`,
        instruction: `Interface de controle do dispositivo "${device.name}" aberta com sucesso no overlay flutuante.`
      };
    }
    case "close_device_control": {
      const dispatchEvent = momai2 && typeof momai2.sendEvent === "function" ? (type, payload) => momai2.sendEvent(type, payload) : (type, payload) => {
        safeSend({ type: "event", eventType: type, data: payload });
      };
      const deviceName = typeof args?.device_name === "string" && args.device_name.trim() ? args.device_name.trim() : "";
      const all = args?.all === true;
      let deviceId = "";
      if (deviceName) {
        const dev = await matchDevice(deviceName, momai2).catch(() => null);
        deviceId = dev?.id || "";
      }
      try {
        dispatchEvent("close_overlay", { skillId: "momai-smarthome", device_name: deviceName, overlay_id: deviceId, all });
      } catch (err) {
        console.warn("[runtime] Erro ao enviar close_overlay:", err);
      }
      return {
        ok: true,
        tool: "close_device_control",
        instruction: all ? "Todos os controles flutuantes foram fechados." : deviceName ? `Controle do dispositivo "${deviceName}" fechado.` : "Interface de controle flutuante fechada."
      };
    }
    case "get_actions": {
      const actions = await loadConfiguredActions();
      return { ok: true, actions };
    }
    case "set_actions": {
      const incoming = Array.isArray(args?.actions) ? args.actions : [];
      if (incoming.length > MAX_ACTIONS) {
        const errorMsg = `M\xE1ximo de ${MAX_ACTIONS} a\xE7\xF5es permitido.`;
        return { ok: false, error: errorMsg, instruction: errorMsg };
      }
      const valid = incoming.filter(isValidAction);
      await saveConfiguredActions(valid);
      return {
        ok: true,
        actions: valid,
        instruction: valid.length === 1 ? "1 a\xE7\xE3o salva." : `${valid.length} a\xE7\xF5es salvas.`
      };
    }
    case "connect_to_home_assistant": {
      const result = await connector.connectToHomeAssistant(args.url, args.token, args.name, momai2);
      await refreshDeviceCache();
      return { ok: true, ...result };
    }
    case "get_devices": {
      await connector.ensureConnected(momai2).catch(() => {
      });
      const devices = await connector.getDevices(args.connectionId);
      return { ok: true, devices };
    }
    case "sync_devices": {
      await connector.ensureConnected(momai2).catch(() => {
      });
      const devices = typeof connector.syncDevices === "function" ? await connector.syncDevices(args.connectionId) : await connector.getDevices(args.connectionId);
      return { ok: true, devices };
    }
    case "get_device_state": {
      const device = await connector.getDeviceState(args.deviceId, args.providerType);
      return { ok: Boolean(device), device };
    }
    case "turn_on_device": {
      const params = args.params === void 0 || args.params === null ? {} : args.params;
      if (!isPlainObject(params)) return { ok: false, error: "params deve ser um objeto." };
      const result = await connector.turnOnDevice(args.deviceId, args.providerType, params);
      return { ok: result?.success !== false, ...result };
    }
    case "turn_off_device": {
      const params = args.params === void 0 || args.params === null ? {} : args.params;
      if (!isPlainObject(params)) return { ok: false, error: "params deve ser um objeto." };
      const result = await connector.turnOffDevice(args.deviceId, args.providerType, params);
      return { ok: result?.success !== false, ...result };
    }
    case "toggle_device": {
      const result = await connector.toggleDevice(args.deviceId, args.providerType);
      return { ok: result?.success !== false, ...result };
    }
    case "set_climate": {
      const result = await connector.setClimate(args.deviceId, args.temperature, args.hvacMode, args.providerType);
      return { ok: result?.success !== false, ...result };
    }
    case "list_connections": {
      const connections = await connector.listConnections();
      return { ok: true, connections };
    }
    case "get_status": {
      const status = await connector.getStatus(momai2);
      return { ok: true, ...status };
    }
    case "get_last_connection": {
      const result = await connector.getLastConnection(momai2);
      return { ok: true, ...result };
    }
    case "disconnect_all": {
      const result = await connector.disconnectAll(momai2);
      return { ok: true, ...result };
    }
    case "remove_connection": {
      const result = await connector.removeConnection(args.connectionId, momai2);
      return { ok: true, ...result };
    }
    case "call_service": {
      const validated = validateHaServiceCall(args.domain, args.service, args.data);
      if (!validated.ok) {
        safeSend({ type: "log", message: `[call_service] REJECTED domain=${String(args.domain)} service=${String(args.service)} data=${safeLogJson(args.data)} provider=${args.providerType || "homeassistant"} error=${validated.error}` });
        return { ok: false, error: validated.error };
      }
      safeSend({ type: "log", message: `[call_service] domain=${args.domain} service=${args.service} data=${safeLogJson(validated.data)} provider=${args.providerType || "homeassistant"}` });
      try {
        const result = await connector.callService(args.domain, args.service, validated.data, args.providerType || "homeassistant");
        safeSend({ type: "log", message: `[call_service] OK domain=${args.domain} service=${args.service} result=${safeLogJson(result)}` });
        return { ok: true, data: result };
      } catch (err) {
        const errMsg = err && err.message ? err.message : String(err);
        safeSend({ type: "log", message: `[call_service] ERROR domain=${args.domain} service=${args.service} error=${safeLogJson(errMsg)}` });
        return { ok: false, error: errMsg };
      }
    }
    default:
      return { ok: false, error: `Unknown tool: ${toolName}` };
  }
}
module.exports.execute = executeTool;
module.exports.executeTool = executeTool;
module.exports._test = {
  buildStateChangedKey,
  recordLastState,
  touchLastState,
  lastStateMap,
  pendingStateEvents,
  clearPendingStateEvent,
  validateHaServiceCall,
  validateLightParams,
  validateClimateParams,
  validateTvRemoteParams,
  redactSensitive,
  safeLogJson,
  isValidAction,
  isExplicitNonUiCall,
  UI_ONLY_TOOL_NAMES,
  cleanupRuntimeResources
};
