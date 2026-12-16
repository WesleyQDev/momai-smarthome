import type { JSX } from 'react'
import { SmartHomeI18nProvider, translateSh, useSmartHomeI18n } from '../i18n/index'
import type { WidgetProps } from './types'
import { isOnState, useStatusWidget } from './hooks/useStatusWidget'
import { stateLabel } from './stateLabel'
import {
  isStatusConfigCustomized,
  resolveStatusLimit,
  STATUS_LIMIT_CHOICES,
  type StatusConfig
} from './statusCustomization'
import { WidgetLoading, WidgetState } from './components/WidgetState'

function StatusWidgetInner({
  config,
  isEditing = false,
  size
}: WidgetProps<StatusConfig>): JSX.Element {
  const { t } = useSmartHomeI18n()
  const { loading, error, devices, isOnline, stale } = useStatusWidget(isEditing)
  const onlyOn = config?.onlyOn === true
  const limit = resolveStatusLimit(config)
  const sizeLimit = size === 'compact_1x1' ? 1 : size === 'compact_2x1' ? 2 : limit
  const visibleLimit = Math.max(1, Math.min(limit, sizeLimit))

  if (loading) return <WidgetLoading message={t('widget.status.loading')} />
  if (error) return <WidgetState title={t('widget.status.title')} message={error} />

  const onCount = devices.filter((device) => isOnState(device.state)).length
  const filteredDevices = devices.filter((device) => !onlyOn || isOnState(device.state))
  const visible = filteredDevices.slice(0, visibleLimit)
  const overflow = Math.max(0, filteredDevices.length - visible.length)
  const staleLabel = !isOnline ? t('status.reconnecting') : stale ? t('status.stale') : ''

  return (
    <div className="w-full h-full flex flex-col min-h-0 overflow-hidden p-3 gap-2 smarthome-widget-container">
      <div className={`flex items-center justify-between shrink-0 widget-header-row ${isEditing ? 'pr-14' : ''}`}>
        <span className="text-xs font-bold text-text truncate">{t('widget.status.title')}</span>
        <span className="flex items-center gap-2 shrink-0">
          {staleLabel && (
            <span className="text-[9px] font-semibold uppercase tracking-wide text-text-muted" role="status">
              {staleLabel}
            </span>
          )}
          <span className="text-[11px] text-text-muted">
            {onCount} / {devices.length}
          </span>
        </span>
      </div>
      {devices.length === 0 ? (
        <span className="text-[11px] text-text-muted">{t('widget.status.empty')}</span>
      ) : (
        <div className="flex flex-col gap-1.5 min-h-0 overflow-hidden">
          {visible.map((device) => (
            <div
              key={device.id}
              className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-card border border-border/40 smarthome-device-item"
            >
              <span className="text-xs text-text truncate">{device.name}</span>
              <span className={isOnState(device.state) ? 'text-[10px] font-bold text-accent' : 'text-[10px] text-text-muted'}>
                {stateLabel(device.state, t)}
              </span>
            </div>
          ))}
          {overflow > 0 && (
            <span className="text-[10px] text-text-muted text-right">{t('widget.overflow', { count: overflow })}</span>
          )}
        </div>
      )}
    </div>
  )
}

export default function SmarthomeStatusWidget(props: WidgetProps<StatusConfig>): JSX.Element {
  return (
    <SmartHomeI18nProvider>
      <StatusWidgetInner {...props} />
    </SmartHomeI18nProvider>
  )
}

SmarthomeStatusWidget.customization = {
  isCustomized: (config?: Record<string, unknown>) => isStatusConfigCustomized(config),
  get title() {
    return translateSh('widget.status.customizeTitle')
  },
  defaults: {},
  options: [
    {
      key: 'onlyOn',
      kind: 'toggle',
      get label() {
        return translateSh('widget.status.onlyOn')
      }
    },
    {
      key: 'limit',
      kind: 'select',
      get label() {
        return translateSh('widget.status.limit')
      },
      options: STATUS_LIMIT_CHOICES.map((value) => ({ value, label: value }))
    }
  ]
}
