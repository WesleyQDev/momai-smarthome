const https = require('https')
const http = require('http')
const BaseProvider = require('../provider.ts')
const { HA_DEFAULT_URL, normalizeBaseUrl } = require('../../config/constants.ts')

let WebSocket
try {
  WebSocket = require('ws')
} catch (e) {
  if (typeof globalThis.WebSocket !== 'undefined') {
    WebSocket = globalThis.WebSocket
  }
}

const HA_DOMAINS = {
  light: { name: 'Light', icon: 'lightbulb', services: ['turn_on', 'turn_off', 'toggle'] },
  switch: { name: 'Switch', icon: 'switch', services: ['turn_on', 'turn_off', 'toggle'] },
  fan: { name: 'Fan', icon: 'fan', services: ['turn_on', 'turn_off', 'toggle'] },
  cover: { name: 'Cover', icon: 'curtains', services: ['open_cover', 'close_cover', 'stop_cover'] },
  lock: { name: 'Lock', icon: 'lock', services: ['lock', 'unlock'] },
  climate: { name: 'Climate', icon: 'thermostat', services: ['set_temperature', 'set_hvac_mode'] },
  sensor: { name: 'Sensor', icon: 'sensor', services: [] },
  binary_sensor: { name: 'Binary Sensor', icon: 'motion', services: [] },
  media_player: {
    name: 'Media Player',
    icon: 'tv',
    services: [
      'turn_on', 'turn_off', 'volume_set', 'volume_mute', 'media_play', 'media_pause',
      'media_stop', 'media_next_track', 'media_previous_track', 'play_media', 'select_source'
    ]
  },
  camera: { name: 'Camera', icon: 'camera', services: ['turn_on', 'turn_off'] },
  vacuum: { name: 'Vacuum', icon: 'vacuum', services: ['start', 'stop', 'return_to_base', 'turn_on', 'turn_off'] },
  scene: { name: 'Scene', icon: 'palette', services: ['turn_on'] },
  automation: { name: 'Automation', icon: 'autorenew', services: ['turn_on', 'turn_off', 'toggle'] },
  alarm_control_panel: { name: 'Alarm', icon: 'security', services: ['alarm_arm_home', 'alarm_arm_away', 'alarm_disarm'] },
  sun: { name: 'Sun', icon: 'sun', services: [] },
  weather: { name: 'Weather', icon: 'cloud-sun', services: [] },
  remote: { name: 'Remote', icon: 'remote', services: ['turn_on', 'turn_off', 'send_command'] }
}

const EXCLUDED_DOMAINS = new Set([
  'update', 'person', 'zone', 'todo', 'tts', 'stt', 'conversation',
  'event', 'hacs', 'device_tracker', 'input_button', 'input_select',
  'select', 'number', 'input_number', 'text', 'input_text', 'datetime',
  'input_datetime', 'persistent_notification', 'button', 'diagnostics',
  'system_health'
])

// Timeout for lightweight GET queries (/api/config, /api/states).
const REQUEST_TIMEOUT_MS = 4000
// Timeout for HA service calls (/api/services/*): cloud-backed integrations
// such as Tuya Sharing can take 4-8s on slow round-trips before HTTP 200.
const SERVICE_TIMEOUT_MS = 10000
// Window after a command during which stale HA polls/WS events (before cloud
// MQTT pushes back the new state) are not allowed to revert optimistic state.
// Cloud integrations can take longer than a few seconds to echo the change.
const STATE_GUARD_MS = 15000
// Delay before a single automatic retry on transient TCP resets (ECONNRESET/EPIPE).
const TRANSIENT_RETRY_DELAY_MS = 150
// Falhas transitórias (rede lenta, timeout, queda breve) NÃO derrubam a conexão
// de imediato: só marcam desconectado após N falhas consecutivas (com probe de
// recuperação entre elas), para uma leve queda não virar a tela de desconectado.
const TRANSIENT_ERRORS_BEFORE_DISCONNECT = 10
// Atraso do probe de recuperação após a primeira falha transitória.
const DISCONNECT_PROBE_DELAY_MS = 5000
const WS_RECONNECT_BASE_MS = 1000
const WS_RECONNECT_MAX_MS = 60000
const WS_HANDSHAKE_TIMEOUT_MS = 10000
const WS_PING_INTERVAL_MS = 25000
const WS_PONG_TIMEOUT_MS = 10000
const REST_POLL_INTERVAL_MS = 30000
const NEGATIVE_SOURCE_TTL_MS = 60000
const SOURCE_CONFIRM_TIMEOUT_MS = 2500
const SOURCE_POLL_INTERVAL_MS = 300
const REMOTE_COMMAND_DEADLINE_MS = 10000
const HA_AUTH_MESSAGE = 'Token do Home Assistant inválido ou expirado (HTTP 401 Unauthorized)'
const RELEVANT_STATE_FIELDS = {
  light: ['on', 'brightness', 'colorTemp', 'colorTempKelvin', 'rgbColor', 'hexColor'],
  climate: ['on', 'temperature', 'targetTemperature', 'hvacMode'],
  cover: ['on', 'isOpen', 'position'],
  media_player: ['on', 'volume', 'isMuted', 'source', 'isPlaying', 'mediaTitle'],
  lock: ['on', 'locked'],
  vacuum: ['on'],
  switch: ['on'],
  fan: ['on'],
  automation: ['on'],
  remote: ['on'],
  scene: ['on'],
  alarm_control_panel: ['on', 'alarmState']
}

// Explicit per-domain mapping. Unknown states/domains default to false instead
// of treating "everything not off" as on.
function mapDomainOn(domain, rawState) {
  const value = String(rawState || '').toLowerCase().trim()
  switch (domain) {
    case 'light':
    case 'switch':
    case 'fan':
    case 'automation':
    case 'remote':
    case 'binary_sensor':
      return value === 'on'
    case 'cover':
      return value === 'open' || value === 'opening'
    case 'lock':
      return value === 'unlocked' || value === 'unlocking'
    case 'climate':
      return value !== '' && value !== 'off' && value !== 'unavailable' && value !== 'unknown'
    case 'media_player':
      return ['playing', 'paused', 'on', 'buffering', 'idle'].includes(value)
    case 'vacuum':
      return value === 'cleaning' || value === 'returning' || value === 'on'
    case 'alarm_control_panel':
      return value.startsWith('armed_') || value === 'armed' || value === 'triggered'
    case 'camera':
      return value === 'streaming' || value === 'recording' || value === 'on'
    case 'sensor':
    case 'sun':
    case 'weather':
    case 'scene':
    default:
      return false
  }
}

function normalizeSourceValue(value) {
  return String(value || '').toLowerCase().trim().replace(/\s+/g, ' ')
}

function cloneStateValue(value) {
  if (Array.isArray(value)) return value.slice()
  if (value && typeof value === 'object') return { ...value }
  return value
}

interface QueuedCommandWaiter {
  resolve: (res: any) => void
}

interface DesiredCommand {
  action: 'turnOn' | 'turnOff'
  params: Record<string, any>
  waiters: QueuedCommandWaiter[]
  previousState?: Record<string, any> | null
}

interface DeviceCommandEntry {
  inFlight: Promise<void> | null
  desired: DesiredCommand | null
  inFlightCommand?: DesiredCommand | null
  lastAppliedAction?: 'turnOn' | 'turnOff'
  expectedOn?: boolean
  expectedState?: Record<string, any>
  guardUntil: number
}

const COLOR_NAME_TO_RGB = {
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
  quente: 'warm',
  frio: 'cool'
}

function parseColor(color) {
  if (!color || typeof color !== 'string') return null
  const c = color.trim().toLowerCase()
  if (COLOR_NAME_TO_RGB[c]) {
    if (typeof COLOR_NAME_TO_RGB[c] === 'string') {
      return { color_temp_kelvin: COLOR_NAME_TO_RGB[c] === 'warm' ? 2700 : 6500 }
    }
    return { rgb_color: COLOR_NAME_TO_RGB[c] }
  }
  const hexMatch = c.match(/^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i)
  if (hexMatch) {
    return {
      rgb_color: [
        parseInt(hexMatch[1], 16),
        parseInt(hexMatch[2], 16),
        parseInt(hexMatch[3], 16)
      ]
    }
  }
  return null
}

class HomeAssistantProvider extends BaseProvider {
  constructor(config: any = {}) {
    super(config)
    this.type = 'homeassistant'
    this.name = 'Home Assistant'
    const rawUrl = config.url || process.env.HA_URL || HA_DEFAULT_URL
    // Fail fast with a clear error on invalid URL/unsafe plain HTTP.
    this.url = normalizeBaseUrl(rawUrl)
    this.token = config.token || process.env.HA_TOKEN || ''
    this.cachedDevices = new Map()
    this.lastError = null
    this._lastConnectAttempt = 0
    this._warnTimestamps = new Map()

    this.ws = null
    this.wsConnected = false
    this.wsReconnectTimer = null
    this.wsMessageId = 0
    this._wsReconnectAttempts = 0
    this._wsAuthFailed = false
    this._wsHandshakeTimer = null
    this._wsPingTimer = null
    this._wsPongTimer = null
    this._restPollTimer = null
    this._isDisconnecting = false
    this._transientErrCount = 0
    this._disconnectCheckTimer = null
    this._epoch = 0
    this._activeRequests = new Set()
    // entity_id -> area name, resolved from the HA registries over WebSocket.
    // The REST /api/states payload does not carry area information, so this
    // map is the only way to know each device's room.
    this._areaByEntity = new Map()
    // entity_id -> { entityCategory, hiddenBy } from HA entity registry.
    this._entityMetaByEntity = new Map()
    this._areasAttempted = false
    // Pending WebSocket request/response calls (registry lookups + subscribe).
    this._wsPending = new Map()
    // Negative cache for entities that do not expose a media_player `source`
    // attribute. Bounded by TTL and invalidated on reconnect/disconnect.
    this._noSourceEntities = new Map()
    // Per-device command queue and latest-intent coalescing state.
    this._deviceCommandState = new Map<string, DeviceCommandEntry>()
  }

  _warnThrottled(key, message, detail?, intervalMs = 60000) {
    const now = Date.now()
    const last = this._warnTimestamps.get(key) || 0
    if (now - last < intervalMs) return
    this._warnTimestamps.set(key, now)
    if (detail !== undefined) console.warn(message, detail)
    else console.warn(message)
  }

  async _wsRequest(type, timeoutMs = 5000) {
    return new Promise((resolve, reject) => {
      if (!this.ws || !this.wsConnected || typeof this.ws.send !== 'function') {
        reject(new Error('WebSocket do Home Assistant não está conectado'))
        return
      }
      const id = ++this.wsMessageId
      const timer = setTimeout(() => {
        this._wsPending.delete(id)
        reject(new Error(`Tempo limite na consulta ${type} ao Home Assistant`))
      }, timeoutMs)
      if (timer.unref) timer.unref()
      this._wsPending.set(id, { resolve, reject, timer })
      try {
        this.ws.send(JSON.stringify({ id, type }))
      } catch (err) {
        clearTimeout(timer)
        this._wsPending.delete(id)
        reject(err)
      }
    })
  }

  _rejectPendingWsRequests(reason) {
    for (const [id, pending] of this._wsPending.entries()) {
      clearTimeout(pending.timer)
      this._wsPending.delete(id)
      try {
        pending.reject(new Error(reason))
      } catch {}
    }
  }

