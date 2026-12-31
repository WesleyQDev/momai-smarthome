import React, { useState, useEffect, useRef } from 'react'
import { useExtensionVisibility } from 'momai:sdk'
import iconPng from '../icon.png'
import ContextMenu from './components/ContextMenu'
import { DeviceControlCardContent } from './components/DeviceControlContent'
import { ConnectionForm } from './components/ConnectionForm'
import { useExtensionEvents } from './components/useExtensionEvents'
import { SmartHomeStyles } from './styles'
import { SmartHomeI18nProvider, useSmartHomeI18n } from './i18n'
import { extFetch } from './shared/hostApi'
import {
  CONTROLLABLE_DOMAINS,
  DOMAIN_KEYS,
  type Device
} from './shared/device'
import {
  SvgHome,
  SvgLight,
  SvgLock,
  SvgUnlock,
  SvgClimate,
  SvgSensor,
  SvgTv,
  SvgSun,
  SvgMoon,
  SvgDrop,
  SvgGauge,
  SvgWind,
  SvgClock,
  SvgZap,
  SvgSunrise,
  SvgSunset,
  SvgRefresh,
  SvgLogout,
  SvgPlay,
  getDynamicSvgIcon,
  getWeatherSvgIcon
} from './components/SvgIcons'

interface Connection {
  id: string
  provider_type: string
  name: string
  user_email: string
  updated_at: string
}

interface BackendApi {
  connectToHomeAssistant(url: string, token: string, name?: string): Promise<any>
  getDevices(connectionId?: string): Promise<Device[]>
  syncDevices(connectionId?: string): Promise<Device[]>
  turnOnDevice(deviceId: string, providerType?: string, params?: Record<string, unknown>): Promise<any>
  turnOffDevice(deviceId: string, providerType?: string, params?: Record<string, unknown>): Promise<any>
  setClimate(deviceId: string, temperature?: number, hvacMode?: string, providerType?: string): Promise<any>
  callService(domain: string, service: string, data?: any, providerType?: string): Promise<any>
  listConnections(): Promise<Connection[]>
  disconnectAll(): Promise<any>
  removeConnection(connectionId: string): Promise<any>
  getStatus(): Promise<any>
  getLastConnection(): Promise<any>
}

const EXT_ID = 'momai-smarthome'

async function sendCommand(toolName: string, args: any = {}): Promise<any> {
  const res = await extFetch(`/extensions/${EXT_ID}/command`, { toolName, args })
  return res
}

const api: BackendApi = {
  connectToHomeAssistant: (url, token, name) => sendCommand('connect_to_home_assistant', { url, token, name }),
  getDevices: (connectionId?) => sendCommand('get_devices', { connectionId }).then((r: any) => (Array.isArray(r) ? r : r?.devices || [])),
  syncDevices: (connectionId?) => sendCommand('sync_devices', { connectionId }).then((r: any) => (Array.isArray(r) ? r : r?.devices || [])),
  turnOnDevice: (deviceId, providerType?, params?) => sendCommand('turn_on_device', { deviceId, providerType, params }),
  turnOffDevice: (deviceId, providerType?, params?) => sendCommand('turn_off_device', { deviceId, providerType, params }),
  setClimate: (deviceId, temperature, hvacMode, providerType?) => sendCommand('set_climate', { deviceId, temperature, hvacMode, providerType }),
  callService: (domain, service, data, providerType) => sendCommand('call_service', { domain, service, data, providerType: providerType || 'homeassistant' }),
  listConnections: () => sendCommand('list_connections').then((r: any) => (Array.isArray(r) ? r : r?.connections || [])),
  disconnectAll: () => sendCommand('disconnect_all'),
  removeConnection: (connectionId) => sendCommand('remove_connection', { connectionId }),
  getStatus: () => sendCommand('get_status'),
  getLastConnection: () => sendCommand('get_last_connection')
}

function deduplicateDevicesByName(rawDevices: Device[]): Device[] {
  // Domínios que controlam o mesmo dispositivo físico podem ser agrupados.
  // Nunca misturar light/switch com media_player/remote — são aparelhos
  // diferentes que podem compartilhar parte do nome (ex: "Quarto").
  const DOMAIN_GROUP: Record<string, string> = {
    light: 'lighting',
    switch: 'lighting',
    media_player: 'media',
    remote: 'media',
  }

  const map = new Map<string, Device[]>()

  for (const d of rawDevices) {
    // Chave inclui nome + grupo de domínio: mesma luz e mesmo media_player
    // chamados "Quarto" ficam em chaves diferentes.
    const group = DOMAIN_GROUP[d.domain] || d.domain
    const key = `${d.name.toLowerCase().trim()}::${group}`
    if (!map.has(key)) map.set(key, [])
    map.get(key)!.push(d)
  }

  const result: Device[] = []

  for (const group of map.values()) {
    if (group.length === 1) {
      result.push(group[0])
    } else {
      const primary = group.find((d) => d.online && d.state.rawState !== 'unavailable') || group[0]
      const mergedDevice: Device = {
        ...primary,
        attributes: {
          ...primary.attributes,
          relatedEntities: group
        }
      }
      result.push(mergedDevice)
    }
  }

  return result
}

function formatEntityValue(value?: string | number | null, unit?: string, deviceClass?: string): { primary: string; secondary?: string } {
  if (value == null || value === '') return { primary: '--' }

  const str = String(value).trim()

  const isIsoDate = deviceClass === 'timestamp' || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(str)
  if (isIsoDate) {
    try {
      const d = new Date(str)
      if (!isNaN(d.getTime())) {
        const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        const dateStr = d.toLocaleDateString([], { day: '2-digit', month: '2-digit' })
        return { primary: timeStr, secondary: dateStr }
      }
    } catch (err) {
      console.warn('[SmartHome] entity_value_parse_failed', err)
    }
  }

  if (str === 'on' || str === 'home' || str === 'open') return { primary: 'device.active' }
  if (str === 'off' || str === 'away' || str === 'closed') return { primary: 'device.inactive' }
  if (str === 'unavailable' || str === 'unknown') return { primary: 'device.unavailable' }

  if (unit) {
    return { primary: `${str} ${unit}` }
  }

  return { primary: str }
}

function isRoutineOrConfigDevice(device: Device): boolean {
  if (device.domain === 'automation' || device.domain === 'scene') return true
  const category = typeof device.attributes?.entityCategory === 'string'
    ? device.attributes.entityCategory.toLowerCase()
    : ''
  if (category === 'config' || category === 'diagnostic') return true
  if (device.attributes?.hiddenBy) return true
  return false
}

function DeviceControlModal({
  device,
  allDevices,
  onClose,
  onToggle,
  isOnline
}: {
  device: Device
  allDevices: Device[]
  onClose: () => void
  onToggle: (d: Device) => void
  isOnline: boolean
}) {
  const modalRef = useRef<HTMLDivElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null
    const node = modalRef.current
    const focusable = node?.querySelector<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
    focusable?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onCloseRef.current()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus()
      }
    }
  }, [])

  return (
    <div
      className="sh-modal-overlay"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        ref={modalRef}
        className="sh-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={device.name}
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
        style={{ width: '100%', maxWidth: '340px', display: 'flex', justifyContent: 'center', pointerEvents: 'auto' }}
      >
        <DeviceControlCardContent
          device={device}
          allDevices={allDevices}
          onClose={onClose}
          onToggle={onToggle}
          isOnline={isOnline}
          callServiceApi={async (domain, service, serviceData, providerType) => {
            const winApi = (window as any).api || (window as any).momaiAPI
            if (typeof winApi?.callService === 'function') {
              return winApi.callService(domain, service, serviceData, providerType || 'homeassistant')
            }
            const res = await api.callService(domain, service, serviceData, providerType)
            return res
          }}
          isOverlay={false}
        />
      </div>
    </div>
  )
}

function LiveClockWidget({ activeDevicesCount, totalDevicesCount }: { activeDevicesCount: number; totalDevicesCount: number }) {
  const { t, locale } = useSmartHomeI18n()
  const [now, setNow] = useState<Date>(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const timeStr = now.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
  const formattedDate = now.toLocaleDateString(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  })
  const dateStr = formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1)

  return (
    <div className="sh-clock-card sh-metric-card">
      <div className="sh-widget-head">
        <div className="sh-widget-title">
          <span className="sh-widget-icon sh-widget-icon--clock">
            <SvgClock size={16} />
          </span>
          <div className="sh-widget-heading">
            <h3>{t('clock.title')}</h3>
          </div>
        </div>
      </div>

      <div className="sh-clock-main">
        <div className="sh-clock-time">{timeStr || '--:--'}</div>
        <p className="sh-clock-date">{dateStr}</p>
      </div>

      <div className={`sh-clock-foot ${activeDevicesCount > 0 ? 'is-on' : ''}`}>
        <span className="sh-status-dot" />
        <span>{t('clock.devicesOn', { active: activeDevicesCount, total: totalDevicesCount })}</span>
      </div>
    </div>
  )
}

