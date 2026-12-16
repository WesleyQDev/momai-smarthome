import { useCallback, useEffect, useRef, useState } from 'react'
import sdk from 'momai:sdk'
import { translateSh } from '../../i18n/index'
import {
  fetchWidgetConnectionStatus,
  fetchWidgetDevices,
  type WidgetDevice
} from '../services/deviceApi'

export interface StatusWidgetState {
  loading: boolean
  error: string
  devices: WidgetDevice[]
  isOnline: boolean
  stale: boolean
}

export function isOnState(state: string): boolean {
  const s = (state || '').toLowerCase().trim()
  // Canonical state codes returned by the worker (plus the legacy pt-BR
  // labels some older caches may still hold).
  return [
    'on',
    'open',
    'playing',
    'unlocked',
    'home',
    'above_horizon',
    'cool',
    'heat',
    'auto',
    'dry',
    'fan_only',
    'heat_cool',
    'ativo',
    'ligado'
  ].includes(s)
}

const POLL_INTERVAL_MS = 30000

export function useStatusWidget(isEditing: boolean): StatusWidgetState {
  const [state, setState] = useState<StatusWidgetState>({
    loading: true,
    error: '',
    devices: [],
    isOnline: true,
    stale: false
  })
  const seqRef = useRef(0)
  const mountedRef = useRef(true)

  const load = useCallback(async (silent: boolean): Promise<void> => {
    const seq = ++seqRef.current
    if (!silent) {
      setState((prev) => ({ ...prev, loading: true, error: '' }))
    }
    try {
      const devices = await fetchWidgetDevices()
      if (!mountedRef.current || seq !== seqRef.current) return
      setState((prev) => ({ ...prev, loading: false, error: '', devices, stale: false }))
      try {
        const online = await fetchWidgetConnectionStatus()
        if (!mountedRef.current || seq !== seqRef.current) return
        setState((prev) => ({ ...prev, isOnline: online, stale: !online }))
      } catch (err) {
        if (!mountedRef.current || seq !== seqRef.current) return
        console.warn('[smarthome-widget] status_fetch_failed', err)
        setState((prev) => ({ ...prev, isOnline: false, stale: true }))
      }
    } catch (err) {
      if (!mountedRef.current || seq !== seqRef.current) return
      console.warn('[smarthome-widget] status_load_failed', err)
      setState((prev) => ({
        ...prev,
        loading: false,
        error: translateSh('widget.errors.loadFailed'),
        stale: true
      }))
    }
  }, [])

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      seqRef.current += 1
    }
  }, [])

  useEffect(() => {
    if (isEditing) {
      setState((prev) => ({ ...prev, loading: false }))
      return
    }
    void load(false)
  }, [isEditing, load])

  // Fallback refetch when no SSE events arrive (or after reconnecting).
  useEffect(() => {
    if (isEditing) return
    const timer = window.setInterval(() => {
      if (typeof document !== 'undefined' && document.hidden) return
      void load(true)
    }, POLL_INTERVAL_MS)
    const onFocus = () => {
      void load(true)
    }
    window.addEventListener('focus', onFocus)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', onFocus)
    }
  }, [isEditing, load])

  // Real-time synchronization when devices change in Home Assistant.
  useEffect(() => {
    if (isEditing) return
    if (typeof sdk === 'undefined' || !sdk?.events?.subscribe) return
    try {
      const unsubState = sdk.events.subscribe('state_changed', (evt: any) => {
        const entityId = evt?.entityId || evt?.device?.id
        if (!entityId) return
        const newState = String(evt?.deviceState ?? evt?.device?.state?.rawState ?? evt?.device?.state ?? '')
        if (!newState) return
        setState((prev) => ({
          ...prev,
          devices: prev.devices.map((d) => (d.id === entityId ? { ...d, state: newState } : d))
        }))
      })
      const unsubConnection = sdk.events.subscribe('connection_changed', (evt: any) => {
        const connected = Boolean(evt?.connected ?? evt?.data?.connected)
        setState((prev) => ({ ...prev, isOnline: connected, stale: !connected }))
        if (connected) void load(true)
      })
      return () => {
        if (typeof unsubState === 'function') unsubState()
        if (typeof unsubConnection === 'function') unsubConnection()
      }
    } catch (err) {
      console.warn('[smarthome-widget] event_subscribe_failed', err)
    }
  }, [isEditing, load])

  return state
}
