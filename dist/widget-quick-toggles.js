// src/i18n/index.tsx
import React2, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

// src/i18n/locales/pt-BR.json
var pt_BR_default = {
  "panel.noDevice": "Nenhum dispositivo selecionado para exibi\xE7\xE3o.",
  "panel.timeout": "O servidor do MomAI n\xE3o respondeu (timeout). Verifique se o app est\xE1 rodando.",
  "panel.networkError": "Falha de rede ao falar com o servidor",
  "panel.serviceError": "Erro ao executar servi\xE7o:",
  "connect.title": "Conectar ao Home Assistant",
  "connect.description": "Informe a URL do seu servidor Home Assistant e um Long-Lived Access Token.",
  "connect.urlLabel": "URL do Home Assistant",
  "connect.urlLabelAlt": "URL do Servidor",
  "connect.tokenLabel": "Long-Lived Access Token",
  "connect.showToken": "Mostrar token",
  "connect.hideToken": "Ocultar token",
  "connect.connecting": "Conectando...",
  "connect.connect": "Conectar",
  "connect.connectHA": "Conectar ao Home Assistant",
  "connect.cancel": "Cancelar",
  "connect.disconnect": "Desconectar",
  "connect.reconnect": "Reconectar",
  "connect.syncing": "Sincronizando...",
  "connect.resync": "Resincronizar",
  "connect.tryReconnect": "Tentar Reconectar Agora",
  "connect.tryReconnecting": "Tentando Reconectar...",
  "auth.subtitle": "Conecte seus dispositivos inteligentes ao MomAI informando o endere\xE7o do seu servidor local ou remoto.",
  "auth.loading": "Carregando...",
  "status.connected": "Conectado",
  "status.disconnected": "Offline",
  "status.unavailable": "Home Assistant Indispon\xEDvel",
  "status.unavailableSub": "N\xE3o foi poss\xEDvel estabelecer conex\xE3o com o servidor. Verifique se o Home Assistant est\xE1 ligado e acess\xEDvel na rede.",
  "status.reconnecting": "Reconectando\u2026",
  "status.autoSaved": "Salvo automaticamente",
  "status.autoSavedHint": "As a\xE7\xF5es s\xE3o salvas automaticamente.",
  "status.saving": "Salvando\u2026",
  "status.saveError": "Erro ao salvar. Tente novamente.",
  "status.loading": "Carregando\u2026",
  "domains.light": "Ilumina\xE7\xE3o",
  "domains.switch": "Interruptor",
  "domains.fan": "Ventilador",
  "domains.cover": "Persiana",
  "domains.lock": "Fechadura",
  "domains.climate": "Climatiza\xE7\xE3o",
  "domains.sensor": "Sensor",
  "domains.binarySensor": "Sensor Bin\xE1rio",
  "domains.mediaPlayer": "M\xEDdia / TV",
  "domains.camera": "C\xE2mera",
  "domains.vacuum": "Aspirador",
  "domains.scene": "Cena",
  "domains.automation": "Automa\xE7\xE3o",
  "domains.alarm": "Alarme",
  "domains.remote": "Controle Remoto",
  "domains.sun": "Sol",
  "domains.weather": "Clima",
  "device.on": "Ligado",
  "device.off": "Desligado",
  "device.active": "Ativo",
  "device.inactive": "Inativo",
  "device.open": "Aberto",
  "device.closed": "Fechado",
  "device.locked": "Bloqueado",
  "device.unlocked": "Desbloqueado",
  "device.playing": "Reproduzindo",
  "device.paused": "Pausado",
  "device.online": "Online",
  "device.offline": "Offline",
  "device.unavailable": "Indispon\xEDvel",
  "device.controlable": "Control\xE1veis",
  "device.sensors": "Sensores & Status",
  "device.current": "atual",
  "control.brightness": "Brilho",
  "control.color": "Cor",
  "control.temperature": "Temperatura",
  "control.volume": "Volume",
  "control.playPause": "Play/Pause",
  "filter.allDevices": "Todos os dispositivos",
  "filter.selectOther": "Selecione outro filtro acima para visualizar seus dispositivos.",
  "clock.devicesOn": "{active} de {total} dispositivos ligados",
  "clock.title": "Agora",
  "sun.day": "Dia (Acima do Horizonte)",
  "sun.night": "Noite (Abaixo do Horizonte)",
  "sun.above": "Acima do horizonte",
  "sun.below": "Abaixo do horizonte",
  "sun.rise": "Nascer do Sol",
  "sun.set": "P\xF4r do Sol",
  "actions.title": "A\xE7\xF5es",
  "actions.description": "A\xE7\xF5es executadas automaticamente quando um dispositivo mudar de estado. Defina o gatilho de cada a\xE7\xE3o (ex.: luz da sala ligou \u2192 enviar mensagem no WhatsApp).",
  "actions.addAction": "+ Adicionar a\xE7\xE3o",
  "actions.cancel": "Cancelar",
  "actions.noAutomation": "Nenhuma automa\xE7\xE3o. Campos dispon\xEDveis:",
  "actions.noExtension": "Nenhuma extens\xE3o com a\xE7\xF5es instalada",
  "actions.noDevice": "Nenhum dispositivo nesta categoria",
  "actions.trigger": "Gatilho (quando executar)",
  "actions.device": "Dispositivo",
  "actions.room": "C\xF4modo",
  "actions.anyRoom": "Qualquer",
  "actions.state": "Estado",
  "actions.anyState": "Qualquer",
  "actions.anyStateHint": "Deixe vazio para rodar com qualquer mudan\xE7a de estado.",
  "actions.targetExt": "Extens\xE3o alvo",
  "actions.actionLabel": "A\xE7\xE3o",
  "actions.prefilled": "(pr\xE9-preenchido)",
  "actions.useAction": "Usar esta a\xE7\xE3o",
  "actions.saveChanges": "Salvar altera\xE7\xF5es",
  "actions.when": "Quando:",
  "actions.close": "Fechar",
  "param.device": "Dispositivo",
  "param.action": "A\xE7\xE3o",
  "param.brightness": "Brilho",
  "param.color": "Cor",
  "param.temperature": "Temperatura",
  "param.domain": "Dom\xEDnio",
  "param.service": "Servi\xE7o",
  "param.data": "Dados",
  "param.room": "C\xF4modo",
  "param.camera": "C\xE2mera",
  "param.monitor": "Monitor",
  "param.label": "R\xF3tulo",
  "param.contact": "Contato ou n\xFAmero",
  "param.message": "Mensagem",
  "param.image": "Imagem",
  "tool.sendMessage": "Enviar mensagem",
  "tool.controlDevice": "Controlar dispositivo",
  "tool.setLightColor": "Cor da luz",
  "tool.controlTV": "Controle da TV",
  "tool.controlClimate": "Controlar clima",
  "tool.haService": "Servi\xE7o da casa",
  "tool.listDevices": "Listar dispositivos",
  "tool.queryDevice": "Consultar dispositivo",
  "tool.captureSnapshot": "Capturar print",
  "tool.startMonitoring": "Iniciar monitoramento",
  "tool.listContacts": "Listar contatos",
  "tool.getHistory": "Hist\xF3rico",
  "state.on": "Ligado",
  "state.off": "Desligado",
  "state.cool": "Frio",
  "state.heat": "Quente",
  "state.fanOnly": "Ventila\xE7\xE3o",
  "state.auto": "Autom\xE1tico",
  "state.dry": "Seco",
  "state.heatCool": "Autom\xE1tico (aquecer/resfriar)",
  "state.idle": "Inativo",
  "state.unknown": "Desconhecido",
  "placeholder.deviceName": "Dispositivo",
  "placeholder.deviceState": "Estado",
  "placeholder.deviceRoom": "C\xF4modo",
  "placeholder.entityId": "Entidade",
  "placeholder.image": "Imagem",
  "search.typeToSearch": "Digite para buscar\u2026",
  "search.typeNameOrNumber": "Digite nome ou n\xFAmero",
  "contextMenu.openControl": "Abrir controle",
  "contextMenu.turnOff": "Desligar",
  "contextMenu.turnOn": "Ligar",
  "contextMenu.copyName": "Copiar nome",
  "contextMenu.copyEntityId": "Copiar ID da entidade",
  "contextMenu.hideFromHome": "Ocultar da tela principal",
  "contextMenu.showOnHome": "Mostrar na tela principal",
  "filter.hidden": "Ocultos",
  "categories.lighting": "Ilumina\xE7\xE3o & RGB",
  "categories.climate": "Climatiza\xE7\xE3o",
  "categories.locks": "Fechaduras & Sensores",
  "categories.media": "M\xEDdia & Smart TVs",
  "errors.connectFailed": "Falha ao conectar",
  "errors.disconnectFailed": "Falha ao desconectar",
  "errors.reconnectFailed": "Falha ao tentar reconectar",
  "errors.serverUnavailable": "Servidor indispon\xEDvel ou offline",
  "remote.home": "Menu In\xEDcio (Home)",
  "remote.inputs": "Entradas de v\xEDdeo (Outputs / HDMI / TV)",
  "remote.prev": "Faixa anterior / Voltar m\xEDdia",
  "remote.playPause": "Pausar/Iniciar reprodu\xE7\xE3o",
  "remote.next": "Pr\xF3xima faixa / Avan\xE7ar m\xEDdia",
  "remote.play": "Iniciar reprodu\xE7\xE3o",
  "remote.pause": "Pausar reprodu\xE7\xE3o",
  "remote.back": "Voltar",
  "remote.youtube": "Abrir YouTube",
  "remote.powerOn": "Ligar TV",
  "remote.powerOff": "Desligar TV",
  "remote.mute": "Silenciar (Mudo)",
  "remote.unmute": "Restaurar som (Desmudar)",
  "remote.volDown": "Diminuir volume",
  "remote.volUp": "Aumentar volume",
  "remote.navUp": "Navegar para cima",
  "remote.navDown": "Navegar para baixo",
  "remote.navLeft": "Navegar para esquerda",
  "remote.navRight": "Navegar para direita",
  "remote.confirm": "Confirmar / OK",
  "remote.switchToInput": "Alternar para entrada {src}",
  "remote.defaultRoom": "Sala",
  "remote.smartRemote": "Smart Remote",
  "weather.humidity": "Umidade",
  "weather.pressure": "Press\xE3o",
  "weather.wind": "Vento",
  "weather.unknown": "desconhecido",
  "weather.state.clear-night": "Noite limpa",
  "weather.state.cloudy": "Nublado",
  "weather.state.exceptional": "Condi\xE7\xE3o extrema",
  "weather.state.fog": "Neblina",
  "weather.state.hail": "Granizo",
  "weather.state.lightning": "Tempestade",
  "weather.state.lightning-rainy": "Tempestade com chuva",
  "weather.state.partlycloudy": "Parcialmente nublado",
  "weather.state.pouring": "Chuva forte",
  "weather.state.rainy": "Chuva",
  "weather.state.snowy": "Neve",
  "weather.state.snowy-rainy": "Neve com chuva",
  "weather.state.sunny": "Ensolarado",
  "weather.state.windy": "Ventoso",
  "weather.state.windy-variant": "Vento forte",
  "light.on": "Luz ligada",
  "light.off": "Luz desligada",
  "device.status": "Status do Dispositivo",
  "device.statusOn": "Ativo / Ligado",
  "device.statusOff": "Inativo / Desligado",
  "device.turnOn": "Ligar Dispositivo",
  "device.turnOff": "Desligar Dispositivo",
  "device.humidity": "Umidade",
  "device.value": "Valor",
  "device.noRoom": "C\xF4modo",
  "color.warmOrange": "Laranja Quente",
  "color.softAmber": "\xC2mbar Suave",
  "color.warmWhite": "Branco Quente",
  "color.pureWhite": "Branco Puro",
  "color.iceBlue": "Azul Gelo",
  "color.softPurple": "Roxo Suave",
  "color.pastelPink": "Rosa Pastel",
  "color.coralRed": "Coral Vermelho",
  "actions.edit": "Editar",
  "actions.remove": "Remover",
  "widget.status.title": "Status da casa",
  "widget.status.loading": "Carregando dispositivos\u2026",
  "widget.status.empty": "Nenhum dispositivo encontrado.",
  "widget.status.customizeTitle": "Personalizar status",
  "widget.status.onlyOn": "Somente ligados",
  "widget.status.limit": "M\xE1ximo de dispositivos",
  "widget.toggles.title": "Toggles r\xE1pidos",
  "widget.toggles.loading": "Carregando toggles\u2026",
  "widget.toggles.needsSetup": "Adicione novamente pela Galeria e escolha os dispositivos.",
  "errors.httpError": "Falha na requisi\xE7\xE3o (HTTP {status})",
  "errors.commandFailed": "Falha ao executar o comando",
  "errors.loadFailed": "Falha ao carregar dispositivos",
  "status.stale": "Desatualizado",
  "widget.errors.loadFailed": "Falha ao carregar dispositivos.",
  "widget.errors.commandFailed": "Falha ao executar o comando.",
  "widget.overflow": "+{count}"
};

