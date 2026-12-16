// Regression tests for runtime tool contract, validation, logs, dedup and manifest.
// Run with: node runtime-tools.test.ts
const assert = require('node:assert')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')

const testDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'momai-smarthome-runtime-tools-'))
process.env.MOMAI_DATA_DIR = testDataDir

const runtime = require('./runtime.ts')
const connector = require('./src/index.ts')
const { createMemoryBridge, resolveBridge } = require('./src/sdk-backend.ts')
const manifest = require('./manifest.json')

const realEnsureConnected = connector.ensureConnected
const realCallService = connector.callService
const realGetLastConnection = connector.getLastConnection

function patchConnector(overrides) {
  for (const [key, value] of Object.entries(overrides)) {
    connector[key] = value
  }
}

function restoreConnector() {
  connector.ensureConnected = realEnsureConnected
  connector.callService = realCallService
  connector.getLastConnection = realGetLastConnection
}

function canonicalJson(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`
  const keys = Object.keys(value).filter((key) => value[key] !== undefined).sort()
  return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`
}

async function main() {
  // Contract: 25 tools, snake_case, 16 uiOnly, manifest/runtime parity on all fields.
  assert.strictEqual(manifest.tools.length, 25)
  assert.strictEqual(runtime.tools.length, 25)
  assert.strictEqual(runtime.tools.filter((tool) => tool.uiOnly === true).length, 16)
  const normalizeTool = (tool) => ({
    name: tool.name,
    description: tool.description,
    parameters: tool.parameters,
    permission: tool.permission,
    uiOnly: tool.uiOnly === true
  })
  assert.strictEqual(
    canonicalJson(manifest.tools.map(normalizeTool)),
    canonicalJson(runtime.tools.map(normalizeTool))
  )
  assert.ok(runtime.tools.every((tool) => /^[a-z][a-z0-9_]{1,63}$/.test(tool.name)))
  assert.ok(runtime.tools.every((tool) => tool.permission !== undefined))

  const callHa = runtime.tools.find((tool) => tool.name === 'call_ha_service')
  assert.strictEqual(callHa.permission.policy, 'allow')
  assert.ok(callHa.permission.rules.some((rule) => rule.field === 'domain' && rule.policy === 'deny' && /shell_command/.test(rule.pattern)))
  assert.ok(callHa.permission.rules.some((rule) => rule.field === 'domain' && rule.policy === 'ask' && /lock/.test(rule.pattern)))
  assert.ok(callHa.permission.rules.some((rule) => rule.field === 'domain' && rule.policy === 'ask' && /alarm_control_panel/.test(rule.pattern)))
  const manifestCallHa = manifest.tools.find((tool) => tool.name === 'call_ha_service')
  assert.deepStrictEqual(manifestCallHa.permission, callHa.permission)

  // HY-14: descriptions document the at-least-one-parameter rule.
  for (const name of ['set_light_color', 'control_climate', 'control_tv_remote']) {
    const tool = runtime.tools.find((entry) => entry.name === name)
    assert.ok(tool.description.includes('ao menos um parâmetro além de device_name'), `${name} description`)
  }

  // HY-13: legacy storage key declared and widget locale metadata present.
  assert.ok(manifest.storage.locations.some((line) => line.includes('smarthome_legacy_imported')))
  for (const lang of ['pt-BR', 'en-US', 'es', 'de', 'fr', 'it']) {
    assert.ok(manifest.locales[lang].widgets.status.name, `widget status locale ${lang}`)
    assert.ok(manifest.locales[lang].widgets['quick-toggles'].description, `widget quick-toggles locale ${lang}`)
  }

  // RT-05: explicit non-UI calls cannot use uiOnly tools; UI path keeps the token contract.
  const deniedUiOnly = await runtime.executeTool({
    toolName: 'get_last_connection',
    args: {},
    origin: 'model'
  })
  assert.strictEqual(deniedUiOnly.ok, false)
  const deniedUiOnlyPositional = await runtime.executeTool('list_connections', {}, { source: 'model' })
  assert.strictEqual(deniedUiOnlyPositional.ok, false)

  let uiLastConnectionCalled = false
  patchConnector({
    ensureConnected: async () => ({}),
    getLastConnection: async () => {
      uiLastConnectionCalled = true
      return { url: 'http://ha.local:8123', token: 'ui-token', name: 'Casa' }
    }
  })
  try {
    const allowedUi = await runtime.executeTool({ toolName: 'get_last_connection', args: {}, origin: 'ui' })
    assert.strictEqual(allowedUi.ok, true)
    assert.strictEqual(allowedUi.token, 'ui-token')
    assert.strictEqual(uiLastConnectionCalled, true)
  } finally {
    restoreConnector()
  }

  // RT-06: call_ha_service validates domain/service/data and blocks dangerous domains.
  patchConnector({ ensureConnected: async () => ({}) })
  try {
    for (const bad of [
      { domain: 'shell_command', service: 'run', data: {} },
      { domain: '../config', service: 'x', data: {} },
      { domain: 'light', service: 'turn.on', data: {} },
      { domain: 'light', service: 'turn_on', data: [] },
      { domain: 'python_script', service: 'run', data: {} }
    ]) {
      const res = await runtime.executeTool('call_ha_service', bad, createMemoryBridge())
      assert.strictEqual(res.ok, false, `call_ha_service should reject ${JSON.stringify(bad)}`)
    }
  } finally {
    restoreConnector()
  }

  // RT-16: argument validation for model tools.
  patchConnector({ ensureConnected: async () => ({}) })
  try {
    const invalidCases = [
      ['control_device', { device_name: 'Luz', action: 'on', brightness: 150 }],
      ['control_device', { device_name: 'Luz', action: 'on', brightness: '50' }],
      ['set_light_color', { device_name: 'Luz', brightness: -1 }],
      ['set_light_color', { device_name: 'Luz', color: '../../etc' }],
      ['control_climate', { device_name: 'Ar', temperature: 100 }],
      ['control_climate', { device_name: 'Ar', temperature: '22' }],
      ['control_climate', { device_name: 'Ar', hvac_mode: 'turbo' }],
      ['control_tv_remote', { device_name: 'TV', action: 'explode' }],
      ['control_tv_remote', { device_name: 'TV', command: '../../config' }],
      ['control_tv_remote', { device_name: 'TV', action: 'volume', value: '150' }],
      ['control_tv_remote', { device_name: 'TV', action: 'source' }]
    ]
    for (const [toolName, args] of invalidCases) {
      const res = await runtime.executeTool(toolName, args, createMemoryBridge())
      assert.strictEqual(res.ok, false, `${toolName} should reject ${JSON.stringify(args)}`)
    }
  } finally {
    restoreConnector()
  }

  // RT-16: stricter saved-action validation and limit.
  const test = runtime._test
  assert.strictEqual(test.isValidAction({ target: 'momaismarthome', tool: 'control_device', args: { device_name: 'Luz' } }), true)
  assert.strictEqual(test.isValidAction({ target: 'momaismarthome', tool: 'control_device', args: [] }), false)
  assert.strictEqual(test.isValidAction({ target: 'momaismarthome', tool: 'control_device', when: { unknown: 'x' } }), false)
  assert.strictEqual(test.isValidAction({ target: 'momaismarthome' }), false)
  assert.strictEqual(test.isValidAction({ target: 'momaismarthome', tool: 'control_device', args: { text: 'x'.repeat(20000) } }), false)

  const filtered = await runtime.executeTool('set_actions', {
    actions: [
      { id: 'ok', target: 'momaismarthome', tool: 'control_device', args: { device_name: 'Luz' }, when: { device: 'Luz' } },
      { id: 'no-tool', target: 'momaismarthome' },
      { id: 'bad-args', target: 'momaismarthome', tool: 'control_device', args: [] }
    ]
  }, createMemoryBridge())
  assert.strictEqual(filtered.ok, true)
  assert.strictEqual(filtered.actions.length, 1)
  assert.strictEqual(filtered.actions[0].id, 'ok')

  const tooMany = await runtime.executeTool('set_actions', {
    actions: Array.from({ length: 101 }, (_, index) => ({
      id: `a${index}`, target: 'momaismarthome', tool: 'control_device', args: {}
    }))
  }, createMemoryBridge())
  assert.strictEqual(tooMany.ok, false)

  // Restore clean actions state for later tests.
  await runtime.executeTool('set_actions', { actions: [] }, createMemoryBridge())

  // HA-17: sensitive keys are redacted from logs.
  const redacted = test.redactSensitive({
    token: 'tok-1',
    password: 'pw-1',
    credential: 'cred-1',
    code: '123456',
    entity_id: 'lock.porta',
    nested: { access_token: 'nested-token', value: 'visible' }
  })
  assert.strictEqual(redacted.token, '[REDACTED]')
  assert.strictEqual(redacted.password, '[REDACTED]')
  assert.strictEqual(redacted.credential, '[REDACTED]')
  assert.strictEqual(redacted.code, '[REDACTED]')
  assert.strictEqual(redacted.entity_id, 'lock.porta')
  assert.strictEqual(redacted.nested.access_token, '[REDACTED]')
  assert.strictEqual(redacted.nested.value, 'visible')

  const logMessages = []
  const previousSend = process.send
  process.send = (msg) => { logMessages.push(msg); return true }
  patchConnector({
    ensureConnected: async () => ({}),
    callService: async () => ({ ok: true, nested: { lock_code: '9999' } })
  })
  try {
    const serviceRes = await runtime.executeTool('call_service', {
      domain: 'lock',
      service: 'unlock',
      data: { entity_id: 'lock.porta', code: '123456' },
      providerType: 'homeassistant'
    }, createMemoryBridge())
    assert.strictEqual(serviceRes.ok, true)
    const joined = JSON.stringify(logMessages)
    assert.ok(joined.includes('[call_service]'))
    assert.ok(!joined.includes('123456'), 'lock code must not leak into logs')
    assert.ok(!joined.includes('9999'), 'nested sensitive result key must not leak into logs')
    assert.ok(joined.includes('lock.porta'))
  } finally {
    restoreConnector()
    if (previousSend === undefined) delete process.send
    else process.send = previousSend
  }

  // RT-17 / HA-16: dedup key includes domain fields, LRU updates recency.
  const keyOn = test.buildStateChangedKey('on', { on: true, brightness: 10 })
  assert.notStrictEqual(keyOn, test.buildStateChangedKey('on', { on: true, brightness: 20 }))
  assert.notStrictEqual(
    test.buildStateChangedKey('on', { on: true, hexColor: '#ff0000' }),
    test.buildStateChangedKey('on', { on: true, hexColor: '#00ff00' })
  )
  assert.notStrictEqual(
    test.buildStateChangedKey('cool', { hvacMode: 'cool', targetTemperature: 22 }),
    test.buildStateChangedKey('cool', { hvacMode: 'cool', targetTemperature: 23 })
  )
  assert.notStrictEqual(
    test.buildStateChangedKey('on', { on: true, source: 'HDMI 1' }),
    test.buildStateChangedKey('on', { on: true, source: 'Netflix' })
  )
  assert.notStrictEqual(
    test.buildStateChangedKey('on', { on: true, position: 10 }),
    test.buildStateChangedKey('on', { on: true, position: 20 })
  )
  assert.notStrictEqual(
    test.buildStateChangedKey('on', { on: true, volume: 0.1 }),
    test.buildStateChangedKey('on', { on: true, volume: 0.5 })
  )
  assert.notStrictEqual(
    test.buildStateChangedKey('off', { on: true, locked: true }),
    test.buildStateChangedKey('off', { on: true, locked: false })
  )

  test.lastStateMap.clear()
  assert.strictEqual(test.recordLastState('light.a', 'k1', false), true)
  assert.strictEqual(test.recordLastState('light.a', 'k1', false), false)
  assert.strictEqual(test.recordLastState('light.a', 'k2', false), true)

  test.lastStateMap.clear()
  for (let index = 0; index < 5000; index++) test.touchLastState(`e${index}`, 'k', index)
  test.touchLastState('e0', 'k', 5000)
  test.touchLastState('new', 'k', 5001)
  assert.strictEqual(test.lastStateMap.has('e0'), true, 'recently touched key survives eviction')
  assert.strictEqual(test.lastStateMap.has('e1'), false, 'oldest key is evicted')
  assert.strictEqual(test.lastStateMap.size, 5000)

  // Trailing-edge flush for duplicate events inside the 800ms window.
  test.lastStateMap.clear()
  test.clearPendingStateEvent('light.flush')
  const emitted = []
  const prevSend2 = process.send
  process.send = (msg) => {
    if (msg && msg.type === 'event' && msg.eventType === 'state_changed') emitted.push(msg.data)
    return true
  }
  try {
    const payload1 = {
      entityId: 'light.flush',
      device: { id: 'light.flush', name: 'Luz Flush', state: { on: true, brightness: 30 } }
    }
    connector.emit('state_changed', payload1)
    assert.strictEqual(emitted.length, 1)
    // Same state inside the window is throttled but scheduled for trailing flush.
    connector.emit('state_changed', {
      entityId: 'light.flush',
      device: { id: 'light.flush', name: 'Luz Flush', state: { on: true, brightness: 30 } }
    })
    assert.strictEqual(emitted.length, 1)
    await new Promise((resolve) => setTimeout(resolve, 950))
    assert.ok(emitted.length >= 2, 'trailing flush emits the latest duplicate after the window')

    // A real domain change inside the window is never discarded and cancels pending flush.
    test.clearPendingStateEvent('light.flush')
    test.lastStateMap.delete('light.flush')
    emitted.length = 0
    connector.emit('state_changed', {
      entityId: 'light.flush',
      device: { id: 'light.flush', name: 'Luz Flush', state: { on: true, brightness: 40 } }
    })
    connector.emit('state_changed', {
      entityId: 'light.flush',
      device: { id: 'light.flush', name: 'Luz Flush', state: { on: true, brightness: 41 } }
    })
    assert.strictEqual(emitted.length, 2)
  } finally {
    test.clearPendingStateEvent('light.flush')
    test.lastStateMap.delete('light.flush')
    if (prevSend2 === undefined) delete process.send
    else process.send = prevSend2
  }

  // RT-10: cleanup aborts pending IPC bridge and clears timers without throwing.
  let aborted = false
  const bridge = resolveBridge()
  const previousAbortAll = bridge.abortAll
  bridge.abortAll = () => { aborted = true }
  try {
    test.cleanupRuntimeResources(new Error('test shutdown'))
    assert.strictEqual(aborted, true)
  } finally {
    if (previousAbortAll === undefined) delete bridge.abortAll
    else bridge.abortAll = previousAbortAll
  }

  console.log('runtime-tools contract/validation/dedup tests ok')
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => {
    try {
      fs.rmSync(testDataDir, { recursive: true, force: true })
    } catch {}
  })
