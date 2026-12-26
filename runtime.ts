const path = require('path')
const fs = require('fs')

const dataDir =
  process.env.MOMAI_NODE_CORE_DATA_DIR ||
  process.env.MOMAI_DATA_DIR ||
  path.join(__dirname, 'data')

const connector = require('./src/index.ts')
const { getOverlaySizeForDomain } = require('./src/shared/device.ts')

// Envia mensagens ao host com proteção contra crash: se o canal IPC estiver
// fechado/morto, loga em vez de derrubar o worker (que deixaria o node-core
// esperando resposta para sempre → loading infinito na UI).
function safeSend(msg) {
  try {
    if (typeof process.send === 'function') process.send(msg)
  } catch (err) {
    console.warn('[runtime] Erro ao enviar mensagem ao host:', err && err.message ? err.message : err)
  }
}

// Um worker meio inicializado/em estado inconsistente não deve continuar
// batendo heartbeat como zumbi: loga, limpa recursos e encerra de forma
// controlada (o host reinicia/rejeita a chamada pendente).
let shuttingDown = false
let syncInterval = null
let hbInterval = null
const lastStateMap = new Map()
const pendingStateEvents = new Map()

process.on('uncaughtException', (err) => {
  console.error('[runtime] Erro não tratado no worker (encerrando):', err)
  safeSend({ type: 'log', message: `[runtime] Erro não tratado: ${err && err.message ? err.message : err}` })
  shutdownRuntime(1, err)
})
process.on('unhandledRejection', (reason) => {
  console.error('[runtime] Rejeição não tratada no worker (encerrando):', reason)
  safeSend({ type: 'log', message: `[runtime] Rejeição não tratada: ${reason && reason.message ? reason.message : reason}` })
  shutdownRuntime(1, reason instanceof Error ? reason : new Error(String(reason)))
})

let ready = false

const ACTIONS_STORAGE_KEY = 'actions-state_changed'

// Host-owned store over IPC (isolated per dev mode). Unit tests require this
// file without an IPC channel and get the in-memory bridge from sdk-backend,
// so the worker never writes state files of its own.
const { getWorkerBridge, routeStorageResponse, resolveBridge } = require('./src/sdk-backend.ts')
// Only inside the forked worker: unit tests require this file without an IPC
// channel, and there the connector resolves an ephemeral memory bridge.
if (typeof process.send === 'function') connector.attachBridge(getWorkerBridge())
function getIpcStorage() {
  return resolveBridge()
}

function cleanupRuntimeResources(abortError) {
  if (syncInterval) {
    clearInterval(syncInterval)
    syncInterval = null
  }
  if (hbInterval) {
    clearInterval(hbInterval)
    hbInterval = null
  }
  for (const pending of pendingStateEvents.values()) {
    if (pending && pending.timer) clearTimeout(pending.timer)
  }
  pendingStateEvents.clear()
  try {
    const bridge = resolveBridge()
    if (bridge && typeof bridge.abortAll === 'function') {
      bridge.abortAll(abortError || new Error('runtime shutdown'))
    }
  } catch (err) {
    console.warn('[runtime] Erro ao abortar IPC pendente:', err && err.message ? err.message : err)
  }
}

function shutdownRuntime(code = 0, reason) {
  if (shuttingDown) return
  shuttingDown = true
  cleanupRuntimeResources(reason instanceof Error ? reason : new Error(reason ? String(reason) : 'runtime shutdown'))
  process.exit(code)
}

const MAX_ACTIONS = 100
const MAX_ACTION_ID_LENGTH = 128
const MAX_ACTION_TARGET_LENGTH = 128
const MAX_ACTION_TOOL_LENGTH = 64
const MAX_ACTION_WHEN_VALUE_LENGTH = 128
const MAX_ACTION_ARGS_BYTES = 16 * 1024
const SAFE_ACTION_TARGET_RE = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,127}$/
const SAFE_ACTION_TOOL_RE = /^[A-Za-z][A-Za-z0-9_.:-]{0,63}$/
const ACTION_WHEN_KEYS = new Set(['device', 'room', 'state', 'domain'])

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function isValidAction(act) {
  if (!isPlainObject(act)) return false
  if (typeof act.target !== 'string' || act.target.trim().length === 0) return false
  const target = act.target.trim()
  if (target.length > MAX_ACTION_TARGET_LENGTH || !SAFE_ACTION_TARGET_RE.test(target)) return false
  if (typeof act.tool !== 'string' || act.tool.trim().length === 0) return false
  const tool = act.tool.trim()
  if (tool.length > MAX_ACTION_TOOL_LENGTH || !SAFE_ACTION_TOOL_RE.test(tool)) return false
  if (act.id !== undefined) {
    if (typeof act.id !== 'string' || act.id.trim().length === 0 || act.id.trim().length > MAX_ACTION_ID_LENGTH) return false
  }
  if (act.args !== undefined) {
    if (!isPlainObject(act.args)) return false
    try {
      const serialized = JSON.stringify(act.args)
      if (typeof serialized !== 'string' || serialized.length > MAX_ACTION_ARGS_BYTES) return false
    } catch {
      return false
    }
  }
  if (act.when !== undefined) {
    if (!isPlainObject(act.when)) return false
    const keys = Object.keys(act.when)
    if (keys.length > ACTION_WHEN_KEYS.size) return false
    for (const key of keys) {
      if (!ACTION_WHEN_KEYS.has(key)) return false
      const value = act.when[key]
      if (value === undefined || value === null) continue
      if (typeof value !== 'string' || value.length > MAX_ACTION_WHEN_VALUE_LENGTH) return false
    }
  }
  return true
}

// Legacy actions files from versions that stored JSON on disk. Read once and
// migrated into the host-owned store; never written again.
function legacyActionsConfigFiles() {
  return [
    // Canonical path usa hífen (id do registry = momai-smarthome). Mantém
    // leitura do legado sem hífen para migração.
    path.join(dataDir, 'extensions', 'momai-smarthome', 'actions-state_changed.json'),
    path.join(dataDir, 'extensions', 'momaismarthome', 'actions-state_changed.json')
  ]
}

function readLegacyActionsFile() {
  for (const file of legacyActionsConfigFiles()) {
    try {
      const parsed = JSON.parse(fs.readFileSync(file, 'utf8'))
      if (Array.isArray(parsed)) return parsed.filter(isValidAction)
    } catch {}
  }
  return []
}

async function loadConfiguredActions() {
  try {
    const stored = await getIpcStorage().storage.get(ACTIONS_STORAGE_KEY)
    if (Array.isArray(stored)) return stored.filter(isValidAction)
  } catch {}
  const legacy = readLegacyActionsFile()
  if (legacy.length > 0) {
    getIpcStorage().storage.set(ACTIONS_STORAGE_KEY, legacy).catch(() => {})
    return legacy
  }
  return []
}

async function saveConfiguredActions(actions) {
  const valid = Array.isArray(actions) ? actions.filter(isValidAction) : []
  await getIpcStorage().storage.set(ACTIONS_STORAGE_KEY, valid)
}

async function init() {
  try {
    const momaiObj = (typeof momai !== 'undefined' && momai) ? momai : { storage: { storageDir: dataDir } }
    await connector.init(momaiObj)
    ready = true
    safeSend({ type: 'ready' })

    // Perform connection & device cache refresh asynchronously in background
    connector.ensureConnected(momaiObj)
      .then(() => refreshDeviceCache())
      .catch((err) => {
        safeSend({ type: 'log', message: `Background connect error: ${err.message}` })
      })
  } catch (err) {
    // Falha no init não pode anunciar ready: o host espera o worker ficar
    // pronto e receberia um worker meio inicializado sem storage/connector.
    ready = false
    console.error('[runtime] Falha ao inicializar worker:', err)
    safeSend({ type: 'log', message: `[runtime] Falha ao inicializar: ${err && err.message ? err.message : err}` })
  }
}

// Automatically initialize connection on worker startup
init().catch((err) => console.warn('[runtime] Auto-init error:', err))

const LAST_STATE_MAX = 5000
const STATE_DEDUP_WINDOW_MS = 800