// src/i18n/locales/en-US.json
var en_US_default = {
  "panel.noDevice": "No device selected for display.",
  "panel.timeout": "MomAI server did not respond (timeout). Check if the app is running.",
  "panel.networkError": "Network error communicating with the server",
  "panel.serviceError": "Error executing service:",
  "connect.title": "Connect to Home Assistant",
  "connect.description": "Enter your Home Assistant server URL and a Long-Lived Access Token.",
  "connect.urlLabel": "Home Assistant URL",
  "connect.urlLabelAlt": "Server URL",
  "connect.tokenLabel": "Long-Lived Access Token",
  "connect.showToken": "Show token",
  "connect.hideToken": "Hide token",
  "connect.connecting": "Connecting...",
  "connect.connect": "Connect",
  "connect.connectHA": "Connect to Home Assistant",
  "connect.cancel": "Cancel",
  "connect.disconnect": "Disconnect",
  "connect.reconnect": "Reconnect",
  "connect.syncing": "Syncing...",
  "connect.resync": "Resync",
  "connect.tryReconnect": "Try Reconnecting Now",
  "connect.tryReconnecting": "Trying to Reconnect...",
  "auth.subtitle": "Connect your smart devices to MomAI by entering your local or remote server address.",
  "auth.loading": "Loading...",
  "status.connected": "Connected",
  "status.disconnected": "Offline",
  "status.unavailable": "Home Assistant Unavailable",
  "status.unavailableSub": "Could not establish a connection to the server. Check if Home Assistant is on and accessible on the network.",
  "status.reconnecting": "Reconnecting\u2026",
  "status.autoSaved": "Auto-saved",
  "status.autoSavedHint": "Actions are saved automatically.",
  "status.saving": "Saving\u2026",
  "status.saveError": "Error saving. Please try again.",
  "status.loading": "Loading\u2026",
  "domains.light": "Lighting",
  "domains.switch": "Switch",
  "domains.fan": "Fan",
  "domains.cover": "Cover",
  "domains.lock": "Lock",
  "domains.climate": "Climate",
  "domains.sensor": "Sensor",
  "domains.binarySensor": "Binary Sensor",
  "domains.mediaPlayer": "Media / TV",
  "domains.camera": "Camera",
  "domains.vacuum": "Vacuum",
  "domains.scene": "Scene",
  "domains.automation": "Automation",
  "domains.alarm": "Alarm",
  "domains.remote": "Remote",
  "domains.sun": "Sun",
  "domains.weather": "Weather",
  "device.on": "On",
  "device.off": "Off",
  "device.active": "Active",
  "device.inactive": "Inactive",
  "device.open": "Open",
  "device.closed": "Closed",
  "device.locked": "Locked",
  "device.unlocked": "Unlocked",
  "device.playing": "Playing",
  "device.paused": "Paused",
  "device.online": "Online",
  "device.offline": "Offline",
  "device.unavailable": "Unavailable",
  "device.controlable": "Controllable",
  "device.sensors": "Sensors & Status",
  "device.current": "current",
  "control.brightness": "Brightness",
  "control.color": "Color",
  "control.temperature": "Temperature",
  "control.volume": "Volume",
  "control.playPause": "Play/Pause",
  "filter.allDevices": "All devices",
  "filter.selectOther": "Select another filter above to view your devices.",
  "clock.devicesOn": "{active} of {total} devices on",
  "clock.title": "Now",
  "sun.day": "Day (Above Horizon)",
  "sun.night": "Night (Below Horizon)",
  "sun.above": "Above the horizon",
  "sun.below": "Below the horizon",
  "sun.rise": "Sunrise",
  "sun.set": "Sunset",
  "actions.title": "Actions",
  "actions.description": "Actions executed automatically when a device changes state. Define each action's trigger (e.g., living room light turned on \u2192 send WhatsApp message).",
  "actions.addAction": "+ Add action",
  "actions.cancel": "Cancel",
  "actions.noAutomation": "No automations. Available fields:",
  "actions.noExtension": "No extension with actions installed",
  "actions.noDevice": "No devices in this category",
  "actions.trigger": "Trigger (when to run)",
  "actions.device": "Device",
  "actions.room": "Room",
  "actions.anyRoom": "Any",
  "actions.state": "State",
  "actions.anyState": "Any",
  "actions.anyStateHint": "Leave empty to run on any state change.",
  "actions.targetExt": "Target extension",
  "actions.actionLabel": "Action",
  "actions.prefilled": "(pre-filled)",
  "actions.useAction": "Use this action",
  "actions.saveChanges": "Save changes",
  "actions.when": "When:",
  "actions.close": "Close",
  "param.device": "Device",
  "param.action": "Action",
  "param.brightness": "Brightness",
  "param.color": "Color",
  "param.temperature": "Temperature",
  "param.domain": "Domain",
  "param.service": "Service",
  "param.data": "Data",
  "param.room": "Room",
  "param.camera": "Camera",
  "param.monitor": "Monitor",
  "param.label": "Label",
  "param.contact": "Contact or number",
  "param.message": "Message",
  "param.image": "Image",
  "tool.sendMessage": "Send message",
  "tool.controlDevice": "Control device",
  "tool.setLightColor": "Light color",
  "tool.controlTV": "TV control",
  "tool.controlClimate": "Climate control",
  "tool.haService": "Home service",
  "tool.listDevices": "List devices",
  "tool.queryDevice": "Query device",
  "tool.captureSnapshot": "Capture screenshot",
  "tool.startMonitoring": "Start monitoring",
  "tool.listContacts": "List contacts",
  "tool.getHistory": "History",
  "state.on": "On",
  "state.off": "Off",
  "state.cool": "Cool",
  "state.heat": "Heat",
  "state.fanOnly": "Fan only",
  "state.auto": "Auto",
  "state.dry": "Dry",
  "state.heatCool": "Auto (heat/cool)",
  "state.idle": "Idle",
  "state.unknown": "Unknown",
  "placeholder.deviceName": "Device",
  "placeholder.deviceState": "State",
  "placeholder.deviceRoom": "Room",
  "placeholder.entityId": "Entity",
  "placeholder.image": "Image",
  "search.typeToSearch": "Type to search\u2026",
  "search.typeNameOrNumber": "Type name or number",
  "contextMenu.openControl": "Open control",
  "contextMenu.turnOff": "Turn off",
  "contextMenu.turnOn": "Turn on",
  "contextMenu.copyName": "Copy name",
  "contextMenu.copyEntityId": "Copy entity ID",
  "contextMenu.hideFromHome": "Hide from home",
  "contextMenu.showOnHome": "Show on home",
  "filter.hidden": "Hidden",
  "categories.lighting": "Lighting & RGB",
  "categories.climate": "Climate",
  "categories.locks": "Locks & Sensors",
  "categories.media": "Media & Smart TVs",
  "errors.connectFailed": "Failed to connect",
  "errors.disconnectFailed": "Failed to disconnect",
  "errors.reconnectFailed": "Failed to reconnect",
  "errors.serverUnavailable": "Server unavailable or offline",
  "remote.home": "Home Menu (Home)",
  "remote.inputs": "Video inputs (Outputs / HDMI / TV)",
  "remote.prev": "Previous track / Media back",
  "remote.playPause": "Pause/Start playback",
  "remote.next": "Next track / Media forward",
  "remote.play": "Start playback",
  "remote.pause": "Pause playback",
  "remote.back": "Back",
  "remote.youtube": "Open YouTube",
  "remote.powerOn": "Turn on TV",
  "remote.powerOff": "Turn off TV",
  "remote.mute": "Mute",
  "remote.unmute": "Unmute",
  "remote.volDown": "Decrease volume",
  "remote.volUp": "Increase volume",
  "remote.navUp": "Navigate up",
  "remote.navDown": "Navigate down",
  "remote.navLeft": "Navigate left",
  "remote.navRight": "Navigate right",
  "remote.confirm": "Confirm / OK",
  "remote.switchToInput": "Switch to input {src}",
  "remote.defaultRoom": "Living room",
  "remote.smartRemote": "Smart Remote",
  "weather.humidity": "Humidity",
  "weather.pressure": "Pressure",
  "weather.wind": "Wind",
  "weather.unknown": "unknown",
  "weather.state.clear-night": "Clear night",
  "weather.state.cloudy": "Cloudy",
  "weather.state.exceptional": "Exceptional",
  "weather.state.fog": "Fog",
  "weather.state.hail": "Hail",
  "weather.state.lightning": "Lightning",
  "weather.state.lightning-rainy": "Lightning and rain",
  "weather.state.partlycloudy": "Partly cloudy",
  "weather.state.pouring": "Heavy rain",
  "weather.state.rainy": "Rain",
  "weather.state.snowy": "Snow",
  "weather.state.snowy-rainy": "Snow and rain",
  "weather.state.sunny": "Sunny",
  "weather.state.windy": "Windy",
  "weather.state.windy-variant": "Strong wind",
  "light.on": "Light on",
  "light.off": "Light off",
  "device.status": "Device Status",
  "device.statusOn": "Active / On",
  "device.statusOff": "Inactive / Off",
  "device.turnOn": "Turn On Device",
  "device.turnOff": "Turn Off Device",
  "device.humidity": "Humidity",
  "device.value": "Value",
  "device.noRoom": "Room",
  "color.warmOrange": "Warm Orange",
  "color.softAmber": "Soft Amber",
  "color.warmWhite": "Warm White",
  "color.pureWhite": "Pure White",
  "color.iceBlue": "Ice Blue",
  "color.softPurple": "Soft Purple",
  "color.pastelPink": "Pastel Pink",
  "color.coralRed": "Coral Red",
  "actions.edit": "Edit",
  "actions.remove": "Remove",
  "widget.status.title": "Home status",
  "widget.status.loading": "Loading devices\u2026",
  "widget.status.empty": "No devices found.",
  "widget.status.customizeTitle": "Customize status",
  "widget.status.onlyOn": "Only on",
  "widget.status.limit": "Max devices",
  "widget.toggles.title": "Quick toggles",
  "widget.toggles.loading": "Loading toggles\u2026",
  "widget.toggles.needsSetup": "Add again from the Gallery and select devices.",
  "errors.httpError": "Request failed (HTTP {status})",
  "errors.commandFailed": "Failed to execute command",
  "errors.loadFailed": "Failed to load devices",
  "status.stale": "Outdated",
  "widget.errors.loadFailed": "Failed to load devices.",
  "widget.errors.commandFailed": "Failed to execute command.",
  "widget.overflow": "+{count}"
};

