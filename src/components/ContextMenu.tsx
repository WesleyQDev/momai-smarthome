import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

export interface ContextMenuOption {
  id?: string
  label: string
  shortcut?: string
  onClick: () => void
  danger?: boolean
  disabled?: boolean
}

export interface ContextMenuProps {
  x: number
  y: number
  items: ContextMenuOption[]
  onClose: () => void
  className?: string
  minWidth?: number
}

export default function ContextMenu({
  x,
  y,
  items,
  onClose,
  className = '',
  minWidth = 140
}: ContextMenuProps): React.ReactElement | null {
  const menuRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([])
  const [pos, setPos] = useState({ top: y, left: x })

  useLayoutEffect(() => {
    if (!menuRef.current) return
    const rect = menuRef.current.getBoundingClientRect()
    const padding = 8

    let adjustedX = x
    let adjustedY = y

    if (adjustedX + rect.width > window.innerWidth - padding) {
      adjustedX = Math.max(padding, window.innerWidth - rect.width - padding)
    }

    if (adjustedY + rect.height > window.innerHeight - padding) {
      adjustedY = Math.max(padding, window.innerHeight - rect.height - padding)
    }

    setPos({ top: adjustedY, left: adjustedX })
  }, [x, y, items.length])

  useEffect(() => {
    const firstEnabled = itemRefs.current.find((el) => el && !el.disabled)
    firstEnabled?.focus()
  }, [])

  useEffect(() => {
    let active = true

    const handleClickOutside = (event: MouseEvent) => {
      if (!active) return
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose()
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    }

    const timer = setTimeout(() => {
      if (!active) return
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('contextmenu', handleClickOutside)
      document.addEventListener('keydown', handleKeyDown)
    }, 50)

    return () => {
      active = false
      clearTimeout(timer)
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('contextmenu', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [onClose])

  if (!items || items.length === 0) return null

  const focusByOffset = (offset: number) => {
    const enabled = itemRefs.current.filter((el): el is HTMLButtonElement => Boolean(el && !el.disabled))
    if (enabled.length === 0) return
    const currentIndex = enabled.findIndex((el) => el === document.activeElement)
    const nextIndex = currentIndex < 0
      ? (offset > 0 ? 0 : enabled.length - 1)
      : (currentIndex + offset + enabled.length) % enabled.length
    enabled[nextIndex]?.focus()
  }

  const handleMenuKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      focusByOffset(1)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      focusByOffset(-1)
    } else if (event.key === 'Home') {
      event.preventDefault()
      focusByOffset(1)
    } else if (event.key === 'End') {
      event.preventDefault()
      focusByOffset(-1)
    }
  }

  const content = (
    <div
      ref={menuRef}
      role="menu"
      aria-orientation="vertical"
      className={`fixed z-[9999] bg-card/95 backdrop-blur-md border border-border/80 rounded-lg shadow-xl p-1 select-none animate-in fade-in zoom-in-95 duration-100 ${className}`}
      style={{
        top: `${pos.top}px`,
        left: `${pos.left}px`,
        minWidth: `${minWidth}px`,
        WebkitAppRegion: 'no-drag'
      } as React.CSSProperties}
      onClick={(e) => e.stopPropagation()}
      onContextMenu={(e) => {
        e.preventDefault()
        e.stopPropagation()
      }}
      onKeyDown={handleMenuKeyDown}
    >
      <div className="flex flex-col gap-0.5">
        {items.map((item, idx) => {
          if (item.disabled) {
            return (
              <div
                key={item.id || idx}
                role="menuitem"
                aria-disabled="true"
                className="flex items-center justify-between gap-3 px-3 py-1.5 text-xs text-text-muted/40 cursor-not-allowed rounded-md select-none"
              >
                <span className="truncate">{item.label}</span>
                {item.shortcut && (
                  <span className="text-[10px] text-text-muted/30 font-mono tracking-wider shrink-0 ml-2">
                    {item.shortcut}
                  </span>
                )}
              </div>
            )
          }

          return (
            <button
              key={item.id || idx}
              ref={(el) => {
                itemRefs.current[idx] = el
              }}
              type="button"
              role="menuitem"
              onClick={() => {
                item.onClick()
                onClose()
              }}
              className={`flex items-center justify-between gap-3 px-3 py-1.5 text-xs rounded-md transition-colors cursor-pointer text-left w-full group focus:outline-none focus:bg-input/80 ${
                item.danger
                  ? 'text-red-500 hover:bg-red-500/10 hover:text-red-400 focus:text-red-400'
                  : 'text-text hover:bg-input/80 hover:text-accent focus:text-accent'
              }`}
            >
              <span className="truncate">{item.label}</span>
              {item.shortcut && (
                <span className="text-[10px] text-text-muted/60 group-hover:text-accent/80 font-mono tracking-wider shrink-0 ml-2">
                  {item.shortcut}
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )

  if (typeof document !== 'undefined') {
    return createPortal(content, document.body)
  }

  return content
}
