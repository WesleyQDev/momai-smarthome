import React from 'react'

/**
 * MomAI Smart Home stylesheet.
 *
 * Design principles:
 * - Zero wireframe borders: depth comes from soft translucent tonal layers
 *   derived strictly from host semantic tokens (`--text-primary`, `--bg-main`,
 *   `--accent`, `--warning`, `--success`, `--error`, `--info`).
 * - Works cleanly across every MomAI theme (dark, light, slate, nous,
 *   midnight, mono, nord, selenized-light, custom) without hardcoded colors.
 * - Solid `--accent` surfaces pair with `--bg-main` foreground for reliable
 *   contrast on both light-accent dark themes and dark-accent light themes.
 */
export const SMART_HOME_CSS = `
  @keyframes shFadeIn {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes shModalOverlayIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }

  @keyframes shModalPop {
    from { opacity: 0; transform: scale(0.95) translateY(6px); }
    to { opacity: 1; transform: scale(1) translateY(0); }
  }

  @keyframes shSpin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  @keyframes shPulseDot {
    0% { transform: scale(1); opacity: 1; box-shadow: 0 0 0 0 rgb(var(--success, 74 222 128) / 0.45); }
    70% { transform: scale(1.06); opacity: 0.85; box-shadow: 0 0 0 6px rgb(var(--success, 74 222 128) / 0); }
    100% { transform: scale(1); opacity: 1; box-shadow: 0 0 0 0 rgb(var(--success, 74 222 128) / 0); }
  }

  @keyframes shPulseDotOffline {
    0% { transform: scale(1); opacity: 1; box-shadow: 0 0 0 0 rgb(var(--error, 248 113 113) / 0.45); }
    70% { transform: scale(1.06); opacity: 0.85; box-shadow: 0 0 0 6px rgb(var(--error, 248 113 113) / 0); }
    100% { transform: scale(1); opacity: 1; box-shadow: 0 0 0 0 rgb(var(--error, 248 113 113) / 0); }
  }

  .sh-spin {
    animation: shSpin 0.9s linear infinite;
  }

  html, body {
    margin: 0;
    padding: 0;
    height: 100%;
    overflow: hidden;
    background: transparent;
  }

  .sh-root {
    --sh-surface: rgb(var(--text-primary, 235 235 240) / 0.042);
    --sh-surface-hover: rgb(var(--text-primary, 235 235 240) / 0.068);
    --sh-surface-active: rgb(var(--text-primary, 235 235 240) / 0.095);
    --sh-surface-recessed: rgb(var(--text-primary, 235 235 240) / 0.075);
    --sh-surface-inset: rgb(var(--text-primary, 235 235 240) / 0.055);
    --sh-hairline: rgb(var(--text-primary, 235 235 240) / 0.085);
    --sh-sheen: inset 0 1px 0 rgb(var(--text-primary, 235 235 240) / 0.05);
    --sh-shadow-soft: 0 10px 30px rgb(var(--bg-sidebar, 20 20 25) / 0.22);
    --sh-ink: rgb(var(--text-primary, 235 235 240));
    --sh-ink-soft: rgb(var(--text-primary, 235 235 240) / 0.72);
    --sh-ink-muted: rgb(var(--text-muted, 160 165 175));
    --sh-accent: rgb(var(--accent, 226 232 240));
    --sh-on-accent: rgb(var(--bg-main, 30 30 35));
    --sh-warm: rgb(var(--warning, 251 191 36));
    --sh-success: rgb(var(--success, 74 222 128));
    --sh-error: rgb(var(--error, 248 113 113));
    --sh-info: rgb(var(--info, 96 165 250));

    background: transparent;
    color: var(--sh-ink);
    height: 100vh;
    overflow-y: auto;
    overflow-x: hidden;
    padding: 24px 28px 28px;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'Segoe UI Variable Text', 'Segoe UI', system-ui, Roboto, sans-serif;
    box-sizing: border-box;
    -webkit-font-smoothing: antialiased;
    animation: shFadeIn 0.26s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .sh-shell {
    max-width: 1240px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
  }

  .sh-root::-webkit-scrollbar {
    width: 6px;
  }
  .sh-root::-webkit-scrollbar-track {
    background: transparent;
  }
  .sh-root::-webkit-scrollbar-thumb {
    background: rgb(var(--text-primary, 235 235 240) / 0.14);
    border-radius: 9999px;
  }
  .sh-root::-webkit-scrollbar-thumb:hover {
    background: rgb(var(--text-primary, 235 235 240) / 0.26);
  }

  /* --------------------------------------------------------------------------
   * Header: single-row, calm, inline status
   * ------------------------------------------------------------------------ */
  .sh-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 16px;
    gap: 14px;
    flex-wrap: wrap;
    min-height: 38px;
  }

  .sh-header-left {
    display: flex;
    align-items: center;
    gap: 11px;
    min-width: 0;
  }

  .sh-logo-icon {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    background: transparent;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    padding: 0;
    box-sizing: border-box;
    flex-shrink: 0;
  }

  .sh-logo-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
    display: block;
  }

  .sh-title-group {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    flex-wrap: wrap;
  }

  .sh-title {
    font-size: 19px;
    font-weight: 600;
    color: var(--sh-ink);
    margin: 0;
    letter-spacing: -0.015em;
    line-height: 1.2;
  }

  .sh-header-meta {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 12px;
    color: var(--sh-ink-muted);
    line-height: 1;
  }

  .sh-meta-count {
    font-variant-numeric: tabular-nums;
    color: var(--sh-ink-soft);
  }

  .sh-actions {
    display: flex;
    align-items: center;
    gap: 4px;
    flex-wrap: wrap;
  }

  .sh-btn {
    background: transparent;
    border: none;
    color: var(--sh-ink-muted);
    padding: 6px 12px;
    border-radius: 9999px;
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
    transition: background 0.16s ease, color 0.16s ease, transform 0.12s ease;
  }
  .sh-btn:hover {
    background: var(--sh-surface-hover);
    color: var(--sh-ink);
  }
  .sh-btn:active {
    transform: scale(0.97);
  }
  .sh-btn:focus-visible {
    outline: 2px solid rgb(var(--accent, 226 232 240) / 0.6);
    outline-offset: 2px;
  }

  .sh-btn-subtle {
    background: var(--sh-surface);
    color: var(--sh-ink-soft);
  }
  .sh-btn-subtle:hover {
    background: var(--sh-surface-hover);
    color: var(--sh-ink);
  }

  .sh-btn-primary {
    background: var(--sh-accent);
    border: none;
    color: var(--sh-on-accent);
    padding: 11px 22px;
    border-radius: 9999px;
    font-size: 13.5px;
    font-weight: 600;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    white-space: nowrap;
    transition: opacity 0.16s ease, transform 0.14s ease;
  }
  .sh-btn-primary:hover {
    opacity: 0.9;
    transform: translateY(-1px);
  }
  .sh-btn-primary:active {
    transform: scale(0.98);
  }
  .sh-btn-primary:focus-visible {
    outline: 2px solid var(--sh-accent);
    outline-offset: 3px;
  }

  .sh-btn-danger {
    background: transparent;
    color: var(--sh-ink-muted);
  }
  .sh-btn-danger:hover {
    background: rgb(var(--error, 248 113 113) / 0.12);
    color: var(--sh-error);
  }

  .sh-badge {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 9px;
    border-radius: 9999px;
    background: rgb(var(--success, 74 222 128) / 0.1);
    color: var(--sh-success);
    font-size: 11.5px;
    font-weight: 500;
    line-height: 1;
  }

  .sh-dot {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--sh-success);
    animation: shPulseDot 2.4s infinite ease-in-out;
    flex-shrink: 0;
  }
  .sh-dot.off {
    background: var(--sh-error);
    animation: none;
  }

  .sh-badge-offline {
    background: rgb(var(--error, 248 113 113) / 0.12);
    color: var(--sh-error);
  }
  .sh-badge-offline .sh-dot {
    background: var(--sh-error);
    animation: shPulseDotOffline 1.8s infinite ease-in-out;
  }

  .sh-badge-stale {
    background: rgb(var(--warning, 251 191 36) / 0.12);
    color: var(--sh-warm);
  }
  .sh-badge-stale .sh-dot {
    background: var(--sh-warm);
    animation: none;
  }

  /* --------------------------------------------------------------------------
   * Filter bar: floating borderless navigation tabs (zero divider lines)
   * ------------------------------------------------------------------------ */
  .sh-tabs-bar {
    display: flex;
    align-items: center;
    gap: 18px;
    overflow-x: auto;
    padding-bottom: 2px;
    margin-bottom: 18px;
    border-bottom: none;
    scrollbar-width: none;
  }
  .sh-tabs-bar::-webkit-scrollbar {
    display: none;
  }

  .sh-tabs-group {
    display: flex;
    align-items: center;
    gap: 2px;
    flex-shrink: 0;
  }

  .sh-tab {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: transparent;
    border: none;
    padding: 6px 11px;
    border-radius: 9px;
    font-size: 12.5px;
    font-weight: 500;
    color: var(--sh-ink-muted);
    cursor: pointer;
    white-space: nowrap;
    transition: color 0.16s ease, background 0.16s ease;
  }
  .sh-tab:hover {
    color: var(--sh-ink);
    background: rgb(var(--text-primary, 235 235 240) / 0.045);
  }
  .sh-tab:focus-visible {
    outline: 2px solid rgb(var(--accent, 226 232 240) / 0.6);
    outline-offset: 2px;
  }
  .sh-tab.active {
    color: var(--sh-ink);
    font-weight: 600;
    background: rgb(var(--text-primary, 235 235 240) / 0.08);
  }

  .sh-tab-count {
    font-size: 11px;
    font-weight: 500;
    color: var(--sh-ink-muted);
    font-variant-numeric: tabular-nums;
  }
  .sh-tab.active .sh-tab-count {
    color: var(--sh-ink-soft);
  }
  .sh-tab--ghost {
    margin-left: auto;
    font-size: 12px;
    opacity: 0.78;
  }
  .sh-tab--ghost:hover,
  .sh-tab--ghost.active {
    opacity: 1;
  }

  /* --------------------------------------------------------------------------
   * Device Sections & Grids
   * ------------------------------------------------------------------------ */
  .sh-section {
    margin-bottom: 16px;
  }

  .sh-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 16px;
    align-items: stretch;
  }

  .sh-grid--compact {
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 14px;
  }

  .sh-grid--sensors {
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 12px;
  }

  /* Base borderless tonal tile: balanced, substantial proportions */
  .sh-card {
    background: var(--sh-surface);
    border: none;
    border-radius: 22px;
    padding: 20px 22px;
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 16px;
    min-height: 174px;
    cursor: pointer;
    box-sizing: border-box;
    box-shadow: var(--sh-sheen);
    overflow: hidden;
    transition: background 0.22s ease, transform 0.18s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.22s ease;
  }
  .sh-card:hover {
    background: var(--sh-surface-hover);
    transform: translateY(-1px);
  }
  .sh-card:active {
    transform: scale(0.992);
  }

  /* Active non-light device: clean subtle tonal lift (zero outer bleed) */
  .sh-card.on {
    background: linear-gradient(
      145deg,
      rgb(var(--accent, 226 232 240) / 0.11) 0%,
      rgb(var(--text-primary, 235 235 240) / 0.05) 68%
    );
    box-shadow: inset 0 1px 0 rgb(var(--accent, 226 232 240) / 0.12);
  }
  .sh-card.on:hover {
    background: linear-gradient(
      145deg,
      rgb(var(--accent, 226 232 240) / 0.15) 0%,
      rgb(var(--text-primary, 235 235 240) / 0.075) 68%
    );
  }

  /* Active light device: crisp internal warm light spill, zero muddy outer smudge */
  .sh-card.light.on {
    background:
      radial-gradient(
        115% 120% at 8% 12%,
        rgb(var(--warning, 251 191 36) / 0.15) 0%,
        rgb(var(--warning, 251 191 36) / 0.04) 48%,
        rgb(var(--text-primary, 235 235 240) / 0.048) 100%
      );
    box-shadow: inset 0 1px 0 rgb(var(--warning, 251 191 36) / 0.18);
  }
  .sh-card.light.on:hover {
    background:
      radial-gradient(
        115% 120% at 8% 12%,
        rgb(var(--warning, 251 191 36) / 0.19) 0%,
        rgb(var(--warning, 251 191 36) / 0.06) 50%,
        rgb(var(--text-primary, 235 235 240) / 0.068) 100%
      );
  }

  /* Compact horizontal tile for switches / scenes / automations */
  .sh-card--compact {
    min-height: 78px;
    padding: 16px 18px;
    border-radius: 18px;
    flex-direction: row;
    align-items: center;
    justify-content: flex-start;
    gap: 14px;
  }
  .sh-card--compact .sh-compact-meta {
    flex: 1;
    min-width: 0;
  }
  .sh-card--compact .sh-name {
    font-size: 13.5px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .sh-card--compact .sh-sub {
    font-size: 11.5px;
  }

  /* Compact sensor tile */
  .sh-card--sensor {
    min-height: 102px;
    padding: 14px 16px;
    border-radius: 16px;
    gap: 10px;
  }

  .sh-card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
  }

  .sh-card-identity {
    display: flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
    flex: 1;
  }

  .sh-card-titles {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .sh-icon {
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--sh-surface-recessed);
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--sh-ink-muted);
    flex-shrink: 0;
    transition: background 0.22s ease, color 0.22s ease, box-shadow 0.22s ease;
  }

  .sh-card.on .sh-icon {
    background: rgb(var(--accent, 226 232 240) / 0.16);
    color: var(--sh-ink);
  }

  .sh-card.light.on .sh-icon {
    background: rgb(var(--warning, 251 191 36) / 0.2);
    color: var(--sh-warm);
    box-shadow: 0 0 18px rgb(var(--warning, 251 191 36) / 0.22);
  }

  .sh-card--compact .sh-icon,
  .sh-card--sensor .sh-icon {
    width: 32px;
    height: 32px;
  }

  /* Tactile borderless toggle switch */
  .sh-toggle {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 10px 10px;
    margin: -10px -10px;
    background: transparent;
    border: none;
    outline: none;
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
    flex-shrink: 0;
  }
  .sh-toggle--pending {
    opacity: 0.65;
  }
  .sh-toggle:active .sh-slider {
    transform: scale(0.95);
  }
  .sh-toggle:focus-visible {
    outline: 2px solid var(--sh-accent);
    outline-offset: 2px;
    border-radius: 9999px;
  }
  .sh-toggle input {
    opacity: 0;
    width: 0;
    height: 0;
    position: absolute;
    pointer-events: none;
  }
  .sh-slider {
    position: relative;
    display: block;
    width: 44px;
    height: 24px;
    background: rgb(var(--text-primary, 235 235 240) / 0.14);
    border: none;
    border-radius: 9999px;
    flex-shrink: 0;
    pointer-events: none;
    transition: background 0.22s cubic-bezier(0.22, 1, 0.36, 1), transform 0.14s ease;
  }
  .sh-slider:before {
    position: absolute;
    content: "";
    height: 18px;
    width: 18px;
    left: 3px;
    top: 3px;
    background: rgb(var(--text-primary, 235 235 240) / 0.72);
    border-radius: 50%;
    transition: transform 0.22s cubic-bezier(0.22, 1, 0.36, 1), background 0.22s ease;
  }
  .sh-toggle--checked .sh-slider,
  input:checked + .sh-slider {
    background: var(--sh-accent);
  }
  .sh-card.light .sh-toggle--checked .sh-slider,
  .sh-card.light input:checked + .sh-slider {
    background: var(--sh-warm);
  }
  .sh-toggle--checked .sh-slider:before,
  input:checked + .sh-slider:before {
    transform: translateX(20px);
    background: var(--sh-on-accent);
  }
  .sh-toggle:hover .sh-slider {
    background: rgb(var(--text-primary, 235 235 240) / 0.22);
  }
  .sh-toggle--checked:hover .sh-slider {
    background: var(--sh-accent);
    filter: brightness(1.06);
  }
  .sh-card.light .sh-toggle--checked:hover .sh-slider {
    background: var(--sh-warm);
    filter: brightness(1.06);
  }

  .sh-body {
    display: flex;
    flex-direction: column;
    gap: 3px;
    min-width: 0;
    margin-top: auto;
  }

  .sh-name {
    font-size: 15px;
    font-weight: 600;
    color: var(--sh-ink);
    margin: 0;
    letter-spacing: -0.015em;
    line-height: 1.25;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sh-sub {
    font-size: 12.5px;
    color: var(--sh-ink-muted);
    margin: 0;
    line-height: 1.3;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sh-card-error {
    margin: 4px 0 0;
    font-size: 11px;
    font-weight: 500;
    color: var(--sh-error);
  }

  .sh-bar-wrap {
    margin-top: 12px;
    display: flex;
    flex-direction: column;
    gap: 7px;
  }

  .sh-bar-label {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    font-size: 11px;
    color: var(--sh-ink-muted);
    font-weight: 500;
    font-variant-numeric: tabular-nums;
  }
  .sh-bar-label.is-on {
    color: var(--sh-ink-soft);
  }
  .sh-bar-value {
    font-weight: 600;
    color: var(--sh-ink-muted);
  }
  .sh-bar-label.is-on .sh-bar-value {
    color: var(--sh-warm);
  }

  .sh-bar {
    position: relative;
    height: 20px;
    display: flex;
    align-items: center;
    cursor: pointer;
    touch-action: none;
    background: transparent;
    overflow: visible;
  }
  .sh-bar-track {
    position: relative;
    width: 100%;
    height: 6px;
    border-radius: 9999px;
    background: rgb(var(--text-primary, 235 235 240) / 0.085);
    pointer-events: none;
    transition: height 0.14s ease, background 0.14s ease;
  }
  .sh-bar:hover .sh-bar-track {
    height: 8px;
    background: rgb(var(--text-primary, 235 235 240) / 0.12);
  }
  .sh-bar--off .sh-bar-track {
    background: rgb(var(--text-primary, 235 235 240) / 0.06);
  }
  .sh-fill {
    height: 100%;
    background: linear-gradient(90deg, rgb(var(--warning, 251 191 36) / 0.72), var(--sh-warm));
    border-radius: 9999px;
    transition: width 0.14s ease, opacity 0.2s ease;
    pointer-events: none;
  }
  .sh-fill--off {
    background: rgb(var(--text-primary, 235 235 240) / 0.18);
    opacity: 0.75;
  }
  .sh-bar-thumb {
    position: absolute;
    top: 50%;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--sh-warm);
    box-shadow: 0 1px 6px rgb(var(--bg-sidebar, 20 20 25) / 0.45), 0 0 0 2px rgb(var(--bg-main, 30 30 35));
    transform: translate(-50%, -50%) scale(0.92);
    transition: transform 0.14s ease, left 0.14s ease, opacity 0.16s ease;
    pointer-events: none;
  }
  .sh-bar:hover .sh-bar-thumb,
  .sh-bar:focus-visible .sh-bar-thumb {
    transform: translate(-50%, -50%) scale(1.1);
  }
  .sh-bar--off .sh-bar-thumb {
    background: rgb(var(--text-primary, 235 235 240) / 0.45);
    opacity: 0;
  }
  .sh-bar--off:hover .sh-bar-thumb,
  .sh-bar--off:focus-visible .sh-bar-thumb {
    opacity: 1;
  }

  /* Climate stepper */
  .sh-temp {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-top: 10px;
  }
  .sh-temp-btn {
    width: 30px;
    height: 30px;
    border-radius: 50%;
    background: var(--sh-surface-recessed);
    border: none;
    color: var(--sh-ink);
    font-size: 16px;
    font-weight: 500;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.15s ease, transform 0.12s ease;
  }
  .sh-temp-btn:hover {
    background: var(--sh-surface-active);
  }
  .sh-temp-btn:active {
    transform: scale(0.92);
  }
  .sh-temp-value {
    font-size: 19px;
    font-weight: 600;
    color: var(--sh-ink);
    font-variant-numeric: tabular-nums;
    letter-spacing: -0.02em;
  }
  .sh-temp-current {
    font-size: 12px;
    color: var(--sh-ink-muted);
    margin-left: auto;
  }

  /* Sensor & specialized card states */
  .sh-sensor-value-wrap {
    margin-top: 2px;
  }
  .sh-sensor-value {
    font-size: 20px;
    font-weight: 600;
    color: var(--sh-ink);
    margin: 0;
    letter-spacing: -0.02em;
    font-variant-numeric: tabular-nums;
  }
  .sh-sensor-secondary {
    font-size: 11.5px;
    color: var(--sh-ink-muted);
    margin: 3px 0 0;
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .sh-cover-state {
    font-size: 12.5px;
    color: var(--sh-ink-soft);
    margin: 6px 0 0;
  }
  .sh-lock-state {
    font-size: 12.5px;
    font-weight: 500;
    margin: 6px 0 0;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .sh-lock-state.is-locked {
    color: var(--sh-success);
  }
  .sh-lock-state.is-unlocked {
    color: var(--sh-error);
  }
  .sh-media-title {
    font-size: 12.5px;
    color: var(--sh-ink-soft);
    margin: 6px 0 0;
    display: flex;
    align-items: center;
    gap: 6px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .sh-binary-state {
    font-size: 12.5px;
    font-weight: 500;
    margin: 4px 0 0;
  }
  .sh-binary-state.is-on {
    color: var(--sh-warm);
  }
  .sh-binary-state.is-off {
    color: var(--sh-ink-muted);
  }

  /* --------------------------------------------------------------------------
   * Ambient Trio (Clock, Sun, Weather): fits cleanly above the fold
   * ------------------------------------------------------------------------ */
  .sh-widgets-grid {
    display: grid;
    grid-template-columns: minmax(195px, 1fr) minmax(220px, 1.15fr) minmax(245px, 1.25fr);
    gap: 16px;
    margin-top: 6px;
    margin-bottom: 10px;
    align-items: stretch;
  }

  .sh-metric-card {
    background: var(--sh-surface);
    border: none;
    border-radius: 22px;
    padding: 22px 24px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 16px;
    min-height: 216px;
    box-sizing: border-box;
    box-shadow: var(--sh-sheen);
  }

  .sh-widget-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
  }
  .sh-widget-title {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    flex: 1;
  }
  .sh-widget-heading {
    min-width: 0;
    flex: 1;
  }
  .sh-widget-heading h3 {
    margin: 0;
    font-size: 13px;
    font-weight: 600;
    line-height: 1.25;
    letter-spacing: -0.01em;
    color: var(--sh-ink);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .sh-widget-heading p {
    margin: 1px 0 0;
    font-size: 11px;
    line-height: 1.3;
    color: var(--sh-ink-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sh-widget-icon {
    width: 24px;
    height: 24px;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    border: none;
    border-radius: 50%;
    background: transparent;
    color: var(--sh-ink-muted);
    margin-left: -2px;
  }
  .sh-widget-icon--clock { color: var(--sh-ink-soft); }
  .sh-widget-icon--sun { color: var(--sh-warm); }
  .sh-widget-icon--weather { color: var(--sh-info); }

  .sh-widget-badge {
    flex: none;
    color: var(--sh-ink-soft);
    font-size: 12px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    padding: 0;
    border: none;
    background: transparent;
  }

  /* Clock */
  .sh-clock-main {
    flex: 1;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 4px;
  }
  .sh-clock-time {
    font-size: clamp(38px, 4vw, 48px);
    font-weight: 300;
    line-height: 1;
    letter-spacing: -0.035em;
    color: var(--sh-ink);
    font-variant-numeric: tabular-nums;
  }
  .sh-clock-date {
    font-size: 12.5px;
    color: var(--sh-ink-muted);
    margin: 0;
  }
  .sh-clock-foot {
    display: flex;
    align-items: center;
    gap: 7px;
    color: var(--sh-ink-muted);
    font-size: 11.5px;
    line-height: 1.3;
    font-variant-numeric: tabular-nums;
  }
  .sh-status-dot {
    width: 6px;
    height: 6px;
    flex: none;
    border-radius: 50%;
    background: var(--sh-ink-muted);
    opacity: 0.55;
  }
  .sh-clock-foot.is-on .sh-status-dot {
    background: var(--sh-success);
    opacity: 1;
  }

  /* Sun: clean full-width horizon arc */
  .sh-sun-widget {
    background: linear-gradient(
      180deg,
      rgb(var(--warning, 251 191 36) / 0.055) 0%,
      rgb(var(--text-primary, 235 235 240) / 0.042) 60%
    );
  }
  .sh-sun-body {
    flex: 1;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    min-height: 82px;
    padding: 0;
  }
  .sh-sun-arc-svg {
    display: block;
    width: 100%;
    max-height: 98px;
    overflow: visible;
  }
  .sh-sun-track {
    fill: none;
    stroke: rgb(var(--text-primary, 235 235 240) / 0.14);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-dasharray: 2 6;
  }
  .sh-sun-progress {
    fill: none;
    stroke-width: 2.6;
    stroke-linecap: round;
    transition: stroke-dashoffset 0.6s ease;
  }
  .sh-sun-horizon {
    stroke: rgb(var(--text-primary, 235 235 240) / 0.12);
    stroke-width: 1;
  }
  .sh-sun-area {
    opacity: 0.14;
  }
  .sh-sun-halo {
    fill: rgb(var(--warning, 251 191 36) / 0.24);
  }
  .sh-sun-halo-outer {
    fill: rgb(var(--warning, 251 191 36) / 0.09);
  }
  .sh-sun-dot {
    fill: var(--sh-warm);
  }
  .sh-sun-moon {
    fill: var(--sh-accent);
  }
  .sh-sun-moon-cut {
    fill: rgb(var(--bg-main, 30 30 35));
  }

  .sh-sun-times {
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
    gap: 16px;
    padding: 0 2px;
    border: none;
    background: transparent;
  }
  .sh-sun-time {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .sh-sun-time:last-child {
    align-items: flex-end;
  }
  .sh-sun-time-label {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    color: var(--sh-ink-muted);
    font-size: 11px;
    line-height: 1.2;
  }
  .sh-sun-time-icon {
    display: inline-flex;
    color: var(--sh-warm);
  }
  .sh-sun-time-val {
    color: var(--sh-ink);
    font-size: 13px;
    font-weight: 600;
    line-height: 1.2;
    font-variant-numeric: tabular-nums;
  }

  /* Weather */
  .sh-weather-temp {
    color: var(--sh-ink);
    font-size: clamp(36px, 3.7vw, 46px);
    font-weight: 300;
    line-height: 1;
    letter-spacing: -0.035em;
    font-variant-numeric: tabular-nums;
  }
  .sh-weather-temp span {
    margin-left: 2px;
    color: var(--sh-ink-muted);
    font-size: 0.44em;
    font-weight: 400;
    letter-spacing: 0;
    vertical-align: super;
  }
  .sh-weather-details {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 10px 14px;
    margin-top: auto;
    padding: 0;
    border: none;
    background: transparent;
  }
  .sh-weather-detail {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .sh-weather-detail strong {
    color: var(--sh-ink);
    font-size: 12px;
    font-weight: 600;
    line-height: 1.2;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .sh-weather-detail-unit {
    font-size: 10px;
    font-weight: 500;
    color: var(--sh-ink-soft);
    margin-left: 1px;
  }
  .sh-weather-detail-label {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    color: var(--sh-ink-muted);
    font-size: 10.5px;
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .sh-weather-detail-icon {
    display: inline-flex;
    color: var(--sh-ink-muted);
    flex-shrink: 0;
  }

  /* --------------------------------------------------------------------------
   * Empty State
   * ------------------------------------------------------------------------ */
  .sh-empty {
    background: var(--sh-surface);
    border: none;
    border-radius: 22px;
    padding: 52px 24px;
    text-align: center;
    margin-bottom: 24px;
  }
  .sh-empty-icon {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    background: var(--sh-surface-recessed);
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--sh-ink-muted);
    margin: 0 auto 14px;
  }
  .sh-empty-title {
    font-size: 16px;
    font-weight: 600;
    margin: 0 0 6px;
    color: var(--sh-ink);
  }
  .sh-empty-desc {
    font-size: 13px;
    color: var(--sh-ink-muted);
    max-width: 380px;
    margin: 0 auto;
    line-height: 1.5;
  }

  /* --------------------------------------------------------------------------
   * Auth / Connection Screen (borderless calm layout)
   * ------------------------------------------------------------------------ */
  .sh-auth {
    display: flex;
    justify-content: center;
    align-items: center;
    min-height: calc(100vh - 64px);
    padding: 0;
  }

  .sh-auth-card {
    background: var(--sh-surface);
    border: none;
    border-radius: 28px;
    padding: 36px 40px;
    max-width: 780px;
    width: 100%;
    display: grid;
    grid-template-columns: 1.1fr 1fr;
    gap: 36px;
    align-items: center;
    box-shadow: var(--sh-sheen), var(--sh-shadow-soft);
    box-sizing: border-box;
    text-align: left;
  }

  .sh-auth-left {
    display: flex;
    flex-direction: column;
    justify-content: center;
  }

  .sh-auth-icon {
    width: 52px;
    height: 52px;
    margin: 0 0 18px;
    background: var(--sh-surface-recessed);
    border: none;
    border-radius: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--sh-ink);
  }
  .sh-auth-icon--image {
    overflow: hidden;
    padding: 7px;
  }
  .sh-auth-icon-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  .sh-auth-title {
    font-size: 24px;
    font-weight: 600;
    color: var(--sh-ink);
    margin: 0 0 8px;
    letter-spacing: -0.03em;
  }

  .sh-auth-sub {
    font-size: 13.5px;
    color: var(--sh-ink-muted);
    line-height: 1.55;
    margin: 0 0 22px;
  }

  .sh-auth-feats-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }

  .sh-auth-feat-item {
    display: flex;
    align-items: center;
    gap: 9px;
    background: var(--sh-surface-inset);
    border: none;
    padding: 10px 12px;
    border-radius: 14px;
    font-size: 12px;
    color: var(--sh-ink-soft);
    font-weight: 500;
  }

  .sh-auth-feat-icon-box {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: var(--sh-surface-recessed);
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--sh-ink);
    flex-shrink: 0;
  }

  .sh-auth-form {
    display: flex;
    flex-direction: column;
    gap: 15px;
    background: var(--sh-surface-inset);
    padding: 24px;
    border-radius: 22px;
    border: none;
  }

  .sh-auth-input-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .sh-auth-label {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 12px;
    font-weight: 500;
    color: var(--sh-ink-soft);
  }

  .sh-auth-input,
  .sh-input {
    width: 100%;
    background: rgb(var(--bg-main, 30 30 35) / 0.72);
    border: none;
    border-radius: 12px;
    padding: 11px 14px;
    color: var(--sh-ink);
    font-size: 13.5px;
    box-sizing: border-box;
    outline: none;
    box-shadow: inset 0 0 0 1px transparent;
    transition: box-shadow 0.16s ease, background 0.16s ease;
  }
  .sh-input {
    margin-top: 6px;
  }
  .sh-auth-input:focus,
  .sh-input:focus {
    background: rgb(var(--bg-main, 30 30 35) / 0.92);
    box-shadow: inset 0 0 0 1.5px rgb(var(--accent, 226 232 240) / 0.55);
  }

  .sh-label {
    display: block;
    font-size: 12.5px;
    font-weight: 500;
    color: var(--sh-ink-soft);
    margin-top: 16px;
  }

  .sh-auth-submit {
    width: 100%;
    padding: 12px 18px;
    font-size: 13.5px;
    margin-top: 4px;
  }

  .sh-password-field {
    position: relative;
    width: 100%;
  }
  .sh-password-input {
    padding-right: 40px;
  }
  .sh-password-toggle {
    position: absolute;
    right: 10px;
    top: 50%;
    transform: translateY(-50%);
    background: none;
    border: none;
    color: var(--sh-ink-muted);
    cursor: pointer;
    padding: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 6px;
    transition: color 0.15s ease;
  }
  .sh-password-toggle:hover {
    color: var(--sh-ink);
  }
  .sh-password-toggle:focus-visible {
    outline: 2px solid var(--sh-accent);
    outline-offset: 2px;
  }

  .sh-error-text {
    color: var(--sh-error);
    font-size: 12.5px;
    margin-top: 12px;
  }
  .sh-error-box {
    background: rgb(var(--error, 248 113 113) / 0.12);
    border: none;
    border-radius: 12px;
    padding: 10px 12px;
    color: var(--sh-error);
    font-size: 12px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .sh-muted-text {
    color: var(--sh-ink-muted);
  }
  .sh-auth-loading-text {
    color: var(--sh-ink-muted);
  }

  /* --------------------------------------------------------------------------
   * Modals & Floating Device Control Panel
   * ------------------------------------------------------------------------ */
  .sh-modal-overlay {
    position: fixed;
    inset: 0;
    background: rgb(var(--bg-sidebar, 20 20 25) / 0.58);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 9999;
    padding: 20px;
    animation: shModalOverlayIn 0.14s ease-out;
  }

  .sh-modal-dialog {
    animation: shModalPop 0.16s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .sh-modal-dialog .sh-modal-detail {
    height: auto;
    min-height: 430px;
    max-height: calc(100vh - 48px);
  }

  .sh-modal {
    background: rgb(var(--bg-main, 30 30 35));
    border: none;
    border-radius: 26px;
    padding: 28px 30px;
    max-width: 440px;
    width: 100%;
    box-shadow: var(--sh-sheen), 0 24px 60px rgb(var(--bg-sidebar, 20 20 25) / 0.5);
  }

  .sh-modal-title {
    font-size: 19px;
    font-weight: 600;
    margin: 0 0 6px;
    color: var(--sh-ink);
    letter-spacing: -0.02em;
  }
  .sh-modal-desc {
    font-size: 13px;
    color: var(--sh-ink-muted);
    margin: 0 0 18px;
    line-height: 1.5;
  }
  .sh-modal-actions {
    display: flex;
    gap: 10px;
    margin-top: 22px;
    justify-content: flex-end;
  }

  .sh-modal-detail {
    background: rgb(var(--bg-main, 30 30 35));
    color: rgb(var(--text-primary, 235 235 240));
    border: none;
    border-radius: 28px;
    padding: 24px 20px 22px;
    max-width: 100%;
    width: 100%;
    height: 100%;
    position: relative;
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    overflow: hidden;
    box-shadow: inset 0 1px 0 rgb(var(--text-primary, 235 235 240) / 0.08), 0 24px 60px rgb(var(--bg-sidebar, 20 20 25) / 0.5);
    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', system-ui, Roboto, sans-serif;
  }

  .sh-modal-close-btn {
    position: absolute;
    top: 16px;
    right: 16px;
    background: rgb(var(--text-primary, 235 235 240) / 0.08);
    border: none;
    color: rgb(var(--text-primary, 235 235 240) / 0.72);
    width: 32px;
    height: 32px;
    border-radius: 50%;
    cursor: pointer !important;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 13px;
    -webkit-app-region: no-drag !important;
    z-index: 99999 !important;
    pointer-events: auto !important;
    transition: background 0.15s ease, color 0.15s ease, transform 0.15s ease;
  }
  .sh-modal-close-btn:hover {
    background: rgb(var(--error, 248 113 113) / 0.2) !important;
    color: rgb(var(--error, 248 113 113)) !important;
    transform: scale(1.06);
  }

  .sh-light-readout {
    font-size: 42px;
    font-weight: 300;
    color: rgb(var(--text-primary, 235 235 240));
    text-align: center;
    margin-top: 6px;
    line-height: 1;
    letter-spacing: -0.04em;
    font-variant-numeric: tabular-nums;
  }
  .sh-light-subreadout {
    font-size: 12.5px;
    color: rgb(var(--text-muted, 160 165 175));
    text-align: center;
    margin-bottom: 16px;
    font-weight: 400;
    margin-top: 4px;
  }

  .sh-pill-slider-container {
    width: 112px;
    height: 214px;
    border-radius: 56px;
    background: rgb(var(--text-primary, 235 235 240) / 0.08);
    border: none;
    margin: 0 auto 18px;
    position: relative;
    overflow: hidden;
    cursor: pointer;
    touch-action: none;
    user-select: none;
    -webkit-app-region: no-drag !important;
    pointer-events: auto !important;
  }
  .sh-pill-slider-fill {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    border-radius: 0 0 56px 56px;
    transition: background 0.2s ease;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    -webkit-app-region: no-drag !important;
    pointer-events: auto !important;
  }
  .sh-pill-handle {
    width: 30px;
    height: 4px;
    background: rgb(var(--bg-main, 30 30 35) / 0.35);
    border-radius: 9999px;
    margin-top: 10px;
    -webkit-app-region: no-drag !important;
  }

  .sh-pill-slider-fill--brightness-on {
    background: linear-gradient(to top, rgb(var(--warning, 251 191 36) / 0.85), rgb(var(--warning, 251 191 36)));
  }
  .sh-pill-slider-fill--brightness-off {
    background: rgb(var(--text-primary, 235 235 240) / 0.14);
  }
  .sh-pill-slider-fill--temp {
    background: linear-gradient(
      to top,
      rgb(var(--info, 96 165 250) / 0.75) 0%,
      rgb(var(--text-primary, 235 235 240) / 0.85) 45%,
      rgb(var(--warning, 251 191 36)) 100%
    );
  }

  .sh-light-ctrl-bar {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 6px;
    background: rgb(var(--text-primary, 235 235 240) / 0.07);
    padding: 5px;
    border-radius: 9999px;
    margin: 0 auto 6px;
    width: fit-content;
    border: none;
    -webkit-app-region: no-drag !important;
    pointer-events: auto !important;
  }
  .sh-light-ctrl-btn {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    border: none;
    background: transparent;
    color: rgb(var(--text-muted, 160 165 175));
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.15s ease, color 0.15s ease, transform 0.12s ease;
    -webkit-app-region: no-drag !important;
    pointer-events: auto !important;
  }
  .sh-light-ctrl-btn:hover {
    background: rgb(var(--text-primary, 235 235 240) / 0.08);
    color: rgb(var(--text-primary, 235 235 240));
  }
  .sh-light-ctrl-btn.active {
    background: rgb(var(--bg-main, 30 30 35));
    color: rgb(var(--text-primary, 235 235 240));
    box-shadow: 0 2px 8px rgb(var(--bg-sidebar, 20 20 25) / 0.35);
  }
  .sh-light-ctrl-btn--power.active {
    background: rgb(var(--warning, 251 191 36));
    color: rgb(var(--bg-main, 30 30 35));
  }
  .sh-light-ctrl-btn svg {
    pointer-events: none;
  }

  .sh-color-wheel {
    width: 200px;
    height: 200px;
    border-radius: 50%;
    margin: 4px auto 14px;
    position: relative;
    background: conic-gradient(red, yellow, lime, cyan, blue, magenta, red);
    mask-image: radial-gradient(circle, white 100%, transparent 100%);
    cursor: crosshair;
    touch-action: none;
    -webkit-app-region: no-drag !important;
    pointer-events: auto !important;
  }
  .sh-color-wheel::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(255,255,255,0) 80%);
    -webkit-app-region: no-drag !important;
  }
  .sh-color-wheel-handle {
    position: absolute;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    border: 2.5px solid white;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
    transform: translate(-50%, -50%);
    pointer-events: none;
    z-index: 10;
  }
  .sh-color-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 12px;
    max-width: 244px;
    margin: 0 auto;
    justify-items: center;
    -webkit-app-region: no-drag !important;
  }
  .sh-color-circle {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: none;
    cursor: pointer;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.22);
    transition: transform 0.14s ease, box-shadow 0.14s ease;
    -webkit-app-region: no-drag !important;
    pointer-events: auto !important;
  }
  .sh-color-circle:hover {
    transform: scale(1.08);
    box-shadow: 0 0 0 2px rgb(var(--text-primary, 235 235 240) / 0.8);
  }

  /* Remote control */
  .sh-remote-header {
    margin-bottom: 18px;
    padding-right: 36px;
  }
  .sh-remote-pill-tag {
    display: inline-block;
    font-size: 11px;
    font-weight: 500;
    color: rgb(var(--text-muted, 160 165 175));
    margin-bottom: 4px;
  }
  .sh-remote-title {
    font-size: 20px;
    font-weight: 600;
    color: rgb(var(--text-primary, 235 235 240));
    margin: 0 0 3px;
    letter-spacing: -0.02em;
  }
  .sh-remote-state {
    font-size: 12px;
    color: rgb(var(--text-muted, 160 165 175));
    margin: 0;
  }

  .sh-dpad-ring {
    width: 184px;
    height: 184px;
    border-radius: 50%;
    background: rgb(var(--text-primary, 235 235 240) / 0.06);
    border: none;
    margin: 0 auto 22px;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    -webkit-app-region: no-drag !important;
    pointer-events: auto !important;
  }
  .sh-dpad-btn {
    position: absolute;
    background: none;
    border: none;
    color: rgb(var(--text-primary, 235 235 240) / 0.72);
    font-size: 13px;
    cursor: pointer;
    width: 48px;
    height: 48px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: transform 0.1s ease, color 0.12s ease;
    border-radius: 50%;
    user-select: none;
    -webkit-app-region: no-drag !important;
    pointer-events: auto !important;
  }
  .sh-dpad-btn:hover {
    color: rgb(var(--text-primary, 235 235 240));
    transform: scale(1.14);
  }
  .sh-dpad-btn:active {
    transform: scale(0.9);
  }
  .sh-dpad-btn.up { top: 4px; }
  .sh-dpad-btn.down { bottom: 4px; }
  .sh-dpad-btn.left { left: 4px; }
  .sh-dpad-btn.right { right: 4px; }
  .sh-dpad-center {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    background: rgb(var(--text-primary, 235 235 240) / 0.1);
    border: none;
    color: rgb(var(--text-primary, 235 235 240));
    font-size: 13.5px;
    font-weight: 600;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: transform 0.1s ease, background 0.15s ease, color 0.15s ease;
    user-select: none;
    -webkit-app-region: no-drag !important;
    pointer-events: auto !important;
  }
  .sh-dpad-center:hover {
    background: rgb(var(--accent, 226 232 240));
    color: rgb(var(--bg-main, 30 30 35));
    transform: scale(1.04);
  }
  .sh-dpad-center:active {
    transform: scale(0.92);
  }

  .sh-remote-actions-row {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 8px;
    margin-bottom: 18px;
    flex-wrap: nowrap;
    -webkit-app-region: no-drag !important;
    pointer-events: auto !important;
  }
  .sh-remote-action-btn {
    width: 42px;
    height: 42px;
    border-radius: 50%;
    background: rgb(var(--text-primary, 235 235 240) / 0.08);
    border: none;
    color: rgb(var(--text-primary, 235 235 240));
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    transition: transform 0.1s ease, background 0.15s ease, color 0.15s ease;
    user-select: none;
    -webkit-app-region: no-drag !important;
    pointer-events: auto !important;
  }
  .sh-remote-action-btn:hover,
  .sh-remote-action-btn.active {
    background: rgb(var(--accent, 226 232 240));
    color: rgb(var(--bg-main, 30 30 35));
  }
  .sh-remote-action-btn:active {
    transform: scale(0.9);
  }
  .sh-remote-action-btn.youtube-pill {
    width: auto;
    height: 42px;
    padding: 0 10px;
    border-radius: 12px;
    background: white;
    border: none;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: transform 0.1s ease;
    user-select: none;
    -webkit-app-region: no-drag !important;
    pointer-events: auto !important;
  }
  .sh-remote-action-btn.youtube-pill:hover {
    transform: scale(1.04);
    background: white;
  }
  .sh-remote-action-btn.power {
    background: rgb(var(--error, 248 113 113) / 0.18) !important;
    color: rgb(var(--error, 248 113 113)) !important;
    border: none !important;
  }
  .sh-remote-action-btn.power:hover {
    background: rgb(var(--error, 248 113 113)) !important;
    color: rgb(var(--bg-main, 30 30 35)) !important;
  }

  .sh-input-selector-popover {
    background: rgb(var(--text-primary, 235 235 240) / 0.08);
    border: none;
    border-radius: 16px;
    padding: 10px;
    margin: 0 auto 16px;
    max-width: 300px;
    animation: shFadeIn 0.18s ease-out;
    -webkit-app-region: no-drag !important;
    pointer-events: auto !important;
  }
  .sh-input-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 6px;
    -webkit-app-region: no-drag !important;
  }
  .sh-input-chip {
    background: rgb(var(--text-primary, 235 235 240) / 0.07);
    border: none;
    border-radius: 10px;
    padding: 9px 8px;
    color: rgb(var(--text-primary, 235 235 240));
    font-size: 12px;
    font-weight: 500;
    cursor: pointer;
    display: flex;
    align-items: center;
    gap: 6px;
    justify-content: center;
    transition: background 0.14s ease, color 0.14s ease;
    user-select: none;
    -webkit-app-region: no-drag !important;
    pointer-events: auto !important;
  }
  .sh-input-chip:hover {
    background: rgb(var(--accent, 226 232 240));
    color: rgb(var(--bg-main, 30 30 35));
  }

  .sh-remote-media-row,
  .sh-remote-vol-row {
    display: flex;
    justify-content: center;
    gap: 10px;
    margin-bottom: 10px;
    -webkit-app-region: no-drag !important;
    pointer-events: auto !important;
  }
  .sh-volume-control {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    -webkit-app-region: no-drag !important;
    pointer-events: auto !important;
  }
  .sh-volume-feedback {
    position: absolute;
    left: 50%;
    bottom: calc(100% + 8px);
    min-width: 46px;
    padding: 5px 9px;
    box-sizing: border-box;
    border-radius: 9999px;
    background: rgb(var(--text-primary, 235 235 240));
    color: rgb(var(--bg-main, 30 30 35));
    font-size: 11.5px;
    font-weight: 600;
    line-height: 1;
    text-align: center;
    white-space: nowrap;
    pointer-events: none;
    z-index: 5;
    opacity: 0;
    visibility: hidden;
    transform: translate(-50%, 4px) scale(0.92);
    transition: opacity 0.16s ease-out, transform 0.16s ease-out, visibility 0.16s;
  }
  .sh-volume-control:hover .sh-volume-feedback,
  .sh-volume-feedback.active {
    opacity: 1;
    visibility: visible;
    transform: translate(-50%, 0) scale(1);
  }
  .sh-remote-icon-btn {
    width: 42px;
    height: 42px;
    border-radius: 50%;
    background: rgb(var(--text-primary, 235 235 240) / 0.08);
    border: none;
    color: rgb(var(--text-primary, 235 235 240));
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: transform 0.1s ease, background 0.15s ease, color 0.15s ease;
    user-select: none;
    -webkit-app-region: no-drag !important;
    pointer-events: auto !important;
  }
  .sh-remote-icon-btn:hover {
    background: rgb(var(--text-primary, 235 235 240) / 0.15);
    transform: scale(1.06);
  }
  .sh-remote-icon-btn.main {
    background: rgb(var(--accent, 226 232 240));
    color: rgb(var(--bg-main, 30 30 35));
  }
  .sh-remote-icon-btn.main:hover {
    opacity: 0.9;
  }

  /* Generic device detail panel */
  .sh-detail-head {
    text-align: center;
    margin-bottom: 18px;
  }
  .sh-detail-room {
    font-size: 12px;
    color: rgb(var(--text-muted, 160 165 175));
    font-weight: 500;
  }
  .sh-detail-title {
    font-size: 20px;
    font-weight: 600;
    color: rgb(var(--text-primary, 235 235 240));
    margin: 4px 0 0;
    letter-spacing: -0.02em;
  }
  .sh-detail-sub {
    font-size: 12.5px;
    color: rgb(var(--text-muted, 160 165 175));
    margin: 4px 0 0;
  }
  .sh-detail-icon {
    width: 56px;
    height: 56px;
    border-radius: 50%;
    margin: 0 auto 12px;
    background: rgb(var(--text-primary, 235 235 240) / 0.08);
    color: rgb(var(--text-primary, 235 235 240));
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .sh-detail-status-card {
    background: rgb(var(--text-primary, 235 235 240) / 0.055);
    border: none;
    border-radius: 18px;
    padding: 16px 18px;
    margin-bottom: 20px;
  }
  .sh-detail-status-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 5px 0;
  }
  .sh-detail-status-label {
    font-size: 12.5px;
    color: rgb(var(--text-muted, 160 165 175));
  }
  .sh-detail-status-value {
    font-size: 13.5px;
    font-weight: 600;
    color: rgb(var(--text-primary, 235 235 240));
    font-variant-numeric: tabular-nums;
  }
  .sh-detail-status-value.is-on {
    color: rgb(var(--success, 74 222 128));
  }
  .sh-detail-status-value.is-off {
    color: rgb(var(--text-muted, 160 165 175));
  }
  .sh-detail-status-value.is-accent {
    color: rgb(var(--accent, 226 232 240));
  }
  .sh-detail-power-btn {
    width: 100%;
    justify-content: center;
    padding: 13px 20px;
    font-size: 14px;
  }

  .sh-inline-status,
  .sh-inline-error {
    border-radius: 12px;
    padding: 7px 12px;
    font-size: 11.5px;
    font-weight: 500;
    margin-bottom: 10px;
    text-align: center;
    border: none;
  }
  .sh-inline-status {
    background: rgb(var(--warning, 251 191 36) / 0.14);
    color: rgb(var(--warning, 251 191 36));
  }
  .sh-inline-error {
    background: rgb(var(--error, 248 113 113) / 0.14);
    color: rgb(var(--error, 248 113 113));
  }

  .sh-pill-slider-container.is-disabled,
  .sh-color-wheel.is-disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .sh-content-inner {
    transition: opacity 0.25s ease, filter 0.25s ease;
  }
  .sh-content-inner.is-offline {
    opacity: 0.42;
    filter: saturate(0.35);
    pointer-events: none;
    user-select: none;
  }
  .sh-content-inner.is-stale {
    filter: saturate(0.75);
  }

  .sh-card:focus-visible,
  .sh-bar:focus-visible,
  .sh-pill-slider-container:focus-visible,
  .sh-color-wheel:focus-visible {
    outline: 2px solid rgb(var(--accent, 226 232 240) / 0.7);
    outline-offset: 2px;
  }

  .sh-remote-action-btn:disabled,
  .sh-remote-icon-btn:disabled,
  .sh-dpad-btn:disabled,
  .sh-dpad-center:disabled,
  .sh-input-chip:disabled,
  .sh-light-ctrl-btn:disabled,
  .sh-color-circle:disabled,
  .sh-btn-primary:disabled,
  .sh-btn:disabled,
  .sh-temp-btn:disabled,
  .sh-toggle:disabled {
    opacity: 0.45;
    cursor: not-allowed;
    transform: none;
  }

  .sh-panel-empty {
    justify-content: center;
    align-items: center;
    text-align: center;
  }
  .sh-panel-empty-text {
    font-size: 13.5px;
    color: rgb(var(--text-muted, 160 165 175));
    margin: 20px 0 0;
  }

  /* --------------------------------------------------------------------------
   * Responsive
   * ------------------------------------------------------------------------ */
  @media (max-width: 720px) {
    .sh-widgets-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .sh-widgets-grid > :last-child:nth-child(odd) {
      grid-column: span 2;
    }
  }

  @media (max-width: 560px) {
    .sh-root {
      padding: 16px 14px 24px;
    }
    .sh-header {
      margin-bottom: 12px;
    }
    .sh-title {
      font-size: 18px;
    }
    .sh-tabs-bar {
      margin-bottom: 14px;
    }
    .sh-grid {
      grid-template-columns: 1fr;
    }
    .sh-grid--compact {
      grid-template-columns: 1fr;
    }
    .sh-widgets-grid {
      grid-template-columns: 1fr;
    }
    .sh-widgets-grid > :last-child:nth-child(odd) {
      grid-column: auto;
    }
    .sh-auth-card {
      grid-template-columns: 1fr;
      gap: 22px;
      padding: 26px 24px;
      max-width: 440px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .sh-root,
    .sh-modal-overlay,
    .sh-input-selector-popover,
    .sh-spin,
    .sh-dot {
      animation: none !important;
    }
    .sh-card,
    .sh-slider,
    .sh-slider:before,
    .sh-fill,
    .sh-sun-progress {
      transition: none !important;
    }
  }
`

export function SmartHomeStyles() {
  return React.createElement('style', null, SMART_HOME_CSS)
}