// src/i18n/locales/es.json
var es_default = {
  "panel.noDevice": "Ning\xFAn dispositivo seleccionado para mostrar.",
  "panel.timeout": "El servidor de MomAI no respondi\xF3 (timeout). Verifique si la app est\xE1 ejecut\xE1ndose.",
  "panel.networkError": "Error de red al comunicarse con el servidor",
  "panel.serviceError": "Error al ejecutar el servicio:",
  "connect.title": "Conectar a Home Assistant",
  "connect.description": "Ingrese la URL de su servidor Home Assistant y un Long-Lived Access Token.",
  "connect.urlLabel": "URL de Home Assistant",
  "connect.urlLabelAlt": "URL del Servidor",
  "connect.tokenLabel": "Long-Lived Access Token",
  "connect.showToken": "Mostrar token",
  "connect.hideToken": "Ocultar token",
  "connect.connecting": "Conectando...",
  "connect.connect": "Conectar",
  "connect.connectHA": "Conectar a Home Assistant",
  "connect.cancel": "Cancelar",
  "connect.disconnect": "Desconectar",
  "connect.reconnect": "Reconectar",
  "connect.syncing": "Sincronizando...",
  "connect.resync": "Resincronizar",
  "connect.tryReconnect": "Intentar Reconectar Ahora",
  "connect.tryReconnecting": "Intentando Reconectar...",
  "auth.subtitle": "Conecta tus dispositivos inteligentes a MomAI ingresando la direcci\xF3n de tu servidor local o remoto.",
  "auth.loading": "Cargando...",
  "status.connected": "Conectado",
  "status.disconnected": "Sin conexi\xF3n",
  "status.unavailable": "Home Assistant No Disponible",
  "status.unavailableSub": "No se pudo establecer conexi\xF3n con el servidor. Verifique que Home Assistant est\xE9 encendido y accesible en la red.",
  "status.reconnecting": "Reconectando\u2026",
  "status.autoSaved": "Guardado autom\xE1ticamente",
  "status.autoSavedHint": "Las acciones se guardan autom\xE1ticamente.",
  "status.saving": "Guardando\u2026",
  "status.saveError": "Error al guardar. Int\xE9ntelo de nuevo.",
  "status.loading": "Cargando\u2026",
  "domains.light": "Iluminaci\xF3n",
  "domains.switch": "Interruptor",
  "domains.fan": "Ventilador",
  "domains.cover": "Persiana",
  "domains.lock": "Cerradura",
  "domains.climate": "Climatizaci\xF3n",
  "domains.sensor": "Sensor",
  "domains.binarySensor": "Sensor Binario",
  "domains.mediaPlayer": "Medios / TV",
  "domains.camera": "C\xE1mara",
  "domains.vacuum": "Aspiradora",
  "domains.scene": "Escena",
  "domains.automation": "Automatizaci\xF3n",
  "domains.alarm": "Alarma",
  "domains.remote": "Control Remoto",
  "domains.sun": "Sol",
  "domains.weather": "Clima",
  "device.on": "Encendido",
  "device.off": "Apagado",
  "device.active": "Activo",
  "device.inactive": "Inactivo",
  "device.open": "Abierto",
  "device.closed": "Cerrado",
  "device.locked": "Bloqueado",
  "device.unlocked": "Desbloqueado",
  "device.playing": "Reproduciendo",
  "device.paused": "Pausado",
  "device.online": "En l\xEDnea",
  "device.offline": "Sin conexi\xF3n",
  "device.unavailable": "No disponible",
  "device.controlable": "Controlables",
  "device.sensors": "Sensores y Estado",
  "device.current": "actual",
  "control.brightness": "Brillo",
  "control.color": "Color",
  "control.temperature": "Temperatura",
  "control.volume": "Volumen",
  "control.playPause": "Reproducir/Pausar",
  "filter.allDevices": "Todos los dispositivos",
  "filter.selectOther": "Seleccione otro filtro arriba para ver sus dispositivos.",
  "clock.devicesOn": "{active} de {total} dispositivos encendidos",
  "clock.title": "Ahora",
  "sun.day": "D\xEDa (Sobre el Horizonte)",
  "sun.night": "Noche (Bajo el Horizonte)",
  "sun.above": "Sobre el horizonte",
  "sun.below": "Bajo el horizonte",
  "sun.rise": "Amanecer",
  "sun.set": "Atardecer",
  "actions.title": "Acciones",
  "actions.description": "Acciones ejecutadas autom\xE1ticamente cuando un dispositivo cambia de estado. Defina el disparador de cada acci\xF3n (ej.: luz de la sala encendida \u2192 enviar mensaje por WhatsApp).",
  "actions.addAction": "+ Agregar acci\xF3n",
  "actions.cancel": "Cancelar",
  "actions.noAutomation": "Sin automatizaciones. Campos disponibles:",
  "actions.noExtension": "Ninguna extensi\xF3n con acciones instalada",
  "actions.noDevice": "Sin dispositivos en esta categor\xEDa",
  "actions.trigger": "Disparador (cu\xE1ndo ejecutar)",
  "actions.device": "Dispositivo",
  "actions.room": "Habitaci\xF3n",
  "actions.anyRoom": "Cualquiera",
  "actions.state": "Estado",
  "actions.anyState": "Cualquiera",
  "actions.anyStateHint": "Deje vac\xEDo para ejecutar en cualquier cambio de estado.",
  "actions.targetExt": "Extensi\xF3n destino",
  "actions.actionLabel": "Acci\xF3n",
  "actions.prefilled": "(pre-rellenado)",
  "actions.useAction": "Usar esta acci\xF3n",
  "actions.saveChanges": "Guardar cambios",
  "actions.when": "Cuando:",
  "actions.close": "Cerrar",
  "param.device": "Dispositivo",
  "param.action": "Acci\xF3n",
  "param.brightness": "Brillo",
  "param.color": "Color",
  "param.temperature": "Temperatura",
  "param.domain": "Dominio",
  "param.service": "Servicio",
  "param.data": "Datos",
  "param.room": "Habitaci\xF3n",
  "param.camera": "C\xE1mara",
  "param.monitor": "Monitor",
  "param.label": "Etiqueta",
  "param.contact": "Contacto o n\xFAmero",
  "param.message": "Mensaje",
  "param.image": "Imagen",
  "tool.sendMessage": "Enviar mensaje",
  "tool.controlDevice": "Controlar dispositivo",
  "tool.setLightColor": "Color de luz",
  "tool.controlTV": "Control de TV",
  "tool.controlClimate": "Control de clima",
  "tool.haService": "Servicio del hogar",
  "tool.listDevices": "Listar dispositivos",
  "tool.queryDevice": "Consultar dispositivo",
  "tool.captureSnapshot": "Capturar pantalla",
  "tool.startMonitoring": "Iniciar monitoreo",
  "tool.listContacts": "Listar contactos",
  "tool.getHistory": "Historial",
  "state.on": "Encendido",
  "state.off": "Apagado",
  "state.cool": "Fr\xEDo",
  "state.heat": "Calor",
  "state.fanOnly": "Solo ventilador",
  "state.auto": "Autom\xE1tico",
  "state.dry": "Seco",
  "state.heatCool": "Autom\xE1tico (calor/fr\xEDo)",
  "state.idle": "Inactivo",
  "state.unknown": "Desconocido",
  "placeholder.deviceName": "Dispositivo",
  "placeholder.deviceState": "Estado",
  "placeholder.deviceRoom": "Habitaci\xF3n",
  "placeholder.entityId": "Entidad",
  "placeholder.image": "Imagen",
  "search.typeToSearch": "Escriba para buscar\u2026",
  "search.typeNameOrNumber": "Escriba nombre o n\xFAmero",
  "contextMenu.openControl": "Abrir control",
  "contextMenu.turnOff": "Apagar",
  "contextMenu.turnOn": "Encender",
  "contextMenu.copyName": "Copiar nombre",
  "contextMenu.copyEntityId": "Copiar ID de entidad",
  "contextMenu.hideFromHome": "Ocultar de la pantalla principal",
  "contextMenu.showOnHome": "Mostrar en la pantalla principal",
  "filter.hidden": "Ocultos",
  "categories.lighting": "Iluminaci\xF3n y RGB",
  "categories.climate": "Climatizaci\xF3n",
  "categories.locks": "Cerraduras y Sensores",
  "categories.media": "Medios y Smart TVs",
  "errors.connectFailed": "Error al conectar",
  "errors.disconnectFailed": "Error al desconectar",
  "errors.reconnectFailed": "Error al reconectar",
  "errors.serverUnavailable": "Servidor no disponible o sin conexi\xF3n",
  "remote.home": "Men\xFA Inicio (Home)",
  "remote.inputs": "Entradas de video (Outputs / HDMI / TV)",
  "remote.prev": "Pista anterior / Retroceder",
  "remote.playPause": "Pausar/Iniciar reproducci\xF3n",
  "remote.next": "Pista siguiente / Avanzar",
  "remote.play": "Iniciar reproducci\xF3n",
  "remote.pause": "Pausar reproducci\xF3n",
  "remote.back": "Volver",
  "remote.youtube": "Abrir YouTube",
  "remote.powerOn": "Encender TV",
  "remote.powerOff": "Apagar TV",
  "remote.mute": "Silenciar",
  "remote.unmute": "Restaurar sonido",
  "remote.volDown": "Bajar volumen",
  "remote.volUp": "Subir volumen",
  "remote.navUp": "Navegar hacia arriba",
  "remote.navDown": "Navegar hacia abajo",
  "remote.navLeft": "Navegar a la izquierda",
  "remote.navRight": "Navegar a la derecha",
  "remote.confirm": "Confirmar / OK",
  "remote.switchToInput": "Cambiar a la entrada {src}",
  "remote.defaultRoom": "Sala",
  "remote.smartRemote": "Smart Remote",
  "weather.humidity": "Humedad",
  "weather.pressure": "Presi\xF3n",
  "weather.wind": "Viento",
  "weather.unknown": "desconocido",
  "weather.state.clear-night": "Noche despejada",
  "weather.state.cloudy": "Nublado",
  "weather.state.exceptional": "Condici\xF3n extrema",
  "weather.state.fog": "Niebla",
  "weather.state.hail": "Granizo",
  "weather.state.lightning": "Tormenta",
  "weather.state.lightning-rainy": "Tormenta con lluvia",
  "weather.state.partlycloudy": "Parcialmente nublado",
  "weather.state.pouring": "Lluvia intensa",
  "weather.state.rainy": "Lluvia",
  "weather.state.snowy": "Nieve",
  "weather.state.snowy-rainy": "Nieve con lluvia",
  "weather.state.sunny": "Soleado",
  "weather.state.windy": "Ventoso",
  "weather.state.windy-variant": "Viento fuerte",
  "light.on": "Luz encendida",
  "light.off": "Luz apagada",
  "device.status": "Estado del Dispositivo",
  "device.statusOn": "Activo / Encendido",
  "device.statusOff": "Inactivo / Apagado",
  "device.turnOn": "Encender Dispositivo",
  "device.turnOff": "Apagar Dispositivo",
  "device.humidity": "Humedad",
  "device.value": "Valor",
  "device.noRoom": "Habitaci\xF3n",
  "color.warmOrange": "Naranja C\xE1lido",
  "color.softAmber": "\xC1mbar Suave",
  "color.warmWhite": "Blanco C\xE1lido",
  "color.pureWhite": "Blanco Puro",
  "color.iceBlue": "Azul Hielo",
  "color.softPurple": "Morado Suave",
  "color.pastelPink": "Rosa Pastel",
  "color.coralRed": "Rojo Coral",
  "actions.edit": "Editar",
  "actions.remove": "Eliminar",
  "widget.status.title": "Estado del hogar",
  "widget.status.loading": "Cargando dispositivos\u2026",
  "widget.status.empty": "Sin dispositivos.",
  "widget.status.customizeTitle": "Personalizar estado",
  "widget.status.onlyOn": "Solo encendidos",
  "widget.status.limit": "M\xE1ximo de dispositivos",
  "widget.toggles.title": "Accesos r\xE1pidos",
  "widget.toggles.loading": "Cargando accesos\u2026",
  "widget.toggles.needsSetup": "A\xF1ade de nuevo desde la Galer\xEDa y elige dispositivos.",
  "errors.httpError": "Error en la solicitud (HTTP {status})",
  "errors.commandFailed": "Error al ejecutar el comando",
  "errors.loadFailed": "Error al cargar dispositivos",
  "status.stale": "Desactualizado",
  "widget.errors.loadFailed": "No se pudieron cargar los dispositivos.",
  "widget.errors.commandFailed": "No se pudo ejecutar el comando.",
  "widget.overflow": "+{count}"
};