  // Resolves each entity's room from the HA area/entity/device registries.
  // Best effort: hosts without a WebSocket (or older HA) simply keep room ''.
  async _loadAreaRegistry() {
    if (!this.wsConnected) return
    try {
      const [areas, entities, devices] = await Promise.all([
        this._wsRequest('config/area_registry/list'),
        this._wsRequest('config/entity_registry/list'),
        this._wsRequest('config/device_registry/list')
      ])
      const areaNameById = new Map(
        (Array.isArray(areas) ? areas : [])
          .filter((a) => a && a.area_id)
          .map((a) => [a.area_id, a.name || ''])
      )
      const deviceAreaById = new Map(
        (Array.isArray(devices) ? devices : [])
          .filter((d) => d && d.id)
          .map((d) => [d.id, d.area_id || null])
      )
      const next = new Map()
      const nextMeta = new Map()
      for (const entry of Array.isArray(entities) ? entities : []) {
        if (!entry || !entry.entity_id) continue
        const areaId = entry.area_id || (entry.device_id ? deviceAreaById.get(entry.device_id) : null)
        const name = areaId ? areaNameById.get(areaId) : null
        if (name) next.set(entry.entity_id, name)
        if (entry.entity_category || entry.hidden_by) {
          nextMeta.set(entry.entity_id, {
            entityCategory: entry.entity_category || null,
            hiddenBy: entry.hidden_by || null
          })
        }
      }
      this._areaByEntity = next
      this._entityMetaByEntity = nextMeta
      this._areasAttempted = true
    } catch (err) {
      // Registry unavailable: keep whatever was resolved before, retry on the
      // next WebSocket reconnect.
      this._areasAttempted = false
      this._warnThrottled('area_registry', '[HAProvider] Não foi possível carregar os cômodos:', err?.message || err)
    }
  }

