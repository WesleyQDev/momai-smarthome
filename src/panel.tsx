import React, { useEffect, useState } from 'react'
import { DeviceControlCardContent } from './components/DeviceControlContent'
import { SmartHomeStyles } from './styles'
import { SmartHomeI18nProvider, useSmartHomeI18n } from './i18n'
import { extFetch } from './shared/hostApi'
import { useExtensionEvents } from './components/useExtensionEvents'

function SmartHomePanelInner(props: any) {
  const data = props?.data || props
  const device = data?.device
  const { t } = useSmartHomeI18n()
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    if (typeof data?.isConnected === 'boolean') return data.isConnected
    if (typeof data?.connected === 'boolean') return data.connected
    return true
  })

  useEffect(() => {
    if (typeof data?.isConnected === 'boolean') setIsOnline(data.isConnected)
    else if (typeof data?.connected === 'boolean') setIsOnline(data.connected)
  }, [data?.isConnected, data?.connected])

  const sseStatus = useExtensionEvents({
    extensionId: 'momai-smarthome',
    enabled: true,
    onEvent: (payload) => {
      if (payload?.eventType === 'connection_changed') {
        setIsOnline(Boolean(payload?.data?.connected))
      }
    }
  })

  const handleClose = () => {
    const closeOverlay = (window as any)?.momaiAPI?.closeOverlay || (window as any)?.api?.closeOverlay
    if (typeof closeOverlay === 'function') {
      try {
        closeOverlay({ overlayId: device?.id })
      } catch (err) {
        console.warn('[SmartHome] overlay_close_failed', err)
      }
    }
  }

  return (
    <>
      <SmartHomeStyles />
      {!device ? (
        <div className="sh-modal-detail sh-panel-empty">
          <button
            type="button"
            className="sh-modal-close-btn"
            aria-label={t('actions.close')}
            title={t('actions.close')}
            style={{ WebkitAppRegion: 'no-drag' } as any}
            onClick={(e) => {
              e.stopPropagation()
              handleClose()
            }}
          >
            ✕
          </button>
          <p className="sh-panel-empty-text">{t('panel.noDevice')}</p>
        </div>
      ) : (
        <DeviceControlCardContent
          device={device}
          allDevices={data?.allDevices || []}
          onClose={handleClose}
          isOnline={isOnline && sseStatus !== 'reconnecting'}
          callServiceApi={async (domain, service, serviceData, providerType) => {
            const winApi = (window as any).api || (window as any).momaiAPI
            if (typeof winApi?.callService === 'function') {
              return winApi.callService(domain, service, serviceData, providerType || 'homeassistant')
            }
            return extFetch('/extensions/momai-smarthome/command', {
              toolName: 'call_service',
              args: { domain, service, data: serviceData, providerType: providerType || 'homeassistant' }
            })
          }}
          isOverlay={true}
        />
      )}
    </>
  )
}

export function SmartHomePanel(props: any) {
  return (
    <SmartHomeI18nProvider>
      <SmartHomePanelInner {...props} />
    </SmartHomeI18nProvider>
  )
}

const registerRenderer = (type: string, component: any) => {
  if (typeof window !== 'undefined' && (window as any).__skillRendererRegistry?.registerRenderer) {
    ;(window as any).__skillRendererRegistry.registerRenderer(type, component)
  }
}

registerRenderer('momaismarthome-panel', SmartHomePanel)
export default SmartHomePanel