// src/i18n/locales/de.json
var de_default = {
  "panel.noDevice": "Kein Ger\xE4t zur Anzeige ausgew\xE4hlt.",
  "panel.timeout": "MomAI-Server hat nicht geantwortet (Timeout). Pr\xFCfe, ob die App l\xE4uft.",
  "panel.networkError": "Netzwerkfehler bei der Kommunikation mit dem Server",
  "panel.serviceError": "Fehler beim Ausf\xFChren des Dienstes:",
  "connect.title": "Mit Home Assistant verbinden",
  "connect.description": "Gib die URL deines Home Assistant-Servers und ein Long-Lived Access Token ein.",
  "connect.urlLabel": "Home Assistant-URL",
  "connect.urlLabelAlt": "Server-URL",
  "connect.tokenLabel": "Long-Lived Access Token",
  "connect.showToken": "Token anzeigen",
  "connect.hideToken": "Token ausblenden",
  "connect.connecting": "Verbinde...",
  "connect.connect": "Verbinden",
  "connect.connectHA": "Mit Home Assistant verbinden",
  "connect.cancel": "Abbrechen",
  "connect.disconnect": "Trennen",
  "connect.reconnect": "Erneut verbinden",
  "connect.syncing": "Synchronisiere...",
  "connect.resync": "Erneut synchronisieren",
  "connect.tryReconnect": "Jetzt erneut verbinden",
  "connect.tryReconnecting": "Verbinde erneut...",
  "auth.subtitle": "Verbinde deine Smart-Ger\xE4te mit MomAI, indem du die Adresse deines lokalen oder Remote-Servers eingibst.",
  "auth.loading": "L\xE4dt...",
  "status.connected": "Verbunden",
  "status.disconnected": "Offline",
  "status.unavailable": "Home Assistant nicht verf\xFCgbar",
  "status.unavailableSub": "Es konnte keine Verbindung zum Server hergestellt werden. Pr\xFCfe, ob Home Assistant eingeschaltet und im Netzwerk erreichbar ist.",
  "status.reconnecting": "Verbindung wird wiederhergestellt\u2026",
  "status.autoSaved": "Automatisch gespeichert",
  "status.autoSavedHint": "Aktionen werden automatisch gespeichert.",
  "status.saving": "Speichert\u2026",
  "status.saveError": "Fehler beim Speichern. Bitte versuche es erneut.",
  "status.loading": "L\xE4dt\u2026",
  "domains.light": "Beleuchtung",
  "domains.switch": "Schalter",
  "domains.fan": "Ventilator",
  "domains.cover": "Abdeckung",
  "domains.lock": "Schloss",
  "domains.climate": "Klima",
  "domains.sensor": "Sensor",
  "domains.binarySensor": "Bin\xE4rsensor",
  "domains.mediaPlayer": "Medien / TV",
  "domains.camera": "Kamera",
  "domains.vacuum": "Staubsauger",
  "domains.scene": "Szene",
  "domains.automation": "Automatisierung",
  "domains.alarm": "Alarm",
  "domains.remote": "Fernbedienung",
  "domains.sun": "Sonne",
  "domains.weather": "Wetter",
  "device.on": "Ein",
  "device.off": "Aus",
  "device.active": "Aktiv",
  "device.inactive": "Inaktiv",
  "device.open": "Offen",
  "device.closed": "Geschlossen",
  "device.locked": "Verriegelt",
  "device.unlocked": "Entriegelt",
  "device.playing": "Wiedergabe",
  "device.paused": "Pausiert",
  "device.online": "Online",
  "device.offline": "Offline",
  "device.unavailable": "Nicht verf\xFCgbar",
  "device.controlable": "Steuerbar",
  "device.sensors": "Sensoren & Status",
  "device.current": "aktuell",
  "control.brightness": "Helligkeit",
  "control.color": "Farbe",
  "control.temperature": "Temperatur",
  "control.volume": "Lautst\xE4rke",
  "control.playPause": "Play/Pause",
  "filter.allDevices": "Alle Ger\xE4te",
  "filter.selectOther": "W\xE4hle oben einen anderen Filter, um deine Ger\xE4te anzuzeigen.",
  "clock.devicesOn": "{active} von {total} Ger\xE4ten eingeschaltet",
  "clock.title": "Jetzt",
  "sun.day": "Tag (\xFCber dem Horizont)",
  "sun.night": "Nacht (unter dem Horizont)",
  "sun.above": "\xDCber dem Horizont",
  "sun.below": "Unter dem Horizont",
  "sun.rise": "Sonnenaufgang",
  "sun.set": "Sonnenuntergang",
  "actions.title": "Aktionen",
  "actions.description": "Aktionen, die automatisch ausgef\xFChrt werden, wenn ein Ger\xE4t seinen Zustand \xE4ndert. Lege den Ausl\xF6ser jeder Aktion fest (z. B. Wohnzimmerlicht eingeschaltet \u2192 WhatsApp-Nachricht senden).",
  "actions.addAction": "+ Aktion hinzuf\xFCgen",
  "actions.cancel": "Abbrechen",
  "actions.noAutomation": "Keine Automatisierungen. Verf\xFCgbare Felder:",
  "actions.noExtension": "Keine Erweiterung mit Aktionen installiert",
  "actions.noDevice": "Keine Ger\xE4te in dieser Kategorie",
  "actions.trigger": "Ausl\xF6ser (wann ausf\xFChren)",
  "actions.device": "Ger\xE4t",
  "actions.room": "Raum",
  "actions.anyRoom": "Beliebig",
  "actions.state": "Zustand",
  "actions.anyState": "Beliebig",
  "actions.anyStateHint": "Leer lassen, um bei jeder Zustands\xE4nderung auszuf\xFChren.",
  "actions.targetExt": "Zielerweiterung",
  "actions.actionLabel": "Aktion",
  "actions.prefilled": "(vorausgef\xFCllt)",
  "actions.useAction": "Diese Aktion verwenden",
  "actions.saveChanges": "\xC4nderungen speichern",
  "actions.when": "Wenn:",
  "actions.close": "Schlie\xDFen",
  "param.device": "Ger\xE4t",
  "param.action": "Aktion",
  "param.brightness": "Helligkeit",
  "param.color": "Farbe",
  "param.temperature": "Temperatur",
  "param.domain": "Dom\xE4ne",
  "param.service": "Dienst",
  "param.data": "Daten",
  "param.room": "Raum",
  "param.camera": "Kamera",
  "param.monitor": "Monitor",
  "param.label": "Bezeichnung",
  "param.contact": "Kontakt oder Nummer",
  "param.message": "Nachricht",
  "param.image": "Bild",
  "tool.sendMessage": "Nachricht senden",
  "tool.controlDevice": "Ger\xE4t steuern",
  "tool.setLightColor": "Lichtfarbe",
  "tool.controlTV": "TV-Steuerung",
  "tool.controlClimate": "Klimasteuerung",
  "tool.haService": "Home-Dienst",
  "tool.listDevices": "Ger\xE4te auflisten",
  "tool.queryDevice": "Ger\xE4t abfragen",
  "tool.captureSnapshot": "Screenshot aufnehmen",
  "tool.startMonitoring": "\xDCberwachung starten",
  "tool.listContacts": "Kontakte auflisten",
  "tool.getHistory": "Verlauf",
  "state.on": "Ein",
  "state.off": "Aus",
  "state.cool": "K\xFChlen",
  "state.heat": "Heizen",
  "state.fanOnly": "Nur L\xFCfter",
  "state.auto": "Auto",
  "state.dry": "Trocknen",
  "state.heatCool": "Auto (Heizen/K\xFChlen)",
  "state.idle": "Inaktiv",
  "state.unknown": "Unbekannt",
  "placeholder.deviceName": "Ger\xE4t",
  "placeholder.deviceState": "Zustand",
  "placeholder.deviceRoom": "Raum",
  "placeholder.entityId": "Entit\xE4t",
  "placeholder.image": "Bild",
  "search.typeToSearch": "Zum Suchen tippen\u2026",
  "search.typeNameOrNumber": "Name oder Nummer eingeben",
  "contextMenu.openControl": "Steuerung \xF6ffnen",
  "contextMenu.turnOff": "Ausschalten",
  "contextMenu.turnOn": "Einschalten",
  "contextMenu.copyName": "Namen kopieren",
  "contextMenu.copyEntityId": "Entit\xE4ts-ID kopieren",
  "contextMenu.hideFromHome": "Auf Startseite ausblenden",
  "contextMenu.showOnHome": "Auf Startseite anzeigen",
  "filter.hidden": "Ausgeblendet",
  "categories.lighting": "Beleuchtung & RGB",
  "categories.climate": "Klima",
  "categories.locks": "Schl\xF6sser & Sensoren",
  "categories.media": "Medien & Smart-TVs",
  "errors.connectFailed": "Verbindung fehlgeschlagen",
  "errors.disconnectFailed": "Trennen fehlgeschlagen",
  "errors.reconnectFailed": "Erneutes Verbinden fehlgeschlagen",
  "errors.serverUnavailable": "Server nicht verf\xFCgbar oder offline",
  "remote.home": "Home-Men\xFC (Home)",
  "remote.inputs": "Videoeing\xE4nge (Outputs / HDMI / TV)",
  "remote.prev": "Vorheriger Titel / Medien zur\xFCck",
  "remote.playPause": "Wiedergabe pausieren/starten",
  "remote.next": "N\xE4chster Titel / Medien vor",
  "remote.play": "Wiedergabe starten",
  "remote.pause": "Wiedergabe pausieren",
  "remote.back": "Zur\xFCck",
  "remote.youtube": "YouTube \xF6ffnen",
  "remote.powerOn": "TV einschalten",
  "remote.powerOff": "TV ausschalten",
  "remote.mute": "Stummschalten",
  "remote.unmute": "Stummschaltung aufheben",
  "remote.volDown": "Lautst\xE4rke verringern",
  "remote.volUp": "Lautst\xE4rke erh\xF6hen",
  "remote.navUp": "Nach oben navigieren",
  "remote.navDown": "Nach unten navigieren",
  "remote.navLeft": "Nach links navigieren",
  "remote.navRight": "Nach rechts navigieren",
  "remote.confirm": "Best\xE4tigen / OK",
  "remote.switchToInput": "Zu Eingang {src} wechseln",
  "remote.defaultRoom": "Wohnzimmer",
  "remote.smartRemote": "Smart Remote",
  "weather.humidity": "Luftfeuchtigkeit",
  "weather.pressure": "Luftdruck",
  "weather.wind": "Wind",
  "weather.unknown": "unbekannt",
  "weather.state.clear-night": "Klare Nacht",
  "weather.state.cloudy": "Bew\xF6lkt",
  "weather.state.exceptional": "Au\xDFergew\xF6hnlich",
  "weather.state.fog": "Nebel",
  "weather.state.hail": "Hagel",
  "weather.state.lightning": "Gewitter",
  "weather.state.lightning-rainy": "Gewitter mit Regen",
  "weather.state.partlycloudy": "Teilweise bew\xF6lkt",
  "weather.state.pouring": "Starkregen",
  "weather.state.rainy": "Regen",
  "weather.state.snowy": "Schnee",
  "weather.state.snowy-rainy": "Schnee und Regen",
  "weather.state.sunny": "Sonnig",
  "weather.state.windy": "Windig",
  "weather.state.windy-variant": "Starker Wind",
  "light.on": "Licht ein",
  "light.off": "Licht aus",
  "device.status": "Ger\xE4testatus",
  "device.statusOn": "Aktiv / Ein",
  "device.statusOff": "Inaktiv / Aus",
  "device.turnOn": "Ger\xE4t einschalten",
  "device.turnOff": "Ger\xE4t ausschalten",
  "device.humidity": "Luftfeuchtigkeit",
  "device.value": "Wert",
  "device.noRoom": "Raum",
  "color.warmOrange": "Warmes Orange",
  "color.softAmber": "Sanftes Bernstein",
  "color.warmWhite": "Warmwei\xDF",
  "color.pureWhite": "Reinwei\xDF",
  "color.iceBlue": "Eisblau",
  "color.softPurple": "Sanftes Violett",
  "color.pastelPink": "Pastellrosa",
  "color.coralRed": "Korallenrot",
  "actions.edit": "Bearbeiten",
  "actions.remove": "Entfernen",
  "widget.status.title": "Home-Status",
  "widget.status.loading": "Ger\xE4te werden geladen\u2026",
  "widget.status.empty": "Keine Ger\xE4te.",
  "widget.status.customizeTitle": "Status anpassen",
  "widget.status.onlyOn": "Nur eingeschaltete",
  "widget.status.limit": "Max. Ger\xE4te",
  "widget.toggles.title": "Schnellschalter",
  "widget.toggles.loading": "Schalter werden geladen\u2026",
  "widget.toggles.needsSetup": "Erneut \xFCber die Galerie hinzuf\xFCgen und Ger\xE4te w\xE4hlen.",
  "errors.httpError": "Anfrage fehlgeschlagen (HTTP {status})",
  "errors.commandFailed": "Befehl konnte nicht ausgef\xFChrt werden",
  "errors.loadFailed": "Ger\xE4te konnten nicht geladen werden",
  "status.stale": "Veraltet",
  "widget.errors.loadFailed": "Ger\xE4te konnten nicht geladen werden.",
  "widget.errors.commandFailed": "Befehl konnte nicht ausgef\xFChrt werden.",
  "widget.overflow": "+{count}"
};