function touchLastState(entityId, stateKey, timestamp) {
  // Map.set em chave existente não altera a ordem: delete+set para LRU real.
  if (lastStateMap.has(entityId)) lastStateMap.delete(entityId)
  lastStateMap.set(entityId, { state: stateKey, timestamp })
  if (lastStateMap.size > LAST_STATE_MAX) {
    const oldest = lastStateMap.keys().next().value
    if (oldest !== undefined) {
      lastStateMap.delete(oldest)
      const pending = pendingStateEvents.get(oldest)
      if (pending && pending.timer) clearTimeout(pending.timer)
      pendingStateEvents.delete(oldest)
    }
  }
}

// Registra o estado de uma entidade com dedup de 800ms e eviction LRU real.
// `stateKey` deve incluir os campos relevantes do domínio (brilho, cor,
// temperatura, hvac, posição, fonte, volume, travado etc).
function recordLastState(entityId, stateKey, isOptimistic = false) {
  const now = Date.now()
  const last = lastStateMap.get(entityId)
  if (!isOptimistic && last && last.state === stateKey && now - last.timestamp < STATE_DEDUP_WINDOW_MS) {
    return false
  }
  touchLastState(entityId, stateKey, now)
  return true
}

function buildStateChangedKey(deviceState, state) {
  if (!state || typeof state !== 'object') return deviceState
  const normalizePart = (value) => {
    if (value === undefined) return null
    if (value === null) return null
    if (typeof value === 'number') return Number.isFinite(value) ? value : String(value)
    if (typeof value === 'string' || typeof value === 'boolean') return value
    try {
      return JSON.stringify(value)
    } catch {
      return String(value)
    }
  }
  return JSON.stringify({
    state: deviceState,
    brightness: normalizePart(state.brightness),
    color: normalizePart(state.hexColor !== undefined ? state.hexColor : state.rgbColor),
    colorTemp: normalizePart(state.colorTempKelvin !== undefined ? state.colorTempKelvin : state.colorTemp),
    temperature: normalizePart(state.targetTemperature !== undefined ? state.targetTemperature : state.temperature),
    hvacMode: normalizePart(state.hvacMode),
    position: normalizePart(state.position),
    isOpen: normalizePart(state.isOpen),
    source: normalizePart(state.source),
    volume: state.volume != null ? Math.round(Number(state.volume) * 100) : null,
    muted: normalizePart(state.isMuted),
    playing: normalizePart(state.isPlaying),
    locked: normalizePart(state.locked),
    raw: normalizePart(state.rawState),
    value: normalizePart(state.value !== undefined ? state.value : state.state)
  })
}

function dispatchStateChangedEvent(eventData) {
  const dispatchEvent = (typeof momai !== 'undefined' && momai && typeof momai.sendEvent === 'function')
    ? (type, payload) => momai.sendEvent(type, payload)
    : (type, payload) => {
        safeSend({ type: 'event', eventType: type, data: payload })
      }
  dispatchEvent('state_changed', { ...eventData })
}

function clearPendingStateEvent(entityId) {
  const pending = pendingStateEvents.get(entityId)
  if (pending && pending.timer) clearTimeout(pending.timer)
  pendingStateEvents.delete(entityId)
}

function scheduleStateFlush(entityId, stateKey, eventData, remainingMs) {
  const existing = pendingStateEvents.get(entityId)
  if (existing && existing.timer) clearTimeout(existing.timer)
  const timer = setTimeout(() => {
    pendingStateEvents.delete(entityId)
    try {
      touchLastState(entityId, stateKey, Date.now())
      dispatchStateChangedEvent(eventData)
    } catch (err) {
      console.warn('[runtime] Erro ao transmitir state_changed (flush final):', err)
    }
  }, Math.max(1, remainingMs))
  if (typeof timer.unref === 'function') timer.unref()
  pendingStateEvents.set(entityId, { timer, stateKey, eventData })
}

if (typeof connector.on === 'function') {
  connector.on('state_changed', (data) => {
    if (data && data.device) {
      try {
        const state = data.device.state
        const deviceState =
          state && typeof state === 'object'
            ? state.on != null
              ? state.on
                ? 'on'
                : 'off'
              : String(state.value ?? state.state ?? '')
            : String(state ?? '')

        const stateKey = buildStateChangedKey(deviceState, state)
        const entityId = data.entityId || data.device.id
        const isOptimistic = Boolean(data.optimistic)

        const eventData = {
          device: data.device,
          entityId,
          deviceName: data.device.name || data.device.id,
          deviceState,
          deviceRoom: data.device.room || null
        }

        const now = Date.now()
        const last = lastStateMap.get(entityId)
        if (!isOptimistic && last && last.state === stateKey && now - last.timestamp < STATE_DEDUP_WINDOW_MS) {
          // Duplicata dentro da janela: não descarta para sempre. Agenda um
          // flush de borda final com o payload mais recente para o fim da janela.
          scheduleStateFlush(entityId, stateKey, eventData, STATE_DEDUP_WINDOW_MS - (now - last.timestamp))
          return
        }

        clearPendingStateEvent(entityId)
        touchLastState(entityId, stateKey, now)
        dispatchStateChangedEvent(eventData)
      } catch (err) {
        console.warn('[runtime] Erro ao transmitir evento state_changed:', err)
      }
    }
  })

  connector.on('connection_changed', (data) => {
    const dispatchEvent = (typeof momai !== 'undefined' && momai && typeof momai.sendEvent === 'function')
      ? (type, payload) => momai.sendEvent(type, payload)
      : (type, payload) => {
          safeSend({ type: 'event', eventType: type, data: payload })
        }

    try {
      dispatchEvent('connection_changed', {
        connected: Boolean(data?.connected),
        error: data?.error || null
      })
    } catch (err) {
      console.warn('[runtime] Erro ao transmitir evento connection_changed:', err)
    }
  })
}

async function refreshDeviceCache() {
  try {
    await connector.ensureConnected().catch(() => {})
    return (typeof connector.syncDevices === 'function') ? await connector.syncDevices() : await connector.getDevices()
  } catch {
    return []
  }
}

// Background reconciliation (every 5 min) to discover new devices and refresh
// the offline cache. State changes already arrive over the WebSocket/SSE, so
// a shorter interval only added load to the Home Assistant server.
syncInterval = setInterval(async () => {
  if (ready && connector.isConnected) {
    await refreshDeviceCache().catch(() => {})
  }
}, 300000)
if (typeof syncInterval.unref === 'function') syncInterval.unref()

