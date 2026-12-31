const assert = require('assert')
const { EventEmitter } = require('events')

const {
  HA_DEFAULT_URL,
  normalizeBaseUrl,
  isPrivateOrLocalHost
} = require('./src/config/constants.ts')
const HomeAssistantProvider = require('./src/integrations/providers/homeAssistant.ts')
const DeviceManager = require('./src/integrations/deviceManager.ts')
const BaseProvider = require('./src/integrations/provider.ts')
const HomeAssistantAuth = require('./src/auth/haAuth.ts')
const Connector = require('./src/index.ts').MomAIHomeConnector
const { createMemoryBridge } = require('./src/sdk-backend.ts')
const TokenManager = require('./src/auth/tokenManager.ts')

let passed = 0
function check(name, condition, detail) {
  if (!condition) throw new Error(`FALHOU: ${name}${detail ? ` (${detail})` : ''}`)
  passed++
  console.log(`  ✅ ${name}`)
}

async function sleep(ms) {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

async function testUrls() {
  console.log('\n[URL / RT-12 / HA-14]')
  check('https público aceito', normalizeBaseUrl('https://ha.example.com') === 'https://ha.example.com')
  check('https com subpath preservado e barra final removida', normalizeBaseUrl('https://ha.example.com/assistant/') === 'https://ha.example.com/assistant')
  check('http loopback aceito', normalizeBaseUrl('http://127.0.0.1:8123/') === 'http://127.0.0.1:8123')
  check('http .local aceito', normalizeBaseUrl('http://ha.local:8123') === 'http://ha.local:8123')
  check('http IP privado aceito', isPrivateOrLocalHost('192.168.0.10') && isPrivateOrLocalHost('10.1.2.3') && isPrivateOrLocalHost('172.20.0.1'))
  let rejected = false
  try { normalizeBaseUrl('http://example.com:8123') } catch (err) { rejected = /https/i.test(err.message) }
  check('http público rejeitado com orientação para https', rejected)
  for (const bad of [
    'ftp://example.com',
    'https://user:pass@example.com',
    'https://example.com/?x=1',
    'https://example.com/#frag',
    'nao-e-url'
  ]) {
    let threw = false
    try { normalizeBaseUrl(bad) } catch { threw = true }
    check(`URL inválida rejeitada: ${bad}`, threw)
  }
  let ctorThrew = false
  try { new HomeAssistantProvider({ url: 'http://example.com', token: 'x' }) } catch { ctorThrew = true }
  check('provider falha rápido em URL insegura', ctorThrew)

  const p = new HomeAssistantProvider({ url: 'https://ha.example.com/ha/', token: 't' })
  check('provider normaliza url com subpath', p.url === 'https://ha.example.com/ha')
  check('WS preserva subpath', p._getWsUrl() === 'wss://ha.example.com/ha/api/websocket')
  check('REST preserva subpath', p._joinBasePath('/api/states').toString() === 'https://ha.example.com/ha/api/states')
  check('REST preserva subpath e query', p._joinBasePath('/api/states/light.x?refresh=1').toString() === 'https://ha.example.com/ha/api/states/light.x?refresh=1')

  const connector = new Connector({ bridge: createMemoryBridge() })
  let connectRejected = false
  try {
    await connector.connectToHomeAssistant('http://example.com:8123', 'tok')
  } catch (err) {
    connectRejected = /https/i.test(err.message)
  }
  check('connector rejeita http público antes de conectar', connectRejected)

  const auth = new HomeAssistantAuth()
  check('haAuth usa HA_DEFAULT_URL normalizado', auth.getUrl() === normalizeBaseUrl(HA_DEFAULT_URL))
}

async function testProviderContract() {
  console.log('\n[Contrato / HA-18]')
  const p = new HomeAssistantProvider({ url: 'https://ha.example.com', token: 't' })
  check('provider tem type estável', p.type === 'homeassistant')
  check('BaseProvider declara toggle/controlMedia/setClimate/callService', ['toggle', 'controlMedia', 'setClimate', 'callService', 'sendRemoteCommand'].every((m) => typeof BaseProvider.prototype[m] === 'function'))
  check('metadado de tipo aparece no getStatus', p.getStatus().name === 'Home Assistant')
  await p.disconnect()
}

async function testQueueRace() {
  console.log('\n[Fila / HA-04]')
  const p = new HomeAssistantProvider({ url: 'http://ha.local:8123', token: 't' })
  p.connected = true
  p.cachedDevices.set('light.fila', { id: 'light.fila', domain: 'light', state: { on: false, rawState: 'off' } })
  const posts = []
  p._post = async (path, payload) => {
    await sleep(5)
    posts.push({ path, payload })
    return { ok: true }
  }

  const first = await Promise.race([
    p.turnOn('light.fila'),
    sleep(500).then(() => ({ success: false, error: 'timeout-1' }))
  ])
  check('primeiro turnOn resolve', first.success === true, JSON.stringify(first))
  const second = await Promise.race([
    p.turnOff('light.fila'),
    sleep(500).then(() => ({ success: false, error: 'timeout-2' }))
  ])
  check('segundo comando sequencial após await não prende', second.success === true, JSON.stringify(second))
  check('sequência executou dois POSTs reais', posts.length === 2 && posts[1].path.endsWith('/turn_off'), JSON.stringify(posts))
  check('estado final do cache é off', p.cachedDevices.get('light.fila').state.on === false)

  // Same-action sequential call: may coalesce I/O but must always resolve.
  const third = await Promise.race([
    p.turnOff('light.fila'),
    sleep(500).then(() => ({ success: false, error: 'timeout-3' }))
  ])
  check('comando sequencial repetido resolve sem pendurar', third.success === true)
  await p.disconnect()
}

async function testEpochDisconnect() {
  console.log('\n[Epoch / HA-05]')
  const p = new HomeAssistantProvider({ url: 'http://ha.local:8123', token: 't' })
  p.connected = true
  p.cachedDevices.set('light.epoch', { id: 'light.epoch', domain: 'light', state: { on: false, rawState: 'off' } })
  let releasePost
  const postStarted = new Promise((resolve) => {
    p._post = () => {
      resolve()
      return new Promise((resolvePost) => { releasePost = resolvePost })
    }
  })
  const cmdPromise = p.turnOn('light.epoch')
  await postStarted
  const eventsAfterDisconnect = []
  p.on('state_changed', (evt) => eventsAfterDisconnect.push(evt))
  const connectionEvents = []
  p.on('connection_changed', (evt) => connectionEvents.push(evt))
  const epochBefore = p._epoch
  await p.disconnect()
  check('disconnect incrementa epoch', p._epoch > epochBefore)
  releasePost({ ok: true })
  const result = await Promise.race([
    cmdPromise,
    sleep(500).then(() => ({ success: false, error: 'timeout' }))
  ])
  await sleep(20)
  check('comando em voo resolve como desconectado', result.success === false, JSON.stringify(result))
  check('comando em voo não ressuscita provider', p.connected === false)
  check('comando em voo não emite state_changed após disconnect', eventsAfterDisconnect.length === 0)
  check('disconnect não emite connection_changed fantasma depois', connectionEvents.every((e) => e.connected === false))

  // DeviceManager remove listeners no unregisterProvider
  const dm = new DeviceManager()
  const fake = new EventEmitter()
  fake.connected = true
  fake.disconnect = async () => {}
  fake.cachedDevices = new Map()
  fake.on('state_changed', () => {})
  fake.on('connection_changed', () => {})
  dm.providers.set('homeassistant', fake)
  await dm.unregisterProvider('homeassistant')
  check('unregisterProvider remove listeners do provider', fake.listenerCount('state_changed') === 0 && fake.listenerCount('connection_changed') === 0)
  check('unregisterProvider remove provider do mapa', !dm.providers.has('homeassistant'))
}

async function testAuthAndErrors() {
  console.log('\n[Erros / HA-15 / HA-02]')
  const p = new HomeAssistantProvider({ url: 'http://ha.local:8123', token: 'bad' })
  p.connected = true
  const events = []
  p.on('connection_changed', (evt) => events.push(evt))
  p._get = async () => {
    const err = new Error('HTTP 401')
    err.code = 'ha_auth'
    throw err
  }
  await p.listDevices()
  await p.listDevices()
  check('401 marca desconectado', p.connected === false)
  check('401 marca desconectado uma única vez', events.filter((e) => e.connected === false).length === 1, JSON.stringify(events))
  check('401 aciona latch de auth do WS', p._wsAuthFailed === true)
  check('authFailed bloqueia agendamento de reconexão', (p._scheduleWsReconnect(), p.wsReconnectTimer === null))
  await p.disconnect()

  const p403 = new HomeAssistantProvider({ url: 'http://ha.local:8123', token: 't' })
  p403.connected = true
  const ev403 = []
  p403.on('connection_changed', (evt) => ev403.push(evt))
  p403._get = async () => {
    const err = new Error('Acesso negado (HTTP 403)')
    err.code = 'ha_forbidden'
    err.status = 403
    throw err
  }
  await p403.listDevices()
  check('403 não derruba a sessão', p403.connected === true && ev403.length === 0)
  await p403.disconnect()

  // Transient failure machine reachable and does not drop early.
  const pt = new HomeAssistantProvider({ url: 'http://ha.local:8123', token: 't' })
  pt.connected = true
  const evt = []
  pt.on('connection_changed', (evt) => evt.push(evt))
  pt._get = async () => {
    const err = new Error('network down')
    err.code = 'ha_network'
    throw err
  }
  await pt.listDevices()
  check('falha transitória mantém conexão nas primeiras falhas', pt.connected === true && pt._disconnectCheckTimer !== null && evt.length === 0)
  await pt.disconnect()
  check('disconnect limpa probe transitório', pt._disconnectCheckTimer === null)

  // WebSocket auth_invalid stops reconnect loop.
  const pws = new HomeAssistantProvider({ url: 'http://ha.local:8123', token: 'bad' })
  pws.connected = true
  const wsEvents = []
  pws.on('connection_changed', (evt) => wsEvents.push(evt))
  const socket = new EventEmitter()
  socket.readyState = 1
  socket.send = () => {}
  socket.terminate = () => {}
  pws.ws = socket
  pws.wsConnected = true
  pws._handleWsMessage({ type: 'auth_invalid', message: 'Invalid access token' }, socket)
  check('auth_invalid fecha socket e marca desconectado', pws.ws === null && pws.wsConnected === false && pws.connected === false)
  check('auth_invalid emite desconexão uma vez', wsEvents.filter((e) => e.connected === false).length === 1)
  pws._scheduleWsReconnect()
  check('auth_invalid não agenda reconexão', pws.wsReconnectTimer === null)
  pws._connectWebSocket()
  check('latch impede novo connect WS', pws.wsReconnectTimer === null && pws.ws === null)
  await pws.disconnect()

  // auth_ok registra subscribe_events em _wsPending.
  const pok = new HomeAssistantProvider({ url: 'http://ha.local:8123', token: 't' })
  pok.connected = true
  const okSocket = new EventEmitter()
  okSocket.readyState = 1
  const sent = []
  okSocket.send = (raw) => sent.push(JSON.parse(raw))
  okSocket.terminate = () => {}
  pok.ws = okSocket
  pok.wsConnected = false
  pok._handleWsMessage({ type: 'auth_ok' }, okSocket)
  check('subscribe_events é enviado e rastreado em _wsPending', sent.some((m) => m.type === 'subscribe_events') && pok._wsPending.size >= 1)
  await pok.disconnect()
}

async function testReconcileAndDiscovery() {
  console.log('\n[Reconciliação / HA-03 / HA-12]')
  const p = new HomeAssistantProvider({ url: 'http://ha.local:8123', token: 't' })
  p.connected = true
  p.cachedDevices.set('light.a', { id: 'light.a', domain: 'light', state: { on: false, rawState: 'off' }, attributes: {} })
  p.cachedDevices.set('light.removed', { id: 'light.removed', domain: 'light', state: { on: true }, attributes: {} })
  p._get = async (path) => {
    if (path === '/api/states') {
      return [
        { entity_id: 'light.a', state: 'on', attributes: { friendly_name: 'A' } },
        { entity_id: 'light.b', state: 'on', attributes: { friendly_name: 'B' } },
        { entity_id: 'desconhecido.x', state: 'on', attributes: { friendly_name: 'X' } },
        { entity_id: 'update.core', state: 'on', attributes: { friendly_name: 'Up' } }
      ]
    }
    return null
  }
  const events = []
  p.on('state_changed', (evt) => events.push(evt))
  await p._reconcileFromRest()
  check('reconciliação emite diff de alterado/adicionado/removido',
    events.some((e) => e.entityId === 'light.a' && e.device.state.on === true) &&
    events.some((e) => e.entityId === 'light.b') &&
    events.some((e) => e.entityId === 'light.removed' && e.removed === true)
  )
  check('predicado de descoberta exclui domínio desconhecido/excluído também no REST', !p.cachedDevices.has('desconhecido.x') && !p.cachedDevices.has('update.core'))

  const wsEvents = []
  p.on('state_changed', (evt) => wsEvents.push(evt))
  p._handleWsMessage({ type: 'event', event: { event_type: 'state_changed', data: { entity_id: 'desconhecido.x', new_state: { entity_id: 'desconhecido.x', state: 'on' } } } })
  check('WS ignora o mesmo domínio desconhecido', wsEvents.length === 0)

  const alarmDisarmed = p._normalizeEntity({ entity_id: 'alarm_control_panel.casa', state: 'disarmed', attributes: {} })
  const alarmArmed = p._normalizeEntity({ entity_id: 'alarm_control_panel.casa', state: 'armed_away', attributes: {} })
  check('alarme disarmed não é on e armed_* é on', alarmDisarmed.state.on === false && alarmArmed.state.on === true)
  const reqOn = p._buildPowerRequest('alarm_control_panel.casa', 'turnOn')
  const reqOff = p._buildPowerRequest('alarm_control_panel.casa', 'turnOff')
  check('alarme mapeia arm_away/disarm no power request', reqOn.servicePath.endsWith('/alarm_arm_away') && reqOff.servicePath.endsWith('/alarm_disarm'))

  const light = p._normalizeEntity({ entity_id: 'light.x', state: 'on', attributes: { supported_color_modes: ['onoff'] } })
  check('luz sem brightness reportado não inventa 100%', light.state.brightness === null)
  check('luz derivada de features não se declara dimmable', light.attributes.dimmable === false)
  check('metadados supported presentes em domínio implementado', Array.isArray(light.attributes.supported) && light.attributes.supported.includes('turn_on'))

  p._startRestPolling()
  check('polling REST de fallback é criado e não segura o processo', p._restPollTimer !== null && p._restPollTimer.hasRef() === false)
  await p.disconnect()
  check('disconnect limpa polling REST', p._restPollTimer === null)
}

async function testGuardAndRollback() {
  console.log('\n[Guarda otimista / HA-09]')
  const p = new HomeAssistantProvider({ url: 'http://ha.local:8123', token: 't' })
  p.connected = true
  p.cachedDevices.set('light.guarda', {
    id: 'light.guarda',
    domain: 'light',
    name: 'Luz',
    state: { on: true, brightness: 50, rgbColor: [255, 0, 0], rawState: 'on' },
    attributes: {}
  })
  p._post = async () => ({ ok: true })
  await p.turnOn('light.guarda', { brightness: 80 })
  check('otimista atualiza brilho', p.cachedDevices.get('light.guarda').state.brightness === 80)
  p._get = async () => [
    { entity_id: 'light.guarda', state: 'on', attributes: { brightness: 20, rgb_color: [0, 0, 255], friendly_name: 'Luz' } }
  ]
  const listed = await p.listDevices()
  const afterPoll = listed.find((d) => d.id === 'light.guarda')
  check('snapshot de domínio protege brilho/cor contra poll antigo', afterPoll.state.brightness === 80 && afterPoll.state.rgbColor[0] === 255)

  // Rollback in callService on failure
  p.cachedDevices.set('light.rollback', {
    id: 'light.rollback',
    domain: 'light',
    state: { on: true, brightness: 50, rawState: 'on' },
    attributes: {}
  })
  p._post = async () => { throw new Error('falha de serviço') }
  let threw = false
  try {
    await p.callService('light', 'turn_on', { entity_id: 'light.rollback', brightness: 90 })
  } catch (err) {
    threw = /falha de serviço/.test(err.message)
  }
  const restored = p.cachedDevices.get('light.rollback')
  check('callService propaga erro e faz rollback do estado otimista', threw && restored.state.on === true && restored.state.brightness === 50)
  check('rollback limpa guarda esperada', !p._deviceCommandState.get('light.rollback')?.expectedState)
  await p.disconnect()
}

async function testRetries() {
  console.log('\n[Retry idempotente / HA-08]')
  const p = new HomeAssistantProvider({ url: 'http://ha.local:8123', token: 't' })
  p.connected = true
  let calls = 0
  let failFirst = true
  p._requestOnce = async (method) => {
    calls++
    if (failFirst) {
      failFirst = false
      const err = new Error('socket hang up')
      err.code = 'ECONNRESET'
      throw err
    }
    return { ok: true }
  }
  let retryErr = false
  try {
    await p._post('/api/services/light/toggle', { entity_id: 'light.x' })
  } catch (err) {
    retryErr = err.code === 'ECONNRESET'
  }
  check('POST não idempotente não faz retry', retryErr && calls === 1)

  calls = 0
  failFirst = true
  const retried = await p._post('/api/services/light/turn_off', { entity_id: 'light.x' }, { idempotent: true })
  check('POST idempotente faz retry em ECONNRESET', retried.ok === true && calls === 2)

  calls = 0
  failFirst = true
  const got = await p._get('/api/config')
  check('GET continua fazendo retry', got.ok === true && calls === 2)

  // Toggle real não usa retry
  calls = 0
  failFirst = true
  p.cachedDevices.set('light.t', { id: 'light.t', domain: 'light', state: { on: false }, attributes: {} })
  p._post = (path, payload, opts) => p._requestWithRetry('POST', path, payload, 4000, Boolean(opts?.idempotent))
  const tog = await p.toggle('light.t')
  check('toggle não é repetido em falha transitória', tog.success === false && calls === 1)
  await p.disconnect()
}

async function testRemoteAndMediaClimate() {
  console.log('\n[Remoto / mídia / clima / luz — HA-10/11/13]')
  const p = new HomeAssistantProvider({ url: 'http://ha.local:8123', token: 't' })
  p.connected = true
  p._get = async () => [
    { entity_id: 'media_player.tv_sala', state: 'on', attributes: {} },
    { entity_id: 'media_player.tv_sala_2', state: 'on', attributes: {} },
    { entity_id: 'remote.tv_sala', state: 'on', attributes: {} },
    { entity_id: 'remote.tv_sala_2', state: 'on', attributes: {} }
  ]
  const posts = []
  p._post = async (path, payload) => { posts.push({ path, payload }); return { ok: true } }
  const resInput = await p.sendRemoteCommand('media_player.tv_sala', 'HDMI 1')
  check('comando remoto casa por objeto exato e não por substring', resInput.success === true &&
    posts.length === 2 &&
    posts.every((c) => String(c.payload.entity_id).endsWith('tv_sala')) &&
    posts.some((c) => c.path.endsWith('/media_player/play_media')) &&
    posts.some((c) => c.path.endsWith('/remote/turn_on'))
  )
  check('fallback não dispara send_command extra após par bem-sucedido', !posts.some((c) => c.path.endsWith('/remote/send_command')))

  const pErr = new HomeAssistantProvider({ url: 'http://ha.local:8123', token: 't' })
  pErr.connected = true
  pErr._get = async () => { throw new Error('estados indisponíveis') }
  const resErr = await pErr.sendRemoteCommand('media_player.tv_sala', 'HDMI 1')
  check('erro real de consulta de estados é propagado', resErr.success === false && /estados indisponíveis/.test(resErr.error))

  // Media action normalization + fixed domain
  const pm = new HomeAssistantProvider({ url: 'http://ha.local:8123', token: 't' })
  pm.connected = true
  const mediaPosts = []
  pm._post = async (path, payload) => { mediaPosts.push({ path, payload }); return { ok: true } }
  await pm.controlMedia('remote.qualquer', 'PLAY')
  check('ação de mídia normalizada e domínio fixo media_player', mediaPosts[0].path === '/api/services/media_player/media_play' && mediaPosts[0].payload.entity_id === 'remote.qualquer')

  // Climate validation
  const pc = new HomeAssistantProvider({ url: 'http://ha.local:8123', token: 't' })
  pc.connected = true
  const climatePosts = []
  pc._post = async (path, payload) => { climatePosts.push({ path, payload }); return { ok: true } }
  pc.cachedDevices.set('climate.sala', {
    id: 'climate.sala',
    domain: 'climate',
    state: { hvacModes: ['cool', 'heat'], minTemp: 16, maxTemp: 30, targetTempStep: 0.5 },
    attributes: {}
  })
  const zero = await pc.setClimate('climate.sala', 0, 'cool')
  check('clima rejeita temperatura fora da faixa', zero.success === false && climatePosts.length === 0)
  const badMode = await pc.setClimate('climate.sala', 22, 'dry')
  check('clima valida hvacMode contra hvac_modes', badMode.success === false && climatePosts.length === 0)
  const badStep = await pc.setClimate('climate.sala', 22.3, '')
  check('clima valida step e trata vazio como ausente', badStep.success === false && climatePosts.length === 0)
  const modeOnly = await pc.setClimate('climate.sala', '', 'COOL')
  check('clima com temperatura vazia envia apenas modo', modeOnly.success === true && climatePosts.length === 1 && climatePosts[0].path.endsWith('/set_hvac_mode'))

  // Light allowlist/clamp
  const lightReq = p._buildPowerRequest('light.sala', 'turnOn', {
    brightness: 200,
    brightness_pct: 5,
    color_temp: 9999,
    entity_id: 'light.outra',
    foo: 'bar'
  })
  check('luz limita brilho/temperatura e aplica allowlist sem sobrescrever entity_id',
    lightReq.payload.brightness_pct === 100 &&
    lightReq.payload.color_temp_kelvin === 6500 &&
    lightReq.payload.entity_id === 'light.sala' &&
    !('foo' in lightReq.payload)
  )

  // _confirmSource: negative cache TTL and exact match
  const ps = new HomeAssistantProvider({ url: 'http://ha.local:8123', token: 't' })
  ps.connected = true
  let probeDevice = { state: { source: null } }
  ps.getDeviceState = async () => probeDevice
  const noSource = await ps._confirmSource('media_player.tv', ['TV'], 80)
  check('sem atributo source retorna null imediatamente e cria cache negativo', noSource === null && ps._noSourceEntities.has('media_player.tv'))
  probeDevice = { state: { source: 'TV' } }
  const cachedNegative = await ps._confirmSource('media_player.tv', ['TV'], 80)
  check('cache negativo evita probes dentro do TTL', cachedNegative === null)
  ps._noSourceEntities.set('media_player.tv', Date.now() - 1)
  const exact = await ps._confirmSource('media_player.tv', [' tv '], 80)
  check('match exato normalizado confirma fonte', exact === true)
  probeDevice = { state: { source: 'TV Box (HDMI)' } }
  const substring = await ps._confirmSource('media_player.tv', ['TV'], 80)
  check('substring não confirma fonte errada', substring !== true)
  ps._handleWsMessage({ type: 'auth_ok' }, null)
  check('auth_ok invalida cache negativo de source', !ps._noSourceEntities.has('media_player.tv'))
  await ps.disconnect()
}

async function testDeviceManagerAndConnector() {
  console.log('\n[DeviceManager / Connector / HA-06 / RT-08 / HA-17]')
  const dm = new DeviceManager()
  const existing = {
    url: 'http://ha.local:8123',
    token: 'a',
    connected: true,
    cachedDevices: new Map(),
    connectCalls: 0,
    connect: async function () { this.connectCalls++; return { success: true } },
    disconnect: async function () { this.disconnected = true }
  }
  dm.providers.set('homeassistant', existing)
  const singleRes = await dm.registerProvider('homeassistant', { url: 'http://outro.local:8123', token: 'b' })
  check('registro excedente é ignorado em vez de sobrescrever', singleRes.success === false && singleRes.code === 'ha_single_connection' && dm.providers.get('homeassistant') === existing && !existing.disconnected)
  const sameRes = await dm.registerProvider('homeassistant', { url: 'http://ha.local:8123', token: 'a' })
  check('registro idêntico reaproveita provider existente', sameRes.success === true && existing.connectCalls === 1)

  const p1 = { cachedDevices: new Map([['light.a', { id: 'light.a' }]]) }
  const p2 = { cachedDevices: new Map([['light.b', { id: 'light.b' }]]) }
  dm.providers.clear()
  dm.providers.set('a', p1)
  dm.providers.set('b', p2)
  check('_resolveProvider acha dono correto pelo cache', dm._resolveProvider('light.b') === p2)
  check('_resolveProvider falha fechado quando device não pertence a ninguém', dm._resolveProvider('light.c') === null)
  check('_resolveProvider falha fechado com providerType errado', dm._resolveProvider('light.a', 'b') === null)
  check('_resolveProvider aceita providerType correto com device no cache', dm._resolveProvider('light.a', 'a') === p1)

  // CallService propagate first error and redact sensitive data in log
  const providerForService = {
    type: 'homeassistant',
    name: 'Home Assistant',
    cachedDevices: new Map(),
    callService: async () => { throw new Error('falha lock') }
  }
  dm.providers.clear()
  dm.providers.set('homeassistant', providerForService)
  const logs = []
  const origWarn = console.warn
  console.warn = (...args) => logs.push(args.map((a) => typeof a === 'string' ? a : JSON.stringify(a)).join(' '))
  let propagated = false
  try {
    await dm.callService('lock', 'unlock', { entity_id: 'lock.porta', code: '1234', token: 'segredo' }, 'homeassistant')
  } catch (err) {
    propagated = /falha lock/.test(err.message)
  } finally {
    console.warn = origWarn
  }
  const logText = logs.join('\n')
  check('callService propaga erro real', propagated)
  check('log de callService redige code/token', logText.includes('[REDACTED]') && !logText.includes('1234') && !logText.includes('segredo'))

  // Connector init single-connection invariant
  const bridge = createMemoryBridge()
  const tm = new TokenManager(bridge)
  await tm.saveConnection('ha_1', 'homeassistant', { url: 'http://ha.local:8123', token: 't1' }, 'HA 1', 'local')
  await sleep(5)
  await tm.saveConnection('ha_2', 'homeassistant', { url: 'http://ha2.local:8123', token: 't2' }, 'HA 2', 'local')
  const connector = new Connector({ bridge })
  const registrations = []
  connector.devices.registerProvider = async (type, config) => { registrations.push({ type, config }); return { success: true } }
  connector.devices.getStatus = () => ({ providers: {}, connected: false })
  await connector.init()
  check('init registra apenas uma conexão por provider', registrations.length === 1)
  check('init ignora conexão excedente no estado de connections', connector.connections.length === 1)

  // RT-08 single-flight for same context
  const sf = new Connector({ bridge: createMemoryBridge() })
  let initCalls = 0
  sf.init = async () => {
    initCalls++
    await sleep(30)
    return sf.getStatus()
  }
  sf.getStatus = () => ({ connected: false, connections: [], providerStatus: { providers: {}, connected: false } })
  sf.devices.getStatus = () => ({ providers: {}, connected: false })
  const [r1, r2] = await Promise.all([sf.ensureConnected(), sf.ensureConnected()])
  check('ensureConnected faz single-flight no boot frio', initCalls === 1 && r1 && r2)
  await sf.ensureConnected()
  check('ensureConnected libera single-flight após concluir', initCalls === 2)

  // Entity registry metadata: entity_category and hidden_by propagate to normalized devices
  const metaProvider = new HomeAssistantProvider({ url: 'http://ha.local:8123', token: 'tok' })
  metaProvider.wsConnected = true
  metaProvider._wsRequest = async (type) => {
    if (type === 'config/area_registry/list') return [{ area_id: 'sala', name: 'Sala de estar' }]
    if (type === 'config/device_registry/list') return []
    if (type === 'config/entity_registry/list') {
      return [
        { entity_id: 'switch.stowed', entity_category: 'config', hidden_by: null },
        { entity_id: 'switch.hidden_plug', entity_category: null, hidden_by: 'user' },
        { entity_id: 'light.sala', area_id: 'sala', entity_category: null, hidden_by: null }
      ]
    }
    return []
  }
  await metaProvider._loadAreaRegistry()
  const stowed = metaProvider._normalizeEntity({ entity_id: 'switch.stowed', state: 'off', attributes: { friendly_name: 'Stowed' } })
  const hiddenPlug = metaProvider._normalizeEntity({ entity_id: 'switch.hidden_plug', state: 'off', attributes: { friendly_name: 'Hidden' } })
  const salaLight = metaProvider._normalizeEntity({ entity_id: 'light.sala', state: 'on', attributes: { friendly_name: 'Luz Sala' } })
  check('entity_category config é propagado em attributes', stowed.attributes.entityCategory === 'config' && stowed.attributes.hiddenBy === null)
  check('hidden_by é propagado em attributes', hiddenPlug.attributes.hiddenBy === 'user' && hiddenPlug.attributes.entityCategory === null)
  check('entidade normal mantém entityCategory/hiddenBy nulos e room preenchido', salaLight.room === 'Sala de estar' && salaLight.attributes.entityCategory === null && salaLight.attributes.hiddenBy === null)
}

async function main() {
  console.log('=== HA Provider Lifecycle Tests ===')
  await testUrls()
  await testProviderContract()
  await testQueueRace()
  await testEpochDisconnect()
  await testAuthAndErrors()
  await testReconcileAndDiscovery()
  await testGuardAndRollback()
  await testRetries()
  await testRemoteAndMediaClimate()
  await testDeviceManagerAndConnector()
  console.log(`\n=== Resultado: ${passed} passaram, 0 falharam ===`)
  process.exit(0)
}

main().catch((err) => {
  console.error('\nTeste falhou:', err)
  process.exit(1)
})