// src/i18n/locales/fr.json
var fr_default = {
  "panel.noDevice": "Aucun appareil s\xE9lectionn\xE9 pour l'affichage.",
  "panel.timeout": "Le serveur MomAI n'a pas r\xE9pondu (d\xE9lai d\xE9pass\xE9). V\xE9rifiez que l'application est en cours d'ex\xE9cution.",
  "panel.networkError": "Erreur r\xE9seau lors de la communication avec le serveur",
  "panel.serviceError": "Erreur lors de l'ex\xE9cution du service :",
  "connect.title": "Se connecter \xE0 Home Assistant",
  "connect.description": "Saisissez l'URL de votre serveur Home Assistant et un jeton d'acc\xE8s longue dur\xE9e.",
  "connect.urlLabel": "URL de Home Assistant",
  "connect.urlLabelAlt": "URL du serveur",
  "connect.tokenLabel": "Jeton d'acc\xE8s longue dur\xE9e",
  "connect.showToken": "Afficher le jeton",
  "connect.hideToken": "Masquer le jeton",
  "connect.connecting": "Connexion...",
  "connect.connect": "Se connecter",
  "connect.connectHA": "Se connecter \xE0 Home Assistant",
  "connect.cancel": "Annuler",
  "connect.disconnect": "Se d\xE9connecter",
  "connect.reconnect": "Se reconnecter",
  "connect.syncing": "Synchronisation...",
  "connect.resync": "Resynchroniser",
  "connect.tryReconnect": "R\xE9essayer la connexion",
  "connect.tryReconnecting": "Tentative de reconnexion...",
  "auth.subtitle": "Connectez vos appareils intelligents \xE0 MomAI en saisissant l'adresse de votre serveur local ou distant.",
  "auth.loading": "Chargement...",
  "status.connected": "Connect\xE9",
  "status.disconnected": "Hors ligne",
  "status.unavailable": "Home Assistant indisponible",
  "status.unavailableSub": "Impossible d'\xE9tablir la connexion au serveur. V\xE9rifiez que Home Assistant est allum\xE9 et accessible sur le r\xE9seau.",
  "status.reconnecting": "Reconnexion\u2026",
  "status.autoSaved": "Enregistr\xE9 automatiquement",
  "status.autoSavedHint": "Les actions sont enregistr\xE9es automatiquement.",
  "status.saving": "Enregistrement\u2026",
  "status.saveError": "Erreur d'enregistrement. Veuillez r\xE9essayer.",
  "status.loading": "Chargement\u2026",
  "domains.light": "\xC9clairage",
  "domains.switch": "Interrupteur",
  "domains.fan": "Ventilateur",
  "domains.cover": "Volet",
  "domains.lock": "Serrure",
  "domains.climate": "Climatisation",
  "domains.sensor": "Capteur",
  "domains.binarySensor": "Capteur binaire",
  "domains.mediaPlayer": "M\xE9dia / TV",
  "domains.camera": "Cam\xE9ra",
  "domains.vacuum": "Aspirateur",
  "domains.scene": "Sc\xE8ne",
  "domains.automation": "Automatisation",
  "domains.alarm": "Alarme",
  "domains.remote": "T\xE9l\xE9commande",
  "domains.sun": "Soleil",
  "domains.weather": "M\xE9t\xE9o",
  "device.on": "Allum\xE9",
  "device.off": "\xC9teint",
  "device.active": "Actif",
  "device.inactive": "Inactif",
  "device.open": "Ouvert",
  "device.closed": "Ferm\xE9",
  "device.locked": "Verrouill\xE9",
  "device.unlocked": "D\xE9verrouill\xE9",
  "device.playing": "Lecture en cours",
  "device.paused": "En pause",
  "device.online": "En ligne",
  "device.offline": "Hors ligne",
  "device.unavailable": "Indisponible",
  "device.controlable": "Contr\xF4lable",
  "device.sensors": "Capteurs et \xE9tat",
  "device.current": "actuel",
  "control.brightness": "Luminosit\xE9",
  "control.color": "Couleur",
  "control.temperature": "Temp\xE9rature",
  "control.volume": "Volume",
  "control.playPause": "Lecture/Pause",
  "filter.allDevices": "Tous les appareils",
  "filter.selectOther": "S\xE9lectionnez un autre filtre ci-dessus pour voir vos appareils.",
  "clock.devicesOn": "{active} appareil(s) allum\xE9(s) sur {total}",
  "clock.title": "Maintenant",
  "sun.day": "Jour (au-dessus de l'horizon)",
  "sun.night": "Nuit (sous l'horizon)",
  "sun.above": "Au-dessus de l'horizon",
  "sun.below": "Sous l'horizon",
  "sun.rise": "Lever du soleil",
  "sun.set": "Coucher du soleil",
  "actions.title": "Actions",
  "actions.description": "Actions ex\xE9cut\xE9es automatiquement lorsqu'un appareil change d'\xE9tat. D\xE9finissez le d\xE9clencheur de chaque action (ex. : lumi\xE8re du salon allum\xE9e \u2192 envoyer un message WhatsApp).",
  "actions.addAction": "+ Ajouter une action",
  "actions.cancel": "Annuler",
  "actions.noAutomation": "Aucune automatisation. Champs disponibles :",
  "actions.noExtension": "Aucune extension avec actions install\xE9e",
  "actions.noDevice": "Aucun appareil dans cette cat\xE9gorie",
  "actions.trigger": "D\xE9clencheur (quand ex\xE9cuter)",
  "actions.device": "Appareil",
  "actions.room": "Pi\xE8ce",
  "actions.anyRoom": "Toutes",
  "actions.state": "\xC9tat",
  "actions.anyState": "Tous",
  "actions.anyStateHint": "Laissez vide pour ex\xE9cuter \xE0 tout changement d'\xE9tat.",
  "actions.targetExt": "Extension cible",
  "actions.actionLabel": "Action",
  "actions.prefilled": "(pr\xE9-rempli)",
  "actions.useAction": "Utiliser cette action",
  "actions.saveChanges": "Enregistrer les modifications",
  "actions.when": "Quand :",
  "actions.close": "Fermer",
  "param.device": "Appareil",
  "param.action": "Action",
  "param.brightness": "Luminosit\xE9",
  "param.color": "Couleur",
  "param.temperature": "Temp\xE9rature",
  "param.domain": "Domaine",
  "param.service": "Service",
  "param.data": "Donn\xE9es",
  "param.room": "Pi\xE8ce",
  "param.camera": "Cam\xE9ra",
  "param.monitor": "Moniteur",
  "param.label": "Libell\xE9",
  "param.contact": "Contact ou num\xE9ro",
  "param.message": "Message",
  "param.image": "Image",
  "tool.sendMessage": "Envoyer un message",
  "tool.controlDevice": "Contr\xF4ler l'appareil",
  "tool.setLightColor": "Couleur de lumi\xE8re",
  "tool.controlTV": "Contr\xF4le TV",
  "tool.controlClimate": "Contr\xF4le du climat",
  "tool.haService": "Service maison",
  "tool.listDevices": "Lister les appareils",
  "tool.queryDevice": "Interroger l'appareil",
  "tool.captureSnapshot": "Capturer l'\xE9cran",
  "tool.startMonitoring": "D\xE9marrer la surveillance",
  "tool.listContacts": "Lister les contacts",
  "tool.getHistory": "Historique",
  "state.on": "Allum\xE9",
  "state.off": "\xC9teint",
  "state.cool": "Froid",
  "state.heat": "Chauffage",
  "state.fanOnly": "Ventilation seule",
  "state.auto": "Auto",
  "state.dry": "Sec",
  "state.heatCool": "Auto (chaud/froid)",
  "state.idle": "Inactif",
  "state.unknown": "Inconnu",
  "placeholder.deviceName": "Appareil",
  "placeholder.deviceState": "\xC9tat",
  "placeholder.deviceRoom": "Pi\xE8ce",
  "placeholder.entityId": "Entit\xE9",
  "placeholder.image": "Image",
  "search.typeToSearch": "Tapez pour rechercher\u2026",
  "search.typeNameOrNumber": "Tapez un nom ou un num\xE9ro",
  "contextMenu.openControl": "Ouvrir le contr\xF4le",
  "contextMenu.turnOff": "\xC9teindre",
  "contextMenu.turnOn": "Allumer",
  "contextMenu.copyName": "Copier le nom",
  "contextMenu.copyEntityId": "Copier l'ID d'entit\xE9",
  "contextMenu.hideFromHome": "Masquer de l'\xE9cran principal",
  "contextMenu.showOnHome": "Afficher sur l'\xE9cran principal",
  "filter.hidden": "Masqu\xE9s",
  "categories.lighting": "\xC9clairage et RVB",
  "categories.climate": "Climatisation",
  "categories.locks": "Serrures et capteurs",
  "categories.media": "M\xE9dias et Smart TV",
  "errors.connectFailed": "\xC9chec de la connexion",
  "errors.disconnectFailed": "\xC9chec de la d\xE9connexion",
  "errors.reconnectFailed": "\xC9chec de la reconnexion",
  "errors.serverUnavailable": "Serveur indisponible ou hors ligne",
  "remote.home": "Menu d'accueil (Home)",
  "remote.inputs": "Entr\xE9es vid\xE9o (Outputs / HDMI / TV)",
  "remote.prev": "Piste pr\xE9c\xE9dente / Retour m\xE9dia",
  "remote.playPause": "Mettre en pause/D\xE9marrer la lecture",
  "remote.next": "Piste suivante / Avancer",
  "remote.play": "D\xE9marrer la lecture",
  "remote.pause": "Mettre la lecture en pause",
  "remote.back": "Retour",
  "remote.youtube": "Ouvrir YouTube",
  "remote.powerOn": "Allumer le t\xE9l\xE9viseur",
  "remote.powerOff": "\xC9teindre le t\xE9l\xE9viseur",
  "remote.mute": "Couper le son",
  "remote.unmute": "R\xE9tablir le son",
  "remote.volDown": "Baisser le volume",
  "remote.volUp": "Augmenter le volume",
  "remote.navUp": "Naviguer vers le haut",
  "remote.navDown": "Naviguer vers le bas",
  "remote.navLeft": "Naviguer vers la gauche",
  "remote.navRight": "Naviguer vers la droite",
  "remote.confirm": "Confirmer / OK",
  "remote.switchToInput": "Basculer vers l'entr\xE9e {src}",
  "remote.defaultRoom": "Salon",
  "remote.smartRemote": "Smart Remote",
  "weather.humidity": "Humidit\xE9",
  "weather.pressure": "Pression",
  "weather.wind": "Vent",
  "weather.unknown": "inconnu",
  "weather.state.clear-night": "Nuit d\xE9gag\xE9e",
  "weather.state.cloudy": "Nuageux",
  "weather.state.exceptional": "Conditions extr\xEAmes",
  "weather.state.fog": "Brouillard",
  "weather.state.hail": "Gr\xEAle",
  "weather.state.lightning": "Orage",
  "weather.state.lightning-rainy": "Orage avec pluie",
  "weather.state.partlycloudy": "Partiellement nuageux",
  "weather.state.pouring": "Pluie forte",
  "weather.state.rainy": "Pluie",
  "weather.state.snowy": "Neige",
  "weather.state.snowy-rainy": "Neige et pluie",
  "weather.state.sunny": "Ensoleill\xE9",
  "weather.state.windy": "Venteux",
  "weather.state.windy-variant": "Vent fort",
  "light.on": "Lumi\xE8re allum\xE9e",
  "light.off": "Lumi\xE8re \xE9teinte",
  "device.status": "\xC9tat de l'appareil",
  "device.statusOn": "Actif / Allum\xE9",
  "device.statusOff": "Inactif / \xC9teint",
  "device.turnOn": "Allumer l'appareil",
  "device.turnOff": "\xC9teindre l'appareil",
  "device.humidity": "Humidit\xE9",
  "device.value": "Valeur",
  "device.noRoom": "Pi\xE8ce",
  "color.warmOrange": "Orange chaud",
  "color.softAmber": "Ambre doux",
  "color.warmWhite": "Blanc chaud",
  "color.pureWhite": "Blanc pur",
  "color.iceBlue": "Bleu glac\xE9",
  "color.softPurple": "Violet doux",
  "color.pastelPink": "Rose pastel",
  "color.coralRed": "Rouge corail",
  "actions.edit": "Modifier",
  "actions.remove": "Supprimer",
  "widget.status.title": "\xC9tat de la maison",
  "widget.status.loading": "Chargement\u2026",
  "widget.status.empty": "Aucun appareil.",
  "widget.status.customizeTitle": "Personnaliser l'\xE9tat",
  "widget.status.onlyOn": "Allum\xE9s uniquement",
  "widget.status.limit": "Appareils max",
  "widget.toggles.title": "Raccourcis",
  "widget.toggles.loading": "Chargement\u2026",
  "widget.toggles.needsSetup": "Ajoutez \xE0 nouveau depuis la Galerie et choisissez des appareils.",
  "errors.httpError": "\xC9chec de la requ\xEAte (HTTP {status})",
  "errors.commandFailed": "\xC9chec de l'ex\xE9cution de la commande",
  "errors.loadFailed": "\xC9chec du chargement des appareils",
  "status.stale": "Obsol\xE8te",
  "widget.errors.loadFailed": "Impossible de charger les appareils.",
  "widget.errors.commandFailed": "Impossible d'ex\xE9cuter la commande.",
  "widget.overflow": "+{count}"
};

