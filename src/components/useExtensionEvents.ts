// Shared SSE connection to the host extension event stream.
//
// A single EventSource is opened per extension and shared (ref-counted) by
// every consumer (page, device cards, panel). Events are filtered by the
// extension id and, when requested, by the entity id. Reconnects are
// controlled with backoff and the host session token is attached on every
// (re)connect attempt.

import { useEffect, useRef, useState } from 'react'
import { getApiBaseUrl, getSessionToken } from '../shared/hostApi'

export type ExtensionEventsStatus = 'closed' | 'connecting' | 'open' | 'reconnecting'

type EventListener = (payload: any) => void
type StatusListener = (status: ExtensionEventsStatus) => void

interface SharedConnection {
  extensionId: string
  eventSource: EventSource | null
  listeners: Set<EventListener>
  statusListeners: Set<StatusListener>
  status: ExtensionEventsStatus
  retryTimer: ReturnType<typeof setTimeout> | null
  attempt: number
}

const sharedConnections = new Map<string, SharedConnection>()
const RECONNECT_BASE_MS = 1000
const RECONNECT_MAX_MS = 15000

function setConnectionStatus(conn: SharedConnection, status: ExtensionEventsStatus): void {
  if (conn.status === status) return
  conn.status = status
  for (const listener of conn.statusListeners) {
    try {
      listener(status)
    } catch (err) {
      console.warn('[smarthome-events] status_listener_failed', err)
    }
  }
}

function buildEventsUrl(): string {
  const token = getSessionToken()
  const query = token ? `?token=${encodeURIComponent(token)}` : ''
  return `${getApiBaseUrl()}/extensions/events${query}`
}

function closeConnection(conn: SharedConnection): void {
  if (conn.retryTimer) {
    clearTimeout(conn.retryTimer)
    conn.retryTimer = null
  }
  if (conn.eventSource) {
    conn.eventSource.close()
    conn.eventSource = null
  }
}

function scheduleReconnect(conn: SharedConnection): void {
  if (conn.listeners.size === 0 || conn.retryTimer) return
  const delay = Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * 2 ** conn.attempt)
  conn.attempt += 1
  conn.retryTimer = setTimeout(() => {
    conn.retryTimer = null
    if (conn.listeners.size > 0) connect(conn)
  }, delay)
}

function extractExtensionId(payload: any): string {
  const extension = payload?.extension
  if (typeof extension === 'string') return extension
  if (extension && typeof extension === 'object') {
    const id = extension.id ?? extension.name
    if (id) return String(id)
  }
  return String(
    payload?.extensionId ??
      payload?.extension_id ??
      payload?.skillId ??
      payload?.skill_id ??
      ''
  )
}

function connect(conn: SharedConnection): void {
  if (typeof EventSource === 'undefined') {
    setConnectionStatus(conn, 'closed')
    return
  }
  if (conn.eventSource) return

  setConnectionStatus(conn, conn.attempt > 0 ? 'reconnecting' : 'connecting')

  let source: EventSource
  try {
    source = new EventSource(buildEventsUrl())
  } catch (err) {
    console.warn('[smarthome-events] event_source_create_failed', err)
    setConnectionStatus(conn, 'reconnecting')
    scheduleReconnect(conn)
    return
  }
  conn.eventSource = source

  source.onopen = () => {
    if (conn.eventSource !== source) return
    conn.attempt = 0
    setConnectionStatus(conn, 'open')
  }

  source.onmessage = (event: MessageEvent) => {
    if (conn.eventSource !== source) return
    let payload: any
    try {
      payload = JSON.parse(event.data)
    } catch (err) {
      console.warn('[smarthome-events] event_parse_failed', err)
      return
    }
    if (payload?.type !== 'extension_event') return
    if (extractExtensionId(payload) !== conn.extensionId) return
    for (const listener of conn.listeners) {
      try {
        listener(payload)
      } catch (err) {
        console.warn('[smarthome-events] event_listener_failed', err)
      }
    }
  }

  source.onerror = () => {
    if (conn.eventSource !== source) return
    source.close()
    conn.eventSource = null
    setConnectionStatus(conn, 'reconnecting')
    scheduleReconnect(conn)
  }
}

function acquireConnection(extensionId: string): SharedConnection {
  let conn = sharedConnections.get(extensionId)
  if (!conn) {
    conn = {
      extensionId,
      eventSource: null,
      listeners: new Set(),
      statusListeners: new Set(),
      status: 'closed',
      retryTimer: null,
      attempt: 0
    }
    sharedConnections.set(extensionId, conn)
  }
  return conn
}

function releaseConnection(conn: SharedConnection): void {
  if (conn.listeners.size > 0) return
  closeConnection(conn)
  setConnectionStatus(conn, 'closed')
  sharedConnections.delete(conn.extensionId)
}

export interface UseExtensionEventsOptions {
  extensionId: string
  enabled?: boolean
  entityIds?: string[]
  onEvent: (payload: any) => void
}

export function useExtensionEvents({
  extensionId,
  enabled = true,
  entityIds,
  onEvent
}: UseExtensionEventsOptions): ExtensionEventsStatus {
  const handlerRef = useRef(onEvent)
  handlerRef.current = onEvent
  const entityKey = entityIds && entityIds.length > 0 ? [...new Set(entityIds)].sort().join('|') : ''
  const [status, setStatus] = useState<ExtensionEventsStatus>('closed')

  useEffect(() => {
    if (!enabled || !extensionId) {
      setStatus('closed')
      return
    }

    const conn = acquireConnection(extensionId)
    const listener: EventListener = (payload) => {
      if (payload?.eventType === 'state_changed') {
        if (entityKey) {
          const id = String(payload?.data?.entityId || payload?.data?.device?.id || '')
          if (!id || !entityKey.split('|').includes(id)) return
        }
      }
      handlerRef.current(payload)
    }
    conn.listeners.add(listener)

    const statusListener: StatusListener = (next) => setStatus(next)
    conn.statusListeners.add(statusListener)
    setStatus(conn.status)

    if (!conn.eventSource && !conn.retryTimer) {
      connect(conn)
    }

    return () => {
      conn.listeners.delete(listener)
      conn.statusListeners.delete(statusListener)
      releaseConnection(conn)
    }
  }, [extensionId, enabled, entityKey])

  return status
}