const tools = module.exports.tools = [
  {
    name: 'control_device',
    description: 'Liga, desliga ou ajusta um dispositivo inteligente (luzes, interruptores, TV, ar condicionado, etc). Use list_devices primeiro para ver os nomes disponíveis.',
    parameters: {
      type: 'object',
      required: ['device_name', 'action'],
      properties: {
        device_name: {
          type: 'string',
          description: 'Nome exato ou parcial do dispositivo'
        },
        action: {
          type: 'string',
          enum: ['on', 'off', 'toggle'],
          description: 'Ação principal'
        },
        brightness: {
          type: 'number',
          description: 'Brilho (0-100) para luzes'
        },
        color: {
          type: 'string',
          description: 'Cor da luz (ex: "vermelho", "azul", "verde", "amarelo", "roxo", "rosa", "laranja", "branco", "quente", "frio" ou HEX "#FF0000")'
        },
        color_temp: {
          type: 'number',
          description: 'Temperatura da cor em Kelvin (ex: 2700 para luz quente, 6500 para luz fria)'
        }
      }
    },
    permission: 'allow'
  },
  {
    name: 'set_light_color',
    description: 'Mude a cor, brilho ou temperatura de cor de uma lâmpada ou fita LED inteligente. Informe ao menos um parâmetro além de device_name: color, brightness ou color_temp.',
    parameters: {
      type: 'object',
      required: ['device_name'],
      properties: {
        device_name: {
          type: 'string',
          description: 'Nome da lâmpada ou grupo de luzes (obrigatório; informe também ao menos um entre color, brightness ou color_temp)'
        },
        color: {
          type: 'string',
          description: 'Nome da cor (ex: "vermelho", "azul", "verde", "amarelo", "roxo", "rosa", "laranja", "branco", "quente", "frio") ou formato HEX (opcional; ao menos um entre color, brightness ou color_temp é obrigatório)'
        },
        brightness: {
          type: 'number',
          description: 'Brilho da lâmpada de 0 a 100% (opcional; ao menos um entre color, brightness ou color_temp é obrigatório)'
        },
        color_temp: {
          type: 'number',
          description: 'Temperatura da cor em Kelvin (ex: 2700K a 6500K) (opcional; ao menos um entre color, brightness ou color_temp é obrigatório)'
        }
      }
    },
    permission: 'allow'
  },
  {
    name: 'control_tv_remote',
    description: 'Controle de TV e reprodutores de mídia: comandos de controle remoto (power, volume, mute, canais, navegação), alternância de entrada/fonte (HDMI 1, Netflix) e reprodução. Informe ao menos um parâmetro além de device_name: command ou action.',
    parameters: {
      type: 'object',
      required: ['device_name'],
      properties: {
        device_name: {
          type: 'string',
          description: 'Nome da TV ou Media Player (obrigatório; informe também command ou action)'
        },
        command: {
          type: 'string',
          description: 'Botão do controle remoto: power, volume_up, volume_down, mute, channel_up, channel_down, play, pause, home, back, up, down, left, right, select (opcional; ao menos um entre command ou action é obrigatório)'
        },
        action: {
          type: 'string',
          enum: ['play', 'pause', 'stop', 'next', 'previous', 'volume_up', 'volume_down', 'mute', 'unmute', 'source', 'volume'],
          description: 'Ação de mídia (opcional; ao menos um entre command ou action é obrigatório)'
        },
        value: {
          type: 'string',
          description: 'Valor para ação (ex: nível do volume de 0 a 100, ou nome da entrada/fonte como "HDMI 1", "Netflix")'
        }
      }
    },
    permission: 'allow'
  },
  {
    name: 'control_climate',
    description: 'Ajuste a temperatura alvo e o modo de operação do ar condicionado ou termostato. Informe ao menos um parâmetro além de device_name: temperature ou hvac_mode.',
    parameters: {
      type: 'object',
      required: ['device_name'],
      properties: {
        device_name: {
          type: 'string',
          description: 'Nome do ar condicionado ou termostato (obrigatório; informe também temperature ou hvac_mode)'
        },
        temperature: {
          type: 'number',
          description: 'Temperatura desejada em graus Celsius (opcional; ao menos um entre temperature ou hvac_mode é obrigatório)'
        },
        hvac_mode: {
          type: 'string',
          enum: ['cool', 'heat', 'fan_only', 'auto', 'off'],
          description: 'Modo do ar condicionado: cool (frio), heat (quente), fan_only (ventilação), auto (automático), off (desligado) (opcional; ao menos um entre temperature ou hvac_mode é obrigatório)'
        }
      }
    },
    permission: 'allow'
  },
  {
    name: 'call_ha_service',
    description: 'Executa um serviço arbitrário do Home Assistant (para automações avançadas e serviços não mapeados).',
    parameters: {
      type: 'object',
      required: ['domain', 'service'],
      properties: {
        domain: {
          type: 'string',
          description: 'Domínio do serviço (ex: "light", "media_player", "climate", "remote", "cover", "vacuum", "scene")'
        },
        service: {
          type: 'string',
          description: 'Nome do serviço (ex: "turn_on", "send_command", "select_source", "set_temperature")'
        },
        data: {
          type: 'object',
          description: 'Dados adicionais em JSON para o serviço (ex: { entity_id: "light.sala", rgb_color: [255,0,0] })'
        }
      }
    },
    permission: {
      policy: 'allow',
      rules: [
        {
          id: 'deny_shell_command',
          field: 'domain',
          pattern: '^\\s*shell_command\\s*$',
          policy: 'deny',
          reason: 'O domínio shell_command não é permitido.'
        },
        {
          id: 'deny_python_script',
          field: 'domain',
          pattern: '^\\s*python_script\\s*$',
          policy: 'deny',
          reason: 'O domínio python_script não é permitido.'
        },
        {
          id: 'deny_pyscript',
          field: 'domain',
          pattern: '^\\s*pyscript\\s*$',
          policy: 'deny',
          reason: 'O domínio pyscript não é permitido.'
        },
        {
          id: 'ask_lock',
          field: 'domain',
          pattern: '^\\s*lock\\s*$',
          policy: 'ask',
          reason: 'Comandos em fechaduras exigem confirmação do usuário.'
        },
        {
          id: 'ask_alarm_control_panel',
          field: 'domain',
          pattern: '^\\s*alarm_control_panel\\s*$',
          policy: 'ask',
          reason: 'Comandos no alarme exigem confirmação do usuário.'
        }
      ]
    }
  },
  {
    name: 'list_devices',
    description: 'Lista todos os dispositivos inteligentes disponíveis com seus estados atuais.',
    parameters: {
      type: 'object',
      properties: {
        room: {
          type: 'string',
          description: 'Filtrar por cômodo (opcional)'
        },
        connectionId: {
          type: 'string',
          description: 'Filtrar por uma conexão específica do Home Assistant (opcional)'
        }
      }
    },
    permission: 'allow'
  },
  {
    name: 'query_device',
    description: 'Obtém o estado detalhado de um dispositivo específico.',
    parameters: {
      type: 'object',
      required: ['device_name'],
      properties: {
        device_name: {
          type: 'string',
          description: 'Nome do dispositivo'
        }
      }
    },
    permission: 'allow'
  },
  {
    name: 'open_device_control',
    description: 'Abre a interface de controle flutuante (overlay window) de um dispositivo específico (TV, controle remoto, lâmpada, ar condicionado, etc) quando o usuário pede para abrir ou exibir a tela de controle do dispositivo.',
    parameters: {
      type: 'object',
      required: ['device_name'],
      properties: {
        device_name: {
          type: 'string',
          description: 'Nome do dispositivo cujo controle deve ser exibido (ex: "televisão", "luz da sala", "ar condicionado")'
        }
      }
    },
    permission: 'allow'
  },
  {
    name: 'close_device_control',
    description: 'Fecha a interface de controle flutuante (overlay) aberta. Use device_name para fechar o controle de um dispositivo específico; omita para fechar o controle mais recente; ou use all=true para fechar todos os controles abertos.',
    parameters: {
      type: 'object',
      required: [],
      properties: {
        device_name: {
          type: 'string',
          description: 'Nome do dispositivo cujo controle deve ser fechado (opcional). Ex: "televisão", "luz da sala".'
        },
        all: {
          type: 'boolean',
          description: 'Se true, fecha todos os controles abertos.'
        }
      }
    },
    permission: 'allow'
  },
  {
    name: 'connect_to_home_assistant',
    description: 'Comando interno da interface: conecta ao Home Assistant com URL, token e nome.',
    parameters: {
      type: 'object',
      required: ['url', 'token'],
      properties: {
        url: { type: 'string', description: 'URL do servidor Home Assistant' },
        token: { type: 'string', description: 'Token de acesso de longa duração' },
        name: { type: 'string', description: 'Nome de exibição da conexão' }
      }
    },
    permission: 'allow',
    uiOnly: true
  },
  {
    name: 'get_devices',
    description: 'Comando interno da interface: lista os dispositivos disponíveis.',
    parameters: {
      type: 'object',
      properties: {
        connectionId: { type: 'string', description: 'Filtrar por uma conexão específica' }
      }
    },
    permission: 'allow',
    uiOnly: true
  },
  {
    name: 'sync_devices',
    description: 'Comando interno da interface: sincroniza e retorna os dispositivos.',
    parameters: {
      type: 'object',
      properties: {
        connectionId: { type: 'string', description: 'Filtrar por uma conexão específica' }
      }
    },
    permission: 'allow',
    uiOnly: true
  },
  {
    name: 'get_device_state',
    description: 'Comando interno da interface: consulta o estado de um dispositivo específico.',
    parameters: {
      type: 'object',
      required: ['deviceId'],
      properties: {
        deviceId: { type: 'string', description: 'ID do dispositivo' },
        providerType: { type: 'string', description: 'Tipo do provider (ex: homeassistant)' }
      }
    },
    permission: 'allow',
    uiOnly: true
  },
  {
    name: 'turn_on_device',
    description: 'Comando interno da interface: liga um dispositivo.',
    parameters: {
      type: 'object',
      required: ['deviceId'],
      properties: {
        deviceId: { type: 'string', description: 'ID do dispositivo' },
        providerType: { type: 'string', description: 'Tipo do provider (ex: homeassistant)' },
        params: { type: 'object', description: 'Parâmetros extras (ex: brightness, color, color_temp)' }
      }
    },
    permission: 'allow',
    uiOnly: true
  },
  {
    name: 'turn_off_device',
    description: 'Comando interno da interface: desliga um dispositivo.',
    parameters: {
      type: 'object',
      required: ['deviceId'],
      properties: {
        deviceId: { type: 'string', description: 'ID do dispositivo' },
        providerType: { type: 'string', description: 'Tipo do provider (ex: homeassistant)' },
        params: { type: 'object', description: 'Parâmetros extras do comando' }
      }
    },
    permission: 'allow',
    uiOnly: true
  },
  {
    name: 'toggle_device',
    description: 'Comando interno da interface: alterna o estado (liga/desliga) de um dispositivo.',
    parameters: {
      type: 'object',
      required: ['deviceId'],
      properties: {
        deviceId: { type: 'string', description: 'ID do dispositivo' },
        providerType: { type: 'string', description: 'Tipo do provider (ex: homeassistant)' }
      }
    },
    permission: 'allow',
    uiOnly: true
  },
  {
    name: 'set_climate',
    description: 'Comando interno da interface: ajusta temperatura e/ou modo de climatização.',
    parameters: {
      type: 'object',
      required: ['deviceId'],
      properties: {
        deviceId: { type: 'string', description: 'ID do dispositivo' },
        temperature: { type: 'number', description: 'Temperatura desejada em Celsius' },
        hvacMode: { type: 'string', enum: ['cool', 'heat', 'fan_only', 'auto', 'off'], description: 'Modo de operação do clima' },
        providerType: { type: 'string', description: 'Tipo do provider (ex: homeassistant)' }
      }
    },
    permission: 'allow',
    uiOnly: true
  },
  {
    name: 'list_connections',
    description: 'Comando interno da interface: lista as conexões configuradas.',
    parameters: {
      type: 'object',
      properties: {}
    },
    permission: 'allow',
    uiOnly: true
  },
  {
    name: 'get_status',
    description: 'Comando interno da interface: retorna o status da conexão e dos providers.',
    parameters: {
      type: 'object',
      properties: {}
    },
    permission: 'allow',
    uiOnly: true
  },
  {
    name: 'get_last_connection',
    description: 'Comando interno da interface: retorna a última conexão salva para o formulário.',
    parameters: {
      type: 'object',
      properties: {}
    },
    permission: 'allow',
    uiOnly: true
  },
  {
    name: 'disconnect_all',
    description: 'Comando interno da interface: desconecta todas as conexões e desativa a reconexão automática.',
    parameters: {
      type: 'object',
      properties: {}
    },
    permission: 'allow',
    uiOnly: true
  },
  {
    name: 'remove_connection',
    description: 'Comando interno da interface: remove uma conexão salva.',
    parameters: {
      type: 'object',
      required: ['connectionId'],
      properties: {
        connectionId: { type: 'string', description: 'ID da conexão' }
      }
    },
    permission: 'allow',
    uiOnly: true
  },
  {
    name: 'call_service',
    description: 'Comando interno da interface: executa um serviço do Home Assistant.',
    parameters: {
      type: 'object',
      required: ['domain', 'service'],
      properties: {
        domain: { type: 'string', description: 'Domínio do serviço' },
        service: { type: 'string', description: 'Nome do serviço' },
        data: { type: 'object', description: 'Dados adicionais do serviço' },
        providerType: { type: 'string', description: 'Tipo do provider (ex: homeassistant)' }
      }
    },
    permission: 'allow',
    uiOnly: true
  },
  {
    name: 'get_actions',
    description: 'Comando interno da interface: retorna as ações de automação salvas.',
    parameters: {
      type: 'object',
      properties: {}
    },
    permission: 'allow',
    uiOnly: true
  },
  {
    name: 'set_actions',
    description: 'Comando interno da interface: salva as ações de automação configuradas.',
    parameters: {
      type: 'object',
      required: ['actions'],
      properties: {
        actions: {
          type: 'array',
          description: 'Lista de ações ({ id?, target, tool, args?, when? })',
          items: { type: 'object', description: 'Ação configurada' }
        }
      }
    },
    permission: 'allow',
    uiOnly: true
  }
]