// src/i18n/locales/it.json
var it_default = {
  "panel.noDevice": "Nessun dispositivo selezionato per la visualizzazione.",
  "panel.timeout": "Il server MomAI non ha risposto (timeout). Verifica che l'app sia in esecuzione.",
  "panel.networkError": "Errore di rete nella comunicazione con il server",
  "panel.serviceError": "Errore durante l'esecuzione del servizio:",
  "connect.title": "Connetti a Home Assistant",
  "connect.description": "Inserisci l'URL del tuo server Home Assistant e un token di accesso a lunga durata.",
  "connect.urlLabel": "URL di Home Assistant",
  "connect.urlLabelAlt": "URL del server",
  "connect.tokenLabel": "Token di accesso a lunga durata",
  "connect.showToken": "Mostra token",
  "connect.hideToken": "Nascondi token",
  "connect.connecting": "Connessione...",
  "connect.connect": "Connetti",
  "connect.connectHA": "Connetti a Home Assistant",
  "connect.cancel": "Annulla",
  "connect.disconnect": "Disconnetti",
  "connect.reconnect": "Riconnetti",
  "connect.syncing": "Sincronizzazione...",
  "connect.resync": "Risincronizza",
  "connect.tryReconnect": "Riprova a connetterti ora",
  "connect.tryReconnecting": "Tentativo di riconnessione...",
  "auth.subtitle": "Collega i tuoi dispositivi smart a MomAI inserendo l'indirizzo del tuo server locale o remoto.",
  "auth.loading": "Caricamento...",
  "status.connected": "Connesso",
  "status.disconnected": "Offline",
  "status.unavailable": "Home Assistant non disponibile",
  "status.unavailableSub": "Impossibile stabilire la connessione al server. Verifica che Home Assistant sia acceso e raggiungibile in rete.",
  "status.reconnecting": "Riconnessione\u2026",
  "status.autoSaved": "Salvato automaticamente",
  "status.autoSavedHint": "Le azioni vengono salvate automaticamente.",
  "status.saving": "Salvataggio\u2026",
  "status.saveError": "Errore di salvataggio. Riprova.",
  "status.loading": "Caricamento\u2026",
  "domains.light": "Illuminazione",
  "domains.switch": "Interruttore",
  "domains.fan": "Ventilatore",
  "domains.cover": "Tapparella",
  "domains.lock": "Serratura",
  "domains.climate": "Clima",
  "domains.sensor": "Sensore",
  "domains.binarySensor": "Sensore binario",
  "domains.mediaPlayer": "Media / TV",
  "domains.camera": "Fotocamera",
  "domains.vacuum": "Aspirapolvere",
  "domains.scene": "Scena",
  "domains.automation": "Automazione",
  "domains.alarm": "Allarme",
  "domains.remote": "Telecomando",
  "domains.sun": "Sole",
  "domains.weather": "Meteo",
  "device.on": "Acceso",
  "device.off": "Spento",
  "device.active": "Attivo",
  "device.inactive": "Inattivo",
  "device.open": "Aperto",
  "device.closed": "Chiuso",
  "device.locked": "Bloccato",
  "device.unlocked": "Sbloccato",
  "device.playing": "In riproduzione",
  "device.paused": "In pausa",
  "device.online": "Online",
  "device.offline": "Offline",
  "device.unavailable": "Non disponibile",
  "device.controlable": "Controllabile",
  "device.sensors": "Sensori e stato",
  "device.current": "attuale",
  "control.brightness": "Luminosit\xE0",
  "control.color": "Colore",
  "control.temperature": "Temperatura",
  "control.volume": "Volume",
  "control.playPause": "Play/Pausa",
  "filter.allDevices": "Tutti i dispositivi",
  "filter.selectOther": "Seleziona un altro filtro qui sopra per visualizzare i dispositivi.",
  "clock.devicesOn": "{active} di {total} dispositivi accesi",
  "clock.title": "Adesso",
  "sun.day": "Giorno (sopra l'orizzonte)",
  "sun.night": "Notte (sotto l'orizzonte)",
  "sun.above": "Sopra l'orizzonte",
  "sun.below": "Sotto l'orizzonte",
  "sun.rise": "Alba",
  "sun.set": "Tramonto",
  "actions.title": "Azioni",
  "actions.description": "Azioni eseguite automaticamente quando un dispositivo cambia stato. Definisci il trigger di ogni azione (es. luce del soggiorno accesa \u2192 invia messaggio WhatsApp).",
  "actions.addAction": "+ Aggiungi azione",
  "actions.cancel": "Annulla",
  "actions.noAutomation": "Nessuna automazione. Campi disponibili:",
  "actions.noExtension": "Nessuna estensione con azioni installata",
  "actions.noDevice": "Nessun dispositivo in questa categoria",
  "actions.trigger": "Trigger (quando eseguire)",
  "actions.device": "Dispositivo",
  "actions.room": "Stanza",
  "actions.anyRoom": "Qualsiasi",
  "actions.state": "Stato",
  "actions.anyState": "Qualsiasi",
  "actions.anyStateHint": "Lascia vuoto per eseguire a ogni cambio di stato.",
  "actions.targetExt": "Estensione di destinazione",
  "actions.actionLabel": "Azione",
  "actions.prefilled": "(precompilato)",
  "actions.useAction": "Usa questa azione",
  "actions.saveChanges": "Salva modifiche",
  "actions.when": "Quando:",
  "actions.close": "Chiudi",
  "param.device": "Dispositivo",
  "param.action": "Azione",
  "param.brightness": "Luminosit\xE0",
  "param.color": "Colore",
  "param.temperature": "Temperatura",
  "param.domain": "Dominio",
  "param.service": "Servizio",
  "param.data": "Dati",
  "param.room": "Stanza",
  "param.camera": "Fotocamera",
  "param.monitor": "Monitor",
  "param.label": "Etichetta",
  "param.contact": "Contatto o numero",
  "param.message": "Messaggio",
  "param.image": "Immagine",
  "tool.sendMessage": "Invia messaggio",
  "tool.controlDevice": "Controlla dispositivo",
  "tool.setLightColor": "Colore luce",
  "tool.controlTV": "Controllo TV",
  "tool.controlClimate": "Controllo clima",
  "tool.haService": "Servizio casa",
  "tool.listDevices": "Elenca dispositivi",
  "tool.queryDevice": "Interroga dispositivo",
  "tool.captureSnapshot": "Cattura schermata",
  "tool.startMonitoring": "Avvia monitoraggio",
  "tool.listContacts": "Elenca contatti",
  "tool.getHistory": "Cronologia",
  "state.on": "Acceso",
  "state.off": "Spento",
  "state.cool": "Freddo",
  "state.heat": "Caldo",
  "state.fanOnly": "Solo ventola",
  "state.auto": "Auto",
  "state.dry": "Asciutto",
  "state.heatCool": "Auto (caldo/freddo)",
  "state.idle": "Inattivo",
  "state.unknown": "Sconosciuto",
  "placeholder.deviceName": "Dispositivo",
  "placeholder.deviceState": "Stato",
  "placeholder.deviceRoom": "Stanza",
  "placeholder.entityId": "Entit\xE0",
  "placeholder.image": "Immagine",
  "search.typeToSearch": "Digita per cercare\u2026",
  "search.typeNameOrNumber": "Digita nome o numero",
  "contextMenu.openControl": "Apri controllo",
  "contextMenu.turnOff": "Spegni",
  "contextMenu.turnOn": "Accendi",
  "contextMenu.copyName": "Copia nome",
  "contextMenu.copyEntityId": "Copia ID entit\xE0",
  "contextMenu.hideFromHome": "Nascondi dalla schermata principale",
  "contextMenu.showOnHome": "Mostra nella schermata principale",
  "filter.hidden": "Nascosti",
  "categories.lighting": "Illuminazione e RGB",
  "categories.climate": "Clima",
  "categories.locks": "Serrature e sensori",
  "categories.media": "Media e Smart TV",
  "errors.connectFailed": "Connessione non riuscita",
  "errors.disconnectFailed": "Disconnessione non riuscita",
  "errors.reconnectFailed": "Riconnessione non riuscita",
  "errors.serverUnavailable": "Server non disponibile o offline",
  "remote.home": "Menu Home (Home)",
  "remote.inputs": "Ingressi video (Outputs / HDMI / TV)",
  "remote.prev": "Traccia precedente / Indietro",
  "remote.playPause": "Metti in pausa/Avvia riproduzione",
  "remote.next": "Traccia successiva / Avanti",
  "remote.play": "Avvia riproduzione",
  "remote.pause": "Metti in pausa",
  "remote.back": "Indietro",
  "remote.youtube": "Apri YouTube",
  "remote.powerOn": "Accendi TV",
  "remote.powerOff": "Spegni TV",
  "remote.mute": "Silenzia",
  "remote.unmute": "Riattiva audio",
  "remote.volDown": "Abbassa volume",
  "remote.volUp": "Alza volume",
  "remote.navUp": "Naviga verso l'alto",
  "remote.navDown": "Naviga verso il basso",
  "remote.navLeft": "Naviga a sinistra",
  "remote.navRight": "Naviga a destra",
  "remote.confirm": "Conferma / OK",
  "remote.switchToInput": "Passa all'ingresso {src}",
  "remote.defaultRoom": "Soggiorno",
  "remote.smartRemote": "Smart Remote",
  "weather.humidity": "Umidit\xE0",
  "weather.pressure": "Pressione",
  "weather.wind": "Vento",
  "weather.unknown": "sconosciuto",
  "weather.state.clear-night": "Notte serena",
  "weather.state.cloudy": "Nuvoloso",
  "weather.state.exceptional": "Condizioni estreme",
  "weather.state.fog": "Nebbia",
  "weather.state.hail": "Grandine",
  "weather.state.lightning": "Temporale",
  "weather.state.lightning-rainy": "Temporale con pioggia",
  "weather.state.partlycloudy": "Parzialmente nuvoloso",
  "weather.state.pouring": "Pioggia intensa",
  "weather.state.rainy": "Pioggia",
  "weather.state.snowy": "Neve",
  "weather.state.snowy-rainy": "Neve e pioggia",
  "weather.state.sunny": "Soleggiato",
  "weather.state.windy": "Ventoso",
  "weather.state.windy-variant": "Vento forte",
  "light.on": "Luce accesa",
  "light.off": "Luce spenta",
  "device.status": "Stato dispositivo",
  "device.statusOn": "Attivo / Acceso",
  "device.statusOff": "Inattivo / Spento",
  "device.turnOn": "Accendi dispositivo",
  "device.turnOff": "Spegni dispositivo",
  "device.humidity": "Umidit\xE0",
  "device.value": "Valore",
  "device.noRoom": "Stanza",
  "color.warmOrange": "Arancione caldo",
  "color.softAmber": "Ambra tenue",
  "color.warmWhite": "Bianco caldo",
  "color.pureWhite": "Bianco puro",
  "color.iceBlue": "Blu ghiaccio",
  "color.softPurple": "Viola tenue",
  "color.pastelPink": "Rosa pastello",
  "color.coralRed": "Rosso corallo",
  "actions.edit": "Modifica",
  "actions.remove": "Rimuovi",
  "widget.status.title": "Stato casa",
  "widget.status.loading": "Caricamento dispositivi\u2026",
  "widget.status.empty": "Nessun dispositivo.",
  "widget.status.customizeTitle": "Personalizza stato",
  "widget.status.onlyOn": "Solo accesi",
  "widget.status.limit": "Dispositivi max",
  "widget.toggles.title": "Interruttori rapidi",
  "widget.toggles.loading": "Caricamento\u2026",
  "widget.toggles.needsSetup": "Aggiungi di nuovo dalla Galleria e scegli i dispositivi.",
  "errors.httpError": "Richiesta non riuscita (HTTP {status})",
  "errors.commandFailed": "Impossibile eseguire il comando",
  "errors.loadFailed": "Impossibile caricare i dispositivi",
  "status.stale": "Non aggiornato",
  "widget.errors.loadFailed": "Impossibile caricare i dispositivi.",
  "widget.errors.commandFailed": "Impossibile eseguire il comando.",
  "widget.overflow": "+{count}"
};

