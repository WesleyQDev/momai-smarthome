const { EventEmitter } = require('events');
const HomeAssistantProvider = require('./providers/homeAssistant.ts');

const PROVIDER_REGISTRY = {
  homeassistant: HomeAssistantProvider
};

const SENSITIVE_KEY_RE = /(code|token|password|passwd|credential|secret)/i;

function redactSensitive(value) {
  if (Array.isArray(value)) return value.map(redactSensitive);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, val] of Object.entries(value)) {
      out[key] = SENSITIVE_KEY_RE.test(key) ? '[REDACTED]' : redactSensitive(val);
    }
    return out;
  }
  return value;
}

class DeviceManager extends EventEmitter {
  constructor() {
    super();
    this.providers = new Map();
    this._lastErrorLogged = new Map();
    this._lastConnectFail = new Map(); // tipo -> ts da última falha de conexão
    this._registerQueue = Promise.resolve();
  }

  _warnThrottled(key, message, detail, intervalMs = 60000) {
    const now = Date.now();
    const last = this._lastErrorLogged.get(key) || 0;
    if (now - last < intervalMs) return;
    this._lastErrorLogged.set(key, now);
    if (detail !== undefined) console.warn(message, detail);
    else console.warn(message);
  }

  async registerProvider(type, config = {}) {
    // Serializa chamadas concorrentes: sem isso, duas registerProvider do
    // mesmo tipo rodavam em paralelo, e a segunda sobrescrevia providers.set
    // sem desconectar o primeiro — o connect() da primeira continuava e
    // deixava um WebSocket órfão (M2).
    const run = this._registerQueue.then(
      () => this._registerProvider(type, config),
      () => this._registerProvider(type, config)
    );
    this._registerQueue = run.then(() => {}, () => {});
    return run;
  }

  async _registerProvider(type, config = {}) {
    const ProviderClass = PROVIDER_REGISTRY[type];
    if (!ProviderClass) {
      throw new Error(`Provider desconhecido: ${type}. Disponíveis: ${Object.keys(PROVIDER_REGISTRY).join(', ')}`);
    }

    // Cooldown por tipo (sobrevive à recriação do provider): quando o Home
    // Assistant está offline, cada tentativa de rede pode custar até ~8s de
    // timeout (REQUEST_TIMEOUT_MS no provider). Como o init recria o provider
    // a cada comando, o cooldown por-instância nunca funcionava e a UI ficava
    // "carregando" por vários segundos. Agora, após uma falha, os comandos
    // seguintes retornam "indisponível" na hora, e a rede só é tentada de novo
    // a cada 15s.
    const lastFail = this._lastConnectFail.get(type) || 0;
    if (lastFail && Date.now() - lastFail < 15000) {
      const err = new Error(
        'Home Assistant indisponível (tentativa anterior falhou). Verifique se o servidor está ligado e acessível na rede.'
      );
      err.code = 'ha_cooldown';
      throw err;
    }

    if (this.providers.has(type)) {
      const existing = this.providers.get(type);
      const normalizedIncomingUrl = config?.url ? String(config.url).trim().replace(/\/+$/, '') : '';
      const normalizedExistingUrl = existing?.url ? String(existing.url).trim().replace(/\/+$/, '') : '';
      if (
        type === 'homeassistant' &&
        existing &&
        normalizedIncomingUrl &&
        normalizedExistingUrl === normalizedIncomingUrl &&
        existing.token === config?.token &&
        typeof existing.connect === 'function'
      ) {
        try {
          return await existing.connect();
        } catch (err) {
          this._lastConnectFail.set(type, Date.now());
          return { success: false, error: err.message, code: err.code || 'ha_error' };
        }
      }
      // Invariante de conexão única: nunca sobrescrever silenciosamente o
      // provider existente com outra URL/token (isso desconectava o primeiro e
      // podia deixar WebSocket/eventos órfãos). Excedentes são ignorados e
      // logados com throttle; trocar de servidor exige desconectar antes.
      const currentUrl = existing?.url ? String(existing.url).trim().replace(/\/+$/, '') : '';
      this._warnThrottled(
        `single_connection:${type}`,
        `[DeviceManager] Já existe uma conexão ${type} ativa${currentUrl ? ` (${currentUrl})` : ''}; registro excedente ignorado. Desconecte a conexão atual antes de registrar outra.`
      );
      return {
        success: false,
        code: 'ha_single_connection',
        error: 'Já existe uma conexão Home Assistant ativa. Desconecte-a antes de registrar outra conexão (conexão única).'
      };
    }

    const provider = new ProviderClass(config);

    if (typeof provider.on === 'function') {
      provider.on('state_changed', (data) => {
        this.emit('state_changed', data);
      });
      provider.on('connection_changed', (data) => {
        this.emit('connection_changed', data);
      });
    }

    this.providers.set(type, provider);
    let result;
    try {
      result = await provider.connect();
    } catch (err) {
      this._lastConnectFail.set(type, Date.now());
      // Guard de log: quando o Home Assistant está inacessível, o runtime tenta
      // reconectar a cada poucos segundos. Logar a cada tentativa inundava o
      // main.log do MomAI — só loga na primeira falha (ou a cada 60s).
      this._warnThrottled(
        `connect:${type}`,
        `[DeviceManager] Connect offline/error for ${type}:`,
        err.message
      );
      result = { success: false, error: err.message, code: err.code || 'ha_error' };
    }
    return result;
  }

