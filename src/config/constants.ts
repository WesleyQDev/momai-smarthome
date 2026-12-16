const path = require('path');

// Fallback data dir when MOMAI_DATA_DIR is unset (local runs outside the host).
// Source layout is src/config (two levels below the extension root); the
// bundled worker lives in dist/ (one level below the root), so resolve the
// root accordingly instead of hardcoding '../..'.
function fallbackDataDir() {
  const base = path.basename(__dirname) === 'dist'
    ? path.join(__dirname, '..')
    : path.join(__dirname, '..', '..');
  return path.join(base, 'data');
}

// Mode-scoped base (Symlink vs Testar Loja) so the extension's own database
// and encryption key never cross environments. Older hosts fall back to the
// shared data root.
function storageBaseDir() {
  return process.env.MOMAI_EXTENSION_STORAGE_DIR || process.env.MOMAI_NODE_CORE_DATA_DIR || process.env.MOMAI_DATA_DIR || fallbackDataDir();
}
const HA_DEFAULT_URL = 'http://homeassistant.local:8123'

function isPrivateOrLocalHost(hostname) {
  let host = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '')
  if (!host) return false
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local')) return true
  if (host.includes(':')) {
    if (host === '::1') return true
    // IPv6 unique-local (fc00::/7) and link-local (fe80::/10).
    if (/^f[cd][0-9a-f]{2}:/.test(host) || /^fe[89ab][0-9a-f]:/.test(host)) return true
    // IPv4-mapped loopback/private (::ffff:127.0.0.1 etc.).
    const mapped = host.match(/^::ffff:(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})$/)
    if (mapped) return isPrivateOrLocalHost(mapped[1])
    return false
  }
  const ipv4 = host.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (ipv4) {
    const octets = ipv4.slice(1).map(Number)
    if (octets.some((o) => o < 0 || o > 255)) return false
    const [a, b] = octets
    if (a === 127) return true // loopback
    if (a === 10) return true // private
    if (a === 172 && b >= 16 && b <= 31) return true // private
    if (a === 192 && b === 168) return true // private
    if (a === 169 && b === 254) return true // link-local
    return false
  }
  // Single-label hostnames (ex.: "homeassistant") are LAN-only, never public.
  if (!host.includes('.')) return true
  return false
}

// Single URL normalization shared by the connector, HomeAssistantAuth and the
// provider. Preserves an optional reverse-proxy subpath, removes trailing
// slashes and rejects credentials/query/fragment. Plain HTTP is only accepted
// for loopback, private/LAN hosts and .local names so the long-lived Bearer
// token is never sent in clear text to a public host.
function normalizeBaseUrl(input) {
  const raw = typeof input === 'string' ? input.trim() : ''
  if (!raw) {
    throw new Error('URL do Home Assistant inválida: informe uma URL http:// ou https://.')
  }
  let parsed
  try {
    parsed = new URL(raw)
  } catch {
    throw new Error(`URL do Home Assistant inválida: ${raw}`)
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('A URL do Home Assistant deve usar http:// ou https://.')
  }
  if (parsed.username || parsed.password) {
    throw new Error('A URL do Home Assistant não pode conter credenciais (usuário/senha).')
  }
  if (parsed.search || parsed.hash || raw.includes('?') || raw.includes('#')) {
    throw new Error('A URL do Home Assistant não pode conter query string ou fragmento (#).')
  }
  if (!parsed.hostname) {
    throw new Error('URL do Home Assistant inválida: host ausente.')
  }
  if (parsed.protocol === 'http:' && !isPrivateOrLocalHost(parsed.hostname)) {
    throw new Error(
      `Conexão sem TLS não permitida para o host público ${parsed.hostname}. ` +
      'Use https:// para Home Assistant remoto (http:// só é aceito em loopback, IP privado ou host .local).'
    )
  }
  let pathname = parsed.pathname.replace(/\/+$/, '')
  if (pathname === '/') pathname = ''
  return `${parsed.protocol}//${parsed.host}${pathname}`
}

module.exports = {
  get ENCRYPTION_KEY_PATH() {
    return process.env.ENCRYPTION_KEY_PATH || path.join(storageBaseDir(), '.encryption-key');
  },

  HA_DEFAULT_URL,
  normalizeBaseUrl,
  isPrivateOrLocalHost,

  ENCRYPTION_ALGORITHM: 'aes-256-gcm',
  IV_LENGTH: 12,
  AUTH_TAG_LENGTH: 16
};
