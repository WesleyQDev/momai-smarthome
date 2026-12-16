import React from 'react'
import { useSmartHomeI18n } from '../i18n'
import { SvgAlert, SvgEye, SvgEyeOff, SvgLock, SvgPlus, SvgWifi } from './SvgIcons'

export interface ConnectionFormProps {
  variant: 'modal' | 'auth'
  url: string
  token: string
  showToken: boolean
  error: string | null
  connecting: boolean
  onUrlChange: (value: string) => void
  onTokenChange: (value: string) => void
  onToggleShowToken: () => void
  onSubmit: (e: React.FormEvent) => void
  onCancel?: () => void
}

export function ConnectionForm({
  variant,
  url,
  token,
  showToken,
  error,
  connecting,
  onUrlChange,
  onTokenChange,
  onToggleShowToken,
  onSubmit,
  onCancel
}: ConnectionFormProps): React.ReactElement {
  const { t } = useSmartHomeI18n()

  if (variant === 'modal') {
    return (
      <form onSubmit={onSubmit} className="sh-connect-form">
        <label className="sh-label" htmlFor="sh-connect-url">
          {t('connect.urlLabel')}
        </label>
        <input
          id="sh-connect-url"
          className="sh-input"
          type="url"
          required
          placeholder="http://homeassistant.local:8123"
          value={url}
          onChange={(e) => onUrlChange(e.target.value)}
        />
        <label className="sh-label" htmlFor="sh-connect-token">
          {t('connect.tokenLabel')}
        </label>
        <div className="sh-password-field">
          <input
            id="sh-connect-token"
            className="sh-input sh-password-input"
            type={showToken ? 'text' : 'password'}
            required
            placeholder="eyJhbGciOiJIUzI1NiIs..."
            value={token}
            onChange={(e) => onTokenChange(e.target.value)}
          />
          <button
            type="button"
            className="sh-password-toggle"
            onClick={onToggleShowToken}
            title={showToken ? t('connect.hideToken') : t('connect.showToken')}
            aria-label={showToken ? t('connect.hideToken') : t('connect.showToken')}
          >
            {showToken ? <SvgEyeOff size={16} /> : <SvgEye size={16} />}
          </button>
        </div>
        {error && (
          <p className="sh-error-text" role="alert">
            {error}
          </p>
        )}
        <div className="sh-modal-actions">
          <button type="button" className="sh-btn" onClick={onCancel}>
            {t('connect.cancel')}
          </button>
          <button type="submit" className="sh-btn-primary" disabled={connecting}>
            {connecting ? t('connect.connecting') : t('connect.connect')}
          </button>
        </div>
      </form>
    )
  }

  return (
    <form onSubmit={onSubmit} className="sh-auth-form">
      <div className="sh-auth-input-group">
        <label className="sh-auth-label" htmlFor="sh-auth-url">
          <SvgWifi size={13} color="currentColor" />
          {t('connect.urlLabelAlt')}
        </label>
        <input
          id="sh-auth-url"
          className="sh-auth-input"
          type="url"
          required
          placeholder="http://homeassistant.local:8123"
          value={url}
          onChange={(e) => onUrlChange(e.target.value)}
        />
      </div>

      <div className="sh-auth-input-group">
        <label className="sh-auth-label" htmlFor="sh-auth-token">
          <SvgLock size={13} color="currentColor" />
          {t('connect.tokenLabel')}
        </label>
        <div className="sh-password-field">
          <input
            id="sh-auth-token"
            className="sh-auth-input sh-password-input"
            type={showToken ? 'text' : 'password'}
            required
            placeholder="eyJhbGciOiJIUzI1NiIs..."
            value={token}
            onChange={(e) => onTokenChange(e.target.value)}
          />
          <button
            type="button"
            className="sh-password-toggle"
            onClick={onToggleShowToken}
            title={showToken ? t('connect.hideToken') : t('connect.showToken')}
            aria-label={showToken ? t('connect.hideToken') : t('connect.showToken')}
          >
            {showToken ? <SvgEyeOff size={16} /> : <SvgEye size={16} />}
          </button>
        </div>
      </div>

      {error && (
        <div className="sh-error-box" role="alert">
          <SvgAlert size={15} color="currentColor" />
          <span>{error}</span>
        </div>
      )}

      <button
        className="sh-btn-primary sh-auth-submit"
        type="submit"
        disabled={connecting}
      >
        {connecting ? (
          <span>{t('connect.connecting')}</span>
        ) : (
          <>
            <SvgPlus size={15} color="currentColor" />
            <span>{t('connect.connectHA')}</span>
          </>
        )}
      </button>
    </form>
  )
}