const UI_ONLY_TOOL_NAMES = new Set(tools.filter((tool) => tool.uiOnly === true).map((tool) => tool.name))

hbInterval = setInterval(() => {
  safeSend({ type: 'heartbeat', timestamp: Date.now() })
}, 30000)
if (typeof hbInterval.unref === 'function') hbInterval.unref()

process.on('message', async (msg) => {
  if (!msg || typeof msg !== 'object') return
  if (msg.type === 'storage-response') {
    routeStorageResponse(msg)
    return
  }
  if (msg.type === 'execute') {
    try {
      const { requestId, payload } = msg
      const { toolName, args = {}, momai } = payload || {}
      const callContext = (payload && (payload.momai || payload.context || payload.payload?.context)) || momai
      const originMeta = {}
      if (payload && typeof payload === 'object') {
        for (const key of ['origin', 'source', 'channel', 'caller', 'isUi', 'isUI', 'ui', 'fromUi', 'fromUI', 'uiOrigin']) {
          if (payload[key] !== undefined) originMeta[key] = payload[key]
        }
      }
      const hasOriginMeta = Object.keys(originMeta).length > 0
      const callArg = hasOriginMeta
        ? { toolName, args, momai: callContext, ...originMeta, payload }
        : toolName
      const result = hasOriginMeta
        ? await executeTool(callArg)
        : await executeTool(toolName, args, callContext)
      safeSend({ type: 'response', requestId, result })
    } catch (err) {
      safeSend({
        type: 'response',
        requestId: msg.requestId,
        result: { ok: false, error: err.message }
      })
    }
  } else if (msg.type === 'shutdown') {
    shutdownRuntime(0, new Error('shutdown'))
  }
})

process.on('disconnect', () => {
  shutdownRuntime(0, new Error('disconnect'))
})

