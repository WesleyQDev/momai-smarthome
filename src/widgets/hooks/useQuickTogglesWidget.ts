import { useCallback, useEffect, useRef, useState } from 'react'
import sdk from 'momai:sdk'
import { translateSh } from '../../i18n/index'
import { isOnState } from './useStatusWidget'
import {
  fetchWidgetConnectionStatus,
  fetchWidgetDevices,
  setWidgetDeviceState,
  type WidgetDevice
} from '../services/deviceApi'

export interface QuickTogglesConfig {
  entityIds?: string[]
}

interface ToggleRow extends WidgetDevice {
  pending: boolean
}

interface TogglesState {
  loading: boolean
  error: string
  rows: ToggleRow[]
  isOnline: boolean
  stale: boolean
  refresh: () => Promise<void>
  toggle: (device: ToggleRow) => Promise<void>
}

const POLL_INTERVAL_MS = 30000
const MAX_ROWS = 6

export function useQuickTogglesWidget(isEditing: boolean, entityIds: string[]): TogglesState {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [rows, setRows] = useState<ToggleRow[]>([])
  const [isOnline, setIsOnline] = useState(true)
  const [stale, setStale] = useState(false)
  const key = entityIds.join('|')
  const seqRef = useRef(0)
  const mountedRef = useRef(true)
  const isOnlineRef = useRef(true)
  const latestIntendedRef = useRef<Map<string, boolean>>(new Map())
  const desiredMapRef = useRef<Map<string, boolean>>(new Map())
  const lastSentMapRef = useRef<Map<string, boolean>>(new Map())
  const inFlightMapRef = useRef<Map<string, Promise<void>>>(new Map())
  const rowsRef = useRef<ToggleRow[]>([])

  isOnlineRef.current = isOnline
  rowsRef.current = rows

  const refreshInternal = useCallback(async (silent: boolean): Promise<void> => {
    const ids = key ? key.split('|') : []
    if (ids.length === 0) {
      seqRef.current += 1
      setRows([])
      setLoading(false)
      setError('')
      return
    }
    const seq = ++seqRef.current
    if (!silent) {
      setLoading(true)
      setError('')
    }
    try {
      const devices = await fetchWidgetDevices()
      if (!mountedRef.current || seq !== seqRef.current) return
      const selected = devices
        .filter((device) => ids.includes(device.id))
        .slice(0, MAX_ROWS)
        .map((device) => {
          const prev = rowsRef.current.find((row) => row.id === device.id)
          if (
            prev &&
            (inFlightMapRef.current.has(device.id) ||
              desiredMapRef.current.has(device.id) ||
              latestIntendedRef.current.has(device.id))
          ) {
            return { ...device, state: prev.state, pending: prev.pending }
          }
          return { ...device, pending: false }
        })
      setRows(selected)
      rowsRef.current = selected
      setStale(false)
      setError('')
    } catch (err) {
      if (!mountedRef.current || seq !== seqRef.current) return
      console.warn('[smarthome-widget] toggles_load_failed', err)
      setStale(true)
      setError(translateSh('widget.errors.loadFailed'))
    } finally {
      if (mountedRef.current && seq === seqRef.current && !silent) {
        setLoading(false)
      }
    }
  }, [key])

  const refresh = useCallback((): Promise<void> => refreshInternal(false), [refreshInternal])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      seqRef.current += 1
    }
  }, [])

  useEffect(() => {
    if (isEditing) {
      setLoading(false)
      return
    }
    if (!key) {
      seqRef.current += 1
      setRows([])
      setLoading(false)
      setError('')
      return
    }
    void refreshInternal(false)
  }, [isEditing, key, refreshInternal])

  // Fallback refetch when no SSE events arrive (or after reconnecting).
  useEffect(() => {
    if (isEditing || !key) return
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return
      void refreshInternal(true)
    }, POLL_INTERVAL_MS)
    const onFocus = () => {
      void refreshInternal(true)
    }
    window.addEventListener('focus', onFocus)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', onFocus)
    }
  }, [isEditing, key, refreshInternal])

  // Initial connection status + real-time synchronization.
  useEffect(() => {
    if (isEditing) return
    let cancelled = false
    fetchWidgetConnectionStatus()
      .then((online) => {
        if (cancelled) return
        setIsOnline(online)
        setStale(!online)
      })
      .catch((err) => {
        if (cancelled) return
        console.warn('[smarthome-widget] toggles_status_failed', err)
        setIsOnline(false)
        setStale(true)
      })

    if (typeof sdk !== 'undefined' && sdk?.events?.subscribe) {
      try {
        const unsubState = sdk.events.subscribe('state_changed', (evt: any) => {
          const entityId = String(evt?.entityId || evt?.device?.id || '')
          if (!entityId) return
          const newState = String(evt?.deviceState ?? evt?.device?.state?.rawState ?? evt?.device?.state ?? '').trim()
          if (!newState) return
          setRows((prev) =>
            prev.map((row) => {
              if (row.id !== entityId) return row
              const intended = latestIntendedRef.current.get(row.id)
              const pending =
                inFlightMapRef.current.has(row.id) ||
                desiredMapRef.current.has(row.id) ||
                row.pending
              if (pending) {
                if (intended !== undefined && isOnState(newState) !== intended) return row
                return { ...row, state: newState }
              }
              return { ...row, state: newState, pending: false }
            })
          )
        })
        const unsubConnection = sdk.events.subscribe('connection_changed', (evt: any) => {
          const connected = Boolean(evt?.connected ?? evt?.data?.connected)
          setIsOnline(connected)
          setStale(!connected)
          if (connected) void refreshInternal(true)
        })
        return () => {
          cancelled = true
          if (typeof unsubState === 'function') unsubState()
          if (typeof unsubConnection === 'function') unsubConnection()
        }
      } catch (err) {
        console.warn('[smarthome-widget] toggles_subscribe_failed', err)
      }
    }
    return () => {
      cancelled = true
    }
  }, [isEditing, refreshInternal])

  const toggle = useCallback(
    async (device: ToggleRow): Promise<void> => {
      if (!isOnlineRef.current) {
        setError(translateSh('errors.serverUnavailable'))
        return
      }
      setError('')
      const currentOn = latestIntendedRef.current.has(device.id)
        ? latestIntendedRef.current.get(device.id)!
        : isOnState(device.state)
      const targetOn = !currentOn

      latestIntendedRef.current.set(device.id, targetOn)
      desiredMapRef.current.set(device.id, targetOn)

      // Optimistic update: flip state immediately on every click
      setRows((prev) =>
        prev.map((row) =>
          row.id === device.id ? { ...row, state: targetOn ? 'on' : 'off', pending: true } : row
        )
      )

      const existing = inFlightMapRef.current.get(device.id)
      if (existing) {
        return existing
      }

      const runner = (async () => {
        let hadError = false
        try {
          while (desiredMapRef.current.has(device.id)) {
            const desiredOn = desiredMapRef.current.get(device.id)!
            desiredMapRef.current.delete(device.id)

            if (lastSentMapRef.current.get(device.id) === desiredOn) {
              continue
            }

            try {
              // Explicitly set 'on' or 'off' so the action is never inverted by latency or stale state
              await setWidgetDeviceState(device.id, desiredOn)
              lastSentMapRef.current.set(device.id, desiredOn)
            } catch (err) {
              hadError = true
              console.warn('[smarthome-widget] toggle_command_failed', err)
              if (!desiredMapRef.current.has(device.id)) {
                const rollbackOn = lastSentMapRef.current.has(device.id)
                  ? lastSentMapRef.current.get(device.id)!
                  : !desiredOn
                latestIntendedRef.current.set(device.id, rollbackOn)
                setRows((prev) =>
                  prev.map((row) =>
                    row.id === device.id
                      ? { ...row, state: rollbackOn ? 'on' : 'off', pending: false }
                      : row
                  )
                )
              }
            }
          }
        } finally {
          inFlightMapRef.current.delete(device.id)
          lastSentMapRef.current.delete(device.id)
          latestIntendedRef.current.delete(device.id)
          setRows((prev) =>
            prev.map((row) => (row.id === device.id ? { ...row, pending: false } : row))
          )
          if (hadError) {
            setError(translateSh('widget.errors.commandFailed'))
          }
        }
      })()

      inFlightMapRef.current.set(device.id, runner)
      return runner
    },
    []
  )

  return { loading, error, rows, isOnline, stale, refresh, toggle }
}