  // Confirms an input switch by reading the media_player's `source` attribute.
  // Returns true (confirmed), false (state changed to something else) or null
  // (cannot verify: no source attribute, no connection, or probe failure).
  _withTimeout(promise, ms, message = 'Tempo limite ao comunicar com o Home Assistant') {
    const timeoutMs = Math.max(1, Number(ms) || 1)
    return new Promise((resolve, reject) => {
      let settled = false
      const timer = setTimeout(() => {
        if (settled) return
        settled = true
        const err: any = new Error(message)
        err.code = 'ha_timeout'
        reject(err)
      }, timeoutMs)
      if (timer.unref) timer.unref()
      Promise.resolve(promise).then(
        (value) => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          resolve(value)
        },
        (err) => {
          if (settled) return
          settled = true
          clearTimeout(timer)
          reject(err)
        }
      )
    })
  }

  async _confirmSource(entityId, candidates, timeoutMs = SOURCE_CONFIRM_TIMEOUT_MS) {
    const negativeUntil = this._noSourceEntities.get(entityId)
    if (negativeUntil && Date.now() < negativeUntil) return null
    if (negativeUntil) this._noSourceEntities.delete(entityId)

    const deadline = Date.now() + Math.max(0, Number(timeoutMs) || SOURCE_CONFIRM_TIMEOUT_MS)
    const check = async () => {
      const remaining = deadline - Date.now()
      if (remaining <= 0) return null
      let probe
      try {
        probe = await this._withTimeout(
          this.getDeviceState(entityId, Math.min(REQUEST_TIMEOUT_MS, remaining)),
          remaining,
          'Tempo limite ao confirmar fonte do media_player'
        )
      } catch {
        return null
      }
      if (!probe) return null
      if (probe.state?.source == null) {
        this._noSourceEntities.set(entityId, Date.now() + NEGATIVE_SOURCE_TTL_MS)
        return null
      }
      const current = normalizeSourceValue(probe.state.source)
      if (!current) return null
      return candidates.some((candidate) => {
        const wanted = normalizeSourceValue(candidate)
        return Boolean(wanted) && current === wanted
      })
    }

    let verdict = await check()
    // true (confirmed) or null (cannot verify/no source): stop immediately.
    if (verdict !== false) return verdict
    // Attribute appeared but did not match yet: poll within a bounded budget.
    while (Date.now() < deadline) {
      const remaining = deadline - Date.now()
      if (remaining <= 0) break
      await new Promise((resolve) => {
        const timer = setTimeout(resolve, Math.min(SOURCE_POLL_INTERVAL_MS, remaining))
        if (timer.unref) timer.unref()
      })
      if (Date.now() >= deadline) break
      verdict = await check()
      if (verdict !== false) return verdict
    }
    // Já houve um probe com atributo source presente e divergente.
    return false
  }

  _joinBasePath(urlPath) {
    const base = new URL(this.url)
    const basePath = base.pathname.replace(/\/+$/, '')
    const suffix = urlPath.startsWith('/') ? urlPath : `/${urlPath}`
    return new URL(`${base.origin}${basePath}${suffix}`)
  }

  _getWsUrl() {
    try {
      const parsed = new URL(this.url)
      const protocol = parsed.protocol === 'https:' ? 'wss:' : 'ws:'
      const pathname = parsed.pathname.replace(/\/+$/, '')
      return `${protocol}//${parsed.host}${pathname}/api/websocket`
    } catch {
      return null
    }
  }

  _clearWsTimers() {
    if (this._wsHandshakeTimer) {
      clearTimeout(this._wsHandshakeTimer)
      this._wsHandshakeTimer = null
    }
    if (this._wsPingTimer) {
      clearInterval(this._wsPingTimer)
      this._wsPingTimer = null
    }
    if (this._wsPongTimer) {
      clearTimeout(this._wsPongTimer)
      this._wsPongTimer = null
    }
  }

  _connectWebSocket() {
    if (!WebSocket) {
      this._warnThrottled('ws_unavailable', '[HAProvider] WebSocket não disponível no ambiente.')
      return
    }
    if (this._isDisconnecting || this._wsAuthFailed) return

    const wsUrl = this._getWsUrl()
    if (!wsUrl || !this.token) return

    const epoch = this._epoch
    this._closeWebSocket(false)
    this.wsConnected = false
    this._clearWsTimers()

    try {
      const ws = new WebSocket(wsUrl)
      this.ws = ws
      this.wsConnected = false

      this._wsHandshakeTimer = setTimeout(() => {
        if (this.ws !== ws || epoch !== this._epoch) return
        this._warnThrottled('ws_handshake', '[HAProvider] Tempo limite no handshake do WebSocket; reconectando...')
        this._closeWebSocket(true)
        if (!this._isDisconnecting && !this._wsAuthFailed && epoch === this._epoch) {
          this._scheduleWsReconnect()
        }
      }, WS_HANDSHAKE_TIMEOUT_MS)
      if (this._wsHandshakeTimer.unref) this._wsHandshakeTimer.unref()

      const on = (event, listener) => {
        if (typeof ws.on === 'function') {
          ws.on(event, listener)
        } else if (typeof ws.addEventListener === 'function') {
          ws.addEventListener(event, (e) => {
            const data = e.data !== undefined ? e.data : e
            listener(data)
          })
        }
      }

      on('error', (err) => {
        if (this.ws !== ws || epoch !== this._epoch) return
        const rawMsg = (err && (err.error?.message || err.message)) || (typeof err === 'string' ? err : '')
        const msg = String(rawMsg || err || '')
        const isAbort =
          msg.includes('closed before it was established') ||
          msg.includes('closed before the connection was established') ||
          msg.includes('was closed before')
        if (!isAbort) {
          this._warnThrottled('ws_error', '[HAProvider] Erro no WebSocket:', msg || '[object ErrorEvent]', 30000)
        }
      })

      on('open', () => {
        if (this.ws !== ws || epoch !== this._epoch) return
        // Aguarda mensagem 'auth_required' enviada pelo servidor HA
      })

      on('message', (raw) => {
        if (this.ws !== ws || epoch !== this._epoch) return
        try {
          const data = typeof raw === 'string' ? raw : (raw?.data || raw.toString())
          const msg = JSON.parse(data)
          this._handleWsMessage(msg, ws)
        } catch (err) {
          this._warnThrottled('ws_message', '[HAProvider] Erro ao processar mensagem do WebSocket:', err.message, 30000)
        }
      })

      on('close', () => {
        if (this.ws !== ws || epoch !== this._epoch) return
        this._clearWsTimers()
        this.wsConnected = false
        if (!this._isDisconnecting && !this._wsAuthFailed && this.token && this.url && epoch === this._epoch) {
          this._startRestPolling()
          this._scheduleWsReconnect()
        }
      })

      if (typeof ws.ping === 'function') {
        on('pong', () => {
          if (this.ws !== ws || epoch !== this._epoch) return
          if (this._wsPongTimer) {
            clearTimeout(this._wsPongTimer)
            this._wsPongTimer = null
          }
        })
        this._wsPingTimer = setInterval(() => {
          if (this.ws !== ws || epoch !== this._epoch || !this.wsConnected) return
          if (this._wsPongTimer) return
          try {
            ws.ping()
          } catch {
            this._closeWebSocket(true)
            if (!this._isDisconnecting && !this._wsAuthFailed) this._scheduleWsReconnect()
            return
          }
          this._wsPongTimer = setTimeout(() => {
            if (this.ws !== ws || epoch !== this._epoch) return
            this._warnThrottled('ws_pong', '[HAProvider] Sem pong do WebSocket; encerrando socket inativo...')
            this._closeWebSocket(true)
            if (!this._isDisconnecting && !this._wsAuthFailed && epoch === this._epoch) {
              this._scheduleWsReconnect()
            }
          }, WS_PONG_TIMEOUT_MS)
          if (this._wsPongTimer.unref) this._wsPongTimer.unref()
        }, WS_PING_INTERVAL_MS)
        if (this._wsPingTimer.unref) this._wsPingTimer.unref()
      }
    } catch (err) {
      this._warnThrottled('ws_create', '[HAProvider] Erro ao instanciar WebSocket:', err.message)
      if (!this._isDisconnecting && !this._wsAuthFailed && this.token && this.url && epoch === this._epoch) {
        this._scheduleWsReconnect()
      }
    }
  }

  _setConnected(connected, error = null) {
    const wasConnected = this.connected
    const changed =
      wasConnected !== connected ||
      (connected && Boolean(error) && this.lastError !== error)
    this.connected = connected
    // Sucesso limpa erros anteriores (senão getStatus devolve lastError stale).
    if (connected) {
      this.lastError = null
    }
    if (error) this.lastError = error
    if (changed) {
      try {
        this.emit('connection_changed', { connected, error: this.lastError })
      } catch (e) {}
    }
  }

  // Central auth failure: mark disconnected exactly once and stop reconnect /
  // polling loops until credentials change or connect() is called again.
  _markAuthFailure(message = HA_AUTH_MESSAGE) {
    if (this._isDisconnecting) return
    this._epoch++
    this._transientErrCount = 0
    this._wsAuthFailed = true
    this._stopRestPolling()
    this._closeWebSocket(true)
    if (this.connected) {
      this._setConnected(false, message)
    } else if (this.lastError !== message) {
      this.lastError = message
    }
  }

  _isTransientFailureError(err) {
    if (!err) return false
    if (err.code === 'ha_timeout' || err.code === 'ha_network') return true
    if (this._isTransientSocketError(err)) return true
    const msg = String(err.message || '').toLowerCase()
    return msg.includes('timeout') || msg.includes('tempo limite') || msg.includes('econn')
  }

  _handleRequestFailure(err) {
    if (!err || typeof err !== 'object') return
    if (err.__haHandled) return
    try { err.__haHandled = true } catch {}
    const code = err.code
    if (code === 'ha_auth' || err.status === 401 || String(err.message || '').includes('HTTP 401')) {
      this._markAuthFailure(HA_AUTH_MESSAGE)
      return
    }
    if (code === 'ha_forbidden' || err.status === 403 || String(err.message || '').includes('HTTP 403')) {
      this._warnThrottled('ha_forbidden', '[HAProvider] Acesso negado pelo Home Assistant (HTTP 403):', err.message || err)
      return
    }
    if (this._isTransientFailureError(err) && this.connected) {
      this._handleTransientFailure(err)
    }
  }

  getStatus() {
    return {
      connected: this.connected,
      wsConnected: this.wsConnected,
      name: this.name,
      url: this.url,
      lastError: this.lastError
    }
  }

  // Falha transitória (ha_network/ha_timeout): uma leve queda de rede não deve
  // derrubar a conexão nem mostrar a tela de "desconectado" na UI. Mantém o
  // provider conectado na primeira falha, agenda um probe de recuperação e só
  // marca desconectado quando as falhas consecutivas persistem.
  _handleTransientFailure(err) {
    if (!this.connected) {
      this._transientErrCount = 0
      return
    }
    this._transientErrCount++
    if (this._transientErrCount < TRANSIENT_ERRORS_BEFORE_DISCONNECT) {
      // Ainda conectado: registra o erro para diagnóstico, mas não derruba.
      if (this.lastError !== err?.message) this.lastError = err?.message || 'Falha ao comunicar com o Home Assistant'
      this._scheduleDisconnectProbe()
      return
    }
    this._transientErrCount = 0
    this._setConnected(false, err?.message || 'Falha ao comunicar com o Home Assistant')
  }

  _scheduleDisconnectProbe() {
    if (this._disconnectCheckTimer) clearTimeout(this._disconnectCheckTimer)
    const epoch = this._epoch
    this._disconnectCheckTimer = setTimeout(async () => {
      this._disconnectCheckTimer = null
      if (!this.connected || this._isDisconnecting || !this.url || !this.token || epoch !== this._epoch) return
      try {
        await this._get('/api/config')
        if (epoch !== this._epoch) return
        // Recuperou: zera as falhas transitórias e volta ao normal.
        this._transientErrCount = 0
        if (this.lastError) {
          this.lastError = null
          try {
            this.emit('connection_changed', { connected: true, error: null })
          } catch (e) {}
        }
      } catch (err) {
        if (epoch !== this._epoch) return
        if (!err?.__haHandled) this._handleRequestFailure(err)
      }
    }, DISCONNECT_PROBE_DELAY_MS)
    if (this._disconnectCheckTimer && typeof this._disconnectCheckTimer.unref === 'function') {
      this._disconnectCheckTimer.unref()
    }
  }

  _shouldDiscoverEntity(entityId) {
    if (typeof entityId !== 'string' || !entityId.includes('.')) return false
    if (entityId.startsWith('sensor.backup_')) return false
    const domain = entityId.split('.')[0]
    if (!domain || EXCLUDED_DOMAINS.has(domain)) return false
    return Boolean(HA_DOMAINS[domain])
  }

  _sendWsSubscribe(ws) {
    if (!ws || typeof ws.send !== 'function') return
    const isOpen = ws.readyState === 1 || (WebSocket && ws.readyState === WebSocket.OPEN)
    if (!isOpen) return
    const id = ++this.wsMessageId
    const timer = setTimeout(() => {
      if (this._wsPending.delete(id)) {
        this._warnThrottled('ws_subscribe', '[HAProvider] Tempo limite ao assinar state_changed no WebSocket.', undefined, 60000)
      }
    }, 5000)
    if (timer.unref) timer.unref()
    this._wsPending.set(id, {
      resolve: () => {},
      reject: (err) => {
        this._warnThrottled('ws_subscribe_err', '[HAProvider] Falha ao assinar state_changed no WebSocket:', err?.message || err, 60000)
      },
      timer
    })
    try {
      ws.send(JSON.stringify({ id, type: 'subscribe_events', event_type: 'state_changed' }))
    } catch (err) {
      clearTimeout(timer)
      this._wsPending.delete(id)
      this._warnThrottled('ws_subscribe_err', '[HAProvider] Falha ao enviar subscribe_events:', err?.message || err, 60000)
    }
  }

  _handleWsMessage(msg, sourceWs = null) {
    if (!msg || typeof msg !== 'object') return
    if (sourceWs && this.ws !== sourceWs) return

    if (msg.type === 'result' && msg.id && this._wsPending.has(msg.id)) {
      const pending = this._wsPending.get(msg.id)
      clearTimeout(pending.timer)
      this._wsPending.delete(msg.id)
      if (msg.success) {
        pending.resolve(msg.result)
      } else {
        pending.reject(new Error(msg.error?.message || 'Falha na consulta ao Home Assistant'))
      }
      return
    }

    if (msg.type === 'auth_required') {
      const ws = sourceWs || this.ws
      if (ws && (ws.readyState === 1 || (WebSocket && ws.readyState === WebSocket.OPEN))) {
        ws.send(JSON.stringify({ type: 'auth', access_token: this.token }))
      }
      return
    }

    if (msg.type === 'auth_ok') {
      if (sourceWs && this.ws !== sourceWs) return
      this.wsConnected = true
      this._wsReconnectAttempts = 0
      this._wsAuthFailed = false
      if (this._wsHandshakeTimer) {
        clearTimeout(this._wsHandshakeTimer)
        this._wsHandshakeTimer = null
      }
      this._stopRestPolling()
      this._noSourceEntities.clear()
      this._sendWsSubscribe(sourceWs || this.ws)
      // Room names and entity metadata come from the registries, not /api/states.
      // Load them before reconciling so config/hidden entities are tagged right away.
      this._areasAttempted = false
      this._loadAreaRegistry()
        .catch((err) => {
          this._warnThrottled('area_registry', '[HAProvider] Falha ao carregar registros:', err?.message || err)
        })
        .finally(() => {
          this._reconcileFromRest().catch((err) => {
            this._warnThrottled('ws_reconcile', '[HAProvider] Falha ao reconciliar dispositivos:', err?.message || err)
          })
        })
      return
    }

    if (msg.type === 'auth_invalid') {
      this.wsConnected = false
      this._rejectPendingWsRequests('Autenticação do WebSocket recusada')
      this._warnThrottled('ws_auth_invalid', '[HAProvider] Autenticação WebSocket recusada pelo Home Assistant.', msg.message, 60000)
      this._markAuthFailure(HA_AUTH_MESSAGE)
      return
    }

    if (msg.type === 'event' && msg.event && msg.event.event_type === 'state_changed') {
      const eventData = msg.event.data
      if (eventData && eventData.new_state && eventData.entity_id) {
        if (!this._shouldDiscoverEntity(eventData.entity_id)) return
        const normalized = this._normalizeEntity(eventData.new_state)
        const guard = this._shouldGuardState(normalized.id, normalized.state?.on, normalized.state)
        if (guard.guarded) {
          return
        }
        this.cachedDevices.set(normalized.id, normalized)
        this.emit('state_changed', { device: normalized, entityId: normalized.id })
      }
    }
  }

  _scheduleWsReconnect() {
    if (this.wsReconnectTimer) clearTimeout(this.wsReconnectTimer)
    if (this._isDisconnecting || this._wsAuthFailed || !this.url || !this.token) return

    const attempt = this._wsReconnectAttempts++
    const exp = Math.min(WS_RECONNECT_MAX_MS, WS_RECONNECT_BASE_MS * Math.pow(2, attempt))
    const delay = Math.max(250, Math.round(exp * (0.5 + Math.random() * 0.5)))
    this._warnThrottled('ws_reconnect', `[HAProvider] WebSocket desconectado; nova tentativa em ${delay}ms.`, undefined, 30000)
    this._startRestPolling()
    this.wsReconnectTimer = setTimeout(() => {
      this.wsReconnectTimer = null
      if (!this._isDisconnecting && !this._wsAuthFailed && this.url && this.token) {
        this._connectWebSocket()
      }
    }, delay)
    if (this.wsReconnectTimer && typeof this.wsReconnectTimer.unref === 'function') {
      this.wsReconnectTimer.unref()
    }
  }

  _closeWebSocket(resetConnected = true) {
    this._clearWsTimers()
    this._rejectPendingWsRequests('WebSocket do Home Assistant foi encerrado')
    if (this.wsReconnectTimer) {
      clearTimeout(this.wsReconnectTimer)
      this.wsReconnectTimer = null
    }
    if (this.ws) {
      const socket = this.ws
      this.ws = null
      try {
        if (typeof socket.removeAllListeners === 'function') {
          socket.removeAllListeners('error')
        }
        if (typeof socket.on === 'function') {
          socket.on('error', () => {})
        } else if (typeof socket.addEventListener === 'function') {
          try { socket.addEventListener('error', () => {}) } catch {}
        }
        if (typeof socket.terminate === 'function') {
          socket.terminate()
        } else if (typeof socket.close === 'function') {
          socket.close()
        }
      } catch {}
    }
    if (resetConnected) {
      this.wsConnected = false
    }
  }

  _startRestPolling() {
    if (this._restPollTimer) return
    if (this._isDisconnecting || this._wsAuthFailed || !this.connected || !this.url || !this.token) return
    this._restPollTimer = setInterval(() => {
      if (this._isDisconnecting || this._wsAuthFailed || !this.connected || this.wsConnected) return
      this._reconcileFromRest().catch((err) => {
        this._warnThrottled('rest_poll', '[HAProvider] Falha no polling REST de fallback:', err?.message || err)
      })
    }, REST_POLL_INTERVAL_MS)
    if (this._restPollTimer && typeof this._restPollTimer.unref === 'function') {
      this._restPollTimer.unref()
    }
  }

  _stopRestPolling() {
    if (this._restPollTimer) {
      clearInterval(this._restPollTimer)
      this._restPollTimer = null
    }
  }

  _isTransientSocketError(err: any): boolean {
    if (!err) return false
    if (
      err.code === 'ha_timeout' ||
      err.code === 'ha_auth' ||
      err.code === 'ha_forbidden' ||
      err.code === 'ha_http' ||
      err.code === 'ha_disconnected'
    ) {
      return false
    }
    const code = String(err.code || '').toUpperCase()
    const msg = String(err.message || '').toLowerCase()
    return (
      code === 'ECONNRESET' ||
      code === 'EPIPE' ||
      code === 'ECONNABORTED' ||
      msg.includes('socket hang up') ||
      msg.includes('econnreset')
    )
  }

  _requestOnce(method: 'GET' | 'POST', urlPath: string, payload?: any, timeoutMs = REQUEST_TIMEOUT_MS): Promise<any> {
    return new Promise((resolve, reject) => {
      let settled = false
      let parsedUrl
      try {
        parsedUrl = this._joinBasePath(urlPath)
      } catch (err) {
        reject(err)
        return
      }
      const transport = parsedUrl.protocol === 'https:' ? https : http
      const postData = method === 'POST' ? JSON.stringify(payload ?? {}) : null

      const headers: Record<string, string | number> = {
        Authorization: `Bearer ${this.token}`,
        'Content-Type': 'application/json',
        Connection: 'close'
      }
      if (method === 'GET') {
        headers['Cache-Control'] = 'no-cache, no-store'
        headers.Pragma = 'no-cache'
      } else if (postData !== null) {
        headers['Content-Length'] = Buffer.byteLength(postData)
      }

      let req
      try {
        req = transport.request(
          parsedUrl.toString(),
          { method, agent: false, headers },
          (res) => {
            let body = ''
            res.on('data', (chunk) => (body += chunk))
            res.on('end', () => {
              if (settled) return
              settled = true
              clearTimeout(timer)
              this._activeRequests.delete(req)
              const status = res.statusCode ?? 0
              if (status >= 200 && status < 300) {
                try { resolve(JSON.parse(body)) } catch { resolve(null) }
              } else if (status === 401) {
                const err: any = new Error(HA_AUTH_MESSAGE)
                err.code = 'ha_auth'
                err.status = 401
                reject(err)
              } else if (status === 403) {
                const err: any = new Error(`Acesso negado pelo Home Assistant (HTTP 403): ${body.slice(0, 120)}`)
                err.code = 'ha_forbidden'
                err.status = 403
                reject(err)
              } else {
                const err: any = new Error(`HA API error ${status}: ${body.slice(0, 120)}`)
                err.code = 'ha_http'
                err.status = status
                reject(err)
              }
            })
          }
        )
      } catch (err) {
        reject(err)
        return
      }
      this._activeRequests.add(req)

      const timer = setTimeout(() => {
        if (settled) return
        settled = true
        this._activeRequests.delete(req)
        const msg = method === 'GET'
          ? 'Tempo limite ao consultar o Home Assistant (servidor lento ou offline)'
          : 'Tempo limite ao chamar o Home Assistant (servidor lento ou offline)'
        const err: any = new Error(msg)
        err.code = 'ha_timeout'
        req.destroy(err)
        reject(err)
      }, timeoutMs)
      if (timer.unref) timer.unref()

      req.on('error', (err: any) => {
        if (settled) return
        settled = true
        clearTimeout(timer)
        this._activeRequests.delete(req)
        if (!err.code) err.code = 'ha_network'
        reject(err)
      })

      if (postData !== null) req.write(postData)
      req.end()
    })
  }

  async _requestWithRetry(
    method: 'GET' | 'POST',
    urlPath: string,
    payload?: any,
    timeoutMs = REQUEST_TIMEOUT_MS,
    idempotent = false
  ): Promise<any> {
    try {
      return await this._requestOnce(method, urlPath, payload, timeoutMs)
    } catch (err) {
      const canRetry =
        !this._isDisconnecting &&
        this._isTransientSocketError(err) &&
        (method === 'GET' || idempotent)
      if (canRetry) {
        await new Promise((resolve) => {
          const timer = setTimeout(resolve, TRANSIENT_RETRY_DELAY_MS)
          if (timer.unref) timer.unref()
        })
        if (this._isDisconnecting) {
          this._handleRequestFailure(err)
          throw err
        }
        try {
          return await this._requestOnce(method, urlPath, payload, timeoutMs)
        } catch (retryErr) {
          this._handleRequestFailure(retryErr)
          throw retryErr
        }
      }
      this._handleRequestFailure(err)
      throw err
    }
  }

  _get(urlPath: string, timeoutMs = REQUEST_TIMEOUT_MS): Promise<any> {
    return this._requestWithRetry('GET', urlPath, undefined, timeoutMs, true)
  }

  _post(urlPath: string, payload: any = {}, options: any = {}): Promise<any> {
    const timeoutMs = Number.isFinite(options?.timeoutMs) ? options.timeoutMs : SERVICE_TIMEOUT_MS
    const idempotent = Boolean(options?.idempotent)
    return this._requestWithRetry('POST', urlPath, payload, timeoutMs, idempotent)
  }

  async connect() {
    this._isDisconnecting = false
    this._wsAuthFailed = false
    if (!this.token) {
      throw new Error('Home Assistant token is required')
    }
    // Revalidate in case the URL was mutated after construction.
    this.url = normalizeBaseUrl(this.url)

    // Cooldown: if we failed to connect recently, skip the network attempt
    const now = Date.now()
    if (!this.connected && this._lastConnectAttempt && (now - this._lastConnectAttempt < 15000)) {
      const friendly = this.lastError || `O servidor Home Assistant em ${this.url} está offline ou inacessível.`
      const err = new Error(friendly)
      err.code = 'ha_cooldown'
      throw err
    }
    this._lastConnectAttempt = now

    let config = null
    let lastErr = null
    try {
      config = await this._get('/api/config')
    } catch (err) {
      lastErr = err
    }
    if (!config) {
      if (lastErr && !lastErr.__haHandled) this._handleRequestFailure(lastErr)
      const code = lastErr?.code
      let friendly = `Falha ao conectar ao Home Assistant em ${this.url}: ${lastErr?.message || 'sem resposta'}`
      if (code === 'ha_auth') {
        friendly = 'Token do Home Assistant inválido ou expirado (HTTP 401). Gere um novo Long-Lived Access Token em: Perfil do usuário → Segurança → Tokens de Acesso de Longa Duração.'
        // Auth inválido é o ÚNICO caso em que derruba a conexão: o token/credencial
        // realmente não funciona, então a UI deve mostrar o card de reconexão.
        this._setConnected(false, friendly)
      } else if (code === 'ha_timeout') {
        friendly = `O servidor Home Assistant em ${this.url} demorou demais para responder. Verifique se ele está ligado e acessível.`
      } else if (code === 'ha_network') {
        friendly = `Não foi possível acessar o servidor em ${this.url} (conexão recusada ou offline). Verifique se o Home Assistant está ligado, se a URL/IP está correto e se está na mesma rede.`
      }
      // Falhas de rede/timeout NÃO derrubam uma conexão já ativa: uma queda breve
      // ou um comando que dispara ensureConnected() não pode transformar o estado
      // em "desconectado" (que derrubaria a UI). Apenas registra o erro e lança;
      // a reconexão/recovery é responsabilidade do WS e do polling em background.
      if (code !== 'ha_auth') {
        this.lastError = friendly
      }
      const err = new Error(friendly)
      err.code = code || 'ha_error'
      throw err
    }
    this._transientErrCount = 0
    this._wsAuthFailed = false
    this._wsReconnectAttempts = 0
    this._noSourceEntities.clear()
    this._setConnected(true)
    this._connectWebSocket()
    this._startRestPolling()
    return {
      success: true,
      message: `Conectado ao Home Assistant (${config.version || 'desconhecido'})`,
      providerName: this.name,
      version: config.version,
      locationName: config.location_name
    }
  }

  async disconnect() {
    this._isDisconnecting = true
    this._epoch++
    this._stopRestPolling()
    if (this._disconnectCheckTimer) {
      clearTimeout(this._disconnectCheckTimer)
      this._disconnectCheckTimer = null
    }
    for (const req of Array.from(this._activeRequests)) {
      try {
        const err: any = new Error('Home Assistant desconectado')
        err.code = 'ha_disconnected'
        req.destroy(err)
      } catch {}
    }
    this._activeRequests.clear()
    this._transientErrCount = 0
    this._wsAuthFailed = false
    this._wsReconnectAttempts = 0
    this._setConnected(false)
    this._closeWebSocket(true)
    for (const entry of this._deviceCommandState.values()) {
      const waiters = [
        ...(entry.desired ? entry.desired.waiters : []),
        ...(entry.inFlightCommand ? entry.inFlightCommand.waiters : [])
      ]
      entry.desired = null
      entry.inFlightCommand = null
      for (const w of waiters) {
        try { w.resolve({ success: false, error: 'Home Assistant desconectado' }) } catch {}
      }
    }
    this._deviceCommandState.clear()
    this.cachedDevices.clear()
    this._noSourceEntities.clear()
    this._areaByEntity.clear()
    this._entityMetaByEntity.clear()
    this._areasAttempted = false
    return { success: true, message: 'Desconectado do Home Assistant' }
  }

  _getOrCreateCommandEntry(deviceId: string): DeviceCommandEntry {
    let entry = this._deviceCommandState.get(deviceId)
    if (!entry) {
      entry = {
        inFlight: null,
        desired: null,
        inFlightCommand: null,
        lastAppliedAction: undefined,
        expectedOn: undefined,
        expectedState: undefined,
        guardUntil: 0
      }
      this._deviceCommandState.set(deviceId, entry)
    }
    return entry
  }

  _relevantFields(deviceId: string): string[] {
    const domain = String(deviceId || '').split('.')[0]
    return RELEVANT_STATE_FIELDS[domain] || ['on']
  }

  _stateValuesEqual(a, b): boolean {
    if (typeof a === 'number' && typeof b === 'number') {
      if (!Number.isFinite(a) || !Number.isFinite(b)) return a === b
      return Math.abs(a - b) <= 0.01
    }
    if (Array.isArray(a) && Array.isArray(b)) {
      return a.length === b.length && a.every((v, i) => this._stateValuesEqual(v, b[i]))
    }
    if (a && b && typeof a === 'object' && typeof b === 'object') {
      return JSON.stringify(a) === JSON.stringify(b)
    }
    return a === b
  }

  _snapshotRelevantState(deviceId: string): Record<string, any> | null {
    const existing = this.cachedDevices.get(deviceId)
    if (!existing || !existing.state) return null
    const snapshot: Record<string, any> = {}
    for (const field of this._relevantFields(deviceId)) {
      if (existing.state[field] !== undefined) snapshot[field] = cloneStateValue(existing.state[field])
    }
    return snapshot
  }

  _captureExpectedState(entry: DeviceCommandEntry, deviceId: string, expectedOn: boolean) {
    const snapshot = this._snapshotRelevantState(deviceId) || {}
    snapshot.on = expectedOn
    entry.expectedOn = expectedOn
    entry.expectedState = snapshot
    entry.guardUntil = Date.now() + STATE_GUARD_MS
  }

  _shouldGuardState(
    deviceId: string,
    incomingOn: boolean | undefined,
    incomingState: Record<string, any> | null = null
  ): { guarded: boolean; expectedOn?: boolean; expectedState?: Record<string, any> } {
    const entry = this._deviceCommandState.get(deviceId)
    if (!entry) return { guarded: false }
    const hasExpectedState = Boolean(entry.expectedState && Object.keys(entry.expectedState).length > 0)
    if (entry.expectedOn === undefined && !hasExpectedState) return { guarded: false }
    const isActive = Boolean(entry.inFlight) || Boolean(entry.inFlightCommand) || Date.now() < entry.guardUntil
    if (!isActive) return { guarded: false }

    const expectedOn = entry.expectedOn !== undefined
      ? entry.expectedOn
      : (hasExpectedState && 'on' in entry.expectedState ? entry.expectedState.on : undefined)

    if (hasExpectedState) {
      const state = incomingState || (incomingOn !== undefined ? { on: incomingOn } : null)
      if (state) {
        let compared = 0
        let allMatch = true
        for (const [key, expectedValue] of Object.entries(entry.expectedState)) {
          if (!(key in state)) continue
          compared++
          if (!this._stateValuesEqual(state[key], expectedValue)) {
            allMatch = false
            break
          }
        }
        if (compared > 0 && allMatch) {
          // Eco compatível com o estado esperado: deixa o estado real passar.
          return { guarded: false, expectedOn, expectedState: entry.expectedState }
        }
        if (compared > 0 && !allMatch) {
          return { guarded: true, expectedOn, expectedState: entry.expectedState }
        }
      }
    }

    if (expectedOn !== undefined && incomingOn === expectedOn) {
      return { guarded: false, expectedOn }
    }
    return { guarded: true, expectedOn, expectedState: entry.expectedState }
  }

  _applyGuardToNormalized(device: any): any {
    if (!device || !device.id) return device
    const guard = this._shouldGuardState(device.id, device.state?.on, device.state || null)
    if (!guard.guarded) return device
    if (!device.state) device.state = {}
    if (guard.expectedState) {
      for (const [key, value] of Object.entries(guard.expectedState)) {
        device.state[key] = cloneStateValue(value)
      }
    }
    if (guard.expectedOn !== undefined) {
      const expectedOn = guard.expectedOn
      device.state.on = expectedOn
      device.state.rawState = expectedOn ? 'on' : 'off'
      if (device.domain === 'cover') device.state.isOpen = expectedOn
      if (device.domain === 'lock') device.state.locked = !expectedOn
    }
    return device
  }

  _restoreDeviceStateSnapshot(
    deviceId: string,
    entry: DeviceCommandEntry,
    previousState: Record<string, any> | null,
    fallbackOn?: boolean
  ) {
    entry.expectedOn = undefined
    entry.expectedState = undefined
    entry.guardUntil = 0
    const existing = this.cachedDevices.get(deviceId)
    if (existing && previousState) {
      if (!existing.state) existing.state = {}
      for (const field of this._relevantFields(deviceId)) {
        if (Object.prototype.hasOwnProperty.call(previousState, field)) {
          existing.state[field] = cloneStateValue(previousState[field])
        } else {
          delete existing.state[field]
        }
      }
      if (previousState.on !== undefined) {
        existing.state.on = previousState.on
        existing.state.rawState = previousState.on ? 'on' : 'off'
        if (existing.domain === 'cover') existing.state.isOpen = previousState.on
        if (existing.domain === 'lock') existing.state.locked = !previousState.on
      }
      this.cachedDevices.set(deviceId, existing)
      this.emit('state_changed', { device: existing, entityId: deviceId, optimistic: false })
      return
    }
    const rollbackOn = fallbackOn !== undefined ? fallbackOn : Boolean(existing?.state?.on)
    this._applyOptimisticDeviceState(deviceId, rollbackOn, {}, true)
  }

  _applyOptimisticDeviceState(
    deviceId: string,
    on: boolean,
    params: Record<string, any> = {},
    clearGuard = false
  ): boolean | undefined {
    const entry = this._getOrCreateCommandEntry(deviceId)
    if (clearGuard) {
      entry.expectedOn = undefined
      entry.expectedState = undefined
      entry.guardUntil = 0
    } else {
      entry.expectedOn = on
      entry.guardUntil = Date.now() + STATE_GUARD_MS
    }

    const domain = deviceId.split('.')[0]
    const existing = this.cachedDevices.get(deviceId)
    const previousOn = existing?.state?.on
    const brightnessVal =
      params.brightness !== undefined && params.brightness !== null
        ? params.brightness
        : params.brightness_pct

    if (existing) {
      if (!existing.state) existing.state = {}
      existing.state.on = on
      existing.state.rawState = on ? 'on' : 'off'
      if (domain === 'cover') existing.state.isOpen = on
      if (domain === 'lock') existing.state.locked = !on
      if (domain === 'alarm_control_panel') existing.state.alarmState = on ? 'armed_away' : 'disarmed'
      if (domain === 'light' && brightnessVal !== undefined && brightnessVal !== null) {
        const b = Number(brightnessVal)
        if (Number.isFinite(b)) {
          existing.state.brightness = Math.max(0, Math.min(100, Math.round(b)))
        }
      }
      if (domain === 'light' && params.color) {
        const parsed = parseColor(params.color)
        if (parsed?.rgb_color) {
          existing.state.rgbColor = parsed.rgb_color.slice()
          existing.state.hexColor = `#${parsed.rgb_color.map((v) => Number(v).toString(16).padStart(2, '0')).join('')}`
        } else if (parsed?.color_temp_kelvin) {
          existing.state.colorTempKelvin = parsed.color_temp_kelvin
        }
      }
      this.cachedDevices.set(deviceId, existing)
      if (!clearGuard) {
        const snapshot = this._snapshotRelevantState(deviceId) || {}
        snapshot.on = on
        entry.expectedOn = on
        entry.expectedState = snapshot
        entry.guardUntil = Date.now() + STATE_GUARD_MS
      }
      this.emit('state_changed', {
        device: existing,
        entityId: deviceId,
        optimistic: !clearGuard
      })
    } else {
      if (!clearGuard) {
        entry.expectedOn = on
        entry.expectedState = { on }
        entry.guardUntil = Date.now() + STATE_GUARD_MS
      }
      this.emit('state_changed', {
        device: { id: deviceId, domain, state: { on, rawState: on ? 'on' : 'off' } },
        entityId: deviceId,
        optimistic: !clearGuard
      })
    }
    return previousOn
  }

  _replaceCachedDevices(devices: any[]) {
    this.cachedDevices.clear()
    for (const device of devices) this.cachedDevices.set(device.id, device)
  }

  _deviceStateChanged(previous: any, next: any): boolean {
    if (!previous || !next) return true
    return (
      previous.online !== next.online ||
      JSON.stringify(previous.state || null) !== JSON.stringify(next.state || null) ||
      JSON.stringify(previous.attributes || null) !== JSON.stringify(next.attributes || null) ||
      previous.room !== next.room
    )
  }

  async _fetchDevices(): Promise<any[]> {
    if (!this.connected && this.url && this.token) {
      try {
        await this.connect()
      } catch (err) {
        this._setConnected(false, err.message)
      }
    }
    if (!this.connected) return []

    // Rooms are resolved from the registries once per WebSocket session; if the
    // map is still empty (e.g. the socket reconnected mid-listing), try again
    // before normalizing the entities.
    if (!this._areasAttempted && this.wsConnected && this._areaByEntity.size === 0) {
      await this._loadAreaRegistry().catch((err) => {
        this._warnThrottled('area_registry', '[HAProvider] Falha ao carregar cômodos:', err?.message || err)
      })
    }

    const states = await this._get('/api/states')
    if (!Array.isArray(states)) return []
    return states
      .filter((s) => s && this._shouldDiscoverEntity(s.entity_id))
      .map((s) => this._applyGuardToNormalized(this._normalizeEntity(s)))
  }

  async listDevices() {
    try {
      const devices = await this._fetchDevices()
      this._lastListDevicesFailed = false
      this._replaceCachedDevices(devices)
      this.lastError = null
      return devices
    } catch (err) {
      this._lastListDevicesFailed = true
      // Erros ao listar dispositivos NÃO derrubam a conexão (exceto 401, que o
      // tratamento central converte em desconexão autenticada).
      this._handleRequestFailure(err)
      if (err.code !== 'ha_auth') this.lastError = err.message
      this._warnThrottled('list_devices', '[HAProvider] Erro ao listar dispositivos:', err.message)
      return []
    }
  }

  async _reconcileFromRest() {
    if (!this.connected || this._isDisconnecting) return
    const previous = new Map(this.cachedDevices)
    this._lastListDevicesFailed = false
    const devices = await this.listDevices()
    if (this._lastListDevicesFailed) return
    if (!this.connected || this._isDisconnecting) return
    this._replaceCachedDevices(devices)
    const nextIds = new Set()
    for (const device of devices) {
      nextIds.add(device.id)
      const prev = previous.get(device.id)
      if (!prev || this._deviceStateChanged(prev, device)) {
        this.emit('state_changed', { device, entityId: device.id, reconciled: true })
      }
    }
    for (const [id, prev] of previous.entries()) {
      if (!nextIds.has(id)) {
        this.emit('state_changed', {
          device: { ...prev, online: false, removed: true },
          entityId: id,
          removed: true,
          reconciled: true
        })
      }
    }
    this.lastError = null
  }

  async getDeviceState(deviceId, timeoutMs = REQUEST_TIMEOUT_MS) {
    if (!this.connected || !deviceId) return null
    try {
      const state = await this._get(
        `/api/states/${encodeURIComponent(deviceId)}?refresh=${Date.now()}`,
        timeoutMs
      )
      if (!state) return null
      const device = this._applyGuardToNormalized(this._normalizeEntity(state))
      this.cachedDevices.set(device.id, device)
      return device
    } catch (err) {
      // Tratamento central: 401 derruba a sessão; falhas transitórias são
      // contabilizadas pelo handler central sem apagar o cache.
      this._handleRequestFailure(err)
      this._warnThrottled('get_device_state', '[HAProvider] Erro ao consultar estado do dispositivo:', err.message)
      return null
    }
  }

  _buildPowerRequest(
    deviceId: string,
    action: 'turnOn' | 'turnOff',
    params: Record<string, any> = {}
  ): { servicePath: string; payload: Record<string, any> } {
    const domain = deviceId.split('.')[0]
    let servicePath
    if (action === 'turnOff') {
      servicePath = `/api/services/${domain}/turn_off`
      if (domain === 'lock') servicePath = '/api/services/lock/lock'
      else if (domain === 'cover') servicePath = '/api/services/cover/close_cover'
      else if (domain === 'alarm_control_panel') servicePath = '/api/services/alarm_control_panel/alarm_disarm'
    } else {
      servicePath = `/api/services/${domain}/turn_on`
      if (domain === 'lock') servicePath = '/api/services/lock/unlock'
      else if (domain === 'cover') servicePath = '/api/services/cover/open_cover'
      else if (domain === 'alarm_control_panel') servicePath = '/api/services/alarm_control_panel/alarm_arm_away'
    }

    const payload: Record<string, any> = { entity_id: deviceId }
    if (domain === 'light') {
      if (action === 'turnOn') {
        const brightnessVal =
          params.brightness !== undefined && params.brightness !== null
            ? params.brightness
            : params.brightness_pct
        if (brightnessVal !== undefined && brightnessVal !== null) {
          const parsedBrightness = Number(brightnessVal)
          if (Number.isFinite(parsedBrightness)) {
            payload.brightness_pct = Math.max(0, Math.min(100, parsedBrightness))
          }
        }
        if (params.color) {
          const parsed = parseColor(params.color)
          if (parsed) Object.assign(payload, parsed)
        }
        const tempVal = params.color_temp !== undefined ? params.color_temp : params.color_temp_kelvin
        if (tempVal !== undefined && tempVal !== null && tempVal !== '') {
          const kelvin = Number(tempVal)
          if (Number.isFinite(kelvin)) {
            payload.color_temp_kelvin = Math.max(2000, Math.min(6500, Math.round(kelvin)))
          }
        }
        if (params.transition !== undefined && params.transition !== null && params.transition !== '') {
          const transition = Number(params.transition)
          if (Number.isFinite(transition) && transition >= 0) {
            payload.transition = Math.min(60, transition)
          }
        }
        if (typeof params.effect === 'string' && params.effect.trim()) {
          payload.effect = params.effect.trim()
        }
      } else if (params.transition !== undefined && params.transition !== null && params.transition !== '') {
        const transition = Number(params.transition)
        if (Number.isFinite(transition) && transition >= 0) {
          payload.transition = Math.min(60, transition)
        }
      }
      return { servicePath, payload }
    }

    // Non-light domains: never let params override entity_id or pollute the
    // prototype; copy only own enumerable keys.
    for (const key of Object.keys(params)) {
      if (key === 'entity_id' || key === '__proto__' || key === 'constructor' || key === 'prototype') continue
      payload[key] = params[key]
    }
    return { servicePath, payload }
  }

  async _executePowerPost(
    deviceId: string,
    action: 'turnOn' | 'turnOff',
    params: Record<string, any> = {},
    epoch = this._epoch
  ): Promise<any> {
    const { servicePath, payload } = this._buildPowerRequest(deviceId, action, params)
    try {
      // turn_on/turn_off (and lock/unlock/open/close) are idempotent: safe to
      // retry once on transient socket resets.
      await this._post(servicePath, payload, { idempotent: true })
    } catch (err) {
      this._handleRequestFailure(err)
      throw err
    }
    if (epoch !== this._epoch || this._isDisconnecting) {
      const err: any = new Error('Home Assistant desconectado')
      err.code = 'ha_disconnected'
      throw err
    }
    this._transientErrCount = 0
    if (!this.connected) {
      this._setConnected(true)
    }
    return action === 'turnOn'
      ? { success: true, deviceId, action: 'turnOn', payload }
      : { success: true, deviceId, action: 'turnOff' }
  }

  async _drainDeviceQueue(deviceId: string, initialPreviousOn?: boolean, epoch = this._epoch): Promise<void> {
    const entry = this._getOrCreateCommandEntry(deviceId)
    let fallbackOn = initialPreviousOn

    while (entry.desired) {
      const current = entry.desired
      entry.desired = null
      if (epoch !== this._epoch || this._isDisconnecting) {
        for (const w of current.waiters) {
          w.resolve({ success: false, error: 'Home Assistant desconectado' })
        }
        continue
      }
      entry.inFlightCommand = current

      const targetOn = current.action === 'turnOn'
      const hasExtraParams = current.action === 'turnOn' && Object.keys(current.params).length > 0

      // If rapid clicks cancelled out back to the state that just completed, skip HA I/O.
      if (current.action === entry.lastAppliedAction && !hasExtraParams) {
        entry.expectedOn = targetOn
        entry.guardUntil = Date.now() + STATE_GUARD_MS
        const result = targetOn
          ? { success: true, deviceId, action: 'turnOn', payload: { entity_id: deviceId } }
          : { success: true, deviceId, action: 'turnOff' }
        entry.inFlightCommand = null
        for (const w of current.waiters) w.resolve(result)
        continue
      }

      const rollbackOn =
        entry.lastAppliedAction !== undefined
          ? entry.lastAppliedAction === 'turnOn'
          : (fallbackOn ?? !targetOn)

      try {
        const result = await this._executePowerPost(deviceId, current.action, current.params, epoch)
        if (epoch !== this._epoch || this._isDisconnecting) {
          const failRes = { success: false, error: 'Home Assistant desconectado' }
          entry.inFlightCommand = null
          for (const w of current.waiters) w.resolve(failRes)
          continue
        }
        entry.lastAppliedAction = current.action
        fallbackOn = targetOn
        if (!entry.desired) {
          const cached = this.cachedDevices.get(deviceId)
          if (cached) {
            if (!cached.state) cached.state = {}
            cached.state.on = targetOn
            cached.state.rawState = targetOn ? 'on' : 'off'
            if (cached.domain === 'cover') cached.state.isOpen = targetOn
            if (cached.domain === 'lock') cached.state.locked = !targetOn
            if (cached.domain === 'alarm_control_panel') {
              cached.state.alarmState = targetOn ? 'armed_away' : 'disarmed'
            }
            this.cachedDevices.set(deviceId, cached)
            this._captureExpectedState(entry, deviceId, targetOn)
            this.emit('state_changed', { device: cached, entityId: deviceId })
          } else {
            this._captureExpectedState(entry, deviceId, targetOn)
          }
        }
        entry.inFlightCommand = null
        for (const w of current.waiters) w.resolve(result)
      } catch (err: any) {
        entry.inFlightCommand = null
        if (
          epoch === this._epoch &&
          !this._isDisconnecting &&
          !entry.desired &&
          err?.code !== 'ha_disconnected'
        ) {
          this._restoreDeviceStateSnapshot(deviceId, entry, current.previousState || null, rollbackOn)
        }
        const failRes = { success: false, error: err?.message || String(err) }
        for (const w of current.waiters) w.resolve(failRes)
      }
    }
  }

  _startDeviceQueue(deviceId: string, initialPreviousOn: boolean | undefined, entry: DeviceCommandEntry) {
    const epoch = this._epoch
    const run = this._drainDeviceQueue(deviceId, initialPreviousOn, epoch)
    entry.inFlight = run
    const cleanup = () => {
      if (entry.inFlight === run) entry.inFlight = null
      if (
        entry.desired &&
        !entry.inFlight &&
        epoch === this._epoch &&
        !this._isDisconnecting
      ) {
        const next = this._drainDeviceQueue(deviceId, this.cachedDevices.get(deviceId)?.state?.on, epoch)
        entry.inFlight = next
        next.then(cleanup, cleanup)
      }
    }
    run.then(cleanup, cleanup)
  }

  _enqueuePowerCommand(
    deviceId: string,
    action: 'turnOn' | 'turnOff',
    params: Record<string, any> = {}
  ): Promise<any> {
    const entry = this._getOrCreateCommandEntry(deviceId)
    const targetOn = action === 'turnOn'
    const previousBeforeOptimistic = this.cachedDevices.get(deviceId)?.state?.on
    const previousSnapshot = this._snapshotRelevantState(deviceId)

    this._applyOptimisticDeviceState(deviceId, targetOn, params)

    return new Promise((resolve) => {
      const waiter: QueuedCommandWaiter = { resolve }
      if (entry.desired) {
        const nextParams =
          action === 'turnOn'
            ? (entry.desired.action === 'turnOn' ? { ...entry.desired.params, ...params } : { ...params })
            : {}
        entry.desired = {
          action,
          params: nextParams,
          waiters: [...entry.desired.waiters, waiter],
          previousState: entry.desired.previousState ?? previousSnapshot
        }
      } else {
        entry.desired = {
          action,
          params: action === 'turnOn' ? { ...params } : {},
          waiters: [waiter],
          previousState: previousSnapshot
        }
      }

      if (!entry.inFlight) {
        this._startDeviceQueue(deviceId, previousBeforeOptimistic, entry)
      }
    })
  }

  async turnOn(deviceId, params: any = {}) {
    return this._enqueuePowerCommand(deviceId, 'turnOn', params || {})
  }

  async turnOff(deviceId, params = {}) {
    return this._enqueuePowerCommand(deviceId, 'turnOff', params || {})
  }

  async toggle(deviceId) {
    const domain = deviceId.split('.')[0]
    const device = this.cachedDevices.get(deviceId)
    const entry = this._getOrCreateCommandEntry(deviceId)
    const toggleDomains = new Set(['light', 'switch', 'fan', 'automation', 'input_boolean'])

    // If a command is already in flight, coalesce this toggle onto desired state
    // using the latest intended state instead of firing another blind /toggle POST.
    if (entry.inFlight || !toggleDomains.has(domain)) {
      const currentIntendedOn = entry.desired
        ? entry.desired.action === 'turnOn'
        : (entry.expectedOn !== undefined && (entry.inFlight || Date.now() < entry.guardUntil)
            ? entry.expectedOn
            : Boolean(device?.state?.on))
      return currentIntendedOn ? this.turnOff(deviceId) : this.turnOn(deviceId)
    }

    const epoch = this._epoch
    const currentOn =
      entry.expectedOn !== undefined && Date.now() < entry.guardUntil
        ? entry.expectedOn
        : Boolean(device?.state?.on)
    const nextOn = !currentOn
    const previousBeforeOptimistic = this.cachedDevices.get(deviceId)?.state?.on
    const previousSnapshot = this._snapshotRelevantState(deviceId)

    this._applyOptimisticDeviceState(deviceId, nextOn)

    let toggleResult: any = null
    const run = (async () => {
      try {
        // /toggle is not idempotent: never auto-retried.
        await this._post(`/api/services/${domain}/toggle`, { entity_id: deviceId })
        if (epoch !== this._epoch || this._isDisconnecting) {
          toggleResult = { success: false, error: 'Home Assistant desconectado' }
          return
        }
        this._transientErrCount = 0
        if (!this.connected) this._setConnected(true)
        entry.lastAppliedAction = nextOn ? 'turnOn' : 'turnOff'
        if (!entry.desired) {
          const cached = this.cachedDevices.get(deviceId)
          if (cached) {
            if (!cached.state) cached.state = {}
            cached.state.on = nextOn
            cached.state.rawState = nextOn ? 'on' : 'off'
            this.cachedDevices.set(deviceId, cached)
            this._captureExpectedState(entry, deviceId, nextOn)
            this.emit('state_changed', { device: cached, entityId: deviceId })
          } else {
            this._captureExpectedState(entry, deviceId, nextOn)
          }
        }
        toggleResult = { success: true, deviceId, action: 'toggle' }
      } catch (err: any) {
        this._handleRequestFailure(err)
        if (epoch === this._epoch && !this._isDisconnecting && !entry.desired) {
          const rollbackOn =
            entry.lastAppliedAction !== undefined
              ? entry.lastAppliedAction === 'turnOn'
              : (previousBeforeOptimistic ?? currentOn)
          this._restoreDeviceStateSnapshot(deviceId, entry, previousSnapshot, rollbackOn)
        }
        toggleResult = { success: false, error: err?.message || String(err) }
      }

      if (entry.desired && epoch === this._epoch && !this._isDisconnecting) {
        await this._drainDeviceQueue(deviceId, previousBeforeOptimistic, epoch)
      }
    })()

    entry.inFlight = run
    const cleanup = () => {
      if (entry.inFlight === run) entry.inFlight = null
      if (
        entry.desired &&
        !entry.inFlight &&
        epoch === this._epoch &&
        !this._isDisconnecting
      ) {
        this._startDeviceQueue(deviceId, previousBeforeOptimistic, entry)
      }
    }
    run.then(cleanup, cleanup)
    await run
    return toggleResult
  }

  _collectRelatedAvEntities(deviceId, sourceList) {
    const requestedId = typeof deviceId === 'string' ? deviceId : ''
    const requestedObject = requestedId.includes('.') ? requestedId.split('.')[1] : ''
    if (!requestedObject) return []
    const matches = (id) => {
      if (typeof id !== 'string' || !id.includes('.')) return false
      const [dom, obj] = id.split('.')
      if (dom !== 'media_player' && dom !== 'remote') return false
      return id === requestedId || obj === requestedObject
    }
    const result = []
    const seen = new Set()
    if (Array.isArray(sourceList)) {
      for (const item of sourceList) {
        const id = item?.entity_id
        if (!matches(id) || seen.has(id)) continue
        seen.add(id)
        result.push({
          entity_id: id,
          attributes: {
            source_list: Array.isArray(item.attributes?.source_list)
              ? item.attributes.source_list
              : (Array.isArray(item.source_list) ? item.source_list : [])
          }
        })
      }
    }
    if (this.cachedDevices && typeof this.cachedDevices.values === 'function') {
      for (const cached of this.cachedDevices.values()) {
        const id = cached?.id
        if (!matches(id) || seen.has(id)) continue
        seen.add(id)
        result.push({
          entity_id: id,
          attributes: {
            source_list: Array.isArray(cached.attributes?.source_list)
              ? cached.attributes.source_list
              : []
          }
        })
      }
    }
    return result
  }

  _remainingRemoteTime(deadline) {
    const remaining = deadline - Date.now()
    if (remaining <= 0) {
      const err: any = new Error('Tempo limite ao executar comando remoto no Home Assistant')
      err.code = 'ha_timeout'
      throw err
    }
    return remaining
  }

  async _postBeforeDeadline(urlPath, payload, deadline, idempotent = false) {
    const remaining = this._remainingRemoteTime(deadline)
    const request = this._post(urlPath, payload, {
      timeoutMs: Math.max(250, Math.min(SERVICE_TIMEOUT_MS, remaining)),
      idempotent
    })
    return this._withTimeout(request, remaining, 'Tempo limite ao executar comando remoto no Home Assistant')
  }

  async _getBeforeDeadline(urlPath, deadline) {
    const remaining = this._remainingRemoteTime(deadline)
    const request = this._get(urlPath, Math.max(250, Math.min(REQUEST_TIMEOUT_MS, remaining)))
    return this._withTimeout(request, remaining, 'Tempo limite ao consultar estados para comando remoto')
  }

  async sendRemoteCommand(deviceId, command, extra: any = {}) {
    const domain = String(deviceId || '').split('.')[0]
    const cmdUpper = String(Array.isArray(command) ? command[0] : command).toUpperCase().trim()
    const deadline = Date.now() + REMOTE_COMMAND_DEADLINE_MS

    // Correlaciona entidades por id exato/objeto exato (nunca substring):
    // media_player.tv_sala NÃO pode casar com media_player.tv_sala_2.
    let relatedEntities = this._collectRelatedAvEntities(deviceId, null)
    if (relatedEntities.length === 0) {
      try {
        const states = await this._getBeforeDeadline('/api/states', deadline)
        relatedEntities = this._collectRelatedAvEntities(deviceId, states)
      } catch (err) {
        this._handleRequestFailure(err)
        const msg = err?.message || String(err)
        this._warnThrottled('remote_states', '[HAProvider] Falha ao consultar estados para comando remoto:', msg)
        return { success: false, error: `Não foi possível consultar os estados do Home Assistant: ${msg}` }
      }
    }

    const mediaPlayers = relatedEntities.filter(s => s.entity_id.startsWith('media_player.'))
    const remotes = relatedEntities.filter(s => s.entity_id.startsWith('remote.'))

    if (cmdUpper === 'YOUTUBE' || cmdUpper === 'NETFLIX') {
      const appId = cmdUpper === 'YOUTUBE' ? 'com.google.android.youtube.tv' : 'com.netflix.ninja'
      let executed = false
      let lastErr = null
      const pairCount = Math.max(mediaPlayers.length, remotes.length)

      // Executa um par (media_player + remote) por vez e para no primeiro
      // caminho confirmado; falhas reais são propagadas se nada funcionar.
      for (let i = 0; i < pairCount; i++) {
        const mp = mediaPlayers[i]
        const rm = remotes[i]
        let pairSucceeded = false
        if (mp) {
          try {
            await this._postBeforeDeadline('/api/services/media_player/play_media', {
              entity_id: mp.entity_id,
              media_content_type: 'app',
              media_content_id: appId
            }, deadline)
            executed = true
            pairSucceeded = true
          } catch (err) {
            lastErr = err
            this._handleRequestFailure(err)
          }
        }
        if (rm) {
          try {
            await this._postBeforeDeadline('/api/services/remote/turn_on', {
              entity_id: rm.entity_id,
              activity: appId
            }, deadline)
            executed = true
            pairSucceeded = true
          } catch (err) {
            lastErr = err
            this._handleRequestFailure(err)
          }
        }
        if (pairSucceeded) return { success: true }
        if (Date.now() >= deadline) break
      }

      if (executed) return { success: true }
      const msg = lastErr?.message || 'nenhuma entidade de TV/remote correspondente'
      this._warnThrottled('remote_app', '[HAProvider] Falha ao abrir o app via media/remote:', msg)
      return { success: false, error: `Não foi possível abrir ${cmdUpper}: ${msg}` }
    }

    const inputActivityMap = {
      'HDMI 1': 'passthrough://media_1',
      'HDMI1': 'passthrough://media_1',
      'HDMI 2': 'passthrough://media_2',
      'HDMI2': 'passthrough://media_2',
      'HDMI 3': 'passthrough://media_3',
      'HDMI3': 'passthrough://media_3',
      'TV': 'passthrough://media_0',
      'AV': 'passthrough://media_av'
    }

    const isTvCmd = cmdUpper === 'TV' || cmdUpper === 'TV1' || cmdUpper === 'LIVE TV' || cmdUpper === 'TV AO VIVO'
    const isInputCmd = Boolean(inputActivityMap[cmdUpper]) || isTvCmd

    const RESERVED_MEDIA_COMMANDS = new Set([
      'PLAY', 'PAUSE', 'PLAY_PAUSE', 'STOP', 'PREV', 'PREVIOUS', 'NEXT',
      'UP', 'DOWN', 'LEFT', 'RIGHT', 'ENTER', 'OK', 'BACK', 'HOME', 'MENU',
      'VOLUME_UP', 'VOL_UP', 'VOLUME_DOWN', 'VOL_DOWN', 'MUTE', 'UNMUTE'
    ])

    if (!isInputCmd && !RESERVED_MEDIA_COMMANDS.has(cmdUpper) && typeof command === 'string') {
      const wantedSource = normalizeSourceValue(command)
      let attemptedSource = false
      let sourceErr = null
      for (const mp of mediaPlayers) {
        const sourceMatch = (mp.attributes?.source_list || []).find(
          (s) => normalizeSourceValue(s) === wantedSource
        )
        if (!sourceMatch) continue
        attemptedSource = true
        try {
          await this._postBeforeDeadline('/api/services/media_player/select_source', {
            entity_id: mp.entity_id,
            source: sourceMatch
          }, deadline, true)
          let confirmed = null
          try {
            const remaining = deadline - Date.now()
            if (remaining > 0) {
              confirmed = await this._confirmSource(mp.entity_id, [sourceMatch], Math.min(SOURCE_CONFIRM_TIMEOUT_MS, remaining))
            }
          } catch (confirmErr) {
            sourceErr = confirmErr
          }
          if (confirmed !== false) return { success: true }
          sourceErr = sourceErr || new Error(`Fonte não confirmada: ${sourceMatch}`)
        } catch (err) {
          sourceErr = err
          this._handleRequestFailure(err)
        }
        if (Date.now() >= deadline) break
      }
      if (attemptedSource && sourceErr) {
        const msg = sourceErr?.message || String(sourceErr)
        this._warnThrottled('remote_source', '[HAProvider] Falha ao selecionar fonte:', msg)
        return { success: false, error: `Não foi possível selecionar a fonte ${command}: ${msg}` }
      }
    }

    if (isInputCmd) {
      const act = inputActivityMap[cmdUpper] || 'passthrough://media_0'
      let inputExecuted = false
      let inputLastErr = null

      const attempt = async (fn) => {
        try {
          await fn()
          inputExecuted = true
          return true
        } catch (err) {
          inputLastErr = err
          this._handleRequestFailure(err)
          return false
        }
      }

      const confirmedSwitch = async (entityId, candidates) => {
        const remaining = deadline - Date.now()
        if (remaining <= 0) return false
        try {
          const verdict = await this._confirmSource(
            entityId,
            candidates,
            Math.min(SOURCE_CONFIRM_TIMEOUT_MS, remaining)
          )
          return verdict === true
        } catch (err) {
          inputLastErr = err
          return false
        }
      }

      // 1. select_source when the player itself advertises the exact label.
      for (const mp of mediaPlayers) {
        const sourceMatch = (mp.attributes?.source_list || []).find(
          (s) => normalizeSourceValue(s) === normalizeSourceValue(command)
        )
        if (!sourceMatch) continue
        const ok = await attempt(() => this._postBeforeDeadline('/api/services/media_player/select_source', {
          entity_id: mp.entity_id,
          source: sourceMatch
        }, deadline, true))
        if (ok && await confirmedSwitch(mp.entity_id, [sourceMatch])) return { success: true }
        if (Date.now() >= deadline) break
      }

      // 2. Live-TV aliases from the official source_list.
      if (isTvCmd) {
        for (const mp of mediaPlayers) {
          if (!Array.isArray(mp.attributes?.source_list)) continue
          const matchedSource = mp.attributes.source_list.find((s) => {
            const l = normalizeSourceValue(s)
            return l === 'tv' || l === 'live tv' || l === 'tv ao vivo' || l === 'dtv' || l === 'tv/dtv' || l === 'antenna' || l === 'tuner' || l === 'sintonizador'
          })
          if (!matchedSource) continue
          const ok = await attempt(() => this._postBeforeDeadline('/api/services/media_player/select_source', {
            entity_id: mp.entity_id,
            source: matchedSource
          }, deadline, true))
          if (ok && await confirmedSwitch(mp.entity_id, [matchedSource, 'tv', 'live tv'])) return { success: true }
          if (Date.now() >= deadline) break
        }
      }

      // 3. Paired fallback (media_player play_media + remote turn_on) for the
      // first correlated entity only; stops once a pair succeeds.
      const pairCount = Math.max(mediaPlayers.length, remotes.length)
      for (let i = 0; i < pairCount; i++) {
        const mp = mediaPlayers[i]
        const rm = remotes[i]
        let pairSucceeded = false
        if (mp) {
          const ok = await attempt(() => this._postBeforeDeadline('/api/services/media_player/play_media', {
            entity_id: mp.entity_id,
            media_content_type: 'app',
            media_content_id: act
          }, deadline))
          if (ok) {
            pairSucceeded = true
            if (await confirmedSwitch(mp.entity_id, [command, act])) return { success: true }
          }
          if (!ok && isTvCmd) {
            const tunerOk = await attempt(() => this._postBeforeDeadline('/api/services/media_player/play_media', {
              entity_id: mp.entity_id,
              media_content_type: 'app',
              media_content_id: 'com.tcl.tv'
            }, deadline))
            if (tunerOk) {
              pairSucceeded = true
              if (await confirmedSwitch(mp.entity_id, [command])) return { success: true }
            }
          }
        }
        if (rm) {
          const ok = await attempt(() => this._postBeforeDeadline('/api/services/remote/turn_on', {
            entity_id: rm.entity_id,
            activity: act
          }, deadline))
          if (ok) pairSucceeded = true
        }
        if (pairSucceeded) return { success: true }
        if (Date.now() >= deadline) break
      }

      // 4. Universal remote inputs only if no paired fallback executed; stop at
      // the first successful command (no burst of 4 inputs per entity).
      if (!inputExecuted) {
        outer: for (const rm of remotes) {
          for (const inputCmd of ['TV_INPUT', 'INPUT', 'TV', 'LIVE_TV']) {
            const ok = await attempt(() => this._postBeforeDeadline('/api/services/remote/send_command', {
              entity_id: rm.entity_id,
              command: [inputCmd]
            }, deadline))
            if (ok) return { success: true }
            if (Date.now() >= deadline) break outer
          }
        }
      }

      if (inputExecuted) return { success: true }
      const inputMsg = inputLastErr?.message || 'nenhuma entidade de TV/remote correspondente'
      this._warnThrottled('remote_input', '[HAProvider] Falha ao trocar entrada da TV:', inputMsg)
      return { success: false, error: `Não foi possível alternar para ${cmdUpper}: ${inputMsg}` }
    }

    if (domain === 'remote') {
      if (typeof deviceId !== 'string' || !deviceId.startsWith('remote.')) {
        return { success: false, error: 'Comando de controle remoto requer uma entidade do domínio remote (ex.: remote.tv_sala).' }
      }
      const remoteCmdMap = {
        UP: 'DPAD_UP',
        DOWN: 'DPAD_DOWN',
        LEFT: 'DPAD_LEFT',
        RIGHT: 'DPAD_RIGHT',
        ENTER: 'DPAD_CENTER',
        OK: 'DPAD_CENTER',
        PLAY: 'MEDIA_PLAY',
        PAUSE: 'MEDIA_PAUSE',
        PLAY_PAUSE: 'MEDIA_PLAY_PAUSE',
        PREV: 'MEDIA_PREVIOUS',
        PREVIOUS: 'MEDIA_PREVIOUS',
        NEXT: 'MEDIA_NEXT',
        VOLUME_UP: 'VOLUME_UP',
        VOL_UP: 'VOLUME_UP',
        VOLUME_DOWN: 'VOLUME_DOWN',
        VOL_DOWN: 'VOLUME_DOWN',
        MUTE: 'MUTE',
        BACK: 'BACK',
        HOME: 'HOME',
        TV: 'TV_INPUT',
        AV: 'TV_INPUT',
        INPUT: 'TV_INPUT',
        TV_INPUT: 'TV_INPUT'
      }

      const targetCmd = remoteCmdMap[cmdUpper] || cmdUpper
      if (typeof targetCmd !== 'string' || !/^[A-Za-z0-9_ -]+$/.test(targetCmd)) {
        return { success: false, error: `Comando remoto inválido: ${command}` }
      }
      const commandArray = [targetCmd]
      try {
        // send_command não é idempotente: sem retry automático.
        return await this._post('/api/services/remote/send_command', { entity_id: deviceId, command: commandArray, ...extra })
      } catch (err: any) {
        this._handleRequestFailure(err)
        const msg = err?.message || String(err)
        this._warnThrottled('remote_command', '[HAProvider] Falha ao enviar comando remoto:', msg)
        return { success: false, error: msg }
      }
    }

    if (['UP', 'DOWN', 'LEFT', 'RIGHT', 'ENTER', 'OK', 'BACK', 'HOME', 'MENU'].includes(cmdUpper)) {
      const mapped = cmdUpper === 'ENTER' ? 'DPAD_CENTER'
        : (cmdUpper === 'UP' ? 'DPAD_UP'
          : (cmdUpper === 'DOWN' ? 'DPAD_DOWN'
            : (cmdUpper === 'LEFT' ? 'DPAD_LEFT'
              : (cmdUpper === 'RIGHT' ? 'DPAD_RIGHT' : cmdUpper))))
      try {
        return await this._post('/api/services/media_player/play_media', {
          entity_id: deviceId,
          media_content_type: 'action',
          media_content_id: mapped
        })
      } catch (err: any) {
        this._handleRequestFailure(err)
        const msg = err?.message || String(err)
        this._warnThrottled('media_nav', '[HAProvider] Falha ao enviar comando de navegação:', msg)
        return { success: false, error: msg }
      }
    }

    return this.controlMedia(deviceId, command, extra.value)
  }

  async controlMedia(deviceId, action, value) {
    const normalizedAction = typeof action === 'string' ? action.trim().toLowerCase() : ''
    const serviceMap = {
      play: 'media_play',
      pause: 'media_pause',
      play_pause: 'media_play_pause',
      stop: 'media_stop',
      next: 'media_next_track',
      previous: 'media_previous_track',
      volume_up: 'volume_up',
      volume_down: 'volume_down'
    }
    const allowedActions = new Set([...Object.keys(serviceMap), 'volume', 'mute', 'unmute', 'source'])
    if (!normalizedAction || !allowedActions.has(normalizedAction)) {
      return { success: false, error: `Ação de mídia inválida: ${action}` }
    }

    try {
      if (normalizedAction === 'volume' && value !== undefined) {
        const level = Number(value) / 100
        if (!Number.isFinite(level)) {
          return { success: false, error: `Nível de volume inválido: ${value}` }
        }
        return await this._post('/api/services/media_player/volume_set', {
          entity_id: deviceId,
          volume_level: Math.max(0, Math.min(1, level))
        }, { idempotent: true })
      }
      if (normalizedAction === 'mute') {
        return await this._post('/api/services/media_player/volume_mute', {
          entity_id: deviceId,
          is_volume_muted: true
        }, { idempotent: true })
      }
      if (normalizedAction === 'unmute') {
        return await this._post('/api/services/media_player/volume_mute', {
          entity_id: deviceId,
          is_volume_muted: false
        }, { idempotent: true })
      }
      if (normalizedAction === 'source' && value) {
        return await this._post('/api/services/media_player/select_source', {
          entity_id: deviceId,
          source: value
        }, { idempotent: true })
      }

      const service = serviceMap[normalizedAction]
      if (!service) {
        return { success: false, error: `Ação de mídia inválida: ${action}` }
      }
      // Domínio fixo media_player; ações de transporte não são idempotentes
      // (não repetir play/pause/stop em retry).
      return await this._post(`/api/services/media_player/${service}`, { entity_id: deviceId })
    } catch (err: any) {
      this._handleRequestFailure(err)
      return { success: false, error: err?.message || String(err) }
    }
  }

  async setClimate(deviceId, temperature, hvacMode) {
    const hasTemp = temperature !== undefined && temperature !== null && temperature !== ''
    const modeRaw = typeof hvacMode === 'string' ? hvacMode.trim() : hvacMode
    const hasMode = modeRaw !== undefined && modeRaw !== null && modeRaw !== ''
    if (!hasTemp && !hasMode) {
      return { success: false, error: 'Informe a temperatura ou o modo de operação do clima.' }
    }

    const cached = this.cachedDevices.get(deviceId)
    let tempNum = null
    if (hasTemp) {
      tempNum = Number(temperature)
      if (!Number.isFinite(tempNum)) {
        return { success: false, error: `Temperatura inválida: ${temperature}` }
      }
      const minTemp = Number.isFinite(Number(cached?.state?.minTemp)) ? Number(cached.state.minTemp) : 5
      const maxTemp = Number.isFinite(Number(cached?.state?.maxTemp)) ? Number(cached.state.maxTemp) : 35
      if (tempNum < minTemp || tempNum > maxTemp) {
        return { success: false, error: `Temperatura fora da faixa permitida (${minTemp}–${maxTemp}°C): ${temperature}` }
      }
      const step = Number(cached?.state?.targetTempStep)
      if (Number.isFinite(step) && step > 0) {
        const steps = (tempNum - minTemp) / step
        if (Math.abs(steps - Math.round(steps)) > 1e-6) {
          return { success: false, error: `Temperatura deve seguir o passo de ${step}°C do termostato: ${temperature}` }
        }
      }
    }

    let mode = null
    if (hasMode) {
      mode = String(modeRaw).trim().toLowerCase()
      const modes = Array.isArray(cached?.state?.hvacModes)
        ? cached.state.hvacModes.map((m) => String(m).toLowerCase())
        : []
      if (modes.length > 0 && !modes.includes(mode)) {
        return { success: false, error: `Modo de clima inválido: ${hvacMode}. Modos suportados: ${modes.join(', ')}` }
      }
    }

    const results = []
    try {
      if (hasTemp) {
        const res = await this._post('/api/services/climate/set_temperature', {
          entity_id: deviceId,
          temperature: tempNum
        }, { idempotent: true })
        results.push(res)
      }
      if (hasMode) {
        const res = await this._post('/api/services/climate/set_hvac_mode', {
          entity_id: deviceId,
          hvac_mode: mode
        }, { idempotent: true })
        results.push(res)
      }
      return { success: true, results }
    } catch (err: any) {
      this._handleRequestFailure(err)
      return { success: false, error: err?.message || String(err) }
    }
  }

  async callService(domain, service, data: any = {}) {
    // Allow direct service dispatch whenever host+token are configured so a
    // transient /api/config hiccup does not block user-initiated actions.
    if (!this.connected && (!this.url || !this.token)) {
      throw new Error('Home Assistant offline ou desconectado')
    }
    // Segurança: valida domain/service para impedir path traversal — valores
    // como "../config" ou "config" normalizariam para endpoints arbitrários.
    // Domínios/serviços do HA são [a-z0-9_] (ex.: light.turn_on).
    const SAFE_PATH_RE = /^[a-z_][a-z0-9_]*$/
    if (typeof domain !== 'string' || !SAFE_PATH_RE.test(domain)) {
      throw new Error('Domínio inválido. Use apenas letras minúsculas e underscore (ex.: light, media_player).')
    }
    if (typeof service !== 'string' || !SAFE_PATH_RE.test(service)) {
      throw new Error('Serviço inválido. Use apenas letras minúsculas e underscore (ex.: turn_on, select_source).')
    }
    const epoch = this._epoch
    const isOptimistic = (service === 'turn_on' || service === 'turn_off') && typeof data?.entity_id === 'string'
    let pessimisticSnapshot = null
    let previousOn
    let pessimisticEntry = null
    if (isOptimistic) {
      pessimisticEntry = this._getOrCreateCommandEntry(data.entity_id)
      previousOn = this.cachedDevices.get(data.entity_id)?.state?.on
      pessimisticSnapshot = this._snapshotRelevantState(data.entity_id)
      this._applyOptimisticDeviceState(data.entity_id, service === 'turn_on', data)
    }
    try {
      // Serviço arbitrário: não é seguro presumir idempotência para retry.
      const res = await this._post(`/api/services/${domain}/${service}`, data)
      if (epoch !== this._epoch || this._isDisconnecting) {
        const err: any = new Error('Home Assistant desconectado')
        err.code = 'ha_disconnected'
        throw err
      }
      this._transientErrCount = 0
      if (!this.connected) {
        this._setConnected(true)
      }
      return res
    } catch (err: any) {
      this._handleRequestFailure(err)
      if (
        isOptimistic &&
        epoch === this._epoch &&
        !this._isDisconnecting &&
        err?.code !== 'ha_disconnected'
      ) {
        this._restoreDeviceStateSnapshot(data.entity_id, pessimisticEntry, pessimisticSnapshot, previousOn)
      }
      throw err
    }
  }

  _normalizeEntity(state) {
    const entityId = state?.entity_id || ''
    const domain = entityId.split('.')[0]
    const domainInfo = HA_DOMAINS[domain] || { name: domain, icon: 'help', services: [] }
    const attrs = state?.attributes || {}
    const rawState = String(state?.state || '').toLowerCase().trim()

    const isOn = mapDomainOn(domain, rawState)

    const entityMeta = this._entityMetaByEntity?.get(entityId) || null
    const normalized: any = {
      id: entityId,
      name: attrs.friendly_name || entityId,
      type: domainInfo.name,
      domain,
      icon: domainInfo.icon,
      provider: this.name,
      providerType: this.type,
      room: this._areaByEntity.get(entityId) || attrs.area_id || attrs.area || '',
      online: rawState !== 'unavailable' && rawState !== 'unknown',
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
    }

    if (domain === 'light') {
      const supportedModes = attrs.supported_color_modes
      const supportsBrightness = Array.isArray(supportedModes)
        ? supportedModes.some((m: string) => m !== 'onoff')
        : (attrs.supported_features !== undefined
            ? Boolean(Number(attrs.supported_features) & 1)
            : false)

      const brightnessRaw = attrs.brightness
      const hasBrightness =
        brightnessRaw !== undefined &&
        brightnessRaw !== null &&
        Number.isFinite(Number(brightnessRaw))
      // Never invent a 100% brightness when HA did not report one.
      normalized.state.brightness = hasBrightness
        ? Math.max(0, Math.min(100, Math.round((Number(brightnessRaw) / 255) * 100)))
        : null
      normalized.state.colorTemp = attrs.color_temp ?? null
      normalized.state.colorTempKelvin = attrs.color_temp_kelvin ??
        (attrs.color_temp !== undefined && attrs.color_temp !== null && Number(attrs.color_temp) > 0
          ? Math.round(1000000 / Number(attrs.color_temp))
          : null)

      let rgb = null
      if (Array.isArray(attrs.rgb_color) && attrs.rgb_color.length === 3) {
        rgb = attrs.rgb_color.slice()
      }
      normalized.state.rgbColor = rgb
      normalized.state.hexColor = rgb
        ? `#${rgb[0].toString(16).padStart(2, '0')}${rgb[1].toString(16).padStart(2, '0')}${rgb[2].toString(16).padStart(2, '0')}`
        : null
      if (Array.isArray(supportedModes)) {
        normalized.attributes.supported_color_modes = supportedModes.slice()
      }
      normalized.attributes.dimmable = supportsBrightness
    } else if (domain === 'climate') {
      normalized.state.temperature = attrs.current_temperature ?? null
      normalized.state.targetTemperature = attrs.temperature ?? null
      normalized.state.hvacMode = state?.state ?? null
      normalized.state.hvacModes = Array.isArray(attrs.hvac_modes) ? attrs.hvac_modes.slice() : []
      if (attrs.min_temp !== undefined && Number.isFinite(Number(attrs.min_temp))) {
        normalized.state.minTemp = Number(attrs.min_temp)
      }
      if (attrs.max_temp !== undefined && Number.isFinite(Number(attrs.max_temp))) {
        normalized.state.maxTemp = Number(attrs.max_temp)
      }
      if (attrs.target_temp_step !== undefined && Number.isFinite(Number(attrs.target_temp_step))) {
        normalized.state.targetTempStep = Number(attrs.target_temp_step)
      }
    } else if (domain === 'cover') {
      normalized.state.position = attrs.current_position ?? null
      normalized.state.isOpen = rawState === 'open' || rawState === 'opening'
    } else if (domain === 'sensor' || domain === 'binary_sensor') {
      normalized.state.value = state?.state
      normalized.state.unit = attrs.unit_of_measurement || ''
    } else if (domain === 'lock') {
      normalized.state.locked = rawState === 'locked'
    } else if (domain === 'media_player') {
      normalized.state.volume = (attrs.volume_level !== undefined && attrs.volume_level !== null)
        ? attrs.volume_level
        : null
      normalized.state.isMuted = Boolean(attrs.is_volume_muted)
      normalized.state.source = attrs.source ?? null
      normalized.state.mediaTitle = attrs.media_title || attrs.media_content_id || null
      normalized.state.mediaArtist = attrs.media_artist || null
      normalized.state.isPlaying = rawState === 'playing'
      normalized.attributes.source_list = Array.isArray(attrs.source_list) ? attrs.source_list.slice() : []
    } else if (domain === 'alarm_control_panel') {
      normalized.state.alarmState = rawState || 'unknown'
    } else if (domain === 'sun') {
      normalized.state.rawState = state?.state
      normalized.state.elevation = attrs.elevation ?? null
      normalized.state.azimuth = attrs.azimuth ?? null
      normalized.state.rising = attrs.rising ?? false
      normalized.attributes.next_rising = attrs.next_rising || null
      normalized.attributes.next_setting = attrs.next_setting || null
      normalized.attributes.next_dawn = attrs.next_dawn || null
      normalized.attributes.next_dusk = attrs.next_dusk || null
    } else if (domain === 'weather') {
      normalized.state.rawState = state?.state
      normalized.state.temperature = attrs.temperature ?? null
      normalized.state.temperatureUnit = attrs.temperature_unit || '°C'
      normalized.state.humidity = attrs.humidity ?? null
      normalized.state.pressure = attrs.pressure ?? null
      normalized.state.pressureUnit = attrs.pressure_unit || 'hPa'
      normalized.state.windSpeed = attrs.wind_speed ?? null
      normalized.state.windSpeedUnit = attrs.wind_speed_unit || 'km/h'
    }

    return normalized
  }
}

module.exports = HomeAssistantProvider

