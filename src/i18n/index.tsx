import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

import ptBR from './locales/pt-BR.json'
import enUS from './locales/en-US.json'
import es from './locales/es.json'
import de from './locales/de.json'
import fr from './locales/fr.json'
import it from './locales/it.json'

const dictionaries: Record<string, Record<string, string>> = {
  'pt-BR': ptBR,
  'en-US': enUS,
  es,
  de,
  fr,
  it,
}

const DEFAULT_LOCALE = 'pt-BR'

function resolveBaseLocale(navLang: string): string {
  const base = (navLang || '').split('-')[0].toLowerCase()
  if (base === 'pt') return 'pt-BR'
  if (base === 'en') return 'en-US'
  if (base === 'es') return 'es'
  if (base === 'de') return 'de'
  if (base === 'fr') return 'fr'
  if (base === 'it') return 'it'
  return DEFAULT_LOCALE
}

function normalizeLocale(candidate?: string | null): string {
  if (!candidate) return ''
  if (dictionaries[candidate]) return candidate
  return resolveBaseLocale(candidate)
}

let activeLocale: string | null = null

export function setCurrentLocale(locale: string): string {
  const normalized = normalizeLocale(locale) || DEFAULT_LOCALE
  activeLocale = normalized
  return normalized
}

/** Single source of truth for the active locale. */
export function getCurrentLocale(): string {
  try {
    if (typeof window !== 'undefined') {
      const hostLocale = (window as any)?.__MOMAI_LOCALE__
      if (hostLocale) return normalizeLocale(String(hostLocale)) || DEFAULT_LOCALE
    }
    if (activeLocale) return activeLocale
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('momai_locale')
      if (saved) return normalizeLocale(saved) || DEFAULT_LOCALE
      const navLang = navigator?.language || ''
      if (navLang) return normalizeLocale(navLang) || DEFAULT_LOCALE
    }
  } catch (err) {
    console.warn('[smarthome-i18n] locale_read_failed', err)
  }
  return activeLocale || DEFAULT_LOCALE
}

export function translateSh(key: string, vars?: Record<string, string | number>, lang?: string): string {
  const locale = lang ? (normalizeLocale(lang) || DEFAULT_LOCALE) : getCurrentLocale()
  const dict = dictionaries[locale] || dictionaries[DEFAULT_LOCALE] || {}
  let text = dict[key] || dictionaries[DEFAULT_LOCALE]?.[key] || key
  if (vars) {
    for (const [varKey, varValue] of Object.entries(vars)) {
      text = text.replaceAll(`{${varKey}}`, String(varValue))
    }
  }
  return text
}

interface SmartHomeI18nContextValue {
  locale: string
  t: (key: string, vars?: Record<string, string | number>) => string
}

const defaultContextValue: SmartHomeI18nContextValue = {
  locale: DEFAULT_LOCALE,
  t: (key, vars) => translateSh(key, vars),
}

const SmartHomeI18nContext = createContext<SmartHomeI18nContextValue>(defaultContextValue)

export function SmartHomeI18nProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useState<string>(getCurrentLocale)

  useEffect(() => {
    const applyLocale = (next: string) => {
      const normalized = setCurrentLocale(next)
      setLocale(normalized)
    }
    const handler = (e: Event) => {
      const ce = e as CustomEvent<{ locale: string }>
      if (ce?.detail?.locale) applyLocale(ce.detail.locale)
    }
    const storageHandler = (e: StorageEvent) => {
      if (e.key === 'momai_locale' && e.newValue) {
        applyLocale(e.newValue)
      }
    }
    window.addEventListener('momai:locale-changed', handler)
    window.addEventListener('storage', storageHandler)
    return () => {
      window.removeEventListener('momai:locale-changed', handler)
      window.removeEventListener('storage', storageHandler)
    }
  }, [])

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>): string => {
      return translateSh(key, vars, locale)
    },
    [locale]
  )

  const value = useMemo(() => ({ locale, t }), [locale, t])

  return (
    <SmartHomeI18nContext.Provider value={value}>
      {children}
    </SmartHomeI18nContext.Provider>
  )
}

export function useSmartHomeI18n(): SmartHomeI18nContextValue {
  return useContext(SmartHomeI18nContext)
}