// src/i18n/index.tsx
var dictionaries = {
  "pt-BR": pt_BR_default,
  "en-US": en_US_default,
  es: es_default,
  de: de_default,
  fr: fr_default,
  it: it_default
};
var DEFAULT_LOCALE = "pt-BR";
function resolveBaseLocale(navLang) {
  const base = (navLang || "").split("-")[0].toLowerCase();
  if (base === "pt") return "pt-BR";
  if (base === "en") return "en-US";
  if (base === "es") return "es";
  if (base === "de") return "de";
  if (base === "fr") return "fr";
  if (base === "it") return "it";
  return DEFAULT_LOCALE;
}
function normalizeLocale(candidate) {
  if (!candidate) return "";
  if (dictionaries[candidate]) return candidate;
  return resolveBaseLocale(candidate);
}
var activeLocale = null;
function setCurrentLocale(locale) {
  const normalized = normalizeLocale(locale) || DEFAULT_LOCALE;
  activeLocale = normalized;
  return normalized;
}
function getCurrentLocale() {
  try {
    if (typeof window !== "undefined") {
      const hostLocale = window?.__MOMAI_LOCALE__;
      if (hostLocale) return normalizeLocale(String(hostLocale)) || DEFAULT_LOCALE;
    }
    if (activeLocale) return activeLocale;
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("momai_locale");
      if (saved) return normalizeLocale(saved) || DEFAULT_LOCALE;
      const navLang = navigator?.language || "";
      if (navLang) return normalizeLocale(navLang) || DEFAULT_LOCALE;
    }
  } catch (err) {
    console.warn("[smarthome-i18n] locale_read_failed", err);
  }
  return activeLocale || DEFAULT_LOCALE;
}
function translateSh(key, vars, lang) {
  const locale = lang ? normalizeLocale(lang) || DEFAULT_LOCALE : getCurrentLocale();
  const dict = dictionaries[locale] || dictionaries[DEFAULT_LOCALE] || {};
  let text = dict[key] || dictionaries[DEFAULT_LOCALE]?.[key] || key;
  if (vars) {
    for (const [varKey, varValue] of Object.entries(vars)) {
      text = text.replaceAll(`{${varKey}}`, String(varValue));
    }
  }
  return text;
}
var defaultContextValue = {
  locale: DEFAULT_LOCALE,
  t: (key, vars) => translateSh(key, vars)
};
var SmartHomeI18nContext = createContext(defaultContextValue);
function SmartHomeI18nProvider({ children }) {
  const [locale, setLocale] = useState(getCurrentLocale);
  useEffect(() => {
    const applyLocale = (next) => {
      const normalized = setCurrentLocale(next);
      setLocale(normalized);
    };
    const handler = (e) => {
      const ce = e;
      if (ce?.detail?.locale) applyLocale(ce.detail.locale);
    };
    const storageHandler = (e) => {
      if (e.key === "momai_locale" && e.newValue) {
        applyLocale(e.newValue);
      }
    };
    window.addEventListener("momai:locale-changed", handler);
    window.addEventListener("storage", storageHandler);
    return () => {
      window.removeEventListener("momai:locale-changed", handler);
      window.removeEventListener("storage", storageHandler);
    };
  }, []);
  const t = useCallback(
    (key, vars) => {
      return translateSh(key, vars, locale);
    },
    [locale]
  );
  const value = useMemo(() => ({ locale, t }), [locale, t]);
  return /* @__PURE__ */ React2.createElement(SmartHomeI18nContext.Provider, { value }, children);
}
function useSmartHomeI18n() {
  return useContext(SmartHomeI18nContext);
}

// src/widgets/hooks/useStatusWidget.ts
import { useCallback as useCallback2, useEffect as useEffect2, useRef, useState as useState2 } from "react";
import sdk2 from "momai:sdk";

// src/widgets/services/deviceApi.ts
import sdk from "momai:sdk";