const SUN_ARC = { cx: 120, cy: 68, rx: 106, ry: 54, startX: 14, endX: 226 }

function getSunProgress(device: Device, isAboveHorizon: boolean): number {
  const rising = device.attributes.next_rising ? new Date(device.attributes.next_rising) : null
  const setting = device.attributes.next_setting ? new Date(device.attributes.next_setting) : null

  if (isAboveHorizon && rising && setting && !Number.isNaN(rising.getTime()) && !Number.isNaN(setting.getTime())) {
    const now = Date.now()
    const DAY_MS = 24 * 60 * 60 * 1000
    // In Home Assistant, while the sun is above the horizon, `next_setting` is
    // today's sunset and `next_rising` is tomorrow's sunrise (so shift back 24h).
    let todayRising = rising.getTime()
    if (todayRising > setting.getTime()) {
      todayRising -= DAY_MS
    }
    const span = setting.getTime() - todayRising
    if (span > 0 && now >= todayRising - DAY_MS * 0.1 && now <= setting.getTime() + DAY_MS * 0.1) {
      return Math.min(1, Math.max(0, (now - todayRising) / span))
    }
  }

  const azimuth = device.state.azimuth
  if (typeof azimuth === 'number' && Number.isFinite(azimuth)) {
    const norm = ((azimuth % 360) + 360) % 360
    if (norm >= 90 && norm <= 270) {
      // Northern hemisphere daytime path: east (90) -> south (180) -> west (270).
      return Math.min(1, Math.max(0, (norm - 90) / 180))
    }
    // Southern hemisphere daytime path: east (90) -> north (0/360) -> west (270).
    const shifted = norm < 90 ? 90 - norm : 90 + (360 - norm)
    return Math.min(1, Math.max(0, shifted / 180))
  }

  return 0.5
}

function getSunArcPoint(progress: number): { x: number; y: number } {
  const theta = Math.PI * (1 - progress)
  return {
    x: SUN_ARC.cx + SUN_ARC.rx * Math.cos(theta),
    y: SUN_ARC.cy - SUN_ARC.ry * Math.sin(theta)
  }
}

function SunWidget({ device }: { device: Device }) {
  const { t, locale } = useSmartHomeI18n()
  const isAbove = device.state.rawState === 'above_horizon'
  const elevation =
    typeof device.state.elevation === 'number' && Number.isFinite(device.state.elevation)
      ? Math.round(device.state.elevation)
      : null
  const progress = getSunProgress(device, isAbove)
  const sunPoint = getSunArcPoint(progress)

  const formatTime = (iso?: string) => {
    if (!iso) return '--:--'
    const date = new Date(iso)
    if (Number.isNaN(date.getTime())) return '--:--'
    return date.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
  }

  const nextRising = formatTime(device.attributes.next_rising)
  const nextSetting = formatTime(device.attributes.next_setting)
  const arcPath = `M ${SUN_ARC.startX} ${SUN_ARC.cy} A ${SUN_ARC.rx} ${SUN_ARC.ry} 0 0 1 ${SUN_ARC.endX} ${SUN_ARC.cy}`
  const elapsedAreaPath = isAbove
    ? `M ${SUN_ARC.startX} ${SUN_ARC.cy} A ${SUN_ARC.rx} ${SUN_ARC.ry} 0 0 1 ${sunPoint.x.toFixed(1)} ${sunPoint.y.toFixed(1)} L ${sunPoint.x.toFixed(1)} ${SUN_ARC.cy} Z`
    : ''

  return (
    <div className="sh-sun-widget sh-metric-card">
      <div className="sh-widget-head">
        <div className="sh-widget-title">
          <span className="sh-widget-icon sh-widget-icon--sun">
            {isAbove ? <SvgSun size={16} /> : <SvgMoon size={16} />}
          </span>
          <div className="sh-widget-heading">
            <h3>{t('domains.sun')}</h3>
            <p>{isAbove ? t('sun.above') : t('sun.below')}</p>
          </div>
        </div>
        {elevation != null && <span className="sh-widget-badge">{elevation}°</span>}
      </div>

      <div className="sh-sun-body">
        <svg
          className="sh-sun-arc-svg"
          viewBox="0 0 240 82"
          role="img"
          aria-label={`${t('domains.sun')}: ${isAbove ? t('sun.above') : t('sun.below')}`}
        >
          <defs>
            <linearGradient id="sh-sun-progress-gradient" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgb(var(--warning, 251 191 36) / 0.55)" />
              <stop offset="100%" stopColor="rgb(var(--warning, 251 191 36))" />
            </linearGradient>
            <linearGradient id="sh-sun-area-gradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="rgb(var(--warning, 251 191 36) / 0.8)" />
              <stop offset="100%" stopColor="rgb(var(--warning, 251 191 36) / 0)" />
            </linearGradient>
            <mask id="sh-moon-cut-mask">
              <rect x="0" y="0" width="240" height="82" fill="white" />
              <circle cx="123.5" cy="70.5" r="5.5" fill="black" />
            </mask>
          </defs>
          {isAbove && (
            <path
              className="sh-sun-area"
              d={elapsedAreaPath}
              fill="url(#sh-sun-area-gradient)"
            />
          )}
          <path className="sh-sun-track" d={arcPath} />
          {isAbove && (
            <path
              className="sh-sun-progress"
              d={arcPath}
              pathLength={100}
              strokeDasharray="100"
              strokeDashoffset={100 - progress * 100}
              stroke="url(#sh-sun-progress-gradient)"
            />
          )}
          <line
            className="sh-sun-horizon"
            x1={SUN_ARC.startX - 8}
            y1={SUN_ARC.cy}
            x2={SUN_ARC.endX + 8}
            y2={SUN_ARC.cy}
          />
          {isAbove ? (
            <>
              <circle className="sh-sun-halo-outer" cx={sunPoint.x} cy={sunPoint.y} r="15" />
              <circle className="sh-sun-halo" cx={sunPoint.x} cy={sunPoint.y} r="9.5" />
              <circle className="sh-sun-dot" cx={sunPoint.x} cy={sunPoint.y} r="5" />
            </>
          ) : (
            <circle
              className="sh-sun-moon"
              cx="120"
              cy="73"
              r="5.5"
              mask="url(#sh-moon-cut-mask)"
            />
          )}
        </svg>
      </div>

      <div className="sh-sun-times">
        <div className="sh-sun-time">
          <span className="sh-sun-time-label">
            <span className="sh-sun-time-icon"><SvgSunrise size={12} /></span>
            {t('sun.rise')}
          </span>
          <span className="sh-sun-time-val">{nextRising}</span>
        </div>
        <div className="sh-sun-time">
          <span className="sh-sun-time-label">
            <span className="sh-sun-time-icon"><SvgSunset size={12} /></span>
            {t('sun.set')}
          </span>
          <span className="sh-sun-time-val">{nextSetting}</span>
        </div>
      </div>
    </div>
  )
}

function WeatherWidget({ device }: { device: Device }) {
  const { t } = useSmartHomeI18n()
  const state = (device.state.rawState || '').toLowerCase()
  const stateKey = `weather.state.${state}`
  const translatedState = t(stateKey)
  const stateLabel =
    !state || state === 'unknown' || state === 'unavailable'
      ? t('weather.unknown')
      : translatedState !== stateKey
        ? translatedState
        : state.replace(/-/g, ' ')
  const temp = device.state.temperature
  const tempUnit = device.state.temperatureUnit || '°C'

  const details = [
    {
      key: 'humidity',
      icon: <SvgDrop size={11} />,
      label: t('weather.humidity'),
      value: device.state.humidity != null ? `${device.state.humidity}` : '—',
      unit: device.state.humidity != null ? '%' : ''
    },
    {
      key: 'pressure',
      icon: <SvgGauge size={11} />,
      label: t('weather.pressure'),
      value: device.state.pressure != null ? `${device.state.pressure}` : '—',
      unit: device.state.pressure != null ? ` ${device.state.pressureUnit || 'hPa'}` : ''
    },
    {
      key: 'wind',
      icon: <SvgWind size={11} />,
      label: t('weather.wind'),
      value: device.state.windSpeed != null ? `${device.state.windSpeed}` : '—',
      unit: device.state.windSpeed != null ? ` ${device.state.windSpeedUnit || 'km/h'}` : ''
    }
  ]

  return (
    <div className="sh-weather-widget sh-metric-card">
      <div className="sh-widget-head">
        <div className="sh-widget-title">
          <span className="sh-widget-icon sh-widget-icon--weather">
            {getWeatherSvgIcon(state, 18)}
          </span>
          <div className="sh-widget-heading">
            <h3 title={device.name}>{device.name}</h3>
            <p>{stateLabel}</p>
          </div>
        </div>
      </div>

      {temp != null && (
        <div className="sh-weather-temp">
          {temp}
          <span>{tempUnit}</span>
        </div>
      )}

      <div className="sh-weather-details">
        {details.map((detail) => (
          <div className="sh-weather-detail" key={detail.key}>
            <strong>
              {detail.value}
              {detail.unit && <span className="sh-weather-detail-unit">{detail.unit}</span>}
            </strong>
            <span className="sh-weather-detail-label">
              <span className="sh-weather-detail-icon">{detail.icon}</span>
              <span>{detail.label}</span>
            </span>
          </div>
        ))}
      </div>
    </div>
  )
}

