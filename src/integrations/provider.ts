const { EventEmitter } = require('events')

/**
 * Provider contract shared by the connector and DeviceManager.
 *
 * Entity/state shape emitted by providers (documented here so the contract is
 * explicit without duplicating the frontend EntityState interface):
 *   Device {
 *     id, name, type, domain, icon, provider, providerType?, room, online,
 *     state: {
 *       on, rawState, value?, unit?, brightness?, colorTemp?,
 *       colorTempKelvin?, rgbColor?, hexColor?, temperature?,
 *       targetTemperature?, hvacMode?, hvacModes?, position?, isOpen?,
 *       locked?, volume?, isMuted?, source?, mediaTitle?, mediaArtist?,
 *       isPlaying?, elevation?, azimuth?, rising?
 *     },
 *     attributes: {
 *       deviceClass?, unitOfMeasurement?, haIcon?, supported?,
 *       supported_color_modes?, source_list?, next_rising?, next_setting?,
 *       next_dawn?, next_dusk?
 *     }
 *   }
 */
class BaseProvider extends EventEmitter {
  type: string
  config: any
  connected: boolean
  name: string
  lastError: any

  constructor(config = {}) {
    super()
    this.config = config
    this.type = config.type || 'generic'
    this.connected = false
    this.name = 'generic'
    this.lastError = null
  }

  async connect() {
    throw new Error('connect() must be implemented by subclass')
  }

  async disconnect() {
    throw new Error('disconnect() must be implemented by subclass')
  }

  async listDevices(providerType?) {
    throw new Error('listDevices() must be implemented by subclass')
  }

  async getDeviceState(deviceId, providerType?) {
    throw new Error('getDeviceState() must be implemented by subclass')
  }

  async turnOn(deviceId, params = {}) {
    throw new Error('turnOn() must be implemented by subclass')
  }

  async turnOff(deviceId, params = {}) {
    throw new Error('turnOff() must be implemented by subclass')
  }

  async toggle(deviceId) {
    return { success: false, error: 'toggle() não suportado por este provider' }
  }

  async sendRemoteCommand(deviceId, command, extra = {}) {
    return { success: false, error: 'sendRemoteCommand() não suportado por este provider' }
  }

  async controlMedia(deviceId, action, value?) {
    return { success: false, error: 'controlMedia() não suportado por este provider' }
  }

  async setClimate(deviceId, temperature, hvacMode) {
    return { success: false, error: 'setClimate() não suportado por este provider' }
  }

  async callService(domain, service, data = {}) {
    throw new Error('callService() must be implemented by subclass')
  }

  getStatus() {
    return { connected: this.connected, name: this.name, type: this.type, lastError: this.lastError }
  }
}

module.exports = BaseProvider
