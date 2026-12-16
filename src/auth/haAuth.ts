const { HA_DEFAULT_URL, normalizeBaseUrl } = require('../config/constants.ts')

// Minimal credential holder kept for compatibility with callers that read
// connector.auth. URL normalization is centralized in normalizeBaseUrl so the
// same rules apply here, in the connector and in the provider.
class HomeAssistantAuth {
  url: string = ''
  token: string = ''

  constructor(options: any = {}) {
    const initialUrl = options.url || process.env.HA_URL || HA_DEFAULT_URL
    this.url = normalizeBaseUrl(initialUrl)
    this.token = options.token || process.env.HA_TOKEN || ''
  }

  setCredentials(url, token) {
    this.url = url ? normalizeBaseUrl(url) : ''
    this.token = token ? String(token) : ''
  }

  getUrl() {
    return this.url
  }

  getToken() {
    return this.token
  }
}

module.exports = HomeAssistantAuth