const CACHE_DEVICES_KEY = 'momaismarthome:devices'
const CACHE_CONNS_KEY = 'momaismarthome:connections'
const CACHE_CONNECTED_KEY = 'momaismarthome:is_connected'
const CACHE_HAS_SAVED_KEY = 'momaismarthome:has_saved_conn'
const HIDDEN_DEVICES_KEY = 'momaismarthome:hidden_devices'

export function SmartHomePageInner(props?: { isActive?: boolean } & Record<string, unknown>) {
  const isPageActive = useExtensionVisibility(props?.isActive, 'momai-smarthome')
  const { t } = useSmartHomeI18n()
  const [connections, setConnections] = useState<Connection[]>(() => {
    try {
      const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(CACHE_CONNS_KEY) : null
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })
  const [devices, setDevices] = useState<Device[]>(() => {
    try {
      const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(CACHE_DEVICES_KEY) : null
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })
  const [isConnected, setIsConnected] = useState<boolean>(() => {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(CACHE_CONNECTED_KEY) === 'true'
    } catch {
      return false
    }
  })
  const [hasSavedConnection, setHasSavedConnection] = useState<boolean>(() => {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(CACHE_HAS_SAVED_KEY) === 'true'
    } catch {
      return false
    }
  })
  const [loading, setLoading] = useState<boolean>(() => {
    try {
      const savedDevs = typeof localStorage !== 'undefined' ? localStorage.getItem(CACHE_DEVICES_KEY) : null
      return !savedDevs
    } catch {
      return true
    }
  })

  // Single filter state: 'controllable' | 'sensors' | 'hidden' | room name
  const [activeFilter, setActiveFilter] = useState<string>('controllable')
  const [hiddenIds, setHiddenIds] = useState<Set<string>>(() => {
    try {
      const saved = typeof localStorage !== 'undefined' ? localStorage.getItem(HIDDEN_DEVICES_KEY) : null
      const parsed = saved ? JSON.parse(saved) : []
      return new Set(Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [])
    } catch {
      return new Set()
    }
  })

  const toggleHiddenDevice = (deviceId: string) => {
    setHiddenIds((prev) => {
      const next = new Set(prev)
      if (next.has(deviceId)) next.delete(deviceId)
      else next.add(deviceId)
      try {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(HIDDEN_DEVICES_KEY, JSON.stringify([...next]))
        }
      } catch (err) {
        console.warn('[SmartHome] persist_hidden_devices_failed', err)
      }
      if (activeFilter === 'hidden' && next.size === 0) {
        setActiveFilter('controllable')
      }
      return next
    })
  }

  const [showConnectModal, setShowConnectModal] = useState(false)
  const [selectedDevice, setSelectedDevice] = useState<Device | null>(null)
  const [deviceMenu, setDeviceMenu] = useState<{ x: number; y: number; device: Device } | null>(null)
  const [haUrl, setHaUrl] = useState('http://homeassistant.local:8123')
  const [haToken, setHaToken] = useState('')
  const [showToken, setShowToken] = useState(false)
  const [connectError, setConnectError] = useState<string | null>(null)
  const [connecting, setConnecting] = useState(false)
  const [isSyncing, setIsSyncing] = useState(false)
  const [deviceErrors, setDeviceErrors] = useState<Record<string, string>>({})
  const [pendingClimateIds, setPendingClimateIds] = useState<Set<string>>(new Set())
  const [pendingDeviceIds, setPendingDeviceIds] = useState<Set<string>>(new Set())
  const pendingDeviceIdsRef = useRef<Set<string>>(new Set())
  const recentInteractionsRef = useRef<Map<string, { intendedOn: boolean; until: number }>>(new Map())
  const latestUiIntendedOnRef = useRef<Map<string, boolean>>(new Map())
  const desiredToggleStateRef = useRef<Map<string, boolean>>(new Map())
  const lastSentToggleStateRef = useRef<Map<string, boolean>>(new Map())
  const inFlightToggleRunnerRef = useRef<Map<string, Promise<void>>>(new Map())
  const contentRef = useRef<HTMLDivElement | null>(null)
  const devicesRef = useRef<Device[]>(devices)
  devicesRef.current = devices
  const hasSavedConnectionRef = useRef<boolean>(hasSavedConnection)
  hasSavedConnectionRef.current = hasSavedConnection
  const mountedRef = useRef(true)
  const loadStatusSeqRef = useRef(0)
  const statusSeqRef = useRef(0)
  const devicesRequestSeqRef = useRef(0)
  const resyncSeqRef = useRef(0)
  const connectModalRef = useRef<HTMLDivElement>(null)
  const connectCloseRef = useRef<() => void>(() => {})
  const latestTempTargetsRef = useRef<Map<string, number>>(new Map())
  const pendingClimateIdsRef = useRef<Set<string>>(new Set())

  const applyInteractionGuards = (devs: Device[]): Device[] => {
    const now = Date.now()
    for (const [id, guard] of recentInteractionsRef.current.entries()) {
      if (now >= guard.until) {
        recentInteractionsRef.current.delete(id)
      }
    }
    if (recentInteractionsRef.current.size === 0) return devs
    return devs.map((d) => {
      const guard = recentInteractionsRef.current.get(d.id)
      if (!guard || now >= guard.until) return d
      return {
        ...d,
        state: {
          ...d.state,
          on: guard.intendedOn,
          rawState: guard.intendedOn ? 'on' : 'off'
        }
      }
    })
  }

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      loadStatusSeqRef.current += 1
      statusSeqRef.current += 1
      devicesRequestSeqRef.current += 1
      resyncSeqRef.current += 1
      for (const timer of brightnessCommitTimerRef.current.values()) {
        clearTimeout(timer)
      }
      brightnessCommitTimerRef.current.clear()
    }
  }, [])

  useEffect(() => {
    void loadStatus()
  }, [])

  // Timeout de UI: se a primeira checagem falhou/travou (worker/node-core sem
  // resposta), sai do "Carregando" após ~8s para a UI mostrar o card de
  // desconectado (quando há conexão salva) ou o formulário de conexão.
  useEffect(() => {
    if (!loading) return
    const timer = setTimeout(() => setLoading(false), 8000)
    return () => clearTimeout(timer)
  }, [loading])

  // While offline the device grid is stale: close open popups and block
  // pointer/keyboard interaction so nobody acts on a dead interface.
  useEffect(() => {
    if (isConnected) return
    setSelectedDevice(null)
    setDeviceMenu(null)
  }, [isConnected])

  useEffect(() => {
    const el = contentRef.current
    if (!el) return
    const target = el as HTMLDivElement & { inert?: boolean }
    target.inert = !isConnected
  }, [isConnected, hasSavedConnection])

  // Single shared SSE stream (filtered by extension id), active only while the
  // page is visible and there is a saved connection.
  const sseStatus = useExtensionEvents({
    extensionId: EXT_ID,
    enabled: hasSavedConnection && isPageActive,
    onEvent: (payload) => {
      if (payload?.eventType === 'connection_changed') {
        const connected = Boolean(payload.data?.connected)
        setIsConnected(connected)
        if (!connected) {
          if (payload.data?.error) setConnectError(payload.data.error)
        } else {
          setConnectError(null)
          const requestId = ++devicesRequestSeqRef.current
          api.getDevices()
            .then((devs) => {
              if (!mountedRef.current || requestId !== devicesRequestSeqRef.current) return
              if (Array.isArray(devs)) {
                setDevices(applyInteractionGuards(deduplicateDevicesByName(devs)))
              }
            })
            .catch((err) => console.warn('[SmartHome] sse_device_refresh_failed', err))
        }
      } else if (payload?.eventType === 'state_changed') {
        const updatedDevice: Device = payload.data?.device
        if (updatedDevice && updatedDevice.id) {
          // While the user interaction guard is active, drop contradicting SSE
          // events and keep the guard armed until guard.until expires (do NOT
          // delete on optimistic confirmation, which arrives in ~5ms).
          const guard = recentInteractionsRef.current.get(updatedDevice.id)
          if (guard) {
            if (Date.now() < guard.until) {
              if (updatedDevice.state?.on !== undefined && updatedDevice.state.on !== guard.intendedOn) {
                return
              }
            } else {
              recentInteractionsRef.current.delete(updatedDevice.id)
            }
          }

          setDevices((prevDevices) => {
            const index = prevDevices.findIndex((d) => d.id === updatedDevice.id)
            if (index >= 0) {
              const updated = [...prevDevices]
              updated[index] = {
                ...updated[index],
                ...updatedDevice,
                state: {
                  ...updated[index].state,
                  ...updatedDevice.state,
                  brightness: updatedDevice.state?.brightness ?? updated[index].state?.brightness ?? null
                },
                attributes: { ...updated[index].attributes, ...updatedDevice.attributes }
              }
              return updated
            } else {
              return deduplicateDevicesByName([...prevDevices, updatedDevice])
            }
          })

          setSelectedDevice((prevSelected) => {
            if (prevSelected && prevSelected.id === updatedDevice.id) {
              return {
                ...prevSelected,
                ...updatedDevice,
                state: {
                  ...prevSelected.state,
                  ...updatedDevice.state,
                  brightness: updatedDevice.state?.brightness ?? prevSelected.state?.brightness ?? null
                },
                attributes: { ...prevSelected.attributes, ...updatedDevice.attributes }
              }
            }
            return prevSelected
          })
        }
      }
    }
  })

  // Auto-sync: 60s quando conectado, 30s quando offline (só para detectar a
  // volta do servidor). O SSE já cobre as atualizações em tempo real; o poll
  // completo existe apenas para reconciliar a lista de dispositivos.
  // Pausa quando a aba estiver em segundo plano para poupar rede e CPU.
  useEffect(() => {
    if (!hasSavedConnection || !isPageActive) return

    let timer: ReturnType<typeof setTimeout> | null = null
    let cancelled = false

    const tick = async () => {
      if (cancelled) return
      try {
        const statusRequestId = ++statusSeqRef.current
        const status = await api.getStatus()
        if (cancelled || !mountedRef.current) return
        if (statusRequestId !== statusSeqRef.current) {
          timer = setTimeout(tick, 30000)
          return
        }
        const haProvider = status?.providerStatus?.providers?.homeassistant
        const connected = Boolean(status?.connected && (haProvider?.connected !== false))

        setIsConnected(connected)
        if (!connected) {
          // Keep the cached devices on screen; the reconnecting layer marks
          // them as stale instead of replacing the whole page.
          if (status?.lastError || haProvider?.error) {
            setConnectError(status?.lastError || haProvider?.error || null)
          }
          timer = setTimeout(tick, 30000)
          return
        }
        setConnectError(null)
        const devicesRequestId = ++devicesRequestSeqRef.current
        const devs = await api.getDevices()
        if (cancelled || !mountedRef.current) return
        if (devicesRequestId !== devicesRequestSeqRef.current) {
          timer = setTimeout(tick, 60000)
          return
        }
        if (Array.isArray(devs)) {
          const deduplicated = applyInteractionGuards(deduplicateDevicesByName(devs))
          setDevices(deduplicated)
        }
        timer = setTimeout(tick, 60000)
      } catch (err) {
        if (cancelled || !mountedRef.current) return
        console.warn('[SmartHome] periodic_sync_failed', err)
        timer = setTimeout(tick, 30000)
      }
    }

    void tick()
    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [hasSavedConnection, isPageActive])

  const deviceErrorMessage = (deviceId: string): string => deviceErrors[deviceId] || ''

  const setDeviceError = (deviceId: string, message: string | null) => {
    setDeviceErrors((prev) => {
      if (!message) {
        if (!(deviceId in prev)) return prev
        const next = { ...prev }
        delete next[deviceId]
        return next
      }
      return { ...prev, [deviceId]: message }
    })
  }

  const handleResync = async () => {
    if (isSyncing) return
    setIsSyncing(true)
    const requestId = ++resyncSeqRef.current
    const statusRequestId = ++statusSeqRef.current
    try {
      const status = await api.getStatus()
      if (!mountedRef.current || requestId !== resyncSeqRef.current || statusRequestId !== statusSeqRef.current) return
      const haProvider = status?.providerStatus?.providers?.homeassistant
      const connected = Boolean(status?.connected && (haProvider?.connected !== false))
      setIsConnected(connected)
      if (connected) {
        setConnectError(null)
        const devicesRequestId = ++devicesRequestSeqRef.current
        const devs = await api.syncDevices()
        if (!mountedRef.current || requestId !== resyncSeqRef.current || devicesRequestId !== devicesRequestSeqRef.current) return
        if (Array.isArray(devs)) {
          const deduplicated = applyInteractionGuards(deduplicateDevicesByName(devs))
          setDevices(deduplicated)
        }
      } else {
        setConnectError(status?.lastError || haProvider?.error || t('errors.serverUnavailable'))
      }
    } catch (err: any) {
      if (!mountedRef.current || requestId !== resyncSeqRef.current) return
      console.warn('[SmartHome] manual_resync_failed', err)
      setConnectError(err?.message || t('errors.reconnectFailed'))
    } finally {
      if (mountedRef.current && requestId === resyncSeqRef.current) {
        setIsSyncing(false)
      }
    }
  }

  const fetchLastConnection = async (shouldApply?: () => boolean) => {
    try {
      const last = await api.getLastConnection()
      if (!mountedRef.current || (shouldApply && !shouldApply())) return
      if (last && typeof last === 'object' && last.url) {
        setHaUrl(last.url)
        if (last.token) setHaToken(last.token)
        setHasSavedConnection(true)
      } else {
        setHaUrl('http://homeassistant.local:8123')
      }
    } catch (err) {
      if (!mountedRef.current || (shouldApply && !shouldApply())) return
      console.warn('[SmartHome] last_connection_failed', err)
      setHaUrl('http://homeassistant.local:8123')
    }
  }

  const loadStatus = async () => {
    const requestId = ++loadStatusSeqRef.current
    if (devicesRef.current.length === 0) {
      setLoading(true)
    }
    try {
      const conns = await api.listConnections()
      if (!mountedRef.current || requestId !== loadStatusSeqRef.current) return
      const connsOk = Array.isArray(conns)
      if (connsOk) {
        setConnections(conns)
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(CACHE_CONNS_KEY, JSON.stringify(conns))
        }
      }
      await fetchLastConnection(() => requestId === loadStatusSeqRef.current)
      if (!mountedRef.current || requestId !== loadStatusSeqRef.current) return

      // Só conclui "não há conexão salva" quando o backend respondeu de fato;
      // se listConnections falhou/timeout (worker morto), mantém o valor em
      // cache — senão a página mostraria o formulário em vez do desconectado.
      const hasSaved = connsOk ? Boolean(conns && conns.length > 0) : hasSavedConnectionRef.current
      setHasSavedConnection(hasSaved)
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(CACHE_HAS_SAVED_KEY, hasSaved ? 'true' : 'false')
      }

      const statusRequestId = ++statusSeqRef.current
      const status = await api.getStatus()
      if (!mountedRef.current || requestId !== loadStatusSeqRef.current || statusRequestId !== statusSeqRef.current) return

      // Só marca como conectado se o worker realmente conectou no HA.
      const haProvider = status?.providerStatus?.providers?.homeassistant
      const connected = Boolean(status?.connected && (haProvider?.connected !== false))
      setIsConnected(connected)
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(CACHE_CONNECTED_KEY, connected ? 'true' : 'false')
      }

      // Mostra o erro real (token inválido / servidor offline) na tela de conexão.
      if (!connected) {
        if (status?.lastError || haProvider?.error) {
          setConnectError(status?.lastError || haProvider?.error || null)
        }
      } else {
        setConnectError(null)
      }

      const devicesRequestId = ++devicesRequestSeqRef.current
      const devs = await api.getDevices()
      if (!mountedRef.current || requestId !== loadStatusSeqRef.current || devicesRequestId !== devicesRequestSeqRef.current) return
      const deduplicated = applyInteractionGuards(deduplicateDevicesByName(devs || []))
      setDevices(deduplicated)
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(CACHE_DEVICES_KEY, JSON.stringify(deduplicated))
      }
    } catch (err) {
      if (!mountedRef.current || requestId !== loadStatusSeqRef.current) return
      console.warn('[SmartHome] load_status_failed', err)
    } finally {
      if (mountedRef.current && requestId === loadStatusSeqRef.current) {
        setLoading(false)
      }
    }
  }

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault()
    if (connecting || !haUrl.trim() || !haToken.trim()) return

    setConnecting(true)
    setConnectError(null)
    try {
      const result = await api.connectToHomeAssistant(haUrl.trim(), haToken.trim())
      if (!mountedRef.current) return
      if (result?.success || result?.ok) {
        setShowConnectModal(false)
        setHasSavedConnection(true)
        await loadStatus()
      } else {
        setConnectError(result?.message || result?.error || t('errors.connectFailed'))
      }
    } catch (err: any) {
      if (!mountedRef.current) return
      console.warn('[SmartHome] connect_failed', err)
      setConnectError(err?.message || t('errors.connectFailed'))
    } finally {
      if (mountedRef.current) setConnecting(false)
    }
  }

  const handleDisconnectAll = async () => {
    try {
      setLoading(true)
      const result = await api.disconnectAll()
      if (!mountedRef.current) return
      if (result?.ok === false || result?.success === false) {
        throw new Error(result.error || result.message || t('errors.disconnectFailed'))
      }
      setIsConnected(false)
      setHasSavedConnection(false)
      setDevices([])
      setConnections([])
      setSelectedDevice(null)
      setDeviceMenu(null)
      setConnectError(null)
      setDeviceErrors({})
      setPendingClimateIds(new Set())
      pendingClimateIdsRef.current = new Set()
      latestTempTargetsRef.current.clear()
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(CACHE_CONNS_KEY)
        localStorage.removeItem(CACHE_DEVICES_KEY)
        localStorage.removeItem(CACHE_CONNECTED_KEY)
        localStorage.removeItem(CACHE_HAS_SAVED_KEY)
      }
    } catch (err: any) {
      if (!mountedRef.current) return
      console.warn('[SmartHome] disconnect_failed', err)
      setConnectError(err?.message || t('errors.disconnectFailed'))
    } finally {
      if (mountedRef.current) setLoading(false)
    }
  }

  // Updates the local UI state only (no command). Used by the floating control
  // card, which sends the service itself — otherwise every toggle would be
  // sent twice.
  const applyLocalDeviceState = (device: Device) => {
    const nextOn = Boolean(device.state.on)
    const related = (device.attributes?.relatedEntities as Device[]) || [device]
    const ids = new Set([device.id, ...related.map((r) => r.id)])
    const guardUntil = Date.now() + 5000
    for (const id of ids) {
      recentInteractionsRef.current.set(id, { intendedOn: nextOn, until: guardUntil })
    }
    setDevices((prev) =>
      prev.map((d) => {
        if (!ids.has(d.id)) return d
        const b = d.state.brightness ?? (d.domain === 'light' ? 100 : undefined)
        return { ...d, state: { ...d.state, on: nextOn, ...(b !== undefined ? { brightness: b } : {}) } }
      })
    )
    setSelectedDevice((prev) => {
      if (!prev || !ids.has(prev.id)) return prev
      const b = prev.state.brightness ?? (prev.domain === 'light' ? 100 : undefined)
      return { ...prev, state: { ...prev.state, on: nextOn, ...(b !== undefined ? { brightness: b } : {}) } }
    })
  }

  const toggleDevice = async (device: Device) => {
    if (!isConnected) return
    setDeviceError(device.id, null)
    const providerType = device.provider?.toLowerCase().replace(/\s+/g, '') || 'homeassistant'
    const related = (device.attributes?.relatedEntities as Device[]) || [device]
    const allIds = [device.id, ...related.map((r) => r.id)]

    const currentIntendedOn = latestUiIntendedOnRef.current.has(device.id)
      ? latestUiIntendedOnRef.current.get(device.id)!
      : Boolean(device.state.on)
    const nextOn = !currentIntendedOn

    latestUiIntendedOnRef.current.set(device.id, nextOn)
    desiredToggleStateRef.current.set(device.id, nextOn)

    // Keep SSE/poll guard active across slow Tuya cloud state echoes (5s).
    const guardUntil = Date.now() + 5000
    for (const id of allIds) {
      recentInteractionsRef.current.set(id, { intendedOn: nextOn, until: guardUntil })
    }

    // Optimistic UI feedback immediately on every click.
    applyLocalDeviceState({ ...device, state: { ...device.state, on: nextOn } })

    const activeRunner = inFlightToggleRunnerRef.current.get(device.id)
    if (activeRunner) {
      // Latest desired state is already recorded; let the active loop drain it.
      return activeRunner
    }

    const nextPending = new Set(pendingDeviceIdsRef.current)
    for (const id of allIds) nextPending.add(id)
    pendingDeviceIdsRef.current = nextPending
    setPendingDeviceIds(new Set(nextPending))

    const runner = (async () => {
      try {
        while (desiredToggleStateRef.current.has(device.id)) {
          const targetOn = desiredToggleStateRef.current.get(device.id)!
          desiredToggleStateRef.current.delete(device.id)

          if (lastSentToggleStateRef.current.get(device.id) === targetOn) {
            continue
          }

          try {
            const results = await Promise.all(
              related.map((target) =>
                targetOn
                  ? api.turnOnDevice(target.id, providerType)
                  : api.turnOffDevice(target.id, providerType)
              )
            )
            const failed = results.some((r: any) => !r || r.ok === false || r.success === false || Boolean(r.error))
            if (failed) {
              console.warn('[SmartHome] toggle_command_failed', results)
              if (!desiredToggleStateRef.current.has(device.id)) {
                const rollbackOn = lastSentToggleStateRef.current.has(device.id)
                  ? lastSentToggleStateRef.current.get(device.id)!
                  : !targetOn
                latestUiIntendedOnRef.current.set(device.id, rollbackOn)
                applyLocalDeviceState({ ...device, state: { ...device.state, on: rollbackOn } })
                for (const id of allIds) recentInteractionsRef.current.delete(id)
                setDeviceError(device.id, t('errors.commandFailed'))
              }
            } else {
              lastSentToggleStateRef.current.set(device.id, targetOn)
              const refreshedUntil = Date.now() + 5000
              for (const id of allIds) {
                recentInteractionsRef.current.set(id, { intendedOn: targetOn, until: refreshedUntil })
              }
              setDeviceError(device.id, null)
            }
          } catch (err) {
            console.warn('[SmartHome] toggle_command_error', err)
            if (!desiredToggleStateRef.current.has(device.id)) {
              const rollbackOn = lastSentToggleStateRef.current.has(device.id)
                ? lastSentToggleStateRef.current.get(device.id)!
                : !targetOn
              latestUiIntendedOnRef.current.set(device.id, rollbackOn)
              applyLocalDeviceState({ ...device, state: { ...device.state, on: rollbackOn } })
              for (const id of allIds) recentInteractionsRef.current.delete(id)
              setDeviceError(device.id, t('errors.commandFailed'))
            }
          }
        }
      } finally {
        inFlightToggleRunnerRef.current.delete(device.id)
        lastSentToggleStateRef.current.delete(device.id)
        latestUiIntendedOnRef.current.delete(device.id)
        const updated = new Set(pendingDeviceIdsRef.current)
        for (const id of allIds) updated.delete(id)
        pendingDeviceIdsRef.current = updated
        setPendingDeviceIds(new Set(updated))
      }
    })()

    inFlightToggleRunnerRef.current.set(device.id, runner)
    return runner
  }

  const setBrightness = async (device: Device, brightness: number) => {
    if (!isConnected) return
    const current = devicesRef.current.find((d) => d.id === device.id) || device
    const previousOn = Boolean(current.state.on)
    const previousBrightness = current.state.brightness ?? null
    setDeviceError(device.id, null)
    recentInteractionsRef.current.set(device.id, { intendedOn: true, until: Date.now() + 5000 })
    // Atualização otimista imediata para feedback instantâneo
    setDevices((prev) => prev.map((d) => (d.id === device.id ? { ...d, state: { ...d.state, on: true, brightness } } : d)))
    setSelectedDevice((prev) => (prev && prev.id === device.id ? { ...prev, state: { ...prev.state, on: true, brightness } } : prev))

    const rollback = () => {
      recentInteractionsRef.current.delete(device.id)
      setDevices((prev) =>
        prev.map((d) =>
          d.id === device.id ? { ...d, state: { ...d.state, on: previousOn, brightness: previousBrightness } } : d
        )
      )
      setSelectedDevice((prev) =>
        prev && prev.id === device.id
          ? { ...prev, state: { ...prev.state, on: previousOn, brightness: previousBrightness } }
          : prev
      )
      setDeviceError(device.id, t('errors.commandFailed'))
    }

    try {
      const result = await api.turnOnDevice(
        device.id,
        device.provider?.toLowerCase().replace(/\s+/g, '') || 'homeassistant',
        { brightness }
      )
      if (result?.ok === false || result?.success === false || Boolean(result?.error)) {
        rollback()
      }
    } catch (err) {
      console.warn('[SmartHome] brightness_command_failed', err)
      rollback()
    }
  }

  const adjustTemp = async (device: Device, delta: number) => {
    if (!isConnected || pendingClimateIdsRef.current.has(device.id)) return
    const current = devicesRef.current.find((d) => d.id === device.id) || device
    const previousTemp = current.state.targetTemperature ?? current.state.temperature ?? 22
    const baseTemp = latestTempTargetsRef.current.get(device.id) ?? previousTemp
    const newTemp = Math.min(30, Math.max(16, baseTemp + delta))
    latestTempTargetsRef.current.set(device.id, newTemp)
    const nextPending = new Set(pendingClimateIdsRef.current)
    nextPending.add(device.id)
    pendingClimateIdsRef.current = nextPending
    setPendingClimateIds(new Set(nextPending))
    setDeviceError(device.id, null)
    setDevices((prev) =>
      prev.map((d) => (d.id === device.id ? { ...d, state: { ...d.state, targetTemperature: newTemp } } : d))
    )
    setSelectedDevice((prev) =>
      prev && prev.id === device.id ? { ...prev, state: { ...prev.state, targetTemperature: newTemp } } : prev
    )
    try {
      const result = await api.setClimate(
        device.id,
        newTemp,
        undefined,
        device.provider?.toLowerCase().replace(/\s+/g, '') || 'homeassistant'
      )
      if (result?.ok === false || result?.success === false || Boolean(result?.error)) {
        throw new Error(result?.error || 'climate_failed')
      }
    } catch (err) {
      console.warn('[SmartHome] climate_command_failed', err)
      latestTempTargetsRef.current.delete(device.id)
      setDevices((prev) =>
        prev.map((d) => (d.id === device.id ? { ...d, state: { ...d.state, targetTemperature: previousTemp } } : d))
      )
      setSelectedDevice((prev) =>
        prev && prev.id === device.id ? { ...prev, state: { ...prev.state, targetTemperature: previousTemp } } : prev
      )
      setDeviceError(device.id, t('errors.commandFailed'))
    } finally {
      latestTempTargetsRef.current.delete(device.id)
      const updated = new Set(pendingClimateIdsRef.current)
      updated.delete(device.id)
      pendingClimateIdsRef.current = updated
      if (mountedRef.current) setPendingClimateIds(new Set(updated))
    }
  }

  const openDeviceCardControl = (device: Device) => {
    if (!isConnected) return
    // Open the in-page control modal instantaneously (0ms) instead of spawning
    // a cold OS overlay window that reloads the bundle and flashes loading UI.
    // Chat/voice `open_device_control` continues to use the floating OS overlay.
    setSelectedDevice(device)
  }

  const brightnessDraggingRef = useRef<string | null>(null)
  const brightnessCommitTimerRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map())

  const updateLocalBrightness = (deviceId: string, brightness: number) => {
    recentInteractionsRef.current.set(deviceId, { intendedOn: brightness > 0, until: Date.now() + 5000 })
    setDevices((prev) =>
      prev.map((d) => (d.id === deviceId ? { ...d, state: { ...d.state, on: brightness > 0, brightness } } : d))
    )
    setSelectedDevice((prev) =>
      prev && prev.id === deviceId ? { ...prev, state: { ...prev.state, on: brightness > 0, brightness } } : prev
    )
  }

  const scheduleBrightnessCommit = (device: Device, brightness: number, immediate = false) => {
    if (!isConnected) return
    const clamped = Math.max(1, Math.min(100, Math.round(brightness)))
    const prevTimer = brightnessCommitTimerRef.current.get(device.id)
    if (prevTimer) {
      clearTimeout(prevTimer)
      brightnessCommitTimerRef.current.delete(device.id)
    }
    updateLocalBrightness(device.id, clamped)
    if (immediate) {
      void setBrightness(device, clamped)
      return
    }
    const timer = setTimeout(() => {
      brightnessCommitTimerRef.current.delete(device.id)
      void setBrightness(device, clamped)
    }, 140)
    brightnessCommitTimerRef.current.set(device.id, timer)
  }

  const brightnessFromPointer = (e: React.PointerEvent<HTMLDivElement>): number => {
    const rect = e.currentTarget.getBoundingClientRect()
    if (!rect.width) return 100
    const pct = ((e.clientX - rect.left) / rect.width) * 100
    return Math.max(1, Math.min(100, Math.round(pct)))
  }

  const rooms = [...new Set(devices.map((d) => d.room).filter(Boolean))]
  const isHiddenFromHome = (d: Device) => isRoutineOrConfigDevice(d) || hiddenIds.has(d.id)

  const filteredDevices = devices.filter((d) => {
    if (activeFilter === 'hidden') return hiddenIds.has(d.id)
    if (activeFilter === 'controllable') {
      return CONTROLLABLE_DOMAINS.includes(d.domain) && !isHiddenFromHome(d)
    }
    if (activeFilter === 'sensors') return !CONTROLLABLE_DOMAINS.includes(d.domain) && !hiddenIds.has(d.id)
    if (rooms.includes(activeFilter)) {
      return d.room === activeFilter && !isHiddenFromHome(d)
    }
    return d.domain === activeFilter
  })

  const COMPACT_TOGGLE_DOMAINS = new Set(['switch', 'alarm_control_panel'])
  const displayDevices = filteredDevices.filter((d) => d.domain !== 'sun' && d.domain !== 'weather')
  const primaryDevices = displayDevices.filter(
    (d) => CONTROLLABLE_DOMAINS.includes(d.domain) && !COMPACT_TOGGLE_DOMAINS.has(d.domain)
  )
  const compactDevices = displayDevices.filter((d) => COMPACT_TOGGLE_DOMAINS.has(d.domain))
  const sensorDevices = displayDevices.filter((d) => !CONTROLLABLE_DOMAINS.includes(d.domain))

  const sunDevice = devices.find((d) => d.domain === 'sun')
  const weatherDevice = devices.find((d) => d.domain === 'weather')
  const activeDevicesTotal = devices.filter(
    (d) => CONTROLLABLE_DOMAINS.includes(d.domain) && !isHiddenFromHome(d) && d.state.on
  ).length

  const controllableCount = devices.filter(
    (d) => CONTROLLABLE_DOMAINS.includes(d.domain) && !isHiddenFromHome(d)
  ).length
  const sensorsCount = devices.filter((d) => !CONTROLLABLE_DOMAINS.includes(d.domain) && !hiddenIds.has(d.id)).length
  const hiddenCount = devices.filter((d) => hiddenIds.has(d.id)).length
  const showStale = isConnected && (sseStatus === 'reconnecting' || sseStatus === 'connecting')

  const closeConnectModal = () => {
    setShowConnectModal(false)
    setConnectError(null)
  }
  connectCloseRef.current = closeConnectModal

  useEffect(() => {
    if (!showConnectModal) return
    const previouslyFocused = document.activeElement as HTMLElement | null
    const node = connectModalRef.current
    const focusable = node?.querySelector<HTMLElement>(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
    focusable?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        connectCloseRef.current?.()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
        previouslyFocused.focus()
      }
    }
  }, [showConnectModal])

  return (
    <div className="sh-root">
      <SmartHomeStyles />

      {showConnectModal && (
        <div
          className="sh-modal-overlay"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeConnectModal()
          }}
        >
          <div
            ref={connectModalRef}
            className="sh-modal"
            role="dialog"
            aria-modal="true"
            aria-label={t('connect.title')}
          >
            <h3 className="sh-modal-title">
              {t('connect.title')}
            </h3>
            <p className="sh-modal-desc">
              {t('connect.description')}
            </p>
            <ConnectionForm
              variant="modal"
              url={haUrl}
              token={haToken}
              showToken={showToken}
              error={connectError}
              connecting={connecting}
              onUrlChange={setHaUrl}
              onTokenChange={setHaToken}
              onToggleShowToken={() => setShowToken((prev) => !prev)}
              onSubmit={handleConnect}
              onCancel={closeConnectModal}
            />
          </div>
        </div>
      )}

      {loading && !hasSavedConnection ? (
        <div className="sh-auth"><p className="sh-muted-text">{t('auth.loading')}</p></div>
      ) : !hasSavedConnection ? (
        <div className="sh-auth">
          <div className="sh-auth-card">
            {/* Left Column: Branding & Features */}
            <div className="sh-auth-left">
              <div className="sh-auth-icon sh-auth-icon--image">
                <img
                  src={iconPng}
                  alt="MomAI Smart Home"
                  className="sh-auth-icon-img"
                  onError={(e) => {
                    (e.currentTarget as HTMLElement).style.display = 'none'
                  }}
                />
              </div>
              <h2 className="sh-auth-title">Home Assistant</h2>
              <p className="sh-auth-sub">
                {t('auth.subtitle')}
              </p>

              <div className="sh-auth-feats-grid">
                <div className="sh-auth-feat-item">
                  <div className="sh-auth-feat-icon-box"><SvgLight size={14} /></div>
                  <span>{t('categories.lighting')}</span>
                </div>
                <div className="sh-auth-feat-item">
                  <div className="sh-auth-feat-icon-box"><SvgClimate size={14} /></div>
                  <span>{t('categories.climate')}</span>
                </div>
                <div className="sh-auth-feat-item">
                  <div className="sh-auth-feat-icon-box"><SvgLock size={14} /></div>
                  <span>{t('categories.locks')}</span>
                </div>
                <div className="sh-auth-feat-item">
                  <div className="sh-auth-feat-icon-box"><SvgTv size={14} /></div>
                  <span>{t('categories.media')}</span>
                </div>
              </div>
            </div>

            {/* Right Column: Connection Form */}
            <ConnectionForm
              variant="auth"
              url={haUrl}
              token={haToken}
              showToken={showToken}
              error={connectError}
              connecting={connecting}
              onUrlChange={setHaUrl}
              onTokenChange={setHaToken}
              onToggleShowToken={() => setShowToken((prev) => !prev)}
              onSubmit={handleConnect}
            />
          </div>
        </div>
      ) : (
        <div className="sh-shell">
          {/* Calm Borderless Header */}
          <header className="sh-header">
            <div className="sh-header-left">
              <div className="sh-logo-icon">
                <img src={iconPng} alt="MomAI Smart Home" className="sh-logo-img" />
              </div>
              <div className="sh-title-group">
                <h1 className="sh-title">MomAI Smart Home</h1>
                <div className="sh-header-meta">
                  <span
                    className={`sh-badge ${!isConnected ? 'sh-badge-offline' : showStale ? 'sh-badge-stale' : ''}`}
                    title={!isConnected && connectError ? connectError : undefined}
                    role="status"
                    aria-live="polite"
                  >
                    <span className="sh-dot" />
                    <span>{!isConnected ? t('status.reconnecting') : showStale ? t('status.stale') : t('status.connected')}</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="sh-actions">
              <button
                type="button"
                className="sh-btn sh-btn-subtle"
                onClick={handleResync}
                disabled={isSyncing}
                title={t('connect.resync')}
              >
                <SvgRefresh size={14} className={isSyncing ? 'sh-spin' : ''} />
                <span>{isSyncing ? t('connect.syncing') : t('connect.resync')}</span>
              </button>

              <button type="button" className="sh-btn sh-btn-danger" onClick={handleDisconnectAll}>
                <SvgLogout size={14} />
                <span>{t('connect.disconnect')}</span>
              </button>
            </div>
          </header>

          <div
            ref={contentRef}
            className={`sh-content-inner${!isConnected ? ' is-offline' : ''}${showStale ? ' is-stale' : ''}`}
            aria-busy={!isConnected || showStale || undefined}
          >
            {loading && devices.length === 0 ? (
              <div className="sh-auth"><p className="sh-auth-loading-text">{t('auth.loading')}</p></div>
            ) : (
              <>
                {/* Borderless Navigation Tabs */}
                {devices.length > 0 && (
                  <nav className="sh-tabs-bar" aria-label={t('filter.allDevices')}>
                    <div className="sh-tabs-group">
                      <button
                        type="button"
                        className={`sh-tab ${activeFilter === 'controllable' ? 'active' : ''}`}
                        onClick={() => setActiveFilter('controllable')}
                      >
                        <SvgZap size={14} />
                        <span>{t('device.controlable')}</span>
                        <span className="sh-tab-count">{controllableCount}</span>
                      </button>

                      <button
                        type="button"
                        className={`sh-tab ${activeFilter === 'sensors' ? 'active' : ''}`}
                        onClick={() => setActiveFilter('sensors')}
                      >
                        <SvgSensor size={14} />
                        <span>{t('device.sensors')}</span>
                        <span className="sh-tab-count">{sensorsCount}</span>
                      </button>
                    </div>

                    {rooms.length > 0 && (
                      <div className="sh-tabs-group">
                        {rooms.map((room) => (
                          <button
                            type="button"
                            key={room}
                            className={`sh-tab ${activeFilter === room ? 'active' : ''}`}
                            onClick={() => setActiveFilter(room)}
                          >
                            <span>{room}</span>
                          </button>
                        ))}
                      </div>
                    )}

                    {hiddenCount > 0 && (
                      <button
                        type="button"
                        className={`sh-tab sh-tab--ghost ${activeFilter === 'hidden' ? 'active' : ''}`}
                        onClick={() => setActiveFilter(activeFilter === 'hidden' ? 'controllable' : 'hidden')}
                      >
                        <span>{t('filter.hidden')}</span>
                        <span className="sh-tab-count">{hiddenCount}</span>
                      </button>
                    )}
                  </nav>
                )}

                {/* Devices */}
                {displayDevices.length === 0 ? (
                  <div className="sh-empty">
                    <div className="sh-empty-icon">
                      <SvgHome size={24} />
                    </div>
                    <h3 className="sh-empty-title">
                      {t('actions.noDevice')}
                    </h3>
                    <p className="sh-empty-desc">
                      {t('filter.selectOther')}
                    </p>
                  </div>
                ) : (
                  <>
                    {(() => {
                      const openCardProps = (device: Device, subtitle: string) => ({
                        role: 'button' as const,
                        tabIndex: isConnected ? 0 : -1,
                        'aria-label': `${device.name}, ${subtitle}`,
                        onClick: () => openDeviceCardControl(device),
                        onKeyDown: (e: React.KeyboardEvent<HTMLDivElement>) => {
                          if (e.target !== e.currentTarget) return
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault()
                            e.stopPropagation()
                            openDeviceCardControl(device)
                          } else if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
                            e.preventDefault()
                            e.stopPropagation()
                            const rect = e.currentTarget.getBoundingClientRect()
                            setDeviceMenu({ x: rect.left + 16, y: rect.top + 16, device })
                          }
                        },
                        onContextMenu: (e: React.MouseEvent<HTMLDivElement>) => {
                          e.preventDefault()
                          e.stopPropagation()
                          setDeviceMenu({ x: e.clientX, y: e.clientY, device })
                        }
                      })

                      const renderToggle = (device: Device) => (
                        <button
                          type="button"
                          role="switch"
                          disabled={!isConnected}
                          aria-checked={Boolean(device.state.on)}
                          aria-busy={pendingDeviceIds.has(device.id)}
                          aria-label={`${device.name}: ${device.state.on ? t('device.on') : t('device.off')}`}
                          className={`sh-toggle ${device.state.on ? 'sh-toggle--checked' : ''} ${pendingDeviceIds.has(device.id) ? 'sh-toggle--pending' : ''}`}
                          onMouseDown={(e) => e.stopPropagation()}
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation()
                            e.preventDefault()
                            void toggleDevice(device)
                          }}
                        >
                          <span className="sh-slider" />
                        </button>
                      )

                      return (
                        <>
                          {primaryDevices.length > 0 && (
                            <section className="sh-section">
                              <div className="sh-grid">
                                {primaryDevices.map((device) => {
                                  const domainLabel = DOMAIN_KEYS[device.domain] ? t(DOMAIN_KEYS[device.domain]) : (device.type || device.domain)
                                  const dynamicSvgIcon = getDynamicSvgIcon(device, 18)
                                  const roomOrDomainSub = device.room ? `${device.room} · ${domainLabel}` : domainLabel
                                  const deviceError = deviceErrorMessage(device.id)

                                  return (
                                    <div
                                      key={device.id}
                                      {...openCardProps(device, roomOrDomainSub)}
                                      className={`sh-card ${device.state.on ? 'on' : ''} ${device.domain}`}
                                    >
                                      <div className="sh-card-header">
                                        <div className="sh-icon">{dynamicSvgIcon}</div>
                                        {CONTROLLABLE_DOMAINS.includes(device.domain) && renderToggle(device)}
                                      </div>

                                      <div className="sh-body">
                                        <h3 className="sh-name">{device.name}</h3>
                                        <p className="sh-sub">{roomOrDomainSub}</p>
                                        {deviceError && <p className="sh-card-error" role="alert">{deviceError}</p>}

                                        {device.domain === 'light' && (device.state.brightness != null || !Array.isArray(device.attributes?.supported_color_modes) || device.attributes.supported_color_modes.some((m: any) => m !== 'onoff')) && (() => {
                                          const brightnessPct = device.state.brightness ?? 100
                                          return (
                                            <div className="sh-bar-wrap">
                                              <div className={`sh-bar-label ${device.state.on ? 'is-on' : ''}`}>
                                                <span>{t('control.brightness')}</span>
                                                <span className="sh-bar-value">{brightnessPct}%</span>
                                              </div>
                                              <div
                                                className={`sh-bar ${!device.state.on ? 'sh-bar--off' : ''}`}
                                                role="slider"
                                                tabIndex={isConnected ? 0 : -1}
                                                aria-label={`${device.name}: ${t('control.brightness')}`}
                                                aria-valuemin={0}
                                                aria-valuemax={100}
                                                aria-valuenow={brightnessPct}
                                                aria-valuetext={`${brightnessPct}%`}
                                                aria-disabled={!isConnected || undefined}
                                                onClick={(e) => e.stopPropagation()}
                                                onPointerDown={(e) => {
                                                  e.stopPropagation()
                                                  if (!isConnected) return
                                                  brightnessDraggingRef.current = device.id
                                                  try {
                                                    e.currentTarget.setPointerCapture(e.pointerId)
                                                  } catch {
                                                    // Ignore capture errors in non-pointer contexts.
                                                  }
                                                  scheduleBrightnessCommit(device, brightnessFromPointer(e))
                                                }}
                                                onPointerMove={(e) => {
                                                  if (brightnessDraggingRef.current !== device.id || !isConnected) return
                                                  e.stopPropagation()
                                                  scheduleBrightnessCommit(device, brightnessFromPointer(e))
                                                }}
                                                onPointerUp={(e) => {
                                                  if (brightnessDraggingRef.current !== device.id) return
                                                  e.stopPropagation()
                                                  brightnessDraggingRef.current = null
                                                  try {
                                                    e.currentTarget.releasePointerCapture(e.pointerId)
                                                  } catch {
                                                    // Ignore release errors.
                                                  }
                                                  scheduleBrightnessCommit(device, brightnessFromPointer(e), true)
                                                }}
                                                onPointerCancel={(e) => {
                                                  if (brightnessDraggingRef.current !== device.id) return
                                                  brightnessDraggingRef.current = null
                                                  try {
                                                    e.currentTarget.releasePointerCapture(e.pointerId)
                                                  } catch {
                                                    // Ignore release errors.
                                                  }
                                                }}
                                                onKeyDown={(e) => {
                                                  if (e.target !== e.currentTarget) return
                                                  let next: number | null = null
                                                  if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = Math.min(100, brightnessPct + 5)
                                                  else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = Math.max(0, brightnessPct - 5)
                                                  else if (e.key === 'Home') next = 1
                                                  else if (e.key === 'End') next = 100
                                                  else if (e.key === 'Enter' || e.key === ' ') next = brightnessPct > 50 ? 25 : 75
                                                  if (next === null) return
                                                  e.preventDefault()
                                                  e.stopPropagation()
                                                  if (isConnected) scheduleBrightnessCommit(device, next, true)
                                                }}
                                              >
                                                <div className="sh-bar-track">
                                                  <div
                                                    className={`sh-fill${device.state.on ? '' : ' sh-fill--off'}`}
                                                    style={{ width: `${brightnessPct}%` }}
                                                  />
                                                  <span
                                                    className="sh-bar-thumb"
                                                    style={{ left: `clamp(7px, ${brightnessPct}%, calc(100% - 7px))` }}
                                                    aria-hidden="true"
                                                  />
                                                </div>
                                              </div>
                                            </div>
                                          )
                                        })()}

                                        {device.domain === 'climate' && (
                                          <div className="sh-temp">
                                            <button
                                              type="button"
                                              className="sh-temp-btn"
                                              disabled={!isConnected || pendingClimateIds.has(device.id)}
                                              aria-label={`${t('control.temperature')} -1`}
                                              onClick={(e) => { e.stopPropagation(); void adjustTemp(device, -1) }}
                                            >−</button>
                                            <span className="sh-temp-value">
                                              {device.state.targetTemperature || device.state.temperature || '--'}°C
                                            </span>
                                            <button
                                              type="button"
                                              className="sh-temp-btn"
                                              disabled={!isConnected || pendingClimateIds.has(device.id)}
                                              aria-label={`${t('control.temperature')} +1`}
                                              onClick={(e) => { e.stopPropagation(); void adjustTemp(device, 1) }}
                                            >+</button>
                                            {device.state.temperature != null && (
                                              <span className="sh-temp-current">{t('device.current')}: {device.state.temperature}°</span>
                                            )}
                                          </div>
                                        )}

                                        {device.domain === 'cover' && (
                                          <p className="sh-cover-state">
                                            {device.state.isOpen ? t('device.open') : t('device.closed')}
                                            {device.state.position != null ? ` · ${device.state.position}%` : ''}
                                          </p>
                                        )}

                                        {device.domain === 'lock' && (
                                          <p className={`sh-lock-state ${device.state.locked ? 'is-locked' : 'is-unlocked'}`}>
                                            {device.state.locked ? <><SvgLock size={13} /> {t('device.locked')}</> : <><SvgUnlock size={13} /> {t('device.unlocked')}</>}
                                          </p>
                                        )}

                                        {device.domain === 'media_player' && device.state.mediaTitle && (
                                          <p className="sh-media-title">
                                            <SvgPlay size={11} /> {device.state.mediaTitle}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  )
                                })}
                              </div>
                            </section>
                          )}

                          {compactDevices.length > 0 && (
                            <section className="sh-section">
                              <div className="sh-grid sh-grid--compact">
                                {compactDevices.map((device) => {
                                  const domainLabel = DOMAIN_KEYS[device.domain] ? t(DOMAIN_KEYS[device.domain]) : (device.type || device.domain)
                                  const dynamicSvgIcon = getDynamicSvgIcon(device, 17)
                                  const roomOrDomainSub = device.room ? `${device.room} · ${domainLabel}` : domainLabel
                                  const deviceError = deviceErrorMessage(device.id)

                                  return (
                                    <div
                                      key={device.id}
                                      {...openCardProps(device, roomOrDomainSub)}
                                      className={`sh-card sh-card--compact ${device.state.on ? 'on' : ''} ${device.domain}`}
                                    >
                                      <div className="sh-icon">{dynamicSvgIcon}</div>
                                      <div className="sh-compact-meta">
                                        <h3 className="sh-name">{device.name}</h3>
                                        <p className="sh-sub">{roomOrDomainSub}</p>
                                        {deviceError && <p className="sh-card-error" role="alert">{deviceError}</p>}
                                      </div>
                                      {CONTROLLABLE_DOMAINS.includes(device.domain) && renderToggle(device)}
                                    </div>
                                  )
                                })}
                              </div>
                            </section>
                          )}

                          {sensorDevices.length > 0 && (
                            <section className="sh-section">
                              <div className="sh-grid sh-grid--sensors">
                                {sensorDevices.map((device) => {
                                  const domainLabel = DOMAIN_KEYS[device.domain] ? t(DOMAIN_KEYS[device.domain]) : (device.type || device.domain)
                                  const dynamicSvgIcon = getDynamicSvgIcon(device, 16)
                                  const formatted = formatEntityValue(
                                    device.state.value,
                                    device.state.unit,
                                    (device.attributes.deviceClass as string) || device.state.deviceClass
                                  )
                                  const formattedPrimary = formatted.primary.startsWith('device.') ? t(formatted.primary) : formatted.primary
                                  const roomOrDomainSub = device.room ? `${device.room} · ${domainLabel}` : domainLabel

                                  return (
                                    <div
                                      key={device.id}
                                      {...openCardProps(device, roomOrDomainSub)}
                                      className={`sh-card sh-card--sensor ${device.domain}`}
                                    >
                                      <div className="sh-card-header">
                                        <div className="sh-icon">{dynamicSvgIcon}</div>
                                      </div>
                                      <div className="sh-body">
                                        <h3 className="sh-name">{device.name}</h3>
                                        <p className="sh-sub">{roomOrDomainSub}</p>
                                        {device.domain === 'sensor' && (
                                          <div className="sh-sensor-value-wrap">
                                            <p className="sh-sensor-value">{formattedPrimary}</p>
                                            {formatted.secondary && (
                                              <p className="sh-sensor-secondary">
                                                <SvgClock size={11} /> {formatted.secondary}
                                              </p>
                                            )}
                                          </div>
                                        )}
                                        {device.domain === 'binary_sensor' && (
                                          <p className={`sh-binary-state ${device.state.on ? 'is-on' : 'is-off'}`}>
                                            {device.state.on ? t('device.active') : t('device.inactive')}
                                          </p>
                                        )}
                                      </div>
                                    </div>
                                  )
                                })}
                              </div>
                            </section>
                          )}
                        </>
                      )
                    })()}
                  </>
                )}

                {/* Ambient Editorial Trio */}
                <div className="sh-widgets-grid">
                  <LiveClockWidget activeDevicesCount={activeDevicesTotal} totalDevicesCount={devices.length} />
                  {sunDevice && <SunWidget device={sunDevice} />}
                  {weatherDevice && <WeatherWidget device={weatherDevice} />}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {selectedDevice && (
        <DeviceControlModal
          device={selectedDevice}
          allDevices={devices}
          isOnline={isConnected}
          onClose={() => setSelectedDevice(null)}
          onToggle={applyLocalDeviceState}
        />
      )}
      {deviceMenu && (
        <ContextMenu
          x={deviceMenu.x}
          y={deviceMenu.y}
          onClose={() => setDeviceMenu(null)}
          items={[
            {
              id: 'open',
              label: t('contextMenu.openControl'),
              disabled: !isConnected,
              onClick: () => {
                openDeviceCardControl(deviceMenu.device)
              }
            },
            ...(CONTROLLABLE_DOMAINS.includes(deviceMenu.device.domain)
              ? [
                  {
                    id: 'toggle',
                    label: deviceMenu.device.state.on ? t('contextMenu.turnOff') : t('contextMenu.turnOn'),
                    disabled: !isConnected,
                    onClick: () => { void toggleDevice(deviceMenu.device) }
                  }
                ]
              : []),
            {
              id: 'copy-name',
              label: t('contextMenu.copyName'),
              onClick: () => {
                try {
                  void navigator.clipboard?.writeText?.(deviceMenu.device.name)
                } catch (err) {
                  console.warn('[SmartHome] clipboard_copy_failed', err)
                }
              }
            },
            {
              id: 'toggle-hidden',
              label: hiddenIds.has(deviceMenu.device.id)
                ? t('contextMenu.showOnHome')
                : t('contextMenu.hideFromHome'),
              onClick: () => toggleHiddenDevice(deviceMenu.device.id)
            },
            {
              id: 'copy-id',
              label: t('contextMenu.copyEntityId'),
              onClick: () => {
                try {
                  void navigator.clipboard?.writeText?.(deviceMenu.device.id)
                } catch (err) {
                  console.warn('[SmartHome] clipboard_copy_failed', err)
                }
              }
            }
          ]}
        />
      )}
    </div>
  )
}

export default function SmartHomePage(props: Record<string, unknown>) {
  return (
    <SmartHomeI18nProvider>
      <SmartHomePageInner {...props} />
    </SmartHomeI18nProvider>
  )
}