function normalizeString(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

// Canonical (non-localized) state codes. The chat model and the UI translate
// them for display; hardcoding pt-BR labels here leaked into every locale and
// broke the widgets' on/off detection (they check English state codes).
function deviceStateCode(device) {
  const domain = device?.domain
  const raw = String(device?.state?.rawState ?? '').toLowerCase().trim()
  const on = Boolean(device?.state?.on)

  if (domain === 'climate') {
    return raw || (on ? 'on' : 'off')
  }

  if (domain === 'sensor' || domain === 'binary_sensor' || domain === 'sun' || domain === 'weather') {
    return raw || (on ? 'on' : 'off')
  }

  // light / switch / fan / media_player / remote / etc.
  return on ? 'on' : 'off'
}

const STOP_WORDS = new Set(['da', 'do', 'das', 'dos', 'de', 'a', 'o', 'e', 'para', 'com', 'meu', 'minha', 'seu', 'sua'])
const SYNONYMS = {
  tv: ['televisao', 'television', 'tv', 'media_player', 'remote'],
  televisao: ['tv', 'television', 'televisao', 'media_player'],
  luz: ['lampada', 'iluminacao', 'light', 'led'],
  lampada: ['luz', 'iluminacao', 'light', 'led'],
  ar: ['clima', 'termostato', 'arcondicionado', 'climate'],
  clima: ['ar', 'termostato', 'climate']
}

function queryTokens(normQuery) {
  return normQuery
    .split(/\s+/)
    .map((w) => w.replace(/[^a-z0-9]/g, ''))
    .filter((w) => w.length >= 2 && !STOP_WORDS.has(w))
}

function scoreDeviceMatch(tokens, device) {
  const normName = normalizeString(device.name)
  const normId = normalizeString(device.id)
  const normRoom = normalizeString(device.room)
  let score = 0
  for (const token of tokens) {
    const matchPatterns = SYNONYMS[token] || [token]
    if (matchPatterns.some((p) => normName.includes(p))) score += 3
    if (matchPatterns.some((p) => normId.includes(p))) score += 2
    if (matchPatterns.some((p) => normRoom.includes(p))) score += 2
  }
  return score
}

// Ranked partial matches (score > 0), best first. Pure function.
function rankDeviceMatches(query, devices) {
  if (!query || typeof query !== 'string' || !Array.isArray(devices) || devices.length === 0) return []
  const normQuery = normalizeString(query)
  if (!normQuery) return []
  const tokens = queryTokens(normQuery)
  if (tokens.length === 0) return []
  return devices
    .map((device) => ({ device, score: scoreDeviceMatch(tokens, device) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
}

// Pure best-effort matching (used when the caller only needs a single id,
// e.g. closing an overlay). Ambiguity is not surfaced here.
function matchDeviceFromList(query, devices) {
  if (!query || typeof query !== 'string' || !Array.isArray(devices) || devices.length === 0) return null
  const normQuery = normalizeString(query)
  if (!normQuery) return null
  const exact = devices.find(
    (d) => normalizeString(d.name) === normQuery || normalizeString(d.id) === normQuery
  )
  if (exact) return exact
  const partial = devices.find(
    (d) => normalizeString(d.name).includes(normQuery) || normalizeString(d.id).includes(normQuery)
  )
  if (partial) return partial
  const ranked = rankDeviceMatches(query, devices)
  return ranked.length > 0 ? ranked[0].device : null
}

function summarizeDevice(device) {
  return {
    name: device.name,
    id: device.id,
    room: device.room || null,
    domain: device.domain,
    type: device.type || device.domain
  }
}

/**
 * Resolves a device query against an already-fetched list.
 *
 * Returns `{ device, candidates }`. `candidates` is non-empty when the query
 * is ambiguous (several devices tie for the best score, or a lock would be
 * operated from a partial name). Callers return the candidates to the model
 * and let it ask the user which device to use; no confirmation text is
 * hardcoded here.
 */
function resolveDeviceQuery(query, devices) {
  if (!query || typeof query !== 'string' || !Array.isArray(devices) || devices.length === 0) {
    return { device: null, candidates: [] }
  }
  const normQuery = normalizeString(query)
  if (!normQuery) return { device: null, candidates: [] }
  const exact = devices.find(
    (d) => normalizeString(d.name) === normQuery || normalizeString(d.id) === normQuery
  )
  if (exact) return { device: exact, candidates: [] }
  const ranked = rankDeviceMatches(query, devices)
  if (ranked.length === 0) return { device: null, candidates: [] }
  const topScore = ranked[0].score
  const tied = ranked.filter((entry) => entry.score === topScore).map((entry) => entry.device)
  if (tied.length > 1 || tied[0].domain === 'lock') {
    return { device: null, candidates: tied.slice(0, 5) }
  }
  return { device: tied[0], candidates: [] }
}

// Fetches devices (with connection attempt) then resolves exact/ambiguous match.
async function resolveDevice(query, momai) {
  if (!query || typeof query !== 'string') return { device: null, candidates: [] }
  await connector.ensureConnected(momai).catch(() => {})
  const devices = await connector.getDevices().catch(() => [])
  return resolveDeviceQuery(query, devices)
}

// Best-effort single device (close overlay); never blocks on ambiguity.
async function matchDevice(query, momai) {
  if (!query || typeof query !== 'string') return null
  await connector.ensureConnected(momai).catch(() => {})
  const devices = await connector.getDevices().catch(() => [])
  return matchDeviceFromList(query, devices)
}

function ambiguousDeviceResult(query, candidates) {
  return {
    ok: false,
    ambiguous: true,
    candidates: candidates.map(summarizeDevice),
    error: `Mais de um dispositivo corresponde a "${query}".`
  }
}

const LIGHT_BRIGHTNESS_MIN = 0
const LIGHT_BRIGHTNESS_MAX = 100
const LIGHT_COLOR_TEMP_MIN = 1000
const LIGHT_COLOR_TEMP_MAX = 10000
const CLIMATE_TEMP_MIN = 5
const CLIMATE_TEMP_MAX = 40
const HVAC_MODES = new Set(['cool', 'heat', 'fan_only', 'auto', 'off'])
const MEDIA_ACTIONS = new Set([
  'play', 'pause', 'stop', 'next', 'previous',
  'volume_up', 'volume_down', 'mute', 'unmute', 'source', 'volume'
])
const TV_COMMAND_RE = /^[A-Za-z0-9À-ÿ _.+:()&,'-]{1,64}$/
const HA_PATH_RE = /^[a-z][a-z0-9_]{0,63}$/
const DENIED_HA_DOMAINS = new Set(['shell_command', 'python_script', 'pyscript'])

function validateLightParams(args, requireAtLeastOne) {
  const hasColor = args.color !== undefined && args.color !== null && args.color !== ''
  const hasBrightness = args.brightness !== undefined && args.brightness !== null && args.brightness !== ''
  const hasColorTemp = args.color_temp !== undefined && args.color_temp !== null && args.color_temp !== ''
  if (requireAtLeastOne && !hasColor && !hasBrightness && !hasColorTemp) {
    return 'Informe ao menos color, brightness ou color_temp.'
  }
  if (hasBrightness) {
    if (
      typeof args.brightness !== 'number' ||
      !Number.isFinite(args.brightness) ||
      args.brightness < LIGHT_BRIGHTNESS_MIN ||
      args.brightness > LIGHT_BRIGHTNESS_MAX
    ) {
      return `brightness deve ser um número entre ${LIGHT_BRIGHTNESS_MIN} e ${LIGHT_BRIGHTNESS_MAX}.`
    }
  }
  if (hasColorTemp) {
    if (
      typeof args.color_temp !== 'number' ||
      !Number.isFinite(args.color_temp) ||
      args.color_temp < LIGHT_COLOR_TEMP_MIN ||
      args.color_temp > LIGHT_COLOR_TEMP_MAX
    ) {
      return `color_temp deve ser um número entre ${LIGHT_COLOR_TEMP_MIN} e ${LIGHT_COLOR_TEMP_MAX} Kelvin.`
    }
  }
  if (hasColor) {
    if (typeof args.color !== 'string') return 'color deve ser uma string.'
    const color = args.color.trim()
    if (!color || color.length > 64) return 'color inválida.'
    const looksHex = /^#?[0-9a-fA-F]{3}([0-9a-fA-F]{3})?$/.test(color)
    const looksName = /^[A-Za-zÀ-ÿ][A-Za-zÀ-ÿ -]*$/.test(color)
    if (!looksHex && !looksName) return 'color inválida. Use um nome de cor ou HEX.'
  }
  return null
}

function validateHvacMode(mode) {
  if (mode === undefined || mode === null || mode === '') return null
  if (typeof mode !== 'string' || !HVAC_MODES.has(mode)) {
    return `hvac_mode inválido: ${String(mode)}. Use cool, heat, fan_only, auto ou off.`
  }
  return null
}

function validateClimateParams(args) {
  const hasTemp = args.temperature !== undefined && args.temperature !== null && args.temperature !== ''
  const modeError = validateHvacMode(args.hvac_mode)
  if (modeError) return modeError
  if (!hasTemp && !args.hvac_mode) return 'Informe temperature ou hvac_mode.'
  if (hasTemp) {
    if (
      typeof args.temperature !== 'number' ||
      !Number.isFinite(args.temperature) ||
      args.temperature < CLIMATE_TEMP_MIN ||
      args.temperature > CLIMATE_TEMP_MAX
    ) {
      return `temperature deve ser um número entre ${CLIMATE_TEMP_MIN} e ${CLIMATE_TEMP_MAX} °C.`
    }
  }
  return null
}

function validateTvRemoteParams(args) {
  const hasCommand = args.command !== undefined && args.command !== null && args.command !== ''
  const hasAction = args.action !== undefined && args.action !== null && args.action !== ''
  if (!hasCommand && !hasAction) return 'Informe command ou action'
  if (hasCommand) {
    if (typeof args.command !== 'string') return 'command deve ser uma string.'
    const command = args.command.trim()
    if (!command || command.length > 64 || command.includes('..') || !TV_COMMAND_RE.test(command)) {
      return 'command inválido. Use um botão do controle remoto ou um nome de fonte simples.'
    }
  }
  if (hasAction) {
    if (typeof args.action !== 'string' || !MEDIA_ACTIONS.has(args.action)) {
      return `action inválida: ${String(args.action)}.`
    }
  }
  const hasValue = args.value !== undefined && args.value !== null && args.value !== ''
  if (hasAction && (args.action === 'volume' || args.action === 'source') && !hasValue) {
    return `Informe value para a ação ${args.action}.`
  }
  if (hasValue) {
    if (hasAction && args.action === 'volume') {
      const numeric = typeof args.value === 'number' ? args.value : Number(String(args.value).trim())
      if (!Number.isFinite(numeric) || numeric < 0 || numeric > 100) {
        return 'value para volume deve ser um número entre 0 e 100.'
      }
    } else if (hasAction && args.action === 'source') {
      if (typeof args.value !== 'string' || args.value.trim().length === 0 || args.value.length > 128) {
        return 'value para source deve ser um nome de fonte não vazio (até 128 caracteres).'
      }
    } else if (typeof args.value !== 'string' && typeof args.value !== 'number') {
      return 'value deve ser uma string ou número.'
    } else if (String(args.value).length > 128) {
      return 'value muito longo.'
    }
  }
  return null
}

function validateHaServiceCall(domain, service, data) {
  if (!domain || !service) return { ok: false, error: 'Informe domain e service' }
  if (typeof domain !== 'string' || !HA_PATH_RE.test(domain)) {
    return { ok: false, error: 'Domínio inválido. Use apenas letras minúsculas, números e underscore.' }
  }
  if (typeof service !== 'string' || !HA_PATH_RE.test(service)) {
    return { ok: false, error: 'Serviço inválido. Use apenas letras minúsculas, números e underscore.' }
  }
  if (DENIED_HA_DOMAINS.has(domain)) {
    return { ok: false, error: `Domínio "${domain}" não é permitido.` }
  }
  if (data !== undefined && data !== null) {
    if (!isPlainObject(data)) {
      return { ok: false, error: 'data deve ser um objeto JSON.' }
    }
    try {
      if (JSON.stringify(data).length > 65536) {
        return { ok: false, error: 'data excede o tamanho máximo permitido.' }
      }
    } catch {
      return { ok: false, error: 'data não é serializável em JSON.' }
    }
  }
  return { ok: true, data: isPlainObject(data) ? data : {} }
}

const SENSITIVE_KEY_RE = /(token|password|passwd|secret|credential|code|pin|authorization|api[_-]?key)/i

function redactSensitive(value, depth = 0, seen = new WeakSet()) {
  if (value === null || value === undefined) return value
  if (typeof value !== 'object') return value
  if (depth > 6) return '[truncated]'
  if (seen.has(value)) return '[circular]'
  seen.add(value)
  if (Array.isArray(value)) {
    return value.slice(0, 50).map((entry) => redactSensitive(entry, depth + 1, seen))
  }
  const out = {}
  let count = 0
  for (const key of Object.keys(value)) {
    if (count >= 50) {
      out['...'] = '[truncated]'
      break
    }
    count++
    if (SENSITIVE_KEY_RE.test(key)) out[key] = '[REDACTED]'
    else out[key] = redactSensitive(value[key], depth + 1, seen)
  }
  return out
}

function safeLogJson(value, maxLength = 2000) {
  let serialized
  try {
    serialized = JSON.stringify(redactSensitive(value))
  } catch {
    serialized = String(value)
  }
  if (serialized === undefined) serialized = 'undefined'
  return serialized.length > maxLength ? serialized.slice(0, maxLength) + '…' : serialized
}

const NON_UI_ORIGINS = new Set([
  'model', 'llm', 'assistant', 'chat', 'automation', 'tool', 'tool_call', 'tool-call',
  'non-ui', 'non_ui', 'system', 'agent'
])

function isExplicitNonUiCall(meta, depth = 0, seen = new WeakSet()) {
  if (!meta || typeof meta !== 'object' || depth > 3) return false
  if (seen.has(meta)) return false
  seen.add(meta)
  for (const key of ['origin', 'source', 'channel', 'caller', 'callerType', 'invokedBy', 'via']) {
    if (typeof meta[key] === 'string' && NON_UI_ORIGINS.has(meta[key].toLowerCase().trim())) return true
  }
  for (const key of ['isUi', 'isUI', 'ui', 'fromUi', 'fromUI', 'uiOrigin']) {
    if (meta[key] === false) return true
  }
  if (meta.clientType === 'model' || meta.clientType === 'llm') return true
  for (const key of ['context', 'momai', 'payload']) {
    const nested = meta[key]
    if (nested && typeof nested === 'object' && nested !== meta && isExplicitNonUiCall(nested, depth + 1, seen)) return true
  }
  return false
}

async function executeTool(toolName, args, momai) {
  let callMeta = momai && typeof momai === 'object' ? momai : null
  if (typeof toolName === 'object' && toolName !== null) {
    const opts = toolName
    toolName = opts.toolName || opts.name || opts.tool
    args = opts.args || opts.parameters || opts.payload?.args || {}
    momai = opts.momai || opts.context || opts.payload?.context || momai
    callMeta = opts
  }
  args = args || {}
  if (typeof args !== 'object' || Array.isArray(args)) {
    return { ok: false, error: 'Argumentos da ferramenta devem ser um objeto.' }
  }

  if (UI_ONLY_TOOL_NAMES.has(toolName) && isExplicitNonUiCall(callMeta)) {
    const errorMsg = `Ferramenta interna "${toolName}" só pode ser chamada pela interface da extensão.`
    return { ok: false, error: errorMsg, instruction: errorMsg }
  }

  // get_actions/set_actions não dependem do HA — não fazem ensureConnected,
  // senão o modal de Automações fica pendurado quando o HA está offline.
  // Direct action tools skip pre-flight /api/config when the provider already has url+token.
  const DIRECT_ACTION_TOOLS = new Set(['turn_on_device', 'turn_off_device', 'toggle_device', 'call_service', 'call_ha_service'])
  const existingHaProvider = connector.devices?.providers?.get?.('homeassistant')
  const hasConfiguredProvider = Boolean(existingHaProvider && existingHaProvider.url && existingHaProvider.token)
  const skipPreflight =
    toolName === 'connect_to_home_assistant' ||
    toolName === 'get_actions' ||
    toolName === 'set_actions' ||
    (DIRECT_ACTION_TOOLS.has(toolName) && hasConfiguredProvider)
  if (!skipPreflight) {
    await connector.ensureConnected(momai).catch(() => {})
  }

  switch (toolName) {
    case 'control_device': {
      if (!args.device_name || !args.action) {
        const all = await connector.getDevices().catch(() => [])
        const names = all.map((d) => d.name).join(', ')
        return {
          ok: false,
          error: `Informe device_name e action. Dispositivos disponíveis: ${names || 'Nenhum conectado'}`,
          instruction: `Erro: Informe device_name e action. Dispositivos disponíveis: ${names || 'Nenhum conectado'}`
        }
      }
      if (!['on', 'off', 'toggle'].includes(args.action)) {
        return { ok: false, error: `Ação inválida: ${args.action}. Use on, off ou toggle.` }
      }
      const lightParamError = validateLightParams(args, false)
      if (lightParamError) return { ok: false, error: lightParamError, instruction: lightParamError }
      const resolution = await resolveDevice(args.device_name, momai)
      if (resolution.candidates.length > 0) return ambiguousDeviceResult(args.device_name, resolution.candidates)
      const device = resolution.device
      if (!device) {
        const all = await connector.getDevices()
        const errorMsg = `Dispositivo "${args.device_name}" não encontrado. Disponíveis: ${all.map((d) => d.name).join(', ')}`
        return { ok: false, error: errorMsg, instruction: errorMsg }
      }
      let result
      const provider = device.provider?.toLowerCase().replace(/\s+/g, '')
      if (args.action === 'toggle') {
        result = await connector.toggleDevice(device.id, provider)
      } else if (args.action === 'on') {
        result = await connector.turnOnDevice(device.id, provider, {
          brightness: args.brightness,
          color: args.color,
          color_temp: args.color_temp
        })
      } else {
        result = await connector.turnOffDevice(device.id, provider)
      }
      if (result && result.success === false) {
        const errorMsg = `Falha ao ${args.action === 'on' ? 'ligar' : 'desligar'} "${device.name}": ${result.error || 'erro desconhecido'}`
        return { ok: false, error: errorMsg, instruction: errorMsg }
      }
      const successMsg = `Dispositivo "${device.name}" foi ${args.action === 'on' ? 'ligado' : args.action === 'off' ? 'desligado' : 'alternado'} com sucesso.`
      return { ok: true, device: device.name, action: args.action, result, instruction: successMsg }
    }

    case 'set_light_color': {
      if (!args.device_name) return { ok: false, error: 'Informe device_name', instruction: 'Informe device_name' }
      const lightParamError = validateLightParams(args, true)
      if (lightParamError) return { ok: false, error: lightParamError, instruction: lightParamError }
      const resolution = await resolveDevice(args.device_name, momai)
      if (resolution.candidates.length > 0) return ambiguousDeviceResult(args.device_name, resolution.candidates)
      const device = resolution.device
      if (!device) {
        const all = await connector.getDevices()
        const errorMsg = `Dispositivo "${args.device_name}" não encontrado. Disponíveis: ${all.map((d) => d.name).join(', ')}`
        return { ok: false, error: errorMsg, instruction: errorMsg }
      }
      const provider = device.provider?.toLowerCase().replace(/\s+/g, '')
      const result = await connector.turnOnDevice(device.id, provider, {
        color: args.color,
        brightness: args.brightness,
        color_temp: args.color_temp
      })
      if (result && result.success === false) return { ok: false, error: result.error || 'Falha ao atualizar a luz', instruction: result.error || 'Falha ao atualizar a luz' }
      const successMsg = `Luz "${device.name}" ajustada com sucesso.`
      return { ok: true, device: device.name, result, instruction: successMsg }
    }

    case 'control_tv_remote': {
      if (!args.device_name) return { ok: false, error: 'Informe device_name', instruction: 'Informe device_name' }
      const tvParamError = validateTvRemoteParams(args)
      if (tvParamError) return { ok: false, error: tvParamError, instruction: tvParamError }
      const resolution = await resolveDevice(args.device_name, momai)
      if (resolution.candidates.length > 0) return ambiguousDeviceResult(args.device_name, resolution.candidates)
      const device = resolution.device
      if (!device) {
        const all = await connector.getDevices()
        const errorMsg = `Dispositivo "${args.device_name}" não encontrado. Disponíveis: ${all.map((d) => d.name).join(', ')}`
        return { ok: false, error: errorMsg, instruction: errorMsg }
      }
      const provider = device.provider?.toLowerCase().replace(/\s+/g, '')
      let result
      if (args.command) {
        result = await connector.sendRemoteCommand(device.id, args.command, { value: args.value }, provider)
      } else {
        result = await connector.controlMedia(device.id, args.action, args.value, provider)
      }
      if (result && result.success === false) return { ok: false, error: result.error || 'Falha ao controlar a mídia', instruction: result.error || 'Falha ao controlar a mídia' }
      const successMsg = `Comando enviado para a TV/Media "${device.name}" com sucesso.`
      return { ok: true, device: device.name, result, instruction: successMsg }
    }

    case 'control_climate': {
      if (!args.device_name) return { ok: false, error: 'Informe device_name', instruction: 'Informe device_name' }
      const climateParamError = validateClimateParams(args)
      if (climateParamError) return { ok: false, error: climateParamError, instruction: climateParamError }
      const resolution = await resolveDevice(args.device_name, momai)
      if (resolution.candidates.length > 0) return ambiguousDeviceResult(args.device_name, resolution.candidates)
      const device = resolution.device
      if (!device) {
        const all = await connector.getDevices()
        const errorMsg = `Dispositivo "${args.device_name}" não encontrado. Disponíveis: ${all.map((d) => d.name).join(', ')}`
        return { ok: false, error: errorMsg, instruction: errorMsg }
      }
      const provider = device.provider?.toLowerCase().replace(/\s+/g, '')
      const result = await connector.setClimate(device.id, args.temperature, args.hvac_mode, provider)
      if (result && result.success === false) return { ok: false, error: result.error || 'Falha ao controlar a climatização', instruction: result.error || 'Falha ao controlar a climatização' }
      const successMsg = `Climatização do dispositivo "${device.name}" ajustada com sucesso.`
      return { ok: true, device: device.name, result, instruction: successMsg }
    }

    case 'call_ha_service': {
      const validated = validateHaServiceCall(args.domain, args.service, args.data)
      if (!validated.ok) {
        safeSend({ type: 'log', message: `[call_ha_service] REJECTED domain=${String(args.domain)} service=${String(args.service)} data=${safeLogJson(args.data)} error=${validated.error}` })
        return { ok: false, error: validated.error, instruction: validated.error }
      }
      safeSend({ type: 'log', message: `[call_ha_service] domain=${args.domain} service=${args.service} data=${safeLogJson(validated.data)}` })
      const result = await connector.callService(args.domain, args.service, validated.data)
      const successMsg = `Serviço ${args.domain}.${args.service} executado com sucesso.`
      return { ok: true, result, instruction: successMsg }
    }

    case 'list_devices': {
      await connector.ensureConnected(momai).catch(() => {})
      // Never present the offline cache as a live list: the model must know
      // the house is unreachable instead of reporting stale states.
      if (!connector.isConnected) {
        const conns = await connector.listConnections().catch(() => [])
        if (conns.length === 0) {
          return {
            ok: false,
            error: 'Nenhuma conexão do Home Assistant configurada. Configure a integração no painel.',
            instruction: 'Erro: Nenhuma conexão do Home Assistant configurada. Por favor, adicione sua URL e Token no painel do MomAI Smart Home.'
          }
        }
        return {
          ok: false,
          error: 'Falha ao conectar com o Home Assistant. Verifique a URL e o token de acesso.',
          instruction: 'Erro: Não foi possível se conectar ao Home Assistant. Verifique a URL, token ou status da rede.'
        }
      }
      const devices = await connector.getDevices(args.connectionId)
      const filtered = args.room
        ? devices.filter((d) => normalizeString(d.room) === normalizeString(args.room))
        : devices
      const list = filtered.map((d) => ({
        name: d.name,
        id: d.id,
        type: d.domain,
        room: d.room || null,
        state: deviceStateCode(d),
        value: d.domain === 'sensor' ? d.state.value : null,
        temperature: d.state.temperature || d.state.targetTemperature || null,
        brightness: d.state.brightness || null
      }))
      const textList = list.map((d) => `- ${d.name} (${d.type}, estado: ${d.state}${d.room ? ', cômodo: ' + d.room : ''})`).join('\n')
      return {
        ok: true,
        devices: list,
        instruction: `Aqui estão os ${list.length} dispositivos encontrados:\n${textList}\nResponda apresentando essa lista ao usuário de forma clara.`
      }
    }

    case 'query_device': {
      if (!args.device_name) return { ok: false, error: 'Informe device_name', instruction: 'Informe device_name' }
      const resolution = await resolveDevice(args.device_name, momai)
      if (resolution.candidates.length > 0) return ambiguousDeviceResult(args.device_name, resolution.candidates)
      const device = resolution.device
      if (!device) {
        const all = await connector.getDevices().catch(() => [])
        const names = all.map((d) => d.name).join(', ')
        const errorMsg = `Dispositivo "${args.device_name}" não encontrado.${names ? ' Disponíveis: ' + names : ''}`
        return { ok: false, error: errorMsg, instruction: errorMsg }
      }
      return { ok: true, device, instruction: JSON.stringify({ ok: true, device }) }
    }

    case 'open_device_control': {
      // Single getDevices call — avoids cascading HTTP timeouts when HA is offline
      await connector.ensureConnected(momai).catch(() => {})
      const allDevices = await connector.getDevices().catch(() => [])

      // Never open the floating panel while disconnected. Return guidance so
      // the assistant explains the outage and how to connect instead.
      const status = typeof connector.getStatus === 'function' ? connector.getStatus() : null
      const connected = Boolean(connector.isConnected && status?.connected)
      if (!connected) {
        const conns = await connector.listConnections().catch(() => [])
        if (!conns || conns.length === 0) {
          const message = 'Smart Home desconectado: nenhuma conexão do Home Assistant configurada. Abra o painel do MomAI Smart Home, informe a URL do Home Assistant (ex.: http://192.168.1.10:8123) e um Token de Acesso de Longa Duração (Perfil do usuário → Segurança → Tokens de Acesso de Longa Duração), conecte e tente novamente. Nenhum painel foi aberto.'
          return { ok: false, error: message, instruction: message }
        }
        const message = 'Smart Home desconectado: não foi possível alcançar o Home Assistant. Verifique se ele está ligado e na mesma rede, confira a URL e o token, reconecte no painel do MomAI Smart Home e tente novamente. Nenhum painel foi aberto.'
        return { ok: false, error: message, instruction: message }
      }

      // Never invent a device or silently open another one: an unmatched name
      // must be reported so the user (via the assistant) can pick the right
      // device from the available list.
      const resolution = resolveDeviceQuery(args.device_name, allDevices)
      if (resolution.candidates.length > 0) return ambiguousDeviceResult(args.device_name, resolution.candidates)
      const device = resolution.device
      if (!device) {
        const names = allDevices.map((d) => d.name).join(', ')
        const errorMsg = `Dispositivo "${args.device_name}" não encontrado.${names ? ' Disponíveis: ' + names : ''}`
        return { ok: false, error: errorMsg, instruction: errorMsg }
      }

      const overlayPayload = {
        skillId: 'momai-smarthome',
        panel: 'dist/panel.js',
        panelType: 'momaismarthome-panel',
        strategy: 'replace',
        overlayId: device.id,
        overlaySize: getOverlaySizeForDomain(device.domain),
        structuredResponse: {
          type: 'momaismarthome-panel',
          data: {
            device,
            allDevices
          }
        }
      }

      const dispatchEvent = (momai && typeof momai.sendEvent === 'function')
        ? (type, payload) => momai.sendEvent(type, payload)
        : (type, payload) => {
            safeSend({ type: 'event', eventType: type, data: payload })
          }

      try {
        dispatchEvent('open_overlay', overlayPayload)
      } catch (err) {
        console.warn('[runtime] Erro ao enviar sendEvent:', err)
      }

      return {
        ok: true,
        tool: 'open_device_control',
        directResponse: `Abri o controle de "${device.name}" no overlay flutuante.`,
        instruction: `Interface de controle do dispositivo "${device.name}" aberta com sucesso no overlay flutuante.`
      }
    }

    case 'close_device_control': {
      const dispatchEvent = (momai && typeof momai.sendEvent === 'function')        ? (type, payload) => momai.sendEvent(type, payload)
        : (type, payload) => {
            safeSend({ type: 'event', eventType: type, data: payload })
          }
      const deviceName = typeof args?.device_name === 'string' && args.device_name.trim()
        ? args.device_name.trim()
        : ''
      const all = args?.all === true
      let deviceId = ''
      if (deviceName) {
        const dev = await matchDevice(deviceName, momai).catch(() => null)
        deviceId = dev?.id || ''
      }
      try {
        dispatchEvent('close_overlay', { skillId: 'momai-smarthome', device_name: deviceName, overlay_id: deviceId, all })
      } catch (err) {
        console.warn('[runtime] Erro ao enviar close_overlay:', err)
      }
      return {
        ok: true,
        tool: 'close_device_control',
        instruction: all
          ? 'Todos os controles flutuantes foram fechados.'
          : deviceName
            ? `Controle do dispositivo "${deviceName}" fechado.`
            : 'Interface de controle flutuante fechada.'
      }
    }

    case 'get_actions': {
      const actions = await loadConfiguredActions()
      return { ok: true, actions }
    }

    case 'set_actions': {
      const incoming = Array.isArray(args?.actions) ? args.actions : []
      if (incoming.length > MAX_ACTIONS) {
        const errorMsg = `Máximo de ${MAX_ACTIONS} ações permitido.`
        return { ok: false, error: errorMsg, instruction: errorMsg }
      }
      // Valida o shape que a UI monta em page.tsx: { id?, target, tool, args?, when? }
      const valid = incoming.filter(isValidAction)
      await saveConfiguredActions(valid)
      return {
        ok: true,
        actions: valid,
        instruction: valid.length === 1
          ? '1 ação salva.'
          : `${valid.length} ações salvas.`
      }
    }

    case 'connect_to_home_assistant': {
      const result = await connector.connectToHomeAssistant(args.url, args.token, args.name, momai)
      await refreshDeviceCache()
      return { ok: true, ...result }
    }

    case 'get_devices': {
      await connector.ensureConnected(momai).catch(() => {})
      const devices = await connector.getDevices(args.connectionId)
      return { ok: true, devices }
    }

    case 'sync_devices': {
      await connector.ensureConnected(momai).catch(() => {})
      const devices = (typeof connector.syncDevices === 'function') ? await connector.syncDevices(args.connectionId) : await connector.getDevices(args.connectionId)
      return { ok: true, devices }
    }

    case 'get_device_state': {
      const device = await connector.getDeviceState(args.deviceId, args.providerType)
      return { ok: Boolean(device), device }
    }

    case 'turn_on_device': {
      const params = args.params === undefined || args.params === null ? {} : args.params
      if (!isPlainObject(params)) return { ok: false, error: 'params deve ser um objeto.' }
      const result = await connector.turnOnDevice(args.deviceId, args.providerType, params)
      return { ok: result?.success !== false, ...result }
    }

    case 'turn_off_device': {
      const params = args.params === undefined || args.params === null ? {} : args.params
      if (!isPlainObject(params)) return { ok: false, error: 'params deve ser um objeto.' }
      const result = await connector.turnOffDevice(args.deviceId, args.providerType, params)
      return { ok: result?.success !== false, ...result }
    }

    case 'toggle_device': {
      const result = await connector.toggleDevice(args.deviceId, args.providerType)
      return { ok: result?.success !== false, ...result }
    }

    case 'set_climate': {
      const result = await connector.setClimate(args.deviceId, args.temperature, args.hvacMode, args.providerType)
      return { ok: result?.success !== false, ...result }
    }

    case 'list_connections': {
      const connections = await connector.listConnections()
      return { ok: true, connections }
    }

    case 'get_status': {
      const status = await connector.getStatus(momai)
      return { ok: true, ...status }
    }

    case 'get_last_connection': {
      const result = await connector.getLastConnection(momai)
      return { ok: true, ...result }
    }

    case 'disconnect_all': {
      const result = await connector.disconnectAll(momai)
      return { ok: true, ...result }
    }

    case 'remove_connection': {
      const result = await connector.removeConnection(args.connectionId, momai)
      return { ok: true, ...result }
    }

    case 'call_service': {
      const validated = validateHaServiceCall(args.domain, args.service, args.data)
      if (!validated.ok) {
        safeSend({ type: 'log', message: `[call_service] REJECTED domain=${String(args.domain)} service=${String(args.service)} data=${safeLogJson(args.data)} provider=${args.providerType || 'homeassistant'} error=${validated.error}` })
        return { ok: false, error: validated.error }
      }
      safeSend({ type: 'log', message: `[call_service] domain=${args.domain} service=${args.service} data=${safeLogJson(validated.data)} provider=${args.providerType || 'homeassistant'}` })
      try {
        const result = await connector.callService(args.domain, args.service, validated.data, args.providerType || 'homeassistant')
        safeSend({ type: 'log', message: `[call_service] OK domain=${args.domain} service=${args.service} result=${safeLogJson(result)}` })
        return { ok: true, data: result }
      } catch (err) {
        const errMsg = err && err.message ? err.message : String(err)
        safeSend({ type: 'log', message: `[call_service] ERROR domain=${args.domain} service=${args.service} error=${safeLogJson(errMsg)}` })
        return { ok: false, error: errMsg }
      }
    }

    default:
      return { ok: false, error: `Unknown tool: ${toolName}` }
  }
}

module.exports.execute = executeTool
module.exports.executeTool = executeTool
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
}
