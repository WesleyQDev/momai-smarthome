const path = require('path');
const { EventEmitter } = require('events');

try {
  require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
} catch (e) {}

const TokenManager = require('./auth/tokenManager.ts');
const { resolveBridge } = require('./sdk-backend.ts');
const HomeAssistantAuth = require('./auth/haAuth.ts');
const DeviceManager = require('./integrations/deviceManager.ts');
const { normalizeBaseUrl } = require('./config/constants.ts');

class MomAIHomeConnector extends EventEmitter {
  tokenManager: any = null
  auth: any = null
  devices: any = null
  isConnected = false
  connections: any[] = []
  lastCredentials: any = null
  _mutex: Promise<any> = Promise.resolve()
  _ensureConnectedPromise: Promise<any> | null = null
  _ensureConnectedPromiseKey: any = null
  _attachedBridge: any = null

  constructor(options: any = {}) {
    super();
    this._lastWarnTs = 0;
    this.tokenManager = new TokenManager(options.bridge || null);
    if (options.bridge) this._attachedBridge = options.bridge;
    this.auth = new HomeAssistantAuth(options.authOptions);
    this.devices = new DeviceManager();

    if (typeof this.devices.on === 'function') {
      this.devices.on('state_changed', (data) => {
        this.emit('state_changed', data);
      });
      this.devices.on('connection_changed', (data) => {
        this.isConnected = Boolean(data?.connected);
        this.emit('connection_changed', data);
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

  _tokens(momai) {
    const bridge = momai ? resolveBridge(momai) : (this._attachedBridge || resolveBridge());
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
    if (now - (this._lastWarnTs || 0) < 60000) return;
    this._lastWarnTs = now;
    console.warn(message, detail ?? '');
  }

  async init(momai) {
    this._tokens(momai);
    const conns = await this.tokenManager.listConnections();
    const seenProviderTypes = new Set();

    for (const conn of conns) {
      try {
        const full = await this.tokenManager.getConnection(conn.id);
        if (!full || !full.config) continue;

        // Invariante de conexão única: excedentes do mesmo provider são
        // ignorados e logados em vez de sobrescreverem o provider ativo.
        if (seenProviderTypes.has(full.providerType)) {
          this._warn(
            `[MomAIHomeConnector] Conexão excedente ignorada (conexão única por provider): ${conn.id} (${full.providerType})`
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
            this._warn(`[MomAIHomeConnector] Provider ${conn.id} offline/falha na conexão:`, regRes?.error);
          }
        } catch (regErr) {
          this._warn(`[MomAIHomeConnector] Erro ao registrar provider para ${conn.id}:`, regErr.message);
        }
      } catch (err) {
        this._warn(`[MomAIHomeConnector] Falha ao restaurar conexão ${conn.id}:`, err.message);
      }
    }

    return this.getStatus();
  }

  // Mutex simples (promise chain) serializando ensureConnected/init: evita
  // que duas chamadas concorrentes criem providers em paralelo e deixem
  // WebSocket órfão quando o HA está offline (M2).
  _withLock(fn) {
    const run = this._mutex.then(fn, fn);
    this._mutex = run.then(() => {}, () => {});
    return run;
  }

  async ensureConnected(momai) {
    if (momai) this._tokens(momai);

    // 1. Single-flight: se já existe uma tentativa de conexão em andamento
    // para o mesmo contexto/bridge, reaproveita a mesma Promise (inclusive no
    // boot frio, sem conexões conhecidas). Chamadas com pontes diferentes são
    // serializadas pelo mutex abaixo.
    const flightKey = momai || null;
    if (this._ensureConnectedPromise && this._ensureConnectedPromiseKey === flightKey) {
      return this._ensureConnectedPromise;
    }

    // 2. Fast-path: se já está conectado, retorna imediatamente (0ms) sem lock nem fila
    const status = this.devices.getStatus();
    const haProvider = this.devices?.providers?.get?.('homeassistant') || status?.providers?.homeassistant;
    if (this.isConnected && this.connections.length > 0 && status.connected && haProvider?.connected) {
      return this.getStatus();
    }

    const attempt = this._withLock(async () => {
      if (momai) this._tokens(momai);
      const currentStatus = this.devices.getStatus();
      const currentHaProvider = this.devices?.providers?.get?.('homeassistant') || currentStatus?.providers?.homeassistant;
      if (this.isConnected && this.connections.length > 0 && currentStatus.connected && currentHaProvider?.connected) {
        return this.getStatus();
      }

      if (currentHaProvider && typeof currentHaProvider.connect === 'function' && currentHaProvider.url && currentHaProvider.token) {
        try {
          const res = await currentHaProvider.connect();
          if (res && res.success !== false) {
            this.isConnected = true;
            return this.getStatus();
          }
        } catch (err) {
          this._warn('[MomAIHomeConnector] Falha ao reconectar provider Home Assistant:', err.message);
        }
        // Already registered with credentials: do NOT fall through to init(), which would
        // disconnect the existing provider, clear cachedDevices, and double-connect.
        return this.getStatus();
      }

      if (!currentHaProvider || this.connections.length === 0) {
        await this.init(momai).catch((err) => {
          this._warn('[MomAIHomeConnector] Falha no init durante ensureConnected:', err.message);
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

  async connectToHomeAssistant(url, token, name, momai) {
    if (!url || !token) throw new Error('URL e token do Home Assistant são obrigatórios');
    // Validação/normalização única (HTTP só local/privado, sem credenciais/query/fragment)
    url = normalizeBaseUrl(String(url));
    token = String(token).trim();
    this._tokens(momai);
    const displayName = name || 'Home Assistant';

    // Desconecta e remove conexões antigas do mesmo tipo para manter apenas a conexão ativa
    await this.disconnectAll(momai).catch((err) => {
      this._warn('[MomAIHomeConnector] Falha ao desconectar conexões antigas:', err?.message || err);
    });

    this.auth.setCredentials(url, token);

    const connectionId = 'ha_' + Date.now();
    const result = await this.devices.registerProvider('homeassistant', { url, token });

    if (!result || result.success === false) {
      const code = result?.code;
      const urlMsg = url ? ` em ${url}` : '';
      if (code === 'ha_auth') {
        throw new Error(
          'Token do Home Assistant inválido ou expirado (HTTP 401). ' +
          'Gere um novo Long-Lived Access Token em: Perfil do usuário → Segurança → Tokens de Acesso de Longa Duração, ' +
          'e confira se a URL (ex.: http://192.168.1.10:8123) está correta.'
        );
      }
      if (code === 'ha_timeout') {
        throw new Error(`O servidor Home Assistant${urlMsg} demorou demais para responder. Verifique se ele está ligado e acessível na rede.`);
      }
      if (code === 'ha_network') {
        throw new Error(`Não foi possível acessar o servidor${urlMsg} (conexão recusada ou offline). Verifique se o Home Assistant está ligado, se a URL/IP está correto e se está na mesma rede.`);
      }
      throw new Error(`Falha ao conectar ao Home Assistant: ${result?.error || ''}`);
    }

    await this.tokenManager.saveConnection(
      connectionId,
      'homeassistant',
      { url, token },
      displayName,
      'local'
    );

    this.lastCredentials = { url, token, name: displayName };

    const entities = await this.devices.listDevices('homeassistant');
    await this.tokenManager.cacheEntities(connectionId, entities).catch((err) => {
      this._warn('[MomAIHomeConnector] Falha ao salvar cache de entidades:', err?.message || err);
    });

    if (!this.connections.some((c) => c.id === connectionId)) {
      this.connections.push({ id: connectionId, type: 'homeassistant', name: displayName, email: 'local' });
    }
    this.isConnected = true;

    return { connectionId, ...result };
  }

  async listConnections() {
    return this.tokenManager.listConnections();
  }

  async getLastConnection(momai) {
    this._tokens(momai);

    try {
      const savedConnection = await this.tokenManager.getLastConnection();
      if (savedConnection?.config) {
        return { url: savedConnection.config.url || '', token: savedConnection.config.token || '', name: savedConnection.name || '' };
      }
    } catch (err) {
      this._warn('[MomAIHomeConnector] Falha ao ler última conexão:', err?.message || err);
    }

    if (this.lastCredentials && (this.lastCredentials.url || this.lastCredentials.token)) {
      return { url: this.lastCredentials.url || '', token: this.lastCredentials.token || '', name: this.lastCredentials.name || '' };
    }

    try {
      const savedTokenCreds = await this.tokenManager.getLastCredentials();
      if (savedTokenCreds && (savedTokenCreds.url || savedTokenCreds.token)) {
        return { url: savedTokenCreds.url || '', token: savedTokenCreds.token || '', name: savedTokenCreds.name || '' };
      }
    } catch (err) {
      this._warn('[MomAIHomeConnector] Falha ao ler credenciais salvas:', err?.message || err);
    }

    return { url: '', token: '', name: '' };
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
        this._warn('[MomAIHomeConnector] Falha ao ler dispositivos do cache:', err?.message || err);
      }
      return [];
    }

    if (connectionId) {
      const conn = this.connections.find((c) => c.id === connectionId);
      if (conn) return this.devices.listDevices(conn.type);
      return [];
    }

    const devices = await this.devices.listDevices();
    if ((!devices || devices.length === 0)) {
      try {
        const conns = await this.tokenManager.listConnections();
        for (const c of conns) {
          const cached = await this.tokenManager.getCachedEntities(c.id);
          if (cached && cached.length > 0) return cached;
        }
      } catch (err) {
        this._warn('[MomAIHomeConnector] Falha ao ler cache de dispositivos:', err?.message || err);
      }
    }
    return devices;
  }

  async syncDevices(connectionId) {
    const devices = await this.getDevices(connectionId);
    if (connectionId && devices.length > 0) {
      await this.tokenManager.cacheEntities(connectionId, devices).catch((err) => {
        this._warn('[MomAIHomeConnector] Falha ao atualizar cache de dispositivos:', err?.message || err);
      });
    } else if (this.connections.length === 1 && devices.length > 0) {
      // Conexão única (design atual): grava o cache sob a conexão correta em
      // vez de duplicar os devices sob TODAS as conexões (B3). Com múltiplas
      // conexões não dá para saber a origem de cada device sem connection_id.
      await this.tokenManager.cacheEntities(this.connections[0].id, devices).catch((err) => {
        this._warn('[MomAIHomeConnector] Falha ao atualizar cache de dispositivos:', err?.message || err);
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

  async removeConnection(connectionId, momai) {
    this._tokens(momai);
    const conn = this.connections.find((c) => c.id === connectionId);
    if (conn) {
      await this.devices.unregisterProvider(conn.type);
      this.connections = this.connections.filter((c) => c.id !== connectionId);
    }
    await this.tokenManager.removeConnection(connectionId);
    this.isConnected = this.connections.length > 0;
    return { success: true };
  }

  async disconnectAll(momai) {
    this._tokens(momai);
    await this.devices.disconnectAll();
    await this.tokenManager.deactivateAllConnections().catch((err) => {
      this._warn('[MomAIHomeConnector] Falha ao desativar auto-conexão:', err?.message || err);
    });
    await this.tokenManager.clearLastCredentials().catch((err) => {
      this._warn('[MomAIHomeConnector] Falha ao limpar credenciais transitórias:', err?.message || err);
    });
    // Persist the cleared transient credential through the same store so a
    // restart never resurrects it.
    try {
      await this.tokenManager.setLastCredentials(null);
    } catch (err) {
      this._warn('[MomAIHomeConnector] Falha ao persistir limpeza de credenciais:', err?.message || err);
    }
    this.connections = [];
    this.lastCredentials = null;
    this.auth.setCredentials('', '');
    this.isConnected = false;
    return { success: true, message: 'Todas as conexões encerradas.' };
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
}

const defaultInstance = new MomAIHomeConnector();
defaultInstance.MomAIHomeConnector = MomAIHomeConnector;

module.exports = defaultInstance;
