import React, { useState, useRef } from 'react'
import { useSmartHomeI18n } from '../i18n'
import { extFetch } from '../shared/hostApi'
import {
  CONTROLLABLE_DOMAINS,
  getDomainLabel,
  type Device
} from '../shared/device'
import { useExtensionEvents } from './useExtensionEvents'
import {
  SvgPower,
  SvgSun,
  SvgColorWheel,
  SvgTemp,
  SvgPlay,
  SvgPause,
  SvgPrev,
  SvgNext,
  SvgMute,
  SvgMuteStrikethrough,
  SvgVolDown,
  SvgVolUp,
  SvgHome,
  SvgBack,
  SvgTv,
  SvgYoutube,
  getDynamicSvgIcon
} from './SvgIcons'

function volumeToPercent(volume: number | null | undefined): number {
  if (volume === null || volume === undefined || !Number.isFinite(volume)) return 0
  return Math.max(0, Math.min(100, Math.round(volume * 100)))
}

// Minimum interval between color commands sent to Home Assistant while the
// user drags the color wheel.
const COLOR_THROTTLE_MS = 200
// Minimum interval between brightness/temperature commands while dragging.
const SLIDER_THROTTLE_MS = 120

/**
 * Throttles a send function to one call per interval, always delivering the
 * last value (trailing edge). Used by the drag sliders and the color wheel so
 * dragging does not flood Home Assistant with requests.
 */
function useThrottledSend<T>(intervalMs: number, send: (value: T) => void) {
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  const pendingRef = React.useRef<T | null>(null)
  const lastSentAtRef = React.useRef(0)
  const sendRef = React.useRef(send)

  React.useEffect(() => {
    sendRef.current = send
  })

  const flush = React.useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (pendingRef.current !== null) {
      const value = pendingRef.current
      pendingRef.current = null
      lastSentAtRef.current = Date.now()
      sendRef.current(value)
    }
  }, [])

  const schedule = React.useCallback(
    (value: T) => {
      pendingRef.current = value
      const elapsed = Date.now() - lastSentAtRef.current
      if (elapsed >= intervalMs) {
        flush()
      } else if (!timerRef.current) {
        timerRef.current = setTimeout(flush, intervalMs - elapsed)
      }
    },
    [intervalMs, flush]
  )

  React.useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [])

  return { schedule, flush }
}