// src/shared/hostApi.ts
var DEFAULT_API_BASE = "http://127.0.0.1:8050";
var EXT_FETCH_TIMEOUT_MS = 15e3;
function getApiBaseUrl() {
  try {
    const host = window?.momaiAPI || window?.api;
    const base = host?.getApiBaseUrl?.();
    if (base) return String(base).replace(/\/+$/, "");
  } catch (err) {
    console.warn("[smarthome-host] api_base_url_failed", err);
  }
  return DEFAULT_API_BASE;
}
function getSessionToken() {
  try {
    const host = window?.momaiAPI || window?.api;
    return String(host?.getSessionToken?.() || "");
  } catch (err) {
    console.warn("[smarthome-host] session_token_failed", err);
    return "";
  }
}
function extFetch(path, body, timeoutMs = EXT_FETCH_TIMEOUT_MS) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  return fetch(`${getApiBaseUrl()}${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      "X-Session-Token": getSessionToken()
    },
    body: body ? JSON.stringify(body) : void 0,
    signal: controller.signal
  }).then(async (response) => {
    let data = {};
    try {
      data = await response.json();
    } catch {
      data = {};
    }
    if (!response.ok) {
      return {
        ok: false,
        success: false,
        ...data,
        error: data?.error || data?.message || translateSh("errors.httpError", { status: response.status })
      };
    }
    return data;
  }).catch((err) => {
    const aborted = err && (err.name === "AbortError" || err.code === "ABORT_ERR" || err.code === 20);
    return {
      ok: false,
      success: false,
      error: aborted ? translateSh("panel.timeout") : translateSh("panel.networkError")
    };
  }).finally(() => clearTimeout(timer));
}

// src/widgets/services/deviceApi.ts
async function callCommand(toolName, args = {}) {
  let data = null;
  try {
    if (sdk?.api?.post) {
      const res = await sdk.api.post("/extensions/momai-smarthome/command", { toolName, args });
      data = res?.data ?? res;
    }
  } catch (err) {
    console.warn("[smarthome-widget] sdk_command_failed", err);
  }
  if (data === null || data === void 0) {
    data = await extFetch("/extensions/momai-smarthome/command", { toolName, args });
  }
  if (data && (data.ok === false || data.success === false)) {
    throw new Error(
      typeof data.error === "string" && data.error ? data.error : translateSh("widget.errors.commandFailed")
    );
  }
  return data;
}
async function fetchWidgetDevices() {
  const data = await callCommand("list_devices", {});
  const list = data?.devices ?? data?.data?.devices ?? [];
  return list.map((item) => ({
    id: String(item.entity_id ?? item.id ?? ""),
    name: String(item.name ?? item.entity_id ?? translateSh("placeholder.deviceName")),
    state: String(item.state ?? "unknown"),
    room: item.room ? String(item.room) : void 0
  })).filter((device) => device.id !== "");
}
async function fetchWidgetConnectionStatus() {
  const status = await callCommand("get_status", {});
  const haProvider = status?.providerStatus?.providers?.homeassistant;
  return Boolean(status?.connected && haProvider?.connected !== false);
}
async function setWidgetDeviceState(deviceId, turnOn) {
  await callCommand("control_device", { device_name: deviceId, action: turnOn ? "on" : "off" });
}

// src/widgets/hooks/useStatusWidget.ts
function isOnState(state) {
  const s = (state || "").toLowerCase().trim();
  return [
    "on",
    "open",
    "playing",
    "unlocked",
    "home",
    "above_horizon",
    "cool",
    "heat",
    "auto",
    "dry",
    "fan_only",
    "heat_cool",
    "ativo",
    "ligado"
  ].includes(s);
}

// src/widgets/hooks/useQuickTogglesWidget.ts
import { useCallback as useCallback3, useEffect as useEffect3, useRef as useRef2, useState as useState3 } from "react";
import sdk3 from "momai:sdk";
var POLL_INTERVAL_MS = 3e4;
var MAX_ROWS = 6;
function useQuickTogglesWidget(isEditing, entityIds) {
  const [loading, setLoading] = useState3(true);
  const [error, setError] = useState3("");
  const [rows, setRows] = useState3([]);
  const [isOnline, setIsOnline] = useState3(true);
  const [stale, setStale] = useState3(false);
  const key = entityIds.join("|");
  const seqRef = useRef2(0);
  const mountedRef = useRef2(true);
  const isOnlineRef = useRef2(true);
  const latestIntendedRef = useRef2(/* @__PURE__ */ new Map());
  const desiredMapRef = useRef2(/* @__PURE__ */ new Map());
  const lastSentMapRef = useRef2(/* @__PURE__ */ new Map());
  const inFlightMapRef = useRef2(/* @__PURE__ */ new Map());
  const rowsRef = useRef2([]);
  isOnlineRef.current = isOnline;
  rowsRef.current = rows;
  const refreshInternal = useCallback3(async (silent) => {
    const ids = key ? key.split("|") : [];
    if (ids.length === 0) {
      seqRef.current += 1;
      setRows([]);
      setLoading(false);
      setError("");
      return;
    }
    const seq = ++seqRef.current;
    if (!silent) {
      setLoading(true);
      setError("");
    }
    try {
      const devices = await fetchWidgetDevices();
      if (!mountedRef.current || seq !== seqRef.current) return;
      const selected = devices.filter((device) => ids.includes(device.id)).slice(0, MAX_ROWS).map((device) => {
        const prev = rowsRef.current.find((row) => row.id === device.id);
        if (prev && (inFlightMapRef.current.has(device.id) || desiredMapRef.current.has(device.id) || latestIntendedRef.current.has(device.id))) {
          return { ...device, state: prev.state, pending: prev.pending };
        }
        return { ...device, pending: false };
      });
      setRows(selected);
      rowsRef.current = selected;
      setStale(false);
      setError("");
    } catch (err) {
      if (!mountedRef.current || seq !== seqRef.current) return;
      console.warn("[smarthome-widget] toggles_load_failed", err);
      setStale(true);
      setError(translateSh("widget.errors.loadFailed"));
    } finally {
      if (mountedRef.current && seq === seqRef.current && !silent) {
        setLoading(false);
      }
    }
  }, [key]);
  const refresh = useCallback3(() => refreshInternal(false), [refreshInternal]);
  useEffect3(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      seqRef.current += 1;
    };
  }, []);
  useEffect3(() => {
    if (isEditing) {
      setLoading(false);
      return;
    }
    if (!key) {
      seqRef.current += 1;
      setRows([]);
      setLoading(false);
      setError("");
      return;
    }
    void refreshInternal(false);
  }, [isEditing, key, refreshInternal]);
  useEffect3(() => {
    if (isEditing || !key) return;
    const timer = window.setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      void refreshInternal(true);
    }, POLL_INTERVAL_MS);
    const onFocus = () => {
      void refreshInternal(true);
    };
    window.addEventListener("focus", onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", onFocus);
    };
  }, [isEditing, key, refreshInternal]);
  useEffect3(() => {
    if (isEditing) return;
    let cancelled = false;
    fetchWidgetConnectionStatus().then((online) => {
      if (cancelled) return;
      setIsOnline(online);
      setStale(!online);
    }).catch((err) => {
      if (cancelled) return;
      console.warn("[smarthome-widget] toggles_status_failed", err);
      setIsOnline(false);
      setStale(true);
    });
    if (typeof sdk3 !== "undefined" && sdk3?.events?.subscribe) {
      try {
        const unsubState = sdk3.events.subscribe("state_changed", (evt) => {
          const entityId = String(evt?.entityId || evt?.device?.id || "");
          if (!entityId) return;
          const newState = String(evt?.deviceState ?? evt?.device?.state?.rawState ?? evt?.device?.state ?? "").trim();
          if (!newState) return;
          setRows(
            (prev) => prev.map((row) => {
              if (row.id !== entityId) return row;
              const intended = latestIntendedRef.current.get(row.id);
              const pending = inFlightMapRef.current.has(row.id) || desiredMapRef.current.has(row.id) || row.pending;
              if (pending) {
                if (intended !== void 0 && isOnState(newState) !== intended) return row;
                return { ...row, state: newState };
              }
              return { ...row, state: newState, pending: false };
            })
          );
        });
        const unsubConnection = sdk3.events.subscribe("connection_changed", (evt) => {
          const connected = Boolean(evt?.connected ?? evt?.data?.connected);
          setIsOnline(connected);
          setStale(!connected);
          if (connected) void refreshInternal(true);
        });
        return () => {
          cancelled = true;
          if (typeof unsubState === "function") unsubState();
          if (typeof unsubConnection === "function") unsubConnection();
        };
      } catch (err) {
        console.warn("[smarthome-widget] toggles_subscribe_failed", err);
      }
    }
    return () => {
      cancelled = true;
    };
  }, [isEditing, refreshInternal]);
  const toggle = useCallback3(
    async (device) => {
      if (!isOnlineRef.current) {
        setError(translateSh("errors.serverUnavailable"));
        return;
      }
      setError("");
      const currentOn = latestIntendedRef.current.has(device.id) ? latestIntendedRef.current.get(device.id) : isOnState(device.state);
      const targetOn = !currentOn;
      latestIntendedRef.current.set(device.id, targetOn);
      desiredMapRef.current.set(device.id, targetOn);
      setRows(
        (prev) => prev.map(
          (row) => row.id === device.id ? { ...row, state: targetOn ? "on" : "off", pending: true } : row
        )
      );
      const existing = inFlightMapRef.current.get(device.id);
      if (existing) {
        return existing;
      }
      const runner = (async () => {
        let hadError = false;
        try {
          while (desiredMapRef.current.has(device.id)) {
            const desiredOn = desiredMapRef.current.get(device.id);
            desiredMapRef.current.delete(device.id);
            if (lastSentMapRef.current.get(device.id) === desiredOn) {
              continue;
            }
            try {
              await setWidgetDeviceState(device.id, desiredOn);
              lastSentMapRef.current.set(device.id, desiredOn);
            } catch (err) {
              hadError = true;
              console.warn("[smarthome-widget] toggle_command_failed", err);
              if (!desiredMapRef.current.has(device.id)) {
                const rollbackOn = lastSentMapRef.current.has(device.id) ? lastSentMapRef.current.get(device.id) : !desiredOn;
                latestIntendedRef.current.set(device.id, rollbackOn);
                setRows(
                  (prev) => prev.map(
                    (row) => row.id === device.id ? { ...row, state: rollbackOn ? "on" : "off", pending: false } : row
                  )
                );
              }
            }
          }
        } finally {
          inFlightMapRef.current.delete(device.id);
          lastSentMapRef.current.delete(device.id);
          latestIntendedRef.current.delete(device.id);
          setRows(
            (prev) => prev.map((row) => row.id === device.id ? { ...row, pending: false } : row)
          );
          if (hadError) {
            setError(translateSh("widget.errors.commandFailed"));
          }
        }
      })();
      inFlightMapRef.current.set(device.id, runner);
      return runner;
    },
    []
  );
  return { loading, error, rows, isOnline, stale, refresh, toggle };
}

// src/widgets/components/WidgetState.tsx
function WidgetState({ title, message }) {
  return /* @__PURE__ */ React.createElement("div", { className: "w-full h-full flex flex-col items-center justify-center gap-1 p-4 text-center" }, /* @__PURE__ */ React.createElement("span", { className: "text-xs font-semibold text-text" }, title), /* @__PURE__ */ React.createElement("span", { className: "text-[11px] text-text-muted" }, message));
}
function WidgetLoading({ message }) {
  return /* @__PURE__ */ React.createElement("div", { className: "w-full h-full flex items-center justify-center p-4 text-text-muted" }, /* @__PURE__ */ React.createElement("span", { className: "text-xs" }, message));
}

// src/widgets/quick-toggles.tsx
function ToggleSwitch({ on }) {
  return /* @__PURE__ */ React.createElement(
    "span",
    {
      "aria-hidden": "true",
      className: `w-9 h-5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${on ? "bg-accent" : "bg-input border border-border/60"}`
    },
    /* @__PURE__ */ React.createElement(
      "span",
      {
        className: `block w-4 h-4 rounded-full transition-transform ${on ? "translate-x-4 bg-bg" : "translate-x-0 bg-text-muted"}`
      }
    )
  );
}
function QuickTogglesWidgetInner({
  config,
  isEditing = false,
  size
}) {
  const { t } = useSmartHomeI18n();
  const entityIds = config?.entityIds ?? [];
  const { loading, error, rows, isOnline, stale, toggle } = useQuickTogglesWidget(isEditing, entityIds);
  if (entityIds.length === 0) {
    return /* @__PURE__ */ React.createElement(WidgetState, { title: t("widget.toggles.title"), message: t("widget.toggles.needsSetup") });
  }
  if (loading) return /* @__PURE__ */ React.createElement(WidgetLoading, { message: t("widget.toggles.loading") });
  if (error && rows.length === 0) return /* @__PURE__ */ React.createElement(WidgetState, { title: t("widget.toggles.title"), message: error });
  const maxRows = size === "compact_1x1" ? 1 : size === "compact_2x1" ? 2 : 6;
  const visibleRows = rows.slice(0, maxRows);
  const overflow = Math.max(0, rows.length - visibleRows.length);
  const staleLabel = !isOnline ? t("status.reconnecting") : stale ? t("status.stale") : "";
  return /* @__PURE__ */ React.createElement("div", { className: "w-full h-full flex flex-col min-h-0 overflow-hidden p-3 gap-1.5 smarthome-widget-container" }, /* @__PURE__ */ React.createElement("div", { className: `flex items-center justify-between shrink-0 widget-header-row ${isEditing ? "pr-14" : ""}` }, /* @__PURE__ */ React.createElement("span", { className: "text-xs font-bold text-text truncate" }, t("widget.toggles.title")), staleLabel && /* @__PURE__ */ React.createElement("span", { className: "text-[9px] font-semibold uppercase tracking-wide text-text-muted shrink-0", role: "status" }, staleLabel)), /* @__PURE__ */ React.createElement("div", { className: "flex flex-col gap-1.5 min-h-0 overflow-hidden" }, visibleRows.map((device) => {
    const on = isOnState(device.state);
    return /* @__PURE__ */ React.createElement(
      "button",
      {
        key: device.id,
        type: "button",
        disabled: device.pending || isEditing || !isOnline || stale,
        "aria-pressed": on,
        "aria-busy": device.pending,
        onClick: () => void toggle(device),
        className: "flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-card border border-border/40 hover:border-accent/40 text-left disabled:opacity-60 transition-colors smarthome-device-item"
      },
      /* @__PURE__ */ React.createElement("span", { className: "text-xs text-text truncate" }, device.name),
      /* @__PURE__ */ React.createElement(ToggleSwitch, { on })
    );
  }), overflow > 0 && /* @__PURE__ */ React.createElement("span", { className: "text-[10px] text-text-muted text-right" }, t("widget.overflow", { count: overflow })), error && /* @__PURE__ */ React.createElement("span", { className: "text-[10px] text-red-500", role: "alert" }, error)));
}
function SmarthomeQuickTogglesWidget(props) {
  return /* @__PURE__ */ React.createElement(SmartHomeI18nProvider, null, /* @__PURE__ */ React.createElement(QuickTogglesWidgetInner, { ...props }));
}
export {
  SmarthomeQuickTogglesWidget as default
};
