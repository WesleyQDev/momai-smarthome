import React from 'react'

export const SMART_HOME_CSS = `
  @keyframes shFadeIn {
    from { opacity: 0; transform: translateY(6px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @keyframes shPulseDot {
    0% { transform: scale(1); opacity: 1; box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.6); }
    70% { transform: scale(1.1); opacity: 0.8; box-shadow: 0 0 0 6px rgba(16, 185, 129, 0); }
    100% { transform: scale(1); opacity: 1; box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.6); }
  }

  @keyframes shPulseDotOffline {
    0% { transform: scale(1); opacity: 1; box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.55); }
    70% { transform: scale(1.1); opacity: 0.8; box-shadow: 0 0 0 6px rgba(239, 68, 68, 0); }
    100% { transform: scale(1); opacity: 1; box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.55); }
  }

  .sh-spin {
    animation: none;
  }

  html, body {
    margin: 0; padding: 0; height: 100%; overflow: hidden;
    background: transparent;
  }

  /* Extension Background: Inherits standard MomAI background cleanly */
  .sh-root {
    background: transparent;
    color: rgb(var(--text-primary, 235 235 240));
    height: 100vh; overflow-y: auto; overflow-x: hidden;
    padding: 24px 30px;
    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, sans-serif;
    box-sizing: border-box;
    animation: shFadeIn 0.25s ease-out;
  }

  .sh-root::-webkit-scrollbar {
    width: 6px;
  }
  .sh-root::-webkit-scrollbar-track {
    background: transparent;
  }
  .sh-root::-webkit-scrollbar-thumb {
    background: rgb(var(--text-muted, 160 165 175) / 0.2);
    border-radius: 9999px;
  }
  .sh-root::-webkit-scrollbar-thumb:hover {
    background: rgb(var(--text-muted, 160 165 175) / 0.35);
  }

  /* Seamless Header */
  .sh-header {
    display: flex; justify-content: space-between; align-items: center;
    margin-bottom: 20px; flex-wrap: wrap; gap: 16px;
    padding: 0 2px;
  }

  .sh-header-left {
    display: flex; align-items: center; gap: 14px;
  }

  .sh-logo-icon {
    width: 40px; height: 40px; border-radius: 12px;
    background: rgb(var(--bg-card, 25 25 30));
    border: 1px solid rgb(var(--border, 55 55 65) / 0.4);
    display: flex; align-items: center; justify-content: center;
    color: rgb(var(--accent, 139 92 246));
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);
  }

  .sh-title {
    font-size: 20px; font-weight: 700; color: rgb(var(--text-primary, 235 235 240));
    margin: 0; letter-spacing: -0.3px;
  }

  .sh-actions { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }

  .sh-btn {
    background: rgb(var(--bg-card, 25 25 30));
    border: 1px solid rgb(var(--border, 55 55 65) / 0.4);
    color: rgb(var(--text-primary, 235 235 240)); padding: 8px 16px; border-radius: 10px;
    font-size: 13px; font-weight: 600; cursor: pointer;
    display: flex; align-items: center; gap: 8px; white-space: nowrap;
    transition: background 0.15s ease, transform 0.15s ease, border-color 0.15s ease;
  }
  .sh-btn:hover {
    background: rgb(var(--bg-input, 35 35 40));
    border-color: rgb(var(--border, 55 55 65) / 0.6);
    color: rgb(var(--text-primary, 235 235 240));
    transform: translateY(-1px);
  }

  .sh-btn-primary {
    background: rgb(var(--accent, 139 92 246));
    border: none;
    color: rgb(var(--text-on-accent, 255 255 255)); padding: 11px 20px; border-radius: 12px;
    font-size: 14px; font-weight: 600; cursor: pointer;
    display: flex; align-items: center; justify-content: center; gap: 8px; white-space: nowrap;
    box-shadow: 0 4px 14px rgb(var(--accent, 139 92 246) / 0.3);
    transition: background 0.15s ease, transform 0.15s ease, box-shadow 0.15s ease;
  }
  .sh-btn-primary:hover {
    background: rgb(var(--accent, 139 92 246) / 0.85);
    box-shadow: 0 6px 18px rgb(var(--accent, 139 92 246) / 0.4);
    transform: translateY(-1px);
  }

  .sh-btn-danger {
    background: rgb(var(--danger, 239 68 68) / 0.12);
    border: 1px solid rgb(var(--danger, 239 68 68) / 0.25);
    color: rgb(var(--danger, 239 68 68));
  }
  .sh-btn-danger:hover {
    background: rgb(var(--danger, 239 68 68) / 0.2);
    border-color: rgb(var(--danger, 239 68 68) / 0.35);
    color: rgb(var(--danger, 239 68 68) / 0.85);
  }

  .sh-badge {
    display: flex; align-items: center; gap: 8px;
    background: rgb(var(--bg-card, 25 25 30));
    border: 1px solid rgb(var(--border, 55 55 65) / 0.4);
    padding: 8px 16px; border-radius: 10px;
    font-size: 13px; color: rgb(var(--text-muted, 160 165 175)); font-weight: 500;
  }

  .sh-dot {
    width: 8px; height: 8px; border-radius: 50%;
    background: rgb(var(--success, 16 185 129));
    animation: shPulseDot 2s infinite ease-in-out;
  }
  .sh-dot.off {
    background: rgb(var(--danger, 239 68 68));
    animation: none;
  }

  /* Compact Zero-Scroll Auth / Connection Screen */
  .sh-auth {
    display: flex; justify-content: center; align-items: center;
    min-height: calc(100vh - 48px); padding: 0;
  }

  .sh-auth-card {
    background: rgb(var(--bg-card, 25 25 30)) !important;
    backdrop-filter: blur(20px) !important;
    -webkit-backdrop-filter: blur(20px) !important;
    border: 1px solid rgb(var(--border, 55 55 65) / 0.4) !important;
    border-radius: 26px; padding: 32px 36px; max-width: 780px; width: 100%;
    display: grid; grid-template-columns: 1.1fr 1fr; gap: 32px; align-items: center;
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.12);
    box-sizing: border-box; text-align: left;
  }

  @media (max-width: 720px) {
    .sh-auth-card {
      grid-template-columns: 1fr; gap: 20px; padding: 24px; max-width: 440px;
    }
  }

  .sh-auth-left {
    display: flex; flex-direction: column; justify-content: center;
  }

  .sh-auth-icon {
    width: 52px; height: 52px; margin: 0 0 16px;
    background: rgb(var(--bg-input, 35 35 40));
    border: 1px solid rgb(var(--border, 55 55 65) / 0.4);
    border-radius: 16px; display: flex; align-items: center; justify-content: center;
    color: rgb(var(--accent, 139 92 246));
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
  }

  .sh-auth-title {
    font-size: 22px; font-weight: 800; color: rgb(var(--text-primary, 235 235 240)); margin: 0 0 8px; letter-spacing: -0.4px;
  }

  .sh-auth-sub {
    font-size: 13px; color: rgb(var(--text-muted, 160 165 175)); line-height: 1.5; margin: 0 0 20px;
  }

  .sh-auth-feats-grid {
    display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px;
  }

  .sh-auth-feat-item {
    display: flex; align-items: center; gap: 8px;
    background: rgb(var(--bg-input, 35 35 40) / 0.5); border: 1px solid rgb(var(--border, 55 55 65) / 0.3);
    padding: 10px 12px; border-radius: 12px; font-size: 11.5px; color: rgb(var(--text-primary, 235 235 240)); font-weight: 500;
  }

  .sh-auth-feat-icon-box {
    width: 24px; height: 24px; border-radius: 7px;
    background: rgb(var(--bg-card, 25 25 30));
    border: 1px solid rgb(var(--border, 55 55 65) / 0.3);
    display: flex; align-items: center; justify-content: center;
    color: rgb(var(--accent, 139 92 246)); flex-shrink: 0;
  }

  .sh-auth-form {
    display: flex; flex-direction: column; gap: 14px;
    background: rgb(var(--bg-input, 35 35 40) / 0.4); padding: 22px; border-radius: 20px;
    border: 1px solid rgb(var(--border, 55 55 65) / 0.3);
  }

  .sh-auth-input-group {
    display: flex; flex-direction: column; gap: 6px;
  }

  .sh-auth-label {
    display: flex; align-items: center; gap: 6px;
    font-size: 12px; font-weight: 600; color: rgb(var(--text-primary, 235 235 240));
  }

  .sh-auth-input {
    width: 100%; background: rgb(var(--bg-main, 30 30 35) / 0.7);
    border: 1px solid rgb(var(--border, 55 55 65) / 0.4);
    border-radius: 10px; padding: 10px 14px; color: rgb(var(--text-primary, 235 235 240)); font-size: 13px;
    box-sizing: border-box; outline: none;
    transition: border-color 0.2s, box-shadow 0.2s;
  }
  .sh-auth-input:focus {
    border-color: rgb(var(--accent, 139 92 246));
    box-shadow: 0 0 0 3px rgb(var(--accent, 139 92 246) / 0.2);
  }

  /* Modals */
  .sh-modal-overlay {
    position: fixed; top:0; left:0; right:0; bottom:0;
    background: rgba(0, 0, 0, 0.6);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    display: flex; align-items: center; justify-content: center; z-index: 9999; padding: 20px;
    animation: shFadeIn 0.2s ease-out;
  }
  .sh-modal {
    background: rgb(var(--bg-card, 25 25 30));
    border: 1px solid rgb(var(--border, 55 55 65) / 0.4);
    border-radius: 24px; padding: 32px; max-width: 440px; width: 100%;
    box-shadow: 0 20px 50px rgba(0,0,0,0.25);
  }
  .sh-input {
    width: 100%; background: rgb(var(--bg-input, 35 35 40));
    border: 1px solid rgb(var(--border, 55 55 65) / 0.4);
    border-radius: 10px; padding: 12px 16px; color: rgb(var(--text-primary, 235 235 240)); font-size: 14px;
    margin-top: 6px; box-sizing: border-box; outline: none;
    transition: border-color 0.15s;
  }
  .sh-input:focus { border-color: rgb(var(--accent, 139 92 246)); }
  .sh-label { display: block; font-size: 13px; font-weight: 600; color: rgb(var(--text-primary, 235 235 240)); margin-top: 16px; }

  /* Minimalist Filter Bar */
  .sh-chips { display: flex; gap: 8px; overflow-x: auto; padding-bottom: 4px; margin-bottom: 20px; scrollbar-width: none; }
  .sh-chip {
    display: flex; align-items: center; gap: 8px;
    background: rgb(var(--bg-card, 25 25 30));
    border: 1px solid rgb(var(--border, 55 55 65) / 0.4);
    padding: 8px 16px; border-radius: 10px; font-size: 13px; font-weight: 500;
    color: rgb(var(--text-muted, 160 165 175)); cursor: pointer; white-space: nowrap;
    transition: background 0.15s, color 0.15s, border-color 0.15s;
  }
  .sh-chip:hover {
    background: rgb(var(--bg-input, 35 35 40));
    border-color: rgb(var(--border, 55 55 65) / 0.6);
    color: rgb(var(--text-primary, 235 235 240));
  }
  .sh-chip.active {
    background: rgb(var(--accent, 139 92 246) / 0.15);
    border-color: rgb(var(--accent, 139 92 246) / 0.4);
    color: rgb(var(--accent, 139 92 246));
    font-weight: 600;
  }

  /* Cards Grid */
  .sh-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(250px, 1fr));
    gap: 16px; margin-bottom: 28px;
    align-items: stretch;
  }

  .sh-card {
    background: rgb(var(--bg-card, 25 25 30));
    border: 1px solid rgb(var(--border, 55 55 65) / 0.35) !important;
    border-radius: 20px; padding: 18px 20px; position: relative;
    display: flex; flex-direction: column; justify-content: space-between;
    min-height: 168px; cursor: pointer; box-sizing: border-box;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
    transition: border-color 0.15s ease;
  }
  .sh-card:hover {
    border-color: rgb(var(--border, 55 55 65) / 0.7) !important;
  }

  /* Active State */
  .sh-card.on {
    background: rgb(var(--bg-card, 25 25 30));
    border-color: rgb(var(--accent, 139 92 246) / 0.5) !important;
  }

  .sh-card-header { display: flex; justify-content: space-between; align-items: center; }
  .sh-icon {
    width: 38px; height: 38px; border-radius: 12px;
    background: rgb(var(--bg-input, 35 35 40));
    border: 1px solid rgb(var(--border, 55 55 65) / 0.3);
    display: flex; align-items: center; justify-content: center;
    color: rgb(var(--text-muted, 160 165 175)); transition: all 0.2s ease;
  }
  .sh-card.on .sh-icon {
    background: rgb(var(--accent, 139 92 246) / 0.18);
    border-color: rgb(var(--accent, 139 92 246) / 0.35);
    color: rgb(var(--accent, 139 92 246));
  }

  /* Custom Toggle Switch */
  .sh-toggle {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    padding: 10px 12px;
    margin: -10px -12px;
    background: transparent;
    border: none;
    outline: none;
    cursor: pointer;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }
  .sh-toggle--pending {
    opacity: 0.7;
  }
  .sh-toggle:active .sh-slider {
    transform: scale(0.96);
  }
  .sh-toggle:focus-visible {
    outline: 2px solid rgb(var(--accent, 139 92 246));
    outline-offset: 2px;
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
    background: rgb(var(--bg-input, 35 35 40));
    border: 1px solid rgb(var(--border, 55 55 65) / 0.4);
    transition: background 0.2s cubic-bezier(0.4, 0, 0.2, 1), border-color 0.2s cubic-bezier(0.4, 0, 0.2, 1), transform 0.15s ease;
    border-radius: 34px;
    flex-shrink: 0;
    pointer-events: none;
  }
  .sh-slider:before {
    position: absolute;
    content: "";
    height: 18px;
    width: 18px;
    left: 2px;
    top: 2px;
    background: rgb(var(--text-muted, 160 165 175));
    transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1), background 0.2s ease;
    border-radius: 50%;
  }
  .sh-toggle--checked .sh-slider,
  input:checked + .sh-slider {
    background: rgb(var(--accent, 139 92 246));
    border-color: rgb(var(--accent, 139 92 246));
  }
  .sh-toggle--checked .sh-slider:before,
  input:checked + .sh-slider:before {
    transform: translateX(20px);
    background: rgb(var(--text-on-accent, 255 255 255));
  }
  .sh-toggle:hover .sh-slider {
    border-color: rgb(var(--accent, 139 92 246) / 0.6);
  }

  .sh-body { margin-top: 14px; }
  .sh-name { font-size: 14.5px; font-weight: 600; color: rgb(var(--text-primary, 235 235 240)); margin: 0 0 3px; letter-spacing: -0.2px; }
  .sh-sub { font-size: 12px; color: rgb(var(--text-muted, 160 165 175)); margin: 0; }
  .sh-bar { margin-top: 12px; height: 6px; border-radius: 9999px; background: rgb(var(--bg-input, 35 35 40)); overflow: hidden; cursor: pointer; }
  .sh-fill { height: 100%; background: rgb(var(--accent, 139 92 246)); border-radius: 9999px; transition: width 0.15s, opacity 0.2s ease, background 0.2s ease; }
  .sh-temp { display: flex; align-items: center; gap: 8px; margin-top: 12px; }
  .sh-temp-btn {
    width: 28px; height: 28px; border-radius: 8px;
    background: rgb(var(--bg-input, 35 35 40)); border: 1px solid rgb(var(--border, 55 55 65) / 0.4);
    color: rgb(var(--text-primary, 235 235 240)); font-size: 15px; font-weight: bold; cursor: pointer;
    display: flex; align-items: center; justify-content: center;
  }
  .sh-temp-btn:hover { background: rgb(var(--bg-card, 25 25 30)); }

  /* Dashboard widgets: clock, sun and weather share one compact anatomy */
  .sh-widgets-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px;
    margin-top: 28px;
    margin-bottom: 20px;
    align-items: stretch;
  }

  .sh-metric-card {
    --sh-widget-surface: rgb(var(--bg-card, 25 25 30));
    --sh-widget-muted: rgb(var(--text-muted, 160 165 175));
    --sh-widget-text: rgb(var(--text-primary, 235 235 240));
    --sh-widget-line: rgb(var(--border, 55 55 65) / 0.4);
    --sh-widget-inset: rgb(var(--bg-input, 35 35 40) / 0.55);
    --sh-widget-icon-bg: rgb(var(--bg-input, 35 35 40));
    --sh-widget-clock: rgb(var(--accent, 139 92 246));
    --sh-widget-sun: rgb(var(--warning, 245 158 11));
    --sh-widget-sunset: rgb(var(--warning, 245 158 11));
    --sh-widget-weather: rgb(var(--accent, 139 92 246));
    --sh-widget-online: rgb(var(--success, 16 185 129));
    background: var(--sh-widget-surface);
    border: 1px solid rgb(var(--border, 55 55 65) / 0.35) !important;
    border-radius: 20px;
    padding: 18px 20px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-height: 200px;
    box-sizing: border-box;
    box-shadow: 0 4px 16px rgba(0, 0, 0, 0.06);
  }

  .sh-widget-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    min-height: 38px;
  }
  .sh-widget-title { display: flex; align-items: center; gap: 10px; min-width: 0; flex: 1; }
  .sh-widget-heading { min-width: 0; flex: 1; }
  .sh-widget-heading h3 {
    margin: 0 0 2px;
    font-size: 14px;
    font-weight: 650;
    line-height: 1.25;
    letter-spacing: -0.1px;
    color: var(--sh-widget-text);
  }
  .sh-widget-heading p {
    margin: 0;
    font-size: 11px;
    line-height: 1.3;
    color: var(--sh-widget-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sh-widget-icon {
    width: 38px;
    height: 38px;
    flex: none;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid var(--sh-widget-line);
    border-radius: 12px;
    background: var(--sh-widget-icon-bg);
    color: var(--sh-widget-muted);
  }
  .sh-widget-icon--clock { color: var(--sh-widget-clock); }
  .sh-widget-icon--sun { color: var(--sh-widget-sun); }
  .sh-widget-icon--weather { color: var(--sh-widget-weather); }

  .sh-widget-badge {
    flex: none;
    padding: 3px 8px;
    border: 1px solid var(--sh-widget-line);
    border-radius: 8px;
    background: var(--sh-widget-inset);
    color: var(--sh-widget-muted);
    font-size: 11px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .sh-clock-main {
    flex: 1;
    display: flex;
    align-items: center;
    min-height: 64px;
  }
  .sh-clock-time {
    font-size: 42px;
    font-weight: 750;
    line-height: 1;
    letter-spacing: -1.2px;
    color: var(--sh-widget-text);
    font-variant-numeric: tabular-nums;
  }
  .sh-clock-foot {
    display: flex;
    align-items: center;
    gap: 7px;
    padding-top: 11px;
    border-top: 1px solid var(--sh-widget-line);
    color: var(--sh-widget-muted);
    font-size: 11.5px;
    line-height: 1.3;
  }
  .sh-status-dot {
    width: 6px;
    height: 6px;
    flex: none;
    border-radius: 50%;
    background: var(--sh-widget-muted);
    opacity: 0.6;
  }
  .sh-clock-foot.is-on .sh-status-dot {
    background: var(--sh-widget-online);
    opacity: 1;
  }

  .sh-sun-body {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    min-height: 72px;
  }
  .sh-sun-arc-svg { display: block; width: 100%; max-height: 76px; }
  .sh-sun-track {
    fill: none;
    stroke: rgb(var(--text-muted, 160 165 175) / 0.28);
    stroke-width: 3;
    stroke-linecap: round;
    stroke-dasharray: 4 6;
  }
  .sh-sun-progress {
    fill: none;
    stroke-width: 3;
    stroke-linecap: round;
    transition: stroke-dashoffset 0.6s ease;
  }
  .sh-sun-horizon { stroke: rgb(var(--text-muted, 160 165 175) / 0.22); stroke-width: 1.5; }
  .sh-sun-halo { fill: rgb(245 158 11 / 0.18); }
  .sh-sun-dot { fill: var(--sh-widget-sun); }
  .sh-sun-moon { fill: var(--sh-widget-clock); }
  .sh-sun-moon-cut { fill: var(--sh-widget-surface); }

  .sh-sun-times {
    display: grid;
    grid-template-columns: 1fr 1fr;
    padding: 8px 4px;
    border: 1px solid var(--sh-widget-line);
    border-radius: 12px;
    background: var(--sh-widget-inset);
  }
  .sh-sun-time {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    min-width: 0;
    padding: 0 6px;
  }
  .sh-sun-time + .sh-sun-time { border-left: 1px solid var(--sh-widget-line); }
  .sh-sun-time-label {
    display: flex;
    align-items: center;
    gap: 4px;
    max-width: 100%;
    color: var(--sh-widget-muted);
    font-size: 10px;
    line-height: 1.2;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .sh-sun-time-icon { display: inline-flex; flex: none; color: var(--sh-widget-sun); }
  .sh-sun-time-icon--set { color: var(--sh-widget-sunset); }
  .sh-sun-time-val {
    color: var(--sh-widget-text);
    font-size: 14px;
    font-weight: 700;
    line-height: 1.15;
    font-variant-numeric: tabular-nums;
  }

  .sh-weather-name { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .sh-weather-state { text-transform: none; }
  .sh-weather-temp {
    color: var(--sh-widget-text);
    font-size: 34px;
    font-weight: 750;
    line-height: 1;
    letter-spacing: -0.8px;
    font-variant-numeric: tabular-nums;
  }
  .sh-weather-temp span {
    margin-left: 2px;
    color: var(--sh-widget-muted);
    font-size: 0.52em;
    font-weight: 650;
    letter-spacing: 0;
  }
  .sh-weather-details {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin-top: auto;
    padding: 8px 4px;
    border: 1px solid var(--sh-widget-line);
    border-radius: 12px;
    background: var(--sh-widget-inset);
  }
  .sh-weather-detail {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    min-width: 0;
    padding: 0 5px;
  }
  .sh-weather-detail + .sh-weather-detail { border-left: 1px solid var(--sh-widget-line); }
  .sh-weather-detail-icon { display: inline-flex; color: var(--sh-widget-weather); }
  .sh-weather-detail strong {
    color: var(--sh-widget-text);
    font-size: 12px;
    font-weight: 700;
    line-height: 1.2;
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .sh-weather-detail-label {
    color: var(--sh-widget-muted);
    font-size: 9.5px;
    line-height: 1.2;
    text-align: center;
    overflow-wrap: break-word;
  }

  @media (prefers-reduced-motion: reduce) {
    .sh-sun-progress { transition: none; }
  }

  .sh-empty {
    background: rgb(var(--bg-card, 25 25 30));
    border: 1px solid rgb(var(--border, 55 55 65) / 0.35) !important;
    border-radius: 20px; padding: 48px 24px; text-align: center; margin-bottom: 28px;
  }
  .sh-empty-icon {
    width: 52px; height: 52px; border-radius: 14px; background: rgb(var(--bg-input, 35 35 40));
    display: flex; align-items: center; justify-content: center; color: rgb(var(--text-muted, 160 165 175)); margin: 0 auto 14px;
  }

  /* Modal Details & Remote Controls */
  .sh-modal-detail {
    background: rgb(var(--bg-card, 25 25 30));
    border: 1px solid rgb(var(--border, 55 55 65) / 0.4) !important;
    border-radius: 28px; padding: 22px 18px;
    max-width: 100%; width: 100%; height: 100%;
    position: relative; box-sizing: border-box;
    display: flex; flex-direction: column; justify-content: space-between; overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Display', 'Segoe UI', Roboto, sans-serif;
  }
  .sh-modal-close-btn {
    position: absolute; top: 16px; right: 16px;
    background: rgb(var(--bg-input, 35 35 40)); border: 1px solid rgb(var(--border, 55 55 65) / 0.3);
    color: rgb(var(--text-primary, 235 235 240)); width: 34px; height: 34px; border-radius: 50%;
    cursor: pointer !important; display: flex; align-items: center; justify-content: center;
    -webkit-app-region: no-drag !important;
    z-index: 99999 !important;
    pointer-events: auto !important;
    transition: background 0.15s, color 0.15s, transform 0.15s;
  }
  .sh-modal-close-btn:hover {
    background: rgb(var(--danger, 239 68 68) / 0.8) !important;
    color: rgb(var(--text-on-accent, 255 255 255)) !important;
    transform: scale(1.08);
  }
  .sh-light-readout { font-size: 38px; font-weight: 800; color: rgb(var(--text-primary, 235 235 240)); text-align: center; margin-top: 8px; line-height: 1; letter-spacing: -1px; }
  .sh-light-subreadout { font-size: 13px; color: rgb(var(--text-muted, 160 165 175)); text-align: center; margin-bottom: 16px; font-weight: 500; margin-top: 4px; }

  .sh-pill-slider-container {
    width: 112px; height: 210px; border-radius: 56px; background: rgb(var(--bg-input, 35 35 40));
    border: 1px solid rgb(var(--border, 55 55 65) / 0.3);
    margin: 0 auto 16px; position: relative; overflow: hidden; cursor: pointer;
    touch-action: none; user-select: none;
    -webkit-app-region: no-drag !important; pointer-events: auto !important;
  }
  .sh-pill-slider-fill {
    position: absolute; bottom: 0; left: 0; right: 0; border-radius: 0 0 56px 56px; transition: background 0.2s; display: flex; justify-content: center; align-items: flex-start;
    -webkit-app-region: no-drag !important; pointer-events: auto !important;
  }
  .sh-pill-handle { width: 32px; height: 4px; background: rgba(0,0,0,0.3); border-radius: 9999px; margin-top: 10px; -webkit-app-region: no-drag !important; }

  .sh-light-ctrl-bar {
    display: flex; justify-content: center; align-items: center; gap: 8px;
    background: rgb(var(--bg-input, 35 35 40)); padding: 5px 12px; border-radius: 9999px;
    margin: 0 auto 8px; width: fit-content;
    border: 1px solid rgb(var(--border, 55 55 65) / 0.3);
    -webkit-app-region: no-drag !important; pointer-events: auto !important;
  }
  .sh-light-ctrl-btn {
    width: 40px; height: 40px; border-radius: 50%; border: none; background: transparent; color: rgb(var(--text-muted, 160 165 175)); cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.15s;
    -webkit-app-region: no-drag !important; pointer-events: auto !important;
  }
  .sh-light-ctrl-btn.active { background: rgb(var(--bg-card, 25 25 30)); color: rgb(var(--text-primary, 235 235 240)); }
  .sh-light-ctrl-btn svg { pointer-events: none; }

  .sh-color-wheel {
    width: 200px; height: 200px; border-radius: 50%; margin: 4px auto 14px; position: relative;
    background: conic-gradient(red, yellow, lime, cyan, blue, magenta, red);
    mask-image: radial-gradient(circle, rgb(var(--text-on-accent, 255 255 255)) 100%, transparent 100%);
    cursor: crosshair; touch-action: none;
    -webkit-app-region: no-drag !important; pointer-events: auto !important;
  }
  .sh-color-wheel::after {
    content: ""; position: absolute; top: 0; left: 0; right: 0; bottom: 0; border-radius: 50%;
    background: radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(255,255,255,0) 80%);
    -webkit-app-region: no-drag !important;
  }
  .sh-color-wheel-handle {
    position: absolute; width: 24px; height: 24px; border-radius: 50%; border: 2px solid rgb(var(--text-on-accent, 255 255 255)); transform: translate(-50%, -50%); pointer-events: none; z-index: 10; background: rgba(255,255,255,0.3);
  }
  .sh-color-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; max-width: 250px; margin: 0 auto; justify-items: center; -webkit-app-region: no-drag !important; }
  .sh-color-circle { width: 46px; height: 46px; border-radius: 50%; border: 2px solid transparent; cursor: pointer; -webkit-app-region: no-drag !important; pointer-events: auto !important; }
  .sh-color-circle:hover { transform: scale(1.06); border-color: rgba(255,255,255,0.8); }

  .sh-remote-header { margin-bottom: 18px; }
  .sh-remote-pill-tag { display: inline-block; font-size: 11px; font-weight: 700; color: rgb(var(--accent, 139 92 246)); background: rgb(var(--accent, 139 92 246) / 0.15); padding: 4px 12px; border-radius: 9999px; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 4px; }
  .sh-remote-title { font-size: 21px; font-weight: 800; color: rgb(var(--text-primary, 235 235 240)); margin: 0 0 4px; }
  .sh-remote-state { font-size: 12px; color: rgb(var(--text-muted, 160 165 175)); margin: 0; font-weight: 500; }

  .sh-dpad-ring {
    width: 185px; height: 185px; border-radius: 50%; background: rgb(var(--bg-input, 35 35 40)); border: 1px solid rgb(var(--border, 55 55 65) / 0.3); margin: 0 auto 22px; position: relative; display: flex; align-items: center; justify-content: center;
    -webkit-app-region: no-drag !important; pointer-events: auto !important;
  }
  .sh-dpad-btn { position: absolute; background: none; border: none; color: rgb(var(--text-primary, 235 235 240)); font-size: 14px; cursor: pointer; width: 50px; height: 50px; display: flex; align-items: center; justify-content: center; transition: transform 0.1s cubic-bezier(0.4, 0, 0.2, 1), color 0.1s ease, filter 0.1s ease; border-radius: 50%; user-select: none; -webkit-app-region: no-drag !important; pointer-events: auto !important; }
  .sh-dpad-btn:hover { color: rgb(var(--accent, 139 92 246)); transform: scale(1.18); }
  .sh-dpad-btn:active { color: rgb(var(--accent, 139 92 246) / 0.85); transform: scale(0.88); filter: brightness(0.8); }
  .sh-dpad-btn.up { top: 4px; }
  .sh-dpad-btn.down { bottom: 4px; }
  .sh-dpad-btn.left { left: 4px; }
  .sh-dpad-btn.right { right: 4px; }
  .sh-dpad-center { width: 70px; height: 70px; border-radius: 50%; background: rgb(var(--bg-card, 25 25 30)); border: 1px solid rgb(var(--border, 55 55 65) / 0.4); color: rgb(var(--text-primary, 235 235 240)); font-size: 14.5px; font-weight: 700; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: transform 0.1s cubic-bezier(0.4, 0, 0.2, 1), background 0.15s ease, box-shadow 0.1s ease, filter 0.1s ease; user-select: none; -webkit-app-region: no-drag !important; pointer-events: auto !important; }
  .sh-dpad-center:hover { background: rgb(var(--accent, 139 92 246)); color: rgb(var(--text-on-accent, 255 255 255)); transform: scale(1.05); }
  .sh-dpad-center:active { transform: scale(0.90) translateY(2px); background: rgb(var(--accent, 139 92 246) / 0.85); }

  .sh-remote-actions-row { display: flex; justify-content: center; align-items: center; gap: 8px; margin-bottom: 18px; flex-wrap: nowrap; -webkit-app-region: no-drag !important; pointer-events: auto !important; }
  .sh-remote-action-btn { width: 42px; height: 42px; border-radius: 50%; background: rgb(var(--bg-input, 35 35 40)); border: 1px solid rgb(var(--border, 55 55 65) / 0.4); color: rgb(var(--text-primary, 235 235 240)); cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: transform 0.1s cubic-bezier(0.4, 0, 0.2, 1), background 0.15s ease, box-shadow 0.1s ease, filter 0.1s ease; user-select: none; -webkit-app-region: no-drag !important; pointer-events: auto !important; }
  .sh-remote-action-btn:hover { transform: scale(1.08); background: rgb(var(--bg-card, 25 25 30)); }
  .sh-remote-action-btn:hover, .sh-remote-action-btn.active { background: rgb(var(--accent, 139 92 246)); color: rgb(var(--text-on-accent, 255 255 255)); }
  .sh-remote-action-btn:active { transform: scale(0.88) translateY(2px); }
  .sh-remote-action-btn.youtube-pill { width: auto; height: 42px; padding: 0 10px; border-radius: 10px; background: rgb(var(--text-on-accent, 255 255 255)); border: 1px solid rgba(0,0,0,0.1); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: transform 0.1s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.1s ease, filter 0.1s ease; user-select: none; -webkit-app-region: no-drag !important; pointer-events: auto !important; }
  .sh-remote-action-btn.youtube-pill:hover { transform: scale(1.06); }
  .sh-remote-action-btn.power { background: rgb(var(--danger, 239 68 68)) !important; color: rgb(var(--text-on-accent, 255 255 255)) !important; border: none !important; }
  .sh-remote-action-btn.power:hover { transform: scale(1.08); background: rgb(var(--danger, 239 68 68) / 0.85) !important; }

  .sh-input-selector-popover { background: rgb(var(--bg-card, 25 25 30)); border: 1px solid rgb(var(--border, 55 55 65) / 0.4) !important; border-radius: 16px; padding: 12px; margin: 0 auto 18px; max-width: 310px; box-shadow: 0 10px 24px rgba(0,0,0,0.25); animation: shFadeIn 0.2s ease-out; -webkit-app-region: no-drag !important; pointer-events: auto !important; }
  .sh-input-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 6px; -webkit-app-region: no-drag !important; }
  .sh-input-chip { background: rgb(var(--bg-input, 35 35 40)); border: 1px solid rgb(var(--border, 55 55 65) / 0.4); border-radius: 10px; padding: 10px 8px; color: rgb(var(--text-primary, 235 235 240)); font-size: 12px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 6px; justify-content: center; transition: transform 0.1s cubic-bezier(0.4, 0, 0.2, 1), background 0.15s ease; user-select: none; -webkit-app-region: no-drag !important; pointer-events: auto !important; }
  .sh-input-chip:hover { background: rgb(var(--accent, 139 92 246)); color: rgb(var(--text-on-accent, 255 255 255)); transform: scale(1.03); }

  .sh-remote-media-row, .sh-remote-vol-row { display: flex; justify-content: center; gap: 10px; margin-bottom: 10px; -webkit-app-region: no-drag !important; pointer-events: auto !important; }
  .sh-volume-control { position: relative; display: flex; align-items: center; justify-content: center; -webkit-app-region: no-drag !important; pointer-events: auto !important; }
  .sh-volume-feedback {
    position: absolute; left: 50%; bottom: calc(100% + 8px); transform: translateX(-50%);
    min-width: 48px; padding: 6px 8px; box-sizing: border-box; border-radius: 9999px;
    background: rgb(var(--bg-card, 25 25 30)); border: 1px solid rgb(var(--border, 55 55 65) / 0.4);
    color: rgb(var(--text-primary, 235 235 240)); font-size: 12px; font-weight: 800; line-height: 1;
    text-align: center; white-space: nowrap; pointer-events: none; z-index: 5;
    opacity: 0; visibility: hidden; transform: translate(-50%, 4px) scale(0.92);
    transition: opacity 0.16s ease-out, transform 0.16s ease-out, visibility 0.16s;
  }
  .sh-volume-control:hover .sh-volume-feedback, .sh-volume-feedback.active {
    opacity: 1; visibility: visible; transform: translate(-50%, 0) scale(1);
  }
  .sh-remote-icon-btn { width: 42px; height: 42px; border-radius: 50%; background: rgb(var(--bg-input, 35 35 40)); border: 1px solid rgb(var(--border, 55 55 65) / 0.4); color: rgb(var(--text-primary, 235 235 240)); cursor: pointer; display: flex; align-items: center; justify-content: center; transition: transform 0.1s cubic-bezier(0.4, 0, 0.2, 1), background 0.15s ease; user-select: none; -webkit-app-region: no-drag !important; pointer-events: auto !important; }
  .sh-remote-icon-btn:hover { background: rgb(var(--bg-card, 25 25 30)); color: rgb(var(--text-on-accent, 255 255 255)); transform: scale(1.08); }
  .sh-remote-icon-btn.main { background: rgb(var(--accent, 139 92 246)); color: rgb(var(--text-on-accent, 255 255 255)); border: none; }
  .sh-remote-icon-btn.main:hover { background: rgb(var(--accent, 139 92 246) / 0.85); }

  /* Offline: keep the current tab visible; the header badge shows the state
     and the stale grid is dimmed and locked until the connection returns. */
  .sh-content-inner {
    transition: opacity 0.25s ease, filter 0.25s ease;
  }
  .sh-content-inner.is-offline {
    opacity: 0.45;
    filter: saturate(0.4);
    pointer-events: none;
    user-select: none;
  }

  .sh-badge-offline {
    background: rgb(var(--danger, 239 68 68) / 0.12) !important;
    color: rgb(var(--danger, 239 68 68)) !important;
    border: 1px solid rgb(var(--danger, 239 68 68) / 0.25) !important;
  }
  .sh-badge-offline .sh-dot {
    background: rgb(var(--danger, 239 68 68)) !important;
    box-shadow: 0 0 8px rgba(239, 68, 68, 0.6) !important;
    animation: shPulseDotOffline 1.6s infinite ease-in-out !important;
  }
  .sh-modal-title {
    font-size: 20px;
    font-weight: 700;
    margin: 0 0 8px;
    color: rgb(var(--text-primary, 235 235 240));
  }
  .sh-modal-desc {
    font-size: 13px;
    color: rgb(var(--text-muted, 160 165 175));
    margin: 0 0 20px;
    line-height: 1.5;
  }
  .sh-muted-text {
    color: rgb(var(--text-muted, 160 165 175));
  }
  .sh-auth-loading-text {
    color: inherit;
    opacity: 0.7;
  }
  .sh-auth-icon--image {
    overflow: hidden;
    padding: 6px;
  }
  .sh-auth-icon-img {
    width: 100%;
    height: 100%;
    object-fit: contain;
  }
  .sh-password-field {
    position: relative;
    width: 100%;
  }
  .sh-password-input {
    padding-right: 40px !important;
  }
  .sh-password-toggle {
    position: absolute;
    right: 10px;
    top: 50%;
    transform: translateY(-50%);
    background: none;
    border: none;
    color: rgb(var(--accent, 139 92 246));
    cursor: pointer;
    padding: 4px;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .sh-password-toggle:focus-visible {
    outline: 2px solid rgb(var(--accent, 139 92 246));
    outline-offset: 2px;
    border-radius: 6px;
  }
  .sh-error-text {
    color: rgb(var(--danger, 239 68 68));
    font-size: 13px;
    margin-top: 12px;
  }
  .sh-error-box {
    background: rgb(var(--danger, 239 68 68) / 0.15);
    border: 1px solid rgb(var(--danger, 239 68 68) / 0.3);
    border-radius: 10px;
    padding: 8px 12px;
    color: rgb(var(--danger, 239 68 68));
    font-size: 12px;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .sh-modal-actions {
    display: flex;
    gap: 12px;
    margin-top: 24px;
    justify-content: flex-end;
  }
  .sh-auth-submit {
    width: 100%;
    padding: 12px 18px;
    font-size: 13.5px;
    margin-top: 4px;
  }
  .sh-content-inner.is-stale {
    filter: saturate(0.8);
  }
  .sh-card:focus-visible,
  .sh-bar:focus-visible,
  .sh-pill-slider-container:focus-visible,
  .sh-color-wheel:focus-visible {
    outline: 2px solid rgb(var(--accent, 139 92 246));
    outline-offset: 2px;
  }
  .sh-card-error {
    margin: 6px 0 0;
    font-size: 11px;
    font-weight: 600;
    color: rgb(var(--danger, 239 68 68));
  }
  .sh-bar-label {
    display: flex;
    justify-content: space-between;
    font-size: 11px;
    color: rgb(var(--text-muted, 160 165 175));
    font-weight: 600;
    margin-top: 10px;
  }
  .sh-bar-label.is-on {
    color: rgb(var(--accent, 139 92 246));
  }
  .sh-fill--off {
    background: rgb(var(--text-muted, 160 165 175));
    opacity: 0.35;
  }
  .sh-temp-value {
    font-size: 17px;
    font-weight: 700;
    color: rgb(var(--accent, 139 92 246));
  }
  .sh-temp-current {
    font-size: 12px;
    color: rgb(var(--text-muted, 160 165 175));
  }
  .sh-sensor-value-wrap {
    margin-top: 8px;
  }
  .sh-sensor-value {
    font-size: 15px;
    color: rgb(var(--accent, 139 92 246));
    font-weight: 700;
    margin: 0;
  }
  .sh-sensor-secondary {
    font-size: 11px;
    color: rgb(var(--text-muted, 160 165 175));
    margin: 2px 0 0;
    display: flex;
    align-items: center;
    gap: 4px;
  }
  .sh-cover-state {
    font-size: 12px;
    color: rgb(var(--text-muted, 160 165 175));
    margin-top: 8px;
  }
  .sh-lock-state {
    font-size: 13px;
    font-weight: 600;
    margin-top: 8px;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .sh-lock-state.is-locked {
    color: rgb(var(--success, 16 185 129));
  }
  .sh-lock-state.is-unlocked {
    color: rgb(var(--danger, 239 68 68));
  }
  .sh-media-title {
    font-size: 12px;
    color: rgb(var(--accent, 139 92 246));
    margin-top: 8px;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .sh-binary-state {
    font-size: 13px;
    font-weight: 600;
    margin-top: 8px;
  }
  .sh-binary-state.is-on {
    color: rgb(var(--danger, 239 68 68));
  }
  .sh-binary-state.is-off {
    color: rgb(var(--text-muted, 160 165 175));
  }
  .sh-empty-title {
    font-size: 17px;
    font-weight: 600;
    margin: 0 0 6px;
  }
  .sh-empty-desc {
    font-size: 13.5px;
    opacity: 0.7;
    max-width: 420px;
    margin: 0 auto;
    line-height: 1.5;
  }
  .sh-detail-head {
    text-align: center;
    margin-bottom: 20px;
  }
  .sh-detail-room {
    font-size: 12px;
    text-transform: uppercase;
    color: rgb(var(--accent, 139 92 246));
    font-weight: 700;
    letter-spacing: 0.5px;
  }
  .sh-detail-title {
    font-size: 20px;
    font-weight: 800;
    color: rgb(var(--text-primary, 235 235 240));
    margin: 4px 0 0;
  }
  .sh-detail-sub {
    font-size: 13px;
    color: rgb(var(--text-muted, 160 165 175));
    margin: 4px 0 0;
  }
  .sh-detail-icon {
    width: 60px;
    height: 60px;
    border-radius: 18px;
    margin: 0 auto 12px;
    font-size: 28px;
  }
  .sh-detail-status-card {
    background: rgb(var(--bg-input, 35 35 40) / 0.7);
    border: 1px solid rgb(var(--border, 55 55 65) / 0.4);
    border-radius: 20px;
    padding: 20px;
    margin-bottom: 24px;
  }
  .sh-detail-status-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
  }
  .sh-detail-status-row:last-child {
    margin-bottom: 0;
  }
  .sh-detail-status-label {
    font-size: 13px;
    color: rgb(var(--text-muted, 160 165 175));
  }
  .sh-detail-status-value {
    font-size: 14px;
    font-weight: 700;
    color: rgb(var(--text-primary, 235 235 240));
  }
  .sh-detail-status-value.is-on {
    color: rgb(var(--success, 16 185 129));
  }
  .sh-detail-status-value.is-off {
    color: rgb(var(--danger, 239 68 68));
  }
  .sh-detail-status-value.is-accent {
    color: rgb(var(--accent, 139 92 246));
  }
  .sh-detail-power-btn {
    width: 100%;
    justify-content: center;
    padding: 14px 20px;
    font-size: 15px;
  }
  .sh-inline-status,
  .sh-inline-error {
    border-radius: 10px;
    padding: 6px 10px;
    font-size: 11px;
    font-weight: 600;
    margin-bottom: 10px;
    text-align: center;
  }
  .sh-inline-status {
    background: rgb(var(--warning, 245 158 11) / 0.15);
    border: 1px solid rgb(var(--warning, 245 158 11) / 0.3);
    color: rgb(var(--warning, 245 158 11));
  }
  .sh-inline-error {
    background: rgb(var(--danger, 239 68 68) / 0.15);
    border: 1px solid rgb(var(--danger, 239 68 68) / 0.3);
    color: rgb(var(--danger, 239 68 68));
  }
  .sh-pill-slider-container.is-disabled,
  .sh-color-wheel.is-disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .sh-pill-slider-fill--brightness-on {
    background: linear-gradient(to top, rgb(var(--warning, 245 158 11)), rgb(var(--warning, 245 158 11) / 0.7));
  }
  .sh-pill-slider-fill--brightness-off {
    background: rgb(var(--bg-input, 35 35 40));
  }
  .sh-pill-slider-fill--temp {
    background: linear-gradient(to top, rgb(var(--text-on-accent, 255 255 255)) 0%, rgb(var(--warning, 245 158 11) / 0.5) 40%, rgb(var(--warning, 245 158 11)) 100%);
  }
  .sh-light-ctrl-btn--power.active {
    background: rgb(var(--danger, 239 68 68));
    color: rgb(var(--text-on-accent, 255 255 255));
  }
  .sh-remote-action-btn:disabled,
  .sh-remote-icon-btn:disabled,
  .sh-dpad-btn:disabled,
  .sh-dpad-center:disabled,
  .sh-input-chip:disabled,
  .sh-light-ctrl-btn:disabled,
  .sh-color-circle:disabled,
  .sh-btn-primary:disabled,
  .sh-temp-btn:disabled,
  .sh-toggle:disabled {
    opacity: 0.45;
    cursor: not-allowed;
    transform: none;
  }
  .sh-badge-stale {
    background: rgb(var(--warning, 245 158 11) / 0.12) !important;
    color: rgb(var(--warning, 245 158 11)) !important;
    border: 1px solid rgb(var(--warning, 245 158 11) / 0.3) !important;
  }
  .sh-badge-stale .sh-dot {
    background: rgb(var(--warning, 245 158 11)) !important;
    animation: none !important;
  }
  .sh-panel-empty {
    justify-content: center;
    align-items: center;
    text-align: center;
  }
  .sh-panel-empty-text {
    font-size: 14px;
    color: rgb(var(--text-muted, 160 165 175));
    margin: 20px 0 0;
  }

`

export function SmartHomeStyles() {
  return React.createElement('style', null, SMART_HOME_CSS)
}