  async unregisterProvider(type) {
    const provider = this.providers.get(type);
    if (provider) {
      try {
        await provider.disconnect();
      } finally {
        if (typeof provider.removeAllListeners === 'function') {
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
          `list_devices:${provider.type || provider.name || 'provider'}`,
          `[DeviceManager] Erro ao listar devices de ${provider.name}:`,
          err.message
        );
      }
    }
    return allDevices;
  }

  async getDeviceState(deviceId, providerType) {
    const provider = this._resolveProvider(deviceId, providerType);
    if (!provider || typeof provider.getDeviceState !== 'function') return null;
    return provider.getDeviceState(deviceId);
  }

  async turnOn(deviceId, providerType, params = {}) {
    const provider = this._resolveProvider(deviceId, providerType);
    if (!provider) return { success: false, error: 'Nenhum provider disponível para este dispositivo' };
    return provider.turnOn(deviceId, params);
  }

  async turnOff(deviceId, providerType, params = {}) {
    const provider = this._resolveProvider(deviceId, providerType);
    if (!provider) return { success: false, error: 'Nenhum provider disponível para este dispositivo' };
    return provider.turnOff(deviceId, params);
  }

  async toggle(deviceId, providerType) {
    const provider = this._resolveProvider(deviceId, providerType);
    if (!provider || typeof provider.toggle !== 'function') {
      return { success: false, error: 'Provider não suporta alternância para este dispositivo' };
    }
    return provider.toggle(deviceId);
  }

  async sendRemoteCommand(deviceId, command, extra = {}, providerType) {
    const provider = this._resolveProvider(deviceId, providerType);
    if (!provider) return { success: false, error: 'Nenhum provider disponível para este dispositivo' };
    if (typeof provider.sendRemoteCommand === 'function') {
      return provider.sendRemoteCommand(deviceId, command, extra);
    }
    return { success: false, error: 'Provider não suporta comandos de controle remoto' };
  }

  async controlMedia(deviceId, action, value, providerType) {
    const provider = this._resolveProvider(deviceId, providerType);
    if (!provider) return { success: false, error: 'Nenhum provider disponível para este dispositivo' };
    if (typeof provider.controlMedia === 'function') {
      return provider.controlMedia(deviceId, action, value);
    }
    return { success: false, error: 'Provider não suporta controle de mídia' };
  }

  async setClimate(deviceId, temperature, hvacMode, providerType) {
    const provider = this._resolveProvider(deviceId, providerType);
    if (!provider) return { success: false, error: 'Nenhum provider disponível para este dispositivo' };
    if (typeof provider.setClimate === 'function') {
      return provider.setClimate(deviceId, temperature, hvacMode);
    }
    return { success: false, error: 'Provider não suporta controle de climatização' };
  }

  async callService(domain, service, data = {}, providerType) {
    if (providerType) {
      const provider = this.providers.get(providerType);
      if (!provider) throw new Error(`Provider ${providerType} não encontrado`);
      if (typeof provider.callService !== 'function') {
        throw new Error(`Provider ${providerType} não suporta chamadas de serviço`);
      }
      try {
        return await provider.callService(domain, service, data);
      } catch (err) {
        this._warnThrottled(
          `call_service:${providerType}`,
          `[DeviceManager] Falha ao chamar ${domain}.${service}:`,
          { data: redactSensitive(data), error: err?.message || String(err) }
        );
        throw err;
      }
    }

    let firstError = null;
    for (const provider of this.providers.values()) {
      if (typeof provider.callService === 'function') {
        try {
          return await provider.callService(domain, service, data);
        } catch (err) {
          // Não reexecuta em outro provider (evita duplicar atuação física);
          // propaga o primeiro erro real.
          firstError = err;
          this._warnThrottled(
            `call_service:${provider.type || provider.name || 'provider'}`,
            `[DeviceManager] Falha ao chamar ${domain}.${service}:`,
            { data: redactSensitive(data), error: err?.message || String(err) }
          );
          break;
        }
      }
    }
    if (firstError) throw firstError;
    throw new Error('Nenhum provider respondeu ao serviço');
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
        if (typeof provider.removeAllListeners === 'function') {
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
      // Fail-closed: quando o provider expõe cache de propriedade, o device
      // precisa pertencer a ele; nunca cai em outro provider silenciosamente.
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
      // Providers legados/mocks sem mapa de propriedade continuam aceitos
      // quando são o único provider; com mapa presente, ausência = não pertence.
      if (!(only.cachedDevices instanceof Map)) return only;
    }
    return null;
  }
}

DeviceManager.PROVIDER_REGISTRY = PROVIDER_REGISTRY;

module.exports = DeviceManager;