export function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  let r: number, g: number, b: number
  if (s === 0) {
    r = g = b = l
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s
    const p = 2 * l - q
    const hue2rgb = (t: number) => {
      if (t < 0) t += 1
      if (t > 1) t -= 1
      if (t < 1 / 6) return p + (q - p) * 6 * t
      if (t < 1 / 2) return q
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
      return p
    }
    r = hue2rgb(h / 360 + 1 / 3)
    g = hue2rgb(h / 360)
    b = hue2rgb(h / 360 - 1 / 3)
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)]
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => n.toString(16).padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`
}

function parseHexColor(hex: string): [number, number, number] | null {
  const value = String(hex || '').trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{3}$/.test(value)) {
    return [
      parseInt(value[0] + value[0], 16),
      parseInt(value[1] + value[1], 16),
      parseInt(value[2] + value[2], 16)
    ]
  }
  if (/^[0-9a-fA-F]{6}$/.test(value)) {
    return [
      parseInt(value.slice(0, 2), 16),
      parseInt(value.slice(2, 4), 16),
      parseInt(value.slice(4, 6), 16)
    ]
  }
  return null
}

export function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h: number
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6
  else if (max === gn) h = ((bn - rn) / d + 2) / 6
  else h = ((rn - gn) / d + 4) / 6
  return [h * 360, s, l]
}

const COLOR_WHEEL_SIZE = 200
const COLOR_WHEEL_CENTER = COLOR_WHEEL_SIZE / 2
const COLOR_WHEEL_MAX_DIST = COLOR_WHEEL_CENTER - 12
const DEFAULT_LIGHT_HEX = '#f97316'

function colorHandleFromHex(selectedHex: string): { x: number; y: number; hue: number; sat: number } {
  const rgb = parseHexColor(selectedHex) || parseHexColor(DEFAULT_LIGHT_HEX)!
  const [hue, sat] = rgbToHsl(rgb[0], rgb[1], rgb[2])
  const angle = (hue * Math.PI) / 180
  const dist = Math.max(0, Math.min(1, sat)) * COLOR_WHEEL_MAX_DIST
  return {
    x: COLOR_WHEEL_CENTER + dist * Math.sin(angle),
    y: COLOR_WHEEL_CENTER - dist * Math.cos(angle),
    hue,
    sat
  }
}

export function ColorWheelPicker({
  selectedHex,
  onChange,
  onCommit,
  disabled = false,
  ariaLabel
}: {
  selectedHex: string
  onChange: (rgb: [number, number, number], hex: string) => void
  onCommit?: () => void
  disabled?: boolean
  ariaLabel?: string
}) {
  const wheelRef = useRef<HTMLDivElement>(null)
  const handle = colorHandleFromHex(selectedHex)

  const handlePointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || !wheelRef.current) return
    const rect = wheelRef.current.getBoundingClientRect()
    const centerX = rect.width / 2
    const centerY = rect.height / 2
    const x = e.clientX - rect.left - centerX
    const y = e.clientY - rect.top - centerY

    const radius = rect.width / 2
    const dist = Math.min(radius - 12, Math.sqrt(x * x + y * y))

    const angle = Math.atan2(x, -y)
    const hue = (angle * (180 / Math.PI) + 360) % 360
    const sat = dist / (radius - 12)
    const rgb = hslToRgb(hue, sat, 0.5)
    const hex = rgbToHex(rgb[0], rgb[1], rgb[2])
    onChange(rgb, hex)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return
    let hue = handle.hue
    let sat = handle.sat
    if (e.key === 'ArrowLeft') hue = (hue - 10 + 360) % 360
    else if (e.key === 'ArrowRight') hue = (hue + 10) % 360
    else if (e.key === 'ArrowUp') sat = Math.min(1, sat + 0.08)
    else if (e.key === 'ArrowDown') sat = Math.max(0, sat - 0.08)
    else return
    e.preventDefault()
    e.stopPropagation()
    const rgb = hslToRgb(hue, sat, 0.5)
    onChange(rgb, rgbToHex(rgb[0], rgb[1], rgb[2]))
  }

  return (
    <div
      ref={wheelRef}
      className={`sh-color-wheel${disabled ? ' is-disabled' : ''}`}
      style={{ WebkitAppRegion: 'no-drag' } as any}
      onPointerDown={handlePointer}
      onPointerMove={(e) => { if (e.buttons === 1) handlePointer(e) }}
      onPointerUp={onCommit}
      onPointerCancel={onCommit}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={ariaLabel}
      aria-disabled={disabled || undefined}
      aria-valuemin={0}
      aria-valuemax={360}
      aria-valuenow={Math.round(handle.hue)}
      aria-valuetext={selectedHex}
      onKeyDown={handleKeyDown}
    >
      <div
        className="sh-color-wheel-handle"
        style={{ left: `${handle.x}px`, top: `${handle.y}px`, background: selectedHex }}
      />
    </div>
  )
}

export function DeviceControlCardContent({
  device,
  allDevices = [],
  onClose,
  onToggle,
  callServiceApi,
  isOverlay = false,
  isOnline = true
}: {
  device: Device
  allDevices?: Device[]
  onClose: () => void
  onToggle?: (d: Device) => void
  callServiceApi?: (domain: string, service: string, data?: any, providerType?: string) => Promise<any>
  isOverlay?: boolean
  isOnline?: boolean
}) {
  const { t } = useSmartHomeI18n()
  const [currentDevice, setCurrentDevice] = useState<Device>(device)
  const latestDevicePropRef = React.useRef<Device>(device)
  latestDevicePropRef.current = device
  const [controlError, setControlError] = useState<string | null>(null)
  const isUserInteractingRef = React.useRef(false)
  // Refs espelhados dos estados de controle, atualizados a cada render, para o
  // handler do SSE comparar com os valores MAIS RECENTES (e não com a closure
  // stale da primeira render — que deixava isUserInteractingRef travado em
  // true para sempre e congelava o feedback visual do card).
  const initialHex = (() => {
    if (device.state?.hexColor) return device.state.hexColor
    if (Array.isArray(device.state?.rgbColor) && device.state.rgbColor.length === 3) {
      return rgbToHex(device.state.rgbColor[0], device.state.rgbColor[1], device.state.rgbColor[2])
    }
    return DEFAULT_LIGHT_HEX
  })()
  const initialTempPct = device.state?.colorTempKelvin
    ? Math.max(0, Math.min(100, Math.round(((6500 - device.state.colorTempKelvin) / (6500 - 2000)) * 100)))
    : 85
  const initialBrightness = device.state?.brightness ?? (device.state?.on ? 100 : 0)
  const initialPlaying = device.state?.isPlaying !== undefined
    ? Boolean(device.state.isPlaying)
    : device.state?.rawState === 'playing'
  const initialMuted = Boolean(device.state?.isMuted)

  const brightnessRef = React.useRef<number>(initialBrightness)
  const isOnRef = React.useRef<boolean>(Boolean(device.state?.on))
  // Debounce para nunca deixar isUserInteractingRef travado: se o SSE não
  // confirmar (HA sem SSE, valor fora da tolerância, etc.), o flag é resetado
  // pouco depois da última interação, permitindo que o estado volte a ser
  // sincronizado em vez de congelar o card até o fechamento.
  const interactionResetTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null)
  // Pointer-drag state for the vertical brightness/temperature sliders.
  const brightnessDraggingRef = React.useRef(false)
  const tempDraggingRef = React.useRef(false)

  const finishUserInteraction = () => {
    isUserInteractingRef.current = false
    if (interactionResetTimerRef.current) {
      clearTimeout(interactionResetTimerRef.current)
      interactionResetTimerRef.current = null
    }
    setCurrentDevice(latestDevicePropRef.current)
  }

  React.useEffect(() => {
    // When user is interacting (slider drag, toggle click), don't override
    // the local state with the prop — apply the latest prop when it ends.
    latestDevicePropRef.current = device
    if (!isUserInteractingRef.current) {
      setCurrentDevice(device)
    }
  }, [device])

  const effectiveAllDevices = React.useMemo(() => {
    const list = [...(allDevices || [])]
    const rels = (currentDevice.attributes?.relatedEntities as Device[]) || (device.attributes?.relatedEntities as Device[]) || []
    for (const r of rels) {
      if (r && r.id && !list.some((d) => d.id === r.id)) {
        list.push(r)
      }
    }
    return list
  }, [allDevices, currentDevice, device])

  const volumeDevice = currentDevice.domain === 'media_player'
    ? currentDevice
    : (effectiveAllDevices.find((candidate) => candidate.domain === 'media_player' && (candidate.name.toLowerCase().trim() === currentDevice.name.toLowerCase().trim() || candidate.id === currentDevice.id)) || currentDevice)
  // Media services only accept media_player entities. Remote-only devices (and
  // cards whose volume device is a different entity) resolve the matching
  // media player; otherwise keep the device itself so working setups do not
  // change behavior.
  const mediaTargetId = currentDevice.domain === 'media_player'
    ? currentDevice.id
    : (effectiveAllDevices.find((candidate) => candidate.domain === 'media_player' && (candidate.name.toLowerCase().trim() === currentDevice.name.toLowerCase().trim() || candidate.id === currentDevice.id))?.id
      || effectiveAllDevices.find((candidate) => candidate.domain === 'media_player')?.id
      || currentDevice.id)
  const [brightness, setBrightnessState] = useState<number>(initialBrightness)
  const [tempPct, setTempPctState] = useState<number>(initialTempPct)
  const [activeTab, setActiveTab] = useState<'brightness' | 'color' | 'temp'>('brightness')
  const [selectedRgbHex, setSelectedRgbHex] = useState<string>(initialHex)

  const [isOn, setIsOn] = useState<boolean>(Boolean(currentDevice.state?.on))
  const [isPlaying, setIsPlaying] = useState<boolean>(initialPlaying)
  const [isMuted, setIsMuted] = useState<boolean>(initialMuted)
  const [showInputSelector, setShowInputSelector] = useState<boolean>(false)
  const initialVolumePercent = volumeToPercent(volumeDevice.state?.volume)
  const [volumePercent, setVolumePercent] = useState<number>(initialVolumePercent)
  const volumePercentRef = useRef(initialVolumePercent)
  const volumeQueueRef = useRef<Promise<void>>(Promise.resolve())
  const [activeVolumeButton, setActiveVolumeButton] = useState<'down' | 'up' | null>(null)
  const volumeFeedbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  React.useEffect(() => {
    // Only sync local state from device prop when user is NOT actively
    // interacting with controls. This prevents SSE-pushed updates from
    // overwriting the user's in-progress slider drag or toggle.
    if (isUserInteractingRef.current) return
    if (currentDevice.state?.on !== undefined) {
      setIsOn(Boolean(currentDevice.state.on))
      isOnRef.current = Boolean(currentDevice.state.on)
    }
    if (currentDevice.state?.brightness != null) {
      setBrightnessState(currentDevice.state.brightness)
      brightnessRef.current = currentDevice.state.brightness
    }
    if (currentDevice.state?.hexColor) {
      setSelectedRgbHex(currentDevice.state.hexColor)
    } else if (Array.isArray(currentDevice.state?.rgbColor) && currentDevice.state.rgbColor.length === 3) {
      const rgb = currentDevice.state.rgbColor
      const hex = `#${rgb[0].toString(16).padStart(2, '0')}${rgb[1].toString(16).padStart(2, '0')}${rgb[2].toString(16).padStart(2, '0')}`
      setSelectedRgbHex(hex)
    }
    if (currentDevice.state?.colorTempKelvin) {
      const pct = Math.max(0, Math.min(100, Math.round(((6500 - currentDevice.state.colorTempKelvin) / (6500 - 2000)) * 100)))
      setTempPctState(pct)
    }
    if (currentDevice.domain === 'media_player' || currentDevice.domain === 'remote') {
      if (currentDevice.state?.isPlaying !== undefined) {
        setIsPlaying(currentDevice.state.isPlaying)
      } else if (currentDevice.state?.rawState) {
        setIsPlaying(currentDevice.state.rawState === 'playing')
      }
      if (currentDevice.state?.isMuted !== undefined) {
        setIsMuted(Boolean(currentDevice.state.isMuted))
      }
    }
  }, [currentDevice])

  React.useEffect(() => {
    if (volumeDevice.state?.volume === null || volumeDevice.state?.volume === undefined) return
    const nextVolumePercent = volumeToPercent(volumeDevice.state.volume)
    volumePercentRef.current = nextVolumePercent
    setVolumePercent(nextVolumePercent)
  }, [volumeDevice.state?.volume])

  const sseStatus = useExtensionEvents({
    extensionId: 'momai-smarthome',
    enabled: true,
    entityIds: [currentDevice.id, volumeDevice.id],
    onEvent: (payload) => {
      if (payload?.eventType !== 'state_changed') return
      const updatedDevice: Device | undefined = payload.data?.device
      if (!updatedDevice?.id) return
      const isMatchCurrent = updatedDevice.id === currentDevice.id
      const isMatchVolume = updatedDevice.id === volumeDevice.id

      if (isMatchCurrent) {
        // Don't overwrite device state from SSE while user is actively
        // interacting with controls — the local state is more current.
        if (!isUserInteractingRef.current) {
          setCurrentDevice((prev) => ({
            ...prev,
            ...updatedDevice,
            state: { ...prev.state, ...updatedDevice.state },
            attributes: { ...prev.attributes, ...updatedDevice.attributes }
          }))
        } else {
          // User is interacting. Check if the SSE state matches the
          // user's intended state — if so, the HA confirmed the change
          // and we can stop blocking SSE updates. Compare against the
          // refs (most recent values), not the stale closure.
          const sseBrightness = updatedDevice.state?.brightness
          const sseOn = updatedDevice.state?.on
          const onMatches = sseOn === undefined || sseOn === isOnRef.current
          const brightnessMatches = sseBrightness == null || Math.abs(sseBrightness - brightnessRef.current) <= 1
          const confirmed =
            !payload.data?.optimistic &&
            onMatches &&
            brightnessMatches &&
            (sseOn !== undefined || sseBrightness != null)
          if (confirmed) {
            finishUserInteraction()
          }
        }
      }
      if (isMatchVolume && updatedDevice.state?.volume !== undefined && updatedDevice.state.volume !== null) {
        const nextVol = volumeToPercent(updatedDevice.state.volume)
        setVolumePercent(nextVol)
        volumePercentRef.current = nextVol
      }
    }
  })

  React.useEffect(() => {
    return () => {
      if (volumeFeedbackTimerRef.current) {
        clearTimeout(volumeFeedbackTimerRef.current)
      }
      if (interactionResetTimerRef.current) {
        clearTimeout(interactionResetTimerRef.current)
        interactionResetTimerRef.current = null
      }
    }
  }, [])

  const COLOR_PRESETS = [
    { key: 'color.warmOrange', color: '#f97316', rgb: [249, 115, 22] },
    { key: 'color.softAmber', color: '#fed7aa', rgb: [254, 215, 170] },
    { key: 'color.warmWhite', color: '#fef3c7', rgb: [254, 243, 199] },
    { key: 'color.pureWhite', color: '#ffffff', rgb: [255, 255, 255] },
    { key: 'color.iceBlue', color: '#60a5fa', rgb: [96, 165, 250] },
    { key: 'color.softPurple', color: '#c084fc', rgb: [192, 132, 252] },
    { key: 'color.pastelPink', color: '#f472b6', rgb: [244, 114, 182] },
    { key: 'color.coralRed', color: '#f87171', rgb: [248, 113, 113] }
  ]

  const commandFailed = (res: any): boolean =>
    res?.ok === false || res?.success === false || Boolean(res?.error)

  async function defaultCallService(domain: string, service: string, data: any = {}, providerType = 'homeassistant') {
    return extFetch('/extensions/momai-smarthome/command', {
      toolName: 'call_service',
      args: { domain, service, data, providerType }
    })
  }

  const executeService = async (domain: string, service: string, data: any) => {
    if (callServiceApi) {
      try {
        const res = await callServiceApi(domain, service, data, 'homeassistant')
        if (res !== undefined) return res
      } catch (err) {
        console.warn('[SmartHome] call_service_api_failed', err)
      }
    }

    const winApi = (window as any).api
    if (typeof winApi?.callService === 'function') {
      try {
        return await winApi.callService(domain, service, data, 'homeassistant')
      } catch (err) {
        console.warn('[SmartHome] window_api_call_service_failed', err)
      }
    }

    return defaultCallService(domain, service, data, 'homeassistant')
  }

  const reportControlFailure = (err?: unknown) => {
    if (err !== undefined) console.warn('[SmartHome] control_command_failed', err)
    setControlError(t('errors.commandFailed'))
    finishUserInteraction()
  }

  // Throttled senders for the drag controls: the sliders and the color wheel
  // fire on every pointer move, so the service call is coalesced and the last
  // value is always delivered on release.
  const sendThrottledService = (args: Record<string, unknown>) => {
    executeService('light', 'turn_on', { entity_id: device.id, ...args })
      .then((res) => {
        if (commandFailed(res)) reportControlFailure()
      })
      .catch((err) => reportControlFailure(err))
  }
  const brightnessThrottle = useThrottledSend<number>(SLIDER_THROTTLE_MS, (pct) => {
    if (!isOnline) return
    sendThrottledService({ brightness_pct: pct })
  })
  const tempThrottle = useThrottledSend<number>(SLIDER_THROTTLE_MS, (kelvin) => {
    if (!isOnline) return
    sendThrottledService({ color_temp_kelvin: kelvin })
  })
  const colorThrottle = useThrottledSend<[number, number, number]>(COLOR_THROTTLE_MS, (rgb) => {
    if (!isOnline) return
    sendThrottledService({ rgb_color: rgb })
  })

  React.useEffect(() => {
    if (device.domain !== 'remote' && device.domain !== 'media_player') return

    let disposed = false
    let syncing = false
    let consecutiveErrors = 0
    let backoffUntil = 0

    const syncVolumeFromHomeAssistant = async () => {
      // After repeated failures, back off for 30s instead of giving up for
      // good: a short network blip used to freeze the volume display until
      // the overlay was reopened.
      if (syncing || disposed || Date.now() < backoffUntil) return
      syncing = true
      try {
        const result = await extFetch(
          '/extensions/momai-smarthome/command',
          { toolName: 'get_device_state', args: { deviceId: volumeDevice.id, providerType: 'homeassistant' } },
          4000
        )
        if (result?.ok === false) {
          consecutiveErrors++
          if (consecutiveErrors >= 2) backoffUntil = Date.now() + 30000
          return
        }
        consecutiveErrors = 0
        backoffUntil = 0
        const refreshedDevice = result?.device as Device | null
        if (disposed || refreshedDevice?.state?.volume == null) {
          return
        }

        const nextVolumePercent = volumeToPercent(refreshedDevice.state.volume)
        volumePercentRef.current = nextVolumePercent
        setVolumePercent(nextVolumePercent)
      } catch (err) {
        console.warn('[SmartHome] volume_sync_failed', err)
        consecutiveErrors++
        if (consecutiveErrors >= 2) backoffUntil = Date.now() + 30000
      } finally {
        syncing = false
      }
    }

    void syncVolumeFromHomeAssistant()
    const intervalId = window.setInterval(syncVolumeFromHomeAssistant, 5000)
    return () => {
      disposed = true
      window.clearInterval(intervalId)
    }
  }, [device.domain, volumeDevice.id])

  // Marca o início de uma interação do usuário e agenda um reset de segurança:
  // se o SSE de confirmação não chegar (HA sem WebSocket/SSE, valor fora da
  // tolerância, etc.), o flag volta a false pouco depois, desbloqueando o
  // sync de estado — sem isso o card ficava congelado até ser fechado.
  const beginUserInteraction = () => {
    isUserInteractingRef.current = true
    if (interactionResetTimerRef.current) {
      clearTimeout(interactionResetTimerRef.current)
    }
    interactionResetTimerRef.current = setTimeout(() => {
      finishUserInteraction()
    }, 4500)
  }

  const handleBrightnessChange = (pct: number) => {
    if (!isOnline) return
    const clamped = Math.max(0, Math.min(100, Math.round(pct)))
    setControlError(null)
    beginUserInteraction()
    setBrightnessState(clamped)
    brightnessRef.current = clamped
    if (clamped > 0 && !isOn) {
      setIsOn(true)
      isOnRef.current = true
    }
    if (clamped === 0 && isOn) {
      setIsOn(false)
      isOnRef.current = false
    }
    brightnessThrottle.schedule(clamped)
  }

  const handleTempSliderChange = (pct: number) => {
    if (!isOnline) return
    const clamped = Math.max(0, Math.min(100, Math.round(pct)))
    setControlError(null)
    beginUserInteraction()
    setTempPctState(clamped)
    if (!isOn) {
      setIsOn(true)
      isOnRef.current = true
    }
    tempThrottle.schedule(Math.round(6500 - (clamped / 100) * (6500 - 2000)))
  }

  const handleColorChange = (rgb: [number, number, number], hex: string) => {
    if (!isOnline) return
    setControlError(null)
    beginUserInteraction()
    setSelectedRgbHex(hex)
    if (!isOn) {
      setIsOn(true)
      isOnRef.current = true
    }
    colorThrottle.schedule(rgb)
  }

  // Vertical slider drag: the value follows the pointer while the button is
  // held (previously only a click worked, so the user could never drag to the
  // ends). Pointer capture keeps the drag alive outside the element.
  const pctFromPointer = (event: React.PointerEvent<HTMLDivElement>): number => {
    const rect = event.currentTarget.getBoundingClientRect()
    if (!rect.height) return 0
    const offsetY = event.clientY - rect.top
    return Math.max(0, Math.min(100, Math.round(((rect.height - offsetY) / rect.height) * 100)))
  }

  const startSliderDrag = (
    event: React.PointerEvent<HTMLDivElement>,
    draggingRef: React.MutableRefObject<boolean>
  ) => {
    event.preventDefault()
    draggingRef.current = true
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch (err) {
      console.warn('[SmartHome] pointer_capture_failed', err)
    }
  }

  const endSliderDrag = (
    event: React.PointerEvent<HTMLDivElement>,
    draggingRef: React.MutableRefObject<boolean>,
    flush: () => void
  ) => {
    if (!draggingRef.current) return
    draggingRef.current = false
    try {
      event.currentTarget.releasePointerCapture(event.pointerId)
    } catch (err) {
      console.warn('[SmartHome] pointer_release_failed', err)
    }
    flush()
  }

  // Domínio de controle do toggle. O botão power é compartilhado por todos os
  // tipos de dispositivo (luz, switch, TV/media_player, remote...). Usar o
  // domínio real do dispositivo é obrigatório: chamar `light.turn_off` com o
  // entity_id de uma TV (media_player/remote) falha no Home Assistant e o
  // botão nunca desliga.
  const toggleDomain = (() => {
    if (device.domain === 'remote') return 'remote'
    if (device.domain === 'media_player') return 'media_player'
    return device.domain === 'light' || device.domain === 'switch' || device.domain === 'fan' ? device.domain : 'light'
  })()

  const isTogglingRef = React.useRef(false)
  const desiredToggleStateRef = React.useRef<boolean | null>(null)
  const lastSentToggleStateRef = React.useRef<boolean | null>(null)

  const handleToggle = async () => {
    if (!isOnline) {
      setControlError(t('errors.serverUnavailable'))
      return
    }
    setControlError(null)
    const nextState = !isOnRef.current
    beginUserInteraction()
    setIsOn(nextState)
    isOnRef.current = nextState
    desiredToggleStateRef.current = nextState
    if (onToggle) {
      onToggle({ ...device, state: { ...device.state, on: nextState } })
    }

    if (isTogglingRef.current) {
      return
    }
    isTogglingRef.current = true

    const related = (device.attributes?.relatedEntities as Device[]) || [device]
    try {
      while (desiredToggleStateRef.current !== null) {
        const targetState = desiredToggleStateRef.current
        desiredToggleStateRef.current = null

        if (lastSentToggleStateRef.current === targetState) {
          continue
        }

        const service = targetState ? 'turn_on' : 'turn_off'
        const promises = related.map((target) => {
          const targetDomain = target.domain === 'remote' || target.domain === 'media_player' || target.domain === 'light' || target.domain === 'switch' || target.domain === 'fan'
            ? target.domain
            : toggleDomain
          return executeService(targetDomain, service, { entity_id: target.id })
        })

        try {
          const results = await Promise.all(promises)
          const failed = results.some((r: any) => !r || commandFailed(r))
          if (failed) {
            setControlError(t('errors.commandFailed'))
            if (desiredToggleStateRef.current === null) {
              const rollbackState = lastSentToggleStateRef.current !== null ? lastSentToggleStateRef.current : !targetState
              setIsOn(rollbackState)
              isOnRef.current = rollbackState
              if (onToggle) {
                onToggle({ ...device, state: { ...device.state, on: rollbackState } })
              }
            }
          } else {
            lastSentToggleStateRef.current = targetState
            beginUserInteraction()
          }
        } catch (err) {
          console.warn('[SmartHome] toggle_command_failed', err)
          setControlError(t('errors.commandFailed'))
          if (desiredToggleStateRef.current === null) {
            const rollbackState = lastSentToggleStateRef.current !== null ? lastSentToggleStateRef.current : !targetState
            setIsOn(rollbackState)
            isOnRef.current = rollbackState
            if (onToggle) {
              onToggle({ ...device, state: { ...device.state, on: rollbackState } })
            }
          }
        }
      }
    } finally {
      isTogglingRef.current = false
      lastSentToggleStateRef.current = null
    }
  }

  const handleSendRemoteCommand = async (command: string): Promise<boolean> => {
    if (!isOnline) {
      setControlError(t('errors.serverUnavailable'))
      return false
    }
    setControlError(null)
    const targetId = device.id
    const domain = device.domain
    const cmdUpper = command.toUpperCase()

    // 1. Tratamento de mídia padrão para reprodução. These services only
    // accept media_player entities, so remote-only cards target the matching
    // media player instead of the remote entity.
    if (cmdUpper === 'PLAY' || cmdUpper === 'PAUSE' || cmdUpper === 'PLAY_PAUSE') {
      try {
        const res = await executeService('media_player', 'media_play_pause', { entity_id: mediaTargetId })
        return !commandFailed(res)
      } catch (err) {
        console.warn('[SmartHome] media_play_pause_failed', err)
        return false
      }
    }
    if (cmdUpper === 'PREV' || cmdUpper === 'PREVIOUS') {
      try {
        const res = await executeService('media_player', 'media_previous_track', { entity_id: mediaTargetId })
        return !commandFailed(res)
      } catch (err) {
        console.warn('[SmartHome] media_previous_track_failed', err)
        return false
      }
    }
    if (cmdUpper === 'NEXT') {
      try {
        const res = await executeService('media_player', 'media_next_track', { entity_id: mediaTargetId })
        return !commandFailed(res)
      } catch (err) {
        console.warn('[SmartHome] media_next_track_failed', err)
        return false
      }
    }

    // 2. Se a ação for um app (ex: YouTube ou Netflix)
    if (cmdUpper === 'YOUTUBE' || cmdUpper === 'NETFLIX') {
      const sourceName = cmdUpper === 'YOUTUBE' ? 'YouTube' : 'Netflix'
      const appId = cmdUpper === 'YOUTUBE' ? 'com.google.android.youtube.tv' : 'com.netflix.ninja'

      // Find the best media_player target: prefer one that's actually online,
      // skip 'unavailable' entities (like tv_thucos which has stale integrations)
      const mediaPlayers = effectiveAllDevices.filter(d => d.domain === 'media_player')
      const mediaId = mediaPlayers.find(d => d.state?.rawState !== 'unavailable' && d.state?.volume != null)?.id
        || mediaPlayers.find(d => d.state?.rawState !== 'unavailable')?.id
        || volumeDevice?.id
        || targetId
      const candidateRemote = effectiveAllDevices.find(d => d.domain === 'remote') || (targetId !== mediaId ? { id: targetId } : null)

      // 2a. Tentar media_player.play_media com o appId do Android TV
      try {
        const res = await executeService('media_player', 'play_media', {
          entity_id: mediaId,
          media_content_type: 'app',
          media_content_id: appId
        })
        if (!commandFailed(res)) return true
      } catch (err) {
        console.warn('[SmartHome] app_play_media_failed', err)
      }

      // 2b. Tentar remote.turn_on com activity no remote (ex: remote.tv_thucos)
      if (candidateRemote) {
        try {
          const res = await executeService('remote', 'turn_on', {
            entity_id: candidateRemote.id,
            activity: appId
          })
          if (!commandFailed(res)) return true
        } catch (err) {
          console.warn('[SmartHome] app_remote_turn_on_failed', err)
        }
      }

      // 2c. Tentar media_player.select_source
      try {
        const res = await executeService('media_player', 'select_source', { entity_id: mediaId, source: sourceName })
        if (!commandFailed(res)) return true
      } catch (err) {
        console.warn('[SmartHome] app_select_source_failed', err)
      }
    }

    // 3. Input switching (TV, HDMI, AV and custom sources) is delegated to
    // the worker/provider, which owns the sequential attempts with source
    // confirmation. See handleSelectSource.

    // Mapeamento universal de comandos para Android TV
    const androidTvCommandMap: Record<string, string[]> = {
      UP: ['DPAD_UP', 'UP'],
      DOWN: ['DPAD_DOWN', 'DOWN'],
      LEFT: ['DPAD_LEFT', 'LEFT'],
      RIGHT: ['DPAD_RIGHT', 'RIGHT'],
      ENTER: ['DPAD_CENTER', 'ENTER', 'OK'],
      BACK: ['BACK'],
      HOME: ['HOME']
    }
    const candidates = androidTvCommandMap[cmdUpper] || [cmdUpper]

    // 4. Tentar remote.send_command na própria entidade ou em entidade remote correspondente (ex: remote.tv_thucos)
    const candidateRemote = effectiveAllDevices.find(d => d.domain === 'remote')

    const remoteTargetId = domain === 'remote'
      ? targetId
      : (candidateRemote?.id || (domain === 'media_player' ? targetId.replace('media_player.', 'remote.') : null))

    if (remoteTargetId) {
      for (const cmdCandidate of candidates) {
        try {
          const res = await executeService('remote', 'send_command', {
            entity_id: remoteTargetId,
            command: [cmdCandidate]
          })
          if (!commandFailed(res)) return true
        } catch (err) {
          console.warn('[SmartHome] remote_send_command_failed', err)
        }
      }
    }

    // 4. Se a TV for um media_player do Android TV / Chromecast (media_player.play_media com chave 'action' ou 'key')
    for (const cmdCandidate of candidates) {
      try {
        const res = await executeService('media_player', 'play_media', {
          entity_id: targetId,
          media_content_type: 'action',
          media_content_id: cmdCandidate
        })
        if (!commandFailed(res)) return true
      } catch (err) {
        console.warn('[SmartHome] media_play_media_action_failed', err)
      }

      try {
        const res = await executeService('media_player', 'play_media', {
          entity_id: targetId,
          media_content_type: 'key',
          media_content_id: cmdCandidate
        })
        if (!commandFailed(res)) return true
      } catch (err) {
        console.warn('[SmartHome] media_play_media_key_failed', err)
      }
    }

    // 5. Fallback final via remote.send_command no ID da própria entidade media_player (usado por algumas integrações do HA)
    for (const cmdCandidate of candidates) {
      try {
        const res = await executeService('remote', 'send_command', {
          entity_id: targetId,
          command: [cmdCandidate]
        })
        if (!commandFailed(res)) return true
      } catch (err) {
        console.warn('[SmartHome] remote_send_command_fallback_failed', err)
      }
    }
    return false
  }

  const handleSelectSource = async (source: string) => {
    if (!isOnline) {
      setControlError(t('errors.serverUnavailable'))
      return
    }
    setControlError(null)
    // Input switching is implemented once in the worker/provider (sequential
    // attempts + source confirmation). The UI only requests the source by
    // name, including custom entries from the TV's own source list.
    try {
      const res = await extFetch('/extensions/momai-smarthome/command', {
        toolName: 'control_tv_remote',
        args: { device_name: device.id, command: source }
      })
      if (commandFailed(res)) {
        setControlError(t('errors.commandFailed'))
        return
      }
      setShowInputSelector(false)
    } catch (err) {
      console.warn('[SmartHome] select_source_failed', err)
      setControlError(t('errors.commandFailed'))
    }
  }

  const handleVolumeChange = async (direction: 'down' | 'up') => {
    if (!isOnline) {
      setControlError(t('errors.serverUnavailable'))
      return
    }
    setControlError(null)
    const previousPercent = volumePercentRef.current
    const nextVolumePercent = Math.max(0, Math.min(100, previousPercent + (direction === 'up' ? 1 : -1)))
    volumePercentRef.current = nextVolumePercent
    setVolumePercent(nextVolumePercent)
    setActiveVolumeButton(direction)

    if (volumeFeedbackTimerRef.current) {
      clearTimeout(volumeFeedbackTimerRef.current)
    }
    volumeFeedbackTimerRef.current = setTimeout(() => setActiveVolumeButton(null), 1200)

    const volumeLevel = nextVolumePercent / 100
    const task = volumeQueueRef.current.then(async () => {
      let result: any
      try {
        // Try volume_set first for precise 1% control
        result = await executeService('media_player', 'volume_set', { entity_id: volumeDevice.id, volume_level: volumeLevel })
        // If volume_set failed, fall back to volume_up/volume_down (coarser but works)
        if (commandFailed(result)) {
          const service = direction === 'up' ? 'volume_up' : 'volume_down'
          result = await executeService('media_player', service, { entity_id: volumeDevice.id })
        }
      } catch (err) {
        console.warn('[SmartHome] volume_command_failed', err)
        result = { ok: false }
      }

      if (commandFailed(result)) {
        if (volumePercentRef.current === nextVolumePercent) {
          volumePercentRef.current = previousPercent
          setVolumePercent(previousPercent)
        }
        setControlError(t('errors.commandFailed'))
      }
    })
    volumeQueueRef.current = task.catch((err) => {
      console.warn('[SmartHome] volume_queue_failed', err)
    })
    await task
  }

  const handlePlayPause = async () => {
    if (!isOnline) {
      setControlError(t('errors.serverUnavailable'))
      return
    }
    const previous = isPlaying
    const next = !previous
    setIsPlaying(next)
    const ok = await handleSendRemoteCommand(next ? 'PLAY' : 'PAUSE')
    if (!ok) {
      setIsPlaying(previous)
      setControlError(t('errors.commandFailed'))
    }
  }

  const handleMuteToggle = async () => {
    if (!isOnline) {
      setControlError(t('errors.serverUnavailable'))
      return
    }
    setControlError(null)
    const previous = isMuted
    const next = !previous
    setIsMuted(next)
    try {
      const res = await executeService('media_player', 'volume_mute', {
        entity_id: volumeDevice.id,
        is_volume_muted: next
      })
      if (commandFailed(res)) {
        setIsMuted(previous)
        setControlError(t('errors.commandFailed'))
      }
    } catch (err) {
      console.warn('[SmartHome] volume_mute_failed', err)
      setIsMuted(previous)
      setControlError(t('errors.commandFailed'))
    }
  }

  const runRemoteCommand = async (command: string) => {
    const ok = await handleSendRemoteCommand(command)
    if (!ok) setControlError(t('errors.commandFailed'))
  }

  const currentDynamicIcon = getDynamicSvgIcon(device, 20)
  const staleStatus = !isOnline
    ? t('status.reconnecting')
    : sseStatus === 'reconnecting' || sseStatus === 'connecting'
      ? t('status.stale')
      : ''
  const banners = (
    <>
      {staleStatus && (
        <div className="sh-inline-status" role="status">
          {staleStatus}
        </div>
      )}
      {controlError && (
        <div className="sh-inline-error" role="alert">
          {controlError}
        </div>
      )}
    </>
  )

  if (device.domain === 'remote' || device.domain === 'media_player') {
    const rawSources = (device.attributes?.source_list as string[]) || (currentDevice.attributes?.source_list as string[])
    const defaultSources = ['TV', 'HDMI 1', 'HDMI 2', 'AV']
    const baseSources = (Array.isArray(rawSources) && rawSources.length > 0) ? rawSources : defaultSources
    // Filtrar YouTube e Netflix pois já existe o botão de atalho dedicado do YouTube na barra principal
    const inputSources = baseSources.filter(s => {
      const lower = s.toLowerCase().trim()
      return lower !== 'youtube' && lower !== 'netflix'
    })

    return (
      <div className="sh-modal-detail" style={isOverlay ? { WebkitAppRegion: 'drag' } as any : undefined}>
        <button
          type="button"
          className="sh-modal-close-btn"
          title={t('actions.close')}
          aria-label={t('actions.close')}
          onClick={(e) => {
            e.stopPropagation()
            if (onClose) onClose()
          }}
          style={{ WebkitAppRegion: 'no-drag', pointerEvents: 'auto', cursor: 'pointer' } as any}
        >
          ✕
        </button>
        {banners}
        <div className="sh-modal-remote-content">
          <div className="sh-remote-header">
            <span className="sh-remote-pill-tag">{t('remote.smartRemote')}</span>
            <h3 className="sh-remote-title">{device.name}</h3>
            <p className="sh-remote-state">{isOn ? `● ${t('device.on')}` : `○ ${t('device.off')}`} • {device.room || t('remote.defaultRoom')}</p>
          </div>

          <div className="sh-dpad-ring" style={isOverlay ? { WebkitAppRegion: 'no-drag' } as any : undefined}>
            <button type="button" disabled={!isOnline} className="sh-dpad-btn up" title={t('remote.navUp')} aria-label={t('remote.navUp')} onClick={() => void runRemoteCommand('UP')}>▲</button>
            <button type="button" disabled={!isOnline} className="sh-dpad-btn down" title={t('remote.navDown')} aria-label={t('remote.navDown')} onClick={() => void runRemoteCommand('DOWN')}>▼</button>
            <button type="button" disabled={!isOnline} className="sh-dpad-btn left" title={t('remote.navLeft')} aria-label={t('remote.navLeft')} onClick={() => void runRemoteCommand('LEFT')}>◀</button>
            <button type="button" disabled={!isOnline} className="sh-dpad-btn right" title={t('remote.navRight')} aria-label={t('remote.navRight')} onClick={() => void runRemoteCommand('RIGHT')}>▶</button>
            <button type="button" disabled={!isOnline} className="sh-dpad-center" title={t('remote.confirm')} aria-label={t('remote.confirm')} onClick={() => void runRemoteCommand('ENTER')}>OK</button>
          </div>

          <div className="sh-remote-actions-row" style={isOverlay ? { WebkitAppRegion: 'no-drag' } as any : undefined}>
            <button type="button" disabled={!isOnline} className="sh-remote-action-btn" title={t('remote.back')} aria-label={t('remote.back')} onClick={() => void runRemoteCommand('BACK')}>
              <SvgBack size={18} />
            </button>
            <button type="button" disabled={!isOnline} className="sh-remote-action-btn" title={t('remote.home')} aria-label={t('remote.home')} onClick={() => void runRemoteCommand('HOME')}>
              <SvgHome size={18} />
            </button>
            <button
              type="button"
              disabled={!isOnline}
              aria-expanded={showInputSelector}
              className={`sh-remote-action-btn ${showInputSelector ? 'active' : ''}`}
              title={t('remote.inputs')}
              aria-label={t('remote.inputs')}
              onClick={() => setShowInputSelector(!showInputSelector)}
            >
              <SvgTv size={18} />
            </button>
            <button type="button" disabled={!isOnline} className="sh-remote-action-btn youtube-pill" title={t('remote.youtube')} aria-label={t('remote.youtube')} onClick={() => void runRemoteCommand('YOUTUBE')}>
              <SvgYoutube />
            </button>
            <button
              type="button"
              disabled={!isOnline}
              aria-pressed={isOn}
              className={`sh-remote-action-btn power ${isOn ? 'active' : ''}`}
              title={isOn ? t('remote.powerOff') : t('remote.powerOn')}
              aria-label={isOn ? t('remote.powerOff') : t('remote.powerOn')}
              onClick={() => void handleToggle()}
            >
              <SvgPower size={18} />
            </button>
          </div>

          {showInputSelector && (
            <div className="sh-input-selector-popover" style={isOverlay ? { WebkitAppRegion: 'no-drag' } as any : undefined}>
              <div className="sh-input-grid">
                {inputSources.map((src) => (
                  <button
                    type="button"
                    disabled={!isOnline}
                    key={src}
                    className="sh-input-chip"
                    title={t('remote.switchToInput', { src })}
                    aria-label={t('remote.switchToInput', { src })}
                    onClick={() => void handleSelectSource(src)}
                  >
                    <SvgTv size={14} /> {src}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="sh-remote-media-row" style={isOverlay ? { WebkitAppRegion: 'no-drag' } as any : undefined}>
            <button type="button" disabled={!isOnline} className="sh-remote-icon-btn" title={t('remote.prev')} aria-label={t('remote.prev')} onClick={() => void runRemoteCommand('PREV')}>
              <SvgPrev size={18} />
            </button>
            <button
              type="button"
              disabled={!isOnline}
              aria-pressed={isPlaying}
              className="sh-remote-icon-btn main"
              title={isPlaying ? t('remote.pause') : t('remote.play')}
              aria-label={isPlaying ? t('remote.pause') : t('remote.play')}
              onClick={() => void handlePlayPause()}
            >
              {isPlaying ? <SvgPause size={18} /> : <SvgPlay size={18} />}
            </button>
            <button type="button" disabled={!isOnline} className="sh-remote-icon-btn" title={t('remote.next')} aria-label={t('remote.next')} onClick={() => void runRemoteCommand('NEXT')}>
              <SvgNext size={18} />
            </button>
          </div>

          <div className="sh-remote-vol-row" style={isOverlay ? { WebkitAppRegion: 'no-drag' } as any : undefined}>
            <button
              type="button"
              disabled={!isOnline}
              aria-pressed={isMuted}
              className="sh-remote-icon-btn"
              title={isMuted ? t('remote.unmute') : t('remote.mute')}
              aria-label={isMuted ? t('remote.unmute') : t('remote.mute')}
              onClick={() => void handleMuteToggle()}
            >
              {isMuted ? <SvgMuteStrikethrough size={18} /> : <SvgMute size={18} />}
            </button>
            <div className="sh-volume-control">
              <span
                className={`sh-volume-feedback ${activeVolumeButton === 'down' ? 'active' : ''}`}
                aria-live="polite"
              >
                {volumePercent}%
              </span>
              <button
                type="button"
                disabled={!isOnline}
                className="sh-remote-icon-btn"
                title={t('remote.volDown')}
                aria-label={t('remote.volDown')}
                onClick={() => void handleVolumeChange('down')}
              >
                <SvgVolDown size={18} />
              </button>
            </div>
            <div className="sh-volume-control">
              <span
                className={`sh-volume-feedback ${activeVolumeButton === 'up' ? 'active' : ''}`}
                aria-live="polite"
              >
                {volumePercent}%
              </span>
              <button
                type="button"
                disabled={!isOnline}
                className="sh-remote-icon-btn"
                title={t('remote.volUp')}
                aria-label={t('remote.volUp')}
                onClick={() => void handleVolumeChange('up')}
              >
                <SvgVolUp size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  if (device.domain === 'light') {
    const brightnessSliderKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!isOnline) return
      let next = brightness
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') next = Math.min(100, brightness + 5)
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') next = Math.max(0, brightness - 5)
      else if (e.key === 'Home') next = 0
      else if (e.key === 'End') next = 100
      else return
      e.preventDefault()
      e.stopPropagation()
      handleBrightnessChange(next)
      brightnessThrottle.flush()
    }
    const tempSliderKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (!isOnline) return
      let next = tempPct
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') next = Math.min(100, tempPct + 5)
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') next = Math.max(0, tempPct - 5)
      else if (e.key === 'Home') next = 0
      else if (e.key === 'End') next = 100
      else return
      e.preventDefault()
      e.stopPropagation()
      handleTempSliderChange(next)
      tempThrottle.flush()
    }

    return (
      <div className="sh-modal-detail" style={isOverlay ? { WebkitAppRegion: 'drag' } as any : undefined}>
        <button
          type="button"
          className="sh-modal-close-btn"
          title={t('actions.close')}
          aria-label={t('actions.close')}
          onClick={(e) => {
            e.stopPropagation()
            if (onClose) onClose()
          }}
          style={{ WebkitAppRegion: 'no-drag', pointerEvents: 'auto', cursor: 'pointer' } as any}
        >
          ✕
        </button>
        {banners}
        <div className="sh-detail-head">
          <span className="sh-detail-room">
            {device.room || t('device.noRoom')}
          </span>
          <h2 className="sh-detail-title">{device.name}</h2>
        </div>

        <div className="sh-light-readout">{isOn ? `${brightness}%` : t('state.off')}</div>
        <div className="sh-light-subreadout">{isOn ? t('light.on') : t('light.off')}</div>

        {activeTab === 'brightness' && (
          <div
            className={`sh-pill-slider-container${!isOnline ? ' is-disabled' : ''}`}
            style={isOverlay ? { WebkitAppRegion: 'no-drag' } as any : undefined}
            role="slider"
            tabIndex={isOnline ? 0 : -1}
            aria-label={t('control.brightness')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={brightness}
            aria-valuetext={`${brightness}%`}
            aria-disabled={!isOnline || undefined}
            onKeyDown={brightnessSliderKeyDown}
            onPointerDown={(e) => {
              if (!isOnline) return
              startSliderDrag(e, brightnessDraggingRef)
              handleBrightnessChange(pctFromPointer(e))
            }}
            onPointerMove={(e) => {
              if (!isOnline || !brightnessDraggingRef.current) return
              handleBrightnessChange(pctFromPointer(e))
            }}
            onPointerUp={(e) => {
              if (!isOnline) return
              handleBrightnessChange(pctFromPointer(e))
              endSliderDrag(e, brightnessDraggingRef, brightnessThrottle.flush)
            }}
            onPointerCancel={(e) => endSliderDrag(e, brightnessDraggingRef, brightnessThrottle.flush)}
          >
            <div
              className={`sh-pill-slider-fill ${isOn ? 'sh-pill-slider-fill--brightness-on' : 'sh-pill-slider-fill--brightness-off'}`}
              style={{ height: `${brightness}%` }}
            >
              <div className="sh-pill-handle" />
            </div>
          </div>
        )}

        {activeTab === 'color' && (
          <div style={isOverlay ? { WebkitAppRegion: 'no-drag' } as any : undefined}>
            <ColorWheelPicker
              selectedHex={selectedRgbHex}
              onChange={handleColorChange}
              onCommit={colorThrottle.flush}
              disabled={!isOnline}
              ariaLabel={t('control.color')}
            />
            <div className="sh-color-grid">
              {COLOR_PRESETS.map((preset) => (
                <button
                  type="button"
                  disabled={!isOnline}
                  key={preset.key}
                  className="sh-color-circle"
                  style={{ background: preset.color }}
                  onClick={() => handleColorChange(preset.rgb as [number, number, number], preset.color)}
                  title={t(preset.key)}
                  aria-label={t(preset.key)}
                  aria-pressed={selectedRgbHex.toLowerCase() === preset.color.toLowerCase()}
                />
              ))}
            </div>
          </div>
        )}

        {activeTab === 'temp' && (
          <div
            className={`sh-pill-slider-container${!isOnline ? ' is-disabled' : ''}`}
            style={isOverlay ? { WebkitAppRegion: 'no-drag' } as any : undefined}
            role="slider"
            tabIndex={isOnline ? 0 : -1}
            aria-label={t('control.temperature')}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={tempPct}
            aria-valuetext={`${tempPct}%`}
            aria-disabled={!isOnline || undefined}
            onKeyDown={tempSliderKeyDown}
            onPointerDown={(e) => {
              if (!isOnline) return
              startSliderDrag(e, tempDraggingRef)
              handleTempSliderChange(pctFromPointer(e))
            }}
            onPointerMove={(e) => {
              if (!isOnline || !tempDraggingRef.current) return
              handleTempSliderChange(pctFromPointer(e))
            }}
            onPointerUp={(e) => {
              if (!isOnline) return
              handleTempSliderChange(pctFromPointer(e))
              endSliderDrag(e, tempDraggingRef, tempThrottle.flush)
            }}
            onPointerCancel={(e) => endSliderDrag(e, tempDraggingRef, tempThrottle.flush)}
          >
            <div
              className="sh-pill-slider-fill sh-pill-slider-fill--temp"
              style={{ height: `${tempPct}%` }}
            >
              <div className="sh-pill-handle" />
            </div>
          </div>
        )}

        <div className="sh-light-ctrl-bar" style={isOverlay ? { WebkitAppRegion: 'no-drag', pointerEvents: 'auto' } as any : undefined}>
          <button
            type="button"
            className={`sh-light-ctrl-btn ${activeTab === 'brightness' ? 'active' : ''}`}
            onClick={() => setActiveTab('brightness')}
            aria-label={t('control.brightness')}
            aria-pressed={activeTab === 'brightness'}
            style={{ WebkitAppRegion: 'no-drag', pointerEvents: 'auto' } as any}
          >
            <SvgSun size={20} />
          </button>
          <button
            type="button"
            className={`sh-light-ctrl-btn ${activeTab === 'color' ? 'active' : ''}`}
            onClick={() => setActiveTab('color')}
            aria-label={t('control.color')}
            aria-pressed={activeTab === 'color'}
            style={{ WebkitAppRegion: 'no-drag', pointerEvents: 'auto' } as any}
          >
            <SvgColorWheel size={22} />
          </button>
          <button
            type="button"
            className={`sh-light-ctrl-btn ${activeTab === 'temp' ? 'active' : ''}`}
            onClick={() => setActiveTab('temp')}
            aria-label={t('control.temperature')}
            aria-pressed={activeTab === 'temp'}
            style={{ WebkitAppRegion: 'no-drag', pointerEvents: 'auto' } as any}
          >
            <SvgTemp size={22} />
          </button>
          <button
            type="button"
            disabled={!isOnline}
            className={`sh-light-ctrl-btn sh-light-ctrl-btn--power ${isOn ? 'active' : ''}`}
            onClick={() => void handleToggle()}
            aria-label={isOn ? t('device.turnOff') : t('device.turnOn')}
            aria-pressed={isOn}
            style={{ WebkitAppRegion: 'no-drag', pointerEvents: 'auto' } as any}
          >
            <SvgPower size={20} />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="sh-modal-detail" style={isOverlay ? { WebkitAppRegion: 'drag' } as any : undefined}>
      <button
        type="button"
        className="sh-modal-close-btn"
        title={t('actions.close')}
        aria-label={t('actions.close')}
        onClick={(e) => {
          e.stopPropagation()
          if (onClose) onClose()
        }}
        style={{ WebkitAppRegion: 'no-drag', pointerEvents: 'auto', cursor: 'pointer' } as any}
      >
        ✕
      </button>
      {banners}

      <div className="sh-detail-head">
        <div className="sh-icon sh-detail-icon">
          {currentDynamicIcon}
        </div>
        <h2 className="sh-detail-title">{device.name}</h2>
        <p className="sh-detail-sub">
          {device.room ? `${device.room} • ` : ''}{getDomainLabel(device.domain, t)}
        </p>
      </div>

      <div className="sh-detail-status-card">
        <div className="sh-detail-status-row">
          <span className="sh-detail-status-label">{t('device.status')}</span>
          <span className={`sh-detail-status-value ${isOn ? 'is-on' : 'is-off'}`}>
            {isOn ? t('device.statusOn') : t('device.statusOff')}
          </span>
        </div>
        {device.state?.temperature != null && (
          <div className="sh-detail-status-row">
            <span className="sh-detail-status-label">{t('control.temperature')}</span>
            <span className="sh-detail-status-value is-accent">{device.state.temperature}°C</span>
          </div>
        )}
        {device.state?.humidity != null && (
          <div className="sh-detail-status-row">
            <span className="sh-detail-status-label">{t('device.humidity')}</span>
            <span className="sh-detail-status-value is-accent">{device.state.humidity}%</span>
          </div>
        )}
        {device.state?.value && (
          <div className="sh-detail-status-row">
            <span className="sh-detail-status-label">{t('device.value')}</span>
            <span className="sh-detail-status-value">{device.state.value} {device.state.unit || ''}</span>
          </div>
        )}
      </div>

      {CONTROLLABLE_DOMAINS.includes(device.domain) && (
        <button
          type="button"
          className="sh-btn-primary sh-detail-power-btn"
          disabled={!isOnline}
          aria-pressed={isOn}
          onClick={() => void handleToggle()}
        >
          <SvgPower size={18} />
          {isOn ? t('device.turnOff') : t('device.turnOn')}
        </button>
      )}
    </div>
  )
}
