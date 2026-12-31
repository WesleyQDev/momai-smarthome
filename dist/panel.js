// src/panel.tsx
import React5, { useEffect as useEffect3, useState as useState4 } from "react";

// src/components/DeviceControlContent.tsx
import React3, { useState as useState3, useRef as useRef2 } from "react";

// src/i18n/index.tsx
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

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
  return /* @__PURE__ */ React.createElement(SmartHomeI18nContext.Provider, { value }, children);
}
function useSmartHomeI18n() {
  return useContext(SmartHomeI18nContext);
}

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

// src/shared/device.ts
var DOMAIN_KEYS = {
  light: "domains.light",
  switch: "domains.switch",
  fan: "domains.fan",
  cover: "domains.cover",
  lock: "domains.lock",
  climate: "domains.climate",
  sensor: "domains.sensor",
  binary_sensor: "domains.binarySensor",
  media_player: "domains.mediaPlayer",
  camera: "domains.camera",
  vacuum: "domains.vacuum",
  scene: "domains.scene",
  automation: "domains.automation",
  alarm_control_panel: "domains.alarm",
  remote: "domains.remote",
  sun: "domains.sun",
  weather: "domains.weather"
};
function getDomainLabel(domain, t) {
  const key = DOMAIN_KEYS[domain];
  return key ? t(key) : domain;
}
var CONTROLLABLE_DOMAINS = [
  "light",
  "switch",
  "fan",
  "cover",
  "lock",
  "climate",
  "media_player",
  "vacuum",
  "alarm_control_panel",
  "camera",
  "automation",
  "scene",
  "remote"
];

// src/components/useExtensionEvents.ts
import { useEffect as useEffect2, useRef, useState as useState2 } from "react";
var sharedConnections = /* @__PURE__ */ new Map();
var RECONNECT_BASE_MS = 1e3;
var RECONNECT_MAX_MS = 15e3;
function setConnectionStatus(conn, status) {
  if (conn.status === status) return;
  conn.status = status;
  for (const listener of conn.statusListeners) {
    try {
      listener(status);
    } catch (err) {
      console.warn("[smarthome-events] status_listener_failed", err);
    }
  }
}
function buildEventsUrl() {
  const token = getSessionToken();
  const query = token ? `?token=${encodeURIComponent(token)}` : "";
  return `${getApiBaseUrl()}/extensions/events${query}`;
}
function closeConnection(conn) {
  if (conn.retryTimer) {
    clearTimeout(conn.retryTimer);
    conn.retryTimer = null;
  }
  if (conn.eventSource) {
    conn.eventSource.close();
    conn.eventSource = null;
  }
}
function scheduleReconnect(conn) {
  if (conn.listeners.size === 0 || conn.retryTimer) return;
  const delay = Math.min(RECONNECT_MAX_MS, RECONNECT_BASE_MS * 2 ** conn.attempt);
  conn.attempt += 1;
  conn.retryTimer = setTimeout(() => {
    conn.retryTimer = null;
    if (conn.listeners.size > 0) connect(conn);
  }, delay);
}
function extractExtensionId(payload) {
  const extension = payload?.extension;
  if (typeof extension === "string") return extension;
  if (extension && typeof extension === "object") {
    const id = extension.id ?? extension.name;
    if (id) return String(id);
  }
  return String(
    payload?.extensionId ?? payload?.extension_id ?? payload?.skillId ?? payload?.skill_id ?? ""
  );
}
function connect(conn) {
  if (typeof EventSource === "undefined") {
    setConnectionStatus(conn, "closed");
    return;
  }
  if (conn.eventSource) return;
  setConnectionStatus(conn, conn.attempt > 0 ? "reconnecting" : "connecting");
  let source;
  try {
    source = new EventSource(buildEventsUrl());
  } catch (err) {
    console.warn("[smarthome-events] event_source_create_failed", err);
    setConnectionStatus(conn, "reconnecting");
    scheduleReconnect(conn);
    return;
  }
  conn.eventSource = source;
  source.onopen = () => {
    if (conn.eventSource !== source) return;
    conn.attempt = 0;
    setConnectionStatus(conn, "open");
  };
  source.onmessage = (event) => {
    if (conn.eventSource !== source) return;
    let payload;
    try {
      payload = JSON.parse(event.data);
    } catch (err) {
      console.warn("[smarthome-events] event_parse_failed", err);
      return;
    }
    if (payload?.type !== "extension_event") return;
    if (extractExtensionId(payload) !== conn.extensionId) return;
    for (const listener of conn.listeners) {
      try {
        listener(payload);
      } catch (err) {
        console.warn("[smarthome-events] event_listener_failed", err);
      }
    }
  };
  source.onerror = () => {
    if (conn.eventSource !== source) return;
    source.close();
    conn.eventSource = null;
    setConnectionStatus(conn, "reconnecting");
    scheduleReconnect(conn);
  };
}
function acquireConnection(extensionId) {
  let conn = sharedConnections.get(extensionId);
  if (!conn) {
    conn = {
      extensionId,
      eventSource: null,
      listeners: /* @__PURE__ */ new Set(),
      statusListeners: /* @__PURE__ */ new Set(),
      status: "closed",
      retryTimer: null,
      attempt: 0
    };
    sharedConnections.set(extensionId, conn);
  }
  return conn;
}
function releaseConnection(conn) {
  if (conn.listeners.size > 0) return;
  closeConnection(conn);
  setConnectionStatus(conn, "closed");
  sharedConnections.delete(conn.extensionId);
}
function useExtensionEvents({
  extensionId,
  enabled = true,
  entityIds,
  onEvent
}) {
  const handlerRef = useRef(onEvent);
  handlerRef.current = onEvent;
  const entityKey = entityIds && entityIds.length > 0 ? [...new Set(entityIds)].sort().join("|") : "";
  const [status, setStatus] = useState2("closed");
  useEffect2(() => {
    if (!enabled || !extensionId) {
      setStatus("closed");
      return;
    }
    const conn = acquireConnection(extensionId);
    const listener = (payload) => {
      if (payload?.eventType === "state_changed") {
        if (entityKey) {
          const id = String(payload?.data?.entityId || payload?.data?.device?.id || "");
          if (!id || !entityKey.split("|").includes(id)) return;
        }
      }
      handlerRef.current(payload);
    };
    conn.listeners.add(listener);
    const statusListener = (next) => setStatus(next);
    conn.statusListeners.add(statusListener);
    setStatus(conn.status);
    if (!conn.eventSource && !conn.retryTimer) {
      connect(conn);
    }
    return () => {
      conn.listeners.delete(listener);
      conn.statusListeners.delete(statusListener);
      releaseConnection(conn);
    };
  }, [extensionId, enabled, entityKey]);
  return status;
}

// src/components/SvgIcons.tsx
import React2 from "react";
var SvgHome = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("path", { d: "M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" }), /* @__PURE__ */ React2.createElement("polyline", { points: "9 22 9 12 15 12 15 22" }));
var SvgLight = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("path", { d: "M9 18h6" }), /* @__PURE__ */ React2.createElement("path", { d: "M10 22h4" }), /* @__PURE__ */ React2.createElement("path", { d: "M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0 0 18 8 6 6 0 0 0 6 8c0 1.55.59 2.94 1.5 4 .76.76 1.23 1.52 1.41 2.5" }));
var SvgSwitch = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("path", { d: "M12 2v10" }), /* @__PURE__ */ React2.createElement("path", { d: "M18.36 6.64a9 9 0 1 1-12.73 0" }));
var SvgFan = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("circle", { cx: "12", cy: "12", r: "3" }), /* @__PURE__ */ React2.createElement("path", { d: "M12 9C10 3 6 4 6 7c0 3 4 5 6 2z" }), /* @__PURE__ */ React2.createElement("path", { d: "M15 12c6 2 5 6 2 6-3 0-5-4-2-6z" }), /* @__PURE__ */ React2.createElement("path", { d: "M12 15c2 6 6 5 6 2 0-3-4-5-6-2z" }), /* @__PURE__ */ React2.createElement("path", { d: "M9 12C3 10 4 6 7 6c3 0 5 4 2 6z" }));
var SvgCover = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("rect", { x: "3", y: "3", width: "18", height: "18", rx: "2" }), /* @__PURE__ */ React2.createElement("line", { x1: "3", y1: "9", x2: "21", y2: "9" }), /* @__PURE__ */ React2.createElement("line", { x1: "3", y1: "15", x2: "21", y2: "15" }), /* @__PURE__ */ React2.createElement("line", { x1: "12", y1: "9", x2: "12", y2: "21" }));
var SvgLock = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("rect", { x: "3", y: "11", width: "18", height: "11", rx: "2", ry: "2" }), /* @__PURE__ */ React2.createElement("path", { d: "M7 11V7a5 5 0 0 1 10 0v4" }));
var SvgClimate = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("path", { d: "M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z" }));
var SvgSensor = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("line", { x1: "18", y1: "20", x2: "18", y2: "10" }), /* @__PURE__ */ React2.createElement("line", { x1: "12", y1: "20", x2: "12", y2: "4" }), /* @__PURE__ */ React2.createElement("line", { x1: "6", y1: "20", x2: "6", y2: "14" }));
var SvgBinarySensor = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("path", { d: "M4.93 4.93a10 10 0 0 1 14.14 0" }), /* @__PURE__ */ React2.createElement("path", { d: "M7.76 7.76a6 6 0 0 1 8.48 0" }), /* @__PURE__ */ React2.createElement("circle", { cx: "12", cy: "12", r: "2", fill: color }), /* @__PURE__ */ React2.createElement("path", { d: "M12 14v8" }));
var SvgTv = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("rect", { x: "2", y: "7", width: "20", height: "13", rx: "2", ry: "2" }), /* @__PURE__ */ React2.createElement("polyline", { points: "17 2 12 7 7 2" }));
var SvgCamera = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("path", { d: "M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" }), /* @__PURE__ */ React2.createElement("circle", { cx: "12", cy: "13", r: "4" }));
var SvgVacuum = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("circle", { cx: "12", cy: "12", r: "9" }), /* @__PURE__ */ React2.createElement("circle", { cx: "12", cy: "12", r: "3" }), /* @__PURE__ */ React2.createElement("path", { d: "M12 3v3" }), /* @__PURE__ */ React2.createElement("path", { d: "M12 18v3" }));
var SvgScene = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("path", { d: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" }));
var SvgAutomation = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("circle", { cx: "12", cy: "12", r: "3" }), /* @__PURE__ */ React2.createElement("path", { d: "M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" }));
var SvgAlarm = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("path", { d: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" }));
var SvgSun = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("circle", { cx: "12", cy: "12", r: "4" }), /* @__PURE__ */ React2.createElement("path", { d: "M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" }));
var SvgWeather = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("path", { d: "M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9z" }));
var SvgRemote = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("rect", { x: "6", y: "2", width: "12", height: "20", rx: "4" }), /* @__PURE__ */ React2.createElement("circle", { cx: "12", cy: "7", r: "1.5" }), /* @__PURE__ */ React2.createElement("circle", { cx: "12", cy: "11", r: "1.5" }), /* @__PURE__ */ React2.createElement("circle", { cx: "12", cy: "15", r: "1.5" }), /* @__PURE__ */ React2.createElement("line", { x1: "9", y1: "18", x2: "15", y2: "18" }));
var SvgDrop = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("path", { d: "M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" }));
var SvgBattery = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("rect", { x: "1", y: "6", width: "18", height: "12", rx: "2", ry: "2" }), /* @__PURE__ */ React2.createElement("line", { x1: "23", y1: "11", x2: "23", y2: "13" }), /* @__PURE__ */ React2.createElement("line", { x1: "5", y1: "10", x2: "13", y2: "10" }));
var SvgZap = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("polygon", { points: "13 2 3 14 12 14 11 22 21 10 12 10 13 2" }));
var SvgGauge = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("path", { d: "M12 2a10 10 0 1 0 10 10H12V2z" }), /* @__PURE__ */ React2.createElement("path", { d: "M12 12L2.5 7.5" }));
var SvgMotion = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("circle", { cx: "12", cy: "5", r: "2" }), /* @__PURE__ */ React2.createElement("path", { d: "M14 10l-2-2-4 3 2 4 4-2" }), /* @__PURE__ */ React2.createElement("path", { d: "M8 21l3-6 3 2 2 4" }));
var SvgDoor = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("path", { d: "M3 21h18" }), /* @__PURE__ */ React2.createElement("path", { d: "M6 21V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v17" }), /* @__PURE__ */ React2.createElement("circle", { cx: "14", cy: "12", r: "1", fill: color }));
var SvgClock = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("circle", { cx: "12", cy: "12", r: "10" }), /* @__PURE__ */ React2.createElement("polyline", { points: "12 6 12 12 16 14" }));
var SvgWind = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("path", { d: "M9.59 4.59A2 2 0 1 1 11 8H2m10.59 11.41A2 2 0 1 0 14 16H2m15.73-8.27A2.5 2.5 0 1 1 19.5 12H2" }));
var SvgAlert = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("path", { d: "M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" }), /* @__PURE__ */ React2.createElement("line", { x1: "12", y1: "9", x2: "12", y2: "13" }), /* @__PURE__ */ React2.createElement("line", { x1: "12", y1: "17", x2: "12.01", y2: "17", strokeWidth: "3" }));
var SvgSignal = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("path", { d: "M2 20h.01", strokeWidth: "3" }), /* @__PURE__ */ React2.createElement("path", { d: "M7 20v-4" }), /* @__PURE__ */ React2.createElement("path", { d: "M12 20v-8" }), /* @__PURE__ */ React2.createElement("path", { d: "M17 20v-12" }), /* @__PURE__ */ React2.createElement("path", { d: "M22 20V4" }));
var SvgPlay = ({ size = 18, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: color, stroke: "none", className, style }, /* @__PURE__ */ React2.createElement("polygon", { points: "5 3 19 12 5 21 5 3" }));
var SvgPause = ({ size = 18, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: color, stroke: "none", className, style }, /* @__PURE__ */ React2.createElement("rect", { x: "6", y: "4", width: "4", height: "16", rx: "1" }), /* @__PURE__ */ React2.createElement("rect", { x: "14", y: "4", width: "4", height: "16", rx: "1" }));
var SvgPrev = ({ size = 18, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: color, stroke: "none", className, style }, /* @__PURE__ */ React2.createElement("polygon", { points: "19 20 9 12 19 4 19 20" }), /* @__PURE__ */ React2.createElement("line", { x1: "5", y1: "19", x2: "5", y2: "5", stroke: color, strokeWidth: "3", strokeLinecap: "round" }));
var SvgNext = ({ size = 18, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: color, stroke: "none", className, style }, /* @__PURE__ */ React2.createElement("polygon", { points: "5 4 15 12 5 20 5 4" }), /* @__PURE__ */ React2.createElement("line", { x1: "19", y1: "5", x2: "19", y2: "19", stroke: color, strokeWidth: "3", strokeLinecap: "round" }));
var SvgMute = ({ size = 18, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("polygon", { points: "11 5 6 9 2 9 2 15 6 15 11 19 11 5" }), /* @__PURE__ */ React2.createElement("path", { d: "M15.54 8.46a5 5 0 0 1 0 7.07" }));
var SvgMuteStrikethrough = ({ size = 20, className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "#ef4444", strokeWidth: "2.2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("polygon", { points: "11 5 6 9 2 9 2 15 6 15 11 19 11 5" }), /* @__PURE__ */ React2.createElement("line", { x1: "23", y1: "9", x2: "17", y2: "15" }), /* @__PURE__ */ React2.createElement("line", { x1: "17", y1: "9", x2: "23", y2: "15" }), /* @__PURE__ */ React2.createElement("line", { x1: "2", y1: "2", x2: "22", y2: "22", stroke: "#ef4444", strokeWidth: "2.5" }));
var SvgVolDown = ({ size = 18, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("polygon", { points: "11 5 6 9 2 9 2 15 6 15 11 19 11 5" }), /* @__PURE__ */ React2.createElement("line", { x1: "16", y1: "12", x2: "22", y2: "12" }));
var SvgVolUp = ({ size = 18, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("polygon", { points: "11 5 6 9 2 9 2 15 6 15 11 19 11 5" }), /* @__PURE__ */ React2.createElement("path", { d: "M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07" }));
var SvgPower = ({ size = 20, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2.2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("path", { d: "M12 2v10" }), /* @__PURE__ */ React2.createElement("path", { d: "M18.36 6.64a9 9 0 1 1-12.73 0" }));
var SvgBack = ({ size = 18, color = "currentColor", className = "", style }) => /* @__PURE__ */ React2.createElement("svg", { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: color, strokeWidth: "2.2", strokeLinecap: "round", strokeLinejoin: "round", className, style }, /* @__PURE__ */ React2.createElement("polyline", { points: "15 18 9 12 15 6" }));
var SvgYoutube = ({ style }) => /* @__PURE__ */ React2.createElement("svg", { width: "68", height: "30", viewBox: "0 0 120 60", style: { display: "block", borderRadius: "4px", ...style } }, /* @__PURE__ */ React2.createElement("rect", { width: "120", height: "60", rx: "8", fill: "white" }), /* @__PURE__ */ React2.createElement("g", { transform: "matrix(.223746 0 0 .223746 4.958506 17.693975)" }, /* @__PURE__ */ React2.createElement("path", { d: "M154.3 17.5c-1.8-6.7-7.1-12-13.8-13.8C128.4.4 79.7.4 79.7.4S31 .5 18.9 3.8c-6.7 1.8-12 7.1-13.8 13.8C1.9 29.7 1.9 55 1.9 55s0 25.3 3.3 37.5c1.8 6.7 7.1 12 13.8 13.8 12.1 3.3 60.8 3.3 60.8 3.3s48.7 0 60.8-3.3c6.7-1.8 12-7.1 13.8-13.8 3.3-12.1 3.3-37.5 3.3-37.5s-.1-25.3-3.4-37.5z", fill: "red" }), /* @__PURE__ */ React2.createElement("path", { d: "M104.6 55L64.2 31.6v46.8z", fill: "#fff" }), /* @__PURE__ */ React2.createElement("g", { fill: "#282828" }, /* @__PURE__ */ React2.createElement("path", { d: "M227.9 99.7c-3.1-2.1-5.3-5.3-6.6-9.7s-1.9-10.2-1.9-17.5v-9.9c0-7.3.7-13.3 2.2-17.7 1.5-4.5 3.8-7.7 7-9.7s7.3-3.1 12.4-3.1c5 0 9.1 1 12.1 3.1s5.3 5.3 6.7 9.7 2.1 10.3 2.1 17.6v9.9c0 7.3-.7 13.1-2.1 17.5s-3.6 7.6-6.7 9.7c-3.1 2-7.3 3.1-12.5 3.1-5.4.1-9.6-1-12.7-3zM245.2 89c.9-2.2 1.3-5.9 1.3-10.9V56.8c0-4.9-.4-8.5-1.3-10.7-.9-2.3-2.4-3.4-4.5-3.4s-3.5 1.1-4.4 3.4-1.3 5.8-1.3 10.7v21.3c0 5 .4 8.7 1.2 10.9s2.3 3.3 4.5 3.3c2.1 0 3.6-1.1 4.5-3.3zm219.2-16.3v3.5l.4 9.9c.3 2.2.8 3.8 1.6 4.8s2.1 1.5 3.8 1.5c2.3 0 3.9-.9 4.7-2.7.9-1.8 1.3-4.8 1.4-8.9l13.3.8c.1.6.1 1.4.1 2.4 0 6.3-1.7 11-5.2 14.1s-8.3 4.7-14.6 4.7c-7.6 0-12.9-2.4-15.9-7.1s-4.6-12.1-4.6-22V61.6c0-10.2 1.6-17.7 4.7-22.4 3.2-4.7 8.6-7.1 16.2-7.1 5.3 0 9.3 1 12.1 2.9s4.8 4.9 6 9 1.7 9.7 1.7 16.9v11.7h-25.7zm2-28.8c-.8 1-1.3 2.5-1.6 4.7s-.4 5.5-.4 10v4.9h11.2v-4.9c0-4.4-.1-7.7-.4-10s-.8-3.9-1.6-4.8-2-1.4-3.6-1.4c-1.7.1-2.9.6-3.6 1.5zM190.5 71.4L173 8.2h15.3l6.1 28.6c1.6 7.1 2.7 13.1 3.5 18h.4c.5-3.6 1.7-9.5 3.5-17.9l6.3-28.7h15.3l-17.7 63.1v30.3h-15.1V71.4z" }), /* @__PURE__ */ React2.createElement("path", { d: "M311.5 33.4v68.3h-12l-1.3-8.4h-.3c-3.3 6.3-8.2 9.5-14.7 9.5-4.5 0-7.9-1.5-10-4.5-2.2-3-3.2-7.6-3.2-13.9v-51h15.4v50.1c0 3 .3 5.2 1 6.5s1.8 1.9 3.3 1.9c1.3 0 2.6-.4 3.8-1.2s2.1-1.9 2.7-3.1V33.4z" }), /* @__PURE__ */ React2.createElement("path", { d: "M390.4 33.4v68.3h-12l-1.3-8.4h-.3c-3.3 6.3-8.2 9.5-14.7 9.5-4.5 0-7.9-1.5-10-4.5-2.2-3-3.2-7.6-3.2-13.9v-51h15.4v50.1c0 3 .3 5.2 1 6.5s1.8 1.9 3.3 1.9c1.3 0 2.6-.4 3.8-1.2s2.1-1.9 2.7-3.1V33.4z" }), /* @__PURE__ */ React2.createElement("path", { d: "M353.3 20.6H338v81.1h-15V20.6h-15.3V8.2h45.5v12.4zm87.9 23.7c-.9-4.3-2.4-7.4-4.5-9.4-2.1-1.9-4.9-2.9-8.6-2.9-2.8 0-5.5.8-7.9 2.4-2.5 1.6-4.3 3.7-5.7 6.3h-.1v-36h-14.8v96.9h12.7l1.6-6.5h.3c1.2 2.3 3 4.1 5.3 5.5a16.26 16.26 0 0 0 7.9 2c5.2 0 9-2.4 11.5-7.2 2.4-4.8 3.7-12.3 3.7-22.4V62.2c0-7.6-.5-13.6-1.4-17.9zm-14.1 27.9c0 5-.2 8.9-.6 11.7s-1.1 4.8-2.1 6-2.3 1.8-3.9 1.8c-1.3 0-2.6-.3-3.5-.9s-1.9-1.5-2.6-2.7V49.3c.5-1.9 1.4-3.4 2.7-4.6s2.6-1.8 4.1-1.8c1.6 0 2.8.6 3.6 1.8.9 1.2 1.4 3.3 1.8 6.2.3 2.9.5 7 .5 12.4z" }))));
var SvgColorWheel = ({ size = 22 }) => /* @__PURE__ */ React2.createElement("div", { style: { width: size, height: size, borderRadius: "50%", background: "conic-gradient(red, yellow, lime, cyan, blue, magenta, red)", boxSizing: "border-box" } });
var SvgTemp = ({ size = 22 }) => /* @__PURE__ */ React2.createElement("div", { style: { width: size, height: size, borderRadius: "50%", background: "linear-gradient(135deg, #ff9e3b, #60a5fa)", boxSizing: "border-box" } });
function getDomainSvgIcon(domain, size = 20, color = "currentColor") {
  switch (domain.toLowerCase()) {
    case "light":
      return /* @__PURE__ */ React2.createElement(SvgLight, { size, color });
    case "switch":
      return /* @__PURE__ */ React2.createElement(SvgSwitch, { size, color });
    case "fan":
      return /* @__PURE__ */ React2.createElement(SvgFan, { size, color });
    case "cover":
      return /* @__PURE__ */ React2.createElement(SvgCover, { size, color });
    case "lock":
      return /* @__PURE__ */ React2.createElement(SvgLock, { size, color });
    case "climate":
      return /* @__PURE__ */ React2.createElement(SvgClimate, { size, color });
    case "sensor":
      return /* @__PURE__ */ React2.createElement(SvgSensor, { size, color });
    case "binary_sensor":
      return /* @__PURE__ */ React2.createElement(SvgBinarySensor, { size, color });
    case "media_player":
      return /* @__PURE__ */ React2.createElement(SvgTv, { size, color });
    case "camera":
      return /* @__PURE__ */ React2.createElement(SvgCamera, { size, color });
    case "vacuum":
      return /* @__PURE__ */ React2.createElement(SvgVacuum, { size, color });
    case "scene":
      return /* @__PURE__ */ React2.createElement(SvgScene, { size, color });
    case "automation":
      return /* @__PURE__ */ React2.createElement(SvgAutomation, { size, color });
    case "alarm_control_panel":
      return /* @__PURE__ */ React2.createElement(SvgAlarm, { size, color });
    case "sun":
      return /* @__PURE__ */ React2.createElement(SvgSun, { size, color });
    case "weather":
      return /* @__PURE__ */ React2.createElement(SvgWeather, { size, color });
    case "remote":
      return /* @__PURE__ */ React2.createElement(SvgRemote, { size, color });
    default:
      return /* @__PURE__ */ React2.createElement(SvgAutomation, { size, color });
  }
}
function getDynamicSvgIcon(device, size = 20, color = "currentColor") {
  const dc = (device.attributes?.deviceClass || device.state?.deviceClass || "").toLowerCase();
  const domain = device.domain.toLowerCase();
  if (dc === "temperature") return /* @__PURE__ */ React2.createElement(SvgClimate, { size, color });
  if (dc === "humidity" || dc === "moisture") return /* @__PURE__ */ React2.createElement(SvgDrop, { size, color });
  if (dc === "battery") return /* @__PURE__ */ React2.createElement(SvgBattery, { size, color });
  if (dc === "power" || dc === "energy" || dc === "voltage" || dc === "current") return /* @__PURE__ */ React2.createElement(SvgZap, { size, color });
  if (dc === "pressure") return /* @__PURE__ */ React2.createElement(SvgGauge, { size, color });
  if (dc === "illuminance") return /* @__PURE__ */ React2.createElement(SvgSun, { size, color });
  if (dc === "motion" || dc === "occupancy" || dc === "presence") return /* @__PURE__ */ React2.createElement(SvgMotion, { size, color });
  if (dc === "door" || dc === "window" || dc === "opening" || dc === "garage_door") return /* @__PURE__ */ React2.createElement(SvgDoor, { size, color });
  if (dc === "lock") return /* @__PURE__ */ React2.createElement(SvgLock, { size, color });
  if (dc === "timestamp" || dc === "date") return /* @__PURE__ */ React2.createElement(SvgClock, { size, color });
  if (dc === "speed" || dc === "wind_speed") return /* @__PURE__ */ React2.createElement(SvgWind, { size, color });
  if (dc === "gas" || dc === "co" || dc === "co2" || dc === "smoke") return /* @__PURE__ */ React2.createElement(SvgAlert, { size, color });
  if (dc === "signal_strength") return /* @__PURE__ */ React2.createElement(SvgSignal, { size, color });
  if (domain === "sun") return /* @__PURE__ */ React2.createElement(SvgSun, { size, color });
  if (domain === "weather") return /* @__PURE__ */ React2.createElement(SvgWeather, { size, color });
  return getDomainSvgIcon(domain, size, color);
}

// src/components/DeviceControlContent.tsx
function volumeToPercent(volume) {
  if (volume === null || volume === void 0 || !Number.isFinite(volume)) return 0;
  return Math.max(0, Math.min(100, Math.round(volume * 100)));
}
var COLOR_THROTTLE_MS = 200;
var SLIDER_THROTTLE_MS = 120;
function useThrottledSend(intervalMs, send) {
  const timerRef = React3.useRef(null);
  const pendingRef = React3.useRef(null);
  const lastSentAtRef = React3.useRef(0);
  const sendRef = React3.useRef(send);
  React3.useEffect(() => {
    sendRef.current = send;
  });
  const flush = React3.useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (pendingRef.current !== null) {
      const value = pendingRef.current;
      pendingRef.current = null;
      lastSentAtRef.current = Date.now();
      sendRef.current(value);
    }
  }, []);
  const schedule = React3.useCallback(
    (value) => {
      pendingRef.current = value;
      const elapsed = Date.now() - lastSentAtRef.current;
      if (elapsed >= intervalMs) {
        flush();
      } else if (!timerRef.current) {
        timerRef.current = setTimeout(flush, intervalMs - elapsed);
      }
    },
    [intervalMs, flush]
  );
  React3.useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, []);
  return { schedule, flush };
}
function hslToRgb(h, s, l) {
  let r, g, b;
  if (s === 0) {
    r = g = b = l;
  } else {
    const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
    const p = 2 * l - q;
    const hue2rgb = (t) => {
      if (t < 0) t += 1;
      if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    r = hue2rgb(h / 360 + 1 / 3);
    g = hue2rgb(h / 360);
    b = hue2rgb(h / 360 - 1 / 3);
  }
  return [Math.round(r * 255), Math.round(g * 255), Math.round(b * 255)];
}
function rgbToHex(r, g, b) {
  const toHex = (n) => n.toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}
function parseHexColor(hex) {
  const value = String(hex || "").trim().replace(/^#/, "");
  if (/^[0-9a-fA-F]{3}$/.test(value)) {
    return [
      parseInt(value[0] + value[0], 16),
      parseInt(value[1] + value[1], 16),
      parseInt(value[2] + value[2], 16)
    ];
  }
  if (/^[0-9a-fA-F]{6}$/.test(value)) {
    return [
      parseInt(value.slice(0, 2), 16),
      parseInt(value.slice(2, 4), 16),
      parseInt(value.slice(4, 6), 16)
    ];
  }
  return null;
}
function rgbToHsl(r, g, b) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return [h * 360, s, l];
}
var COLOR_WHEEL_SIZE = 200;
var COLOR_WHEEL_CENTER = COLOR_WHEEL_SIZE / 2;
var COLOR_WHEEL_MAX_DIST = COLOR_WHEEL_CENTER - 12;
var DEFAULT_LIGHT_HEX = "#f97316";
function colorHandleFromHex(selectedHex) {
  const rgb = parseHexColor(selectedHex) || parseHexColor(DEFAULT_LIGHT_HEX);
  const [hue, sat] = rgbToHsl(rgb[0], rgb[1], rgb[2]);
  const angle = hue * Math.PI / 180;
  const dist = Math.max(0, Math.min(1, sat)) * COLOR_WHEEL_MAX_DIST;
  return {
    x: COLOR_WHEEL_CENTER + dist * Math.sin(angle),
    y: COLOR_WHEEL_CENTER - dist * Math.cos(angle),
    hue,
    sat
  };
}
function ColorWheelPicker({
  selectedHex,
  onChange,
  onCommit,
  disabled = false,
  ariaLabel
}) {
  const wheelRef = useRef2(null);
  const handle = colorHandleFromHex(selectedHex);
  const handlePointer = (e) => {
    if (disabled || !wheelRef.current) return;
    const rect = wheelRef.current.getBoundingClientRect();
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const x = e.clientX - rect.left - centerX;
    const y = e.clientY - rect.top - centerY;
    const radius = rect.width / 2;
    const dist = Math.min(radius - 12, Math.sqrt(x * x + y * y));
    const angle = Math.atan2(x, -y);
    const hue = (angle * (180 / Math.PI) + 360) % 360;
    const sat = dist / (radius - 12);
    const rgb = hslToRgb(hue, sat, 0.5);
    const hex = rgbToHex(rgb[0], rgb[1], rgb[2]);
    onChange(rgb, hex);
  };
  const handleKeyDown = (e) => {
    if (disabled) return;
    let hue = handle.hue;
    let sat = handle.sat;
    if (e.key === "ArrowLeft") hue = (hue - 10 + 360) % 360;
    else if (e.key === "ArrowRight") hue = (hue + 10) % 360;
    else if (e.key === "ArrowUp") sat = Math.min(1, sat + 0.08);
    else if (e.key === "ArrowDown") sat = Math.max(0, sat - 0.08);
    else return;
    e.preventDefault();
    e.stopPropagation();
    const rgb = hslToRgb(hue, sat, 0.5);
    onChange(rgb, rgbToHex(rgb[0], rgb[1], rgb[2]));
  };
  return /* @__PURE__ */ React3.createElement(
    "div",
    {
      ref: wheelRef,
      className: `sh-color-wheel${disabled ? " is-disabled" : ""}`,
      style: { WebkitAppRegion: "no-drag" },
      onPointerDown: handlePointer,
      onPointerMove: (e) => {
        if (e.buttons === 1) handlePointer(e);
      },
      onPointerUp: onCommit,
      onPointerCancel: onCommit,
      role: "slider",
      tabIndex: disabled ? -1 : 0,
      "aria-label": ariaLabel,
      "aria-disabled": disabled || void 0,
      "aria-valuemin": 0,
      "aria-valuemax": 360,
      "aria-valuenow": Math.round(handle.hue),
      "aria-valuetext": selectedHex,
      onKeyDown: handleKeyDown
    },
    /* @__PURE__ */ React3.createElement(
      "div",
      {
        className: "sh-color-wheel-handle",
        style: { left: `${handle.x}px`, top: `${handle.y}px`, background: selectedHex }
      }
    )
  );
}
function DeviceControlCardContent({
  device,
  allDevices = [],
  onClose,
  onToggle,
  callServiceApi,
  isOverlay = false,
  isOnline = true
}) {
  const { t } = useSmartHomeI18n();
  const [currentDevice, setCurrentDevice] = useState3(device);
  const latestDevicePropRef = React3.useRef(device);
  latestDevicePropRef.current = device;
  const [controlError, setControlError] = useState3(null);
  const isUserInteractingRef = React3.useRef(false);
  const initialHex = (() => {
    if (device.state?.hexColor) return device.state.hexColor;
    if (Array.isArray(device.state?.rgbColor) && device.state.rgbColor.length === 3) {
      return rgbToHex(device.state.rgbColor[0], device.state.rgbColor[1], device.state.rgbColor[2]);
    }
    return DEFAULT_LIGHT_HEX;
  })();
  const initialTempPct = device.state?.colorTempKelvin ? Math.max(0, Math.min(100, Math.round((6500 - device.state.colorTempKelvin) / (6500 - 2e3) * 100))) : 85;
  const initialBrightness = device.state?.brightness ?? (device.state?.on ? 100 : 0);
  const initialPlaying = device.state?.isPlaying !== void 0 ? Boolean(device.state.isPlaying) : device.state?.rawState === "playing";
  const initialMuted = Boolean(device.state?.isMuted);
  const brightnessRef = React3.useRef(initialBrightness);
  const isOnRef = React3.useRef(Boolean(device.state?.on));
  const interactionResetTimerRef = React3.useRef(null);
  const brightnessDraggingRef = React3.useRef(false);
  const tempDraggingRef = React3.useRef(false);
  const finishUserInteraction = () => {
    isUserInteractingRef.current = false;
    if (interactionResetTimerRef.current) {
      clearTimeout(interactionResetTimerRef.current);
      interactionResetTimerRef.current = null;
    }
    setCurrentDevice(latestDevicePropRef.current);
  };
  React3.useEffect(() => {
    latestDevicePropRef.current = device;
    if (!isUserInteractingRef.current) {
      setCurrentDevice(device);
    }
  }, [device]);
  const effectiveAllDevices = React3.useMemo(() => {
    const list = [...allDevices || []];
    const rels = currentDevice.attributes?.relatedEntities || device.attributes?.relatedEntities || [];
    for (const r of rels) {
      if (r && r.id && !list.some((d) => d.id === r.id)) {
        list.push(r);
      }
    }
    return list;
  }, [allDevices, currentDevice, device]);
  const volumeDevice = currentDevice.domain === "media_player" ? currentDevice : effectiveAllDevices.find((candidate) => candidate.domain === "media_player" && (candidate.name.toLowerCase().trim() === currentDevice.name.toLowerCase().trim() || candidate.id === currentDevice.id)) || currentDevice;
  const mediaTargetId = currentDevice.domain === "media_player" ? currentDevice.id : effectiveAllDevices.find((candidate) => candidate.domain === "media_player" && (candidate.name.toLowerCase().trim() === currentDevice.name.toLowerCase().trim() || candidate.id === currentDevice.id))?.id || effectiveAllDevices.find((candidate) => candidate.domain === "media_player")?.id || currentDevice.id;
  const [brightness, setBrightnessState] = useState3(initialBrightness);
  const [tempPct, setTempPctState] = useState3(initialTempPct);
  const [activeTab, setActiveTab] = useState3("brightness");
  const [selectedRgbHex, setSelectedRgbHex] = useState3(initialHex);
  const [isOn, setIsOn] = useState3(Boolean(currentDevice.state?.on));
  const [isPlaying, setIsPlaying] = useState3(initialPlaying);
  const [isMuted, setIsMuted] = useState3(initialMuted);
  const [showInputSelector, setShowInputSelector] = useState3(false);
  const initialVolumePercent = volumeToPercent(volumeDevice.state?.volume);
  const [volumePercent, setVolumePercent] = useState3(initialVolumePercent);
  const volumePercentRef = useRef2(initialVolumePercent);
  const volumeQueueRef = useRef2(Promise.resolve());
  const [activeVolumeButton, setActiveVolumeButton] = useState3(null);
  const volumeFeedbackTimerRef = useRef2(null);
  React3.useEffect(() => {
    if (isUserInteractingRef.current) return;
    if (currentDevice.state?.on !== void 0) {
      setIsOn(Boolean(currentDevice.state.on));
      isOnRef.current = Boolean(currentDevice.state.on);
    }
    if (currentDevice.state?.brightness != null) {
      setBrightnessState(currentDevice.state.brightness);
      brightnessRef.current = currentDevice.state.brightness;
    }
    if (currentDevice.state?.hexColor) {
      setSelectedRgbHex(currentDevice.state.hexColor);
    } else if (Array.isArray(currentDevice.state?.rgbColor) && currentDevice.state.rgbColor.length === 3) {
      const rgb = currentDevice.state.rgbColor;
      const hex = `#${rgb[0].toString(16).padStart(2, "0")}${rgb[1].toString(16).padStart(2, "0")}${rgb[2].toString(16).padStart(2, "0")}`;
      setSelectedRgbHex(hex);
    }
    if (currentDevice.state?.colorTempKelvin) {
      const pct = Math.max(0, Math.min(100, Math.round((6500 - currentDevice.state.colorTempKelvin) / (6500 - 2e3) * 100)));
      setTempPctState(pct);
    }
    if (currentDevice.domain === "media_player" || currentDevice.domain === "remote") {
      if (currentDevice.state?.isPlaying !== void 0) {
        setIsPlaying(currentDevice.state.isPlaying);
      } else if (currentDevice.state?.rawState) {
        setIsPlaying(currentDevice.state.rawState === "playing");
      }
      if (currentDevice.state?.isMuted !== void 0) {
        setIsMuted(Boolean(currentDevice.state.isMuted));
      }
    }
  }, [currentDevice]);
  React3.useEffect(() => {
    if (volumeDevice.state?.volume === null || volumeDevice.state?.volume === void 0) return;
    const nextVolumePercent = volumeToPercent(volumeDevice.state.volume);
    volumePercentRef.current = nextVolumePercent;
    setVolumePercent(nextVolumePercent);
  }, [volumeDevice.state?.volume]);
  const sseStatus = useExtensionEvents({
    extensionId: "momai-smarthome",
    enabled: true,
    entityIds: [currentDevice.id, volumeDevice.id],
    onEvent: (payload) => {
      if (payload?.eventType !== "state_changed") return;
      const updatedDevice = payload.data?.device;
      if (!updatedDevice?.id) return;
      const isMatchCurrent = updatedDevice.id === currentDevice.id;
      const isMatchVolume = updatedDevice.id === volumeDevice.id;
      if (isMatchCurrent) {
        if (!isUserInteractingRef.current) {
          setCurrentDevice((prev) => ({
            ...prev,
            ...updatedDevice,
            state: { ...prev.state, ...updatedDevice.state },
            attributes: { ...prev.attributes, ...updatedDevice.attributes }
          }));
        } else {
          const sseBrightness = updatedDevice.state?.brightness;
          const sseOn = updatedDevice.state?.on;
          const onMatches = sseOn === void 0 || sseOn === isOnRef.current;
          const brightnessMatches = sseBrightness == null || Math.abs(sseBrightness - brightnessRef.current) <= 1;
          const confirmed = !payload.data?.optimistic && onMatches && brightnessMatches && (sseOn !== void 0 || sseBrightness != null);
          if (confirmed) {
            finishUserInteraction();
          }
        }
      }
      if (isMatchVolume && updatedDevice.state?.volume !== void 0 && updatedDevice.state.volume !== null) {
        const nextVol = volumeToPercent(updatedDevice.state.volume);
        setVolumePercent(nextVol);
        volumePercentRef.current = nextVol;
      }
    }
  });
  React3.useEffect(() => {
    return () => {
      if (volumeFeedbackTimerRef.current) {
        clearTimeout(volumeFeedbackTimerRef.current);
      }
      if (interactionResetTimerRef.current) {
        clearTimeout(interactionResetTimerRef.current);
        interactionResetTimerRef.current = null;
      }
    };
  }, []);
  const COLOR_PRESETS = [
    { key: "color.warmOrange", color: "#f97316", rgb: [249, 115, 22] },
    { key: "color.softAmber", color: "#fed7aa", rgb: [254, 215, 170] },
    { key: "color.warmWhite", color: "#fef3c7", rgb: [254, 243, 199] },
    { key: "color.pureWhite", color: "#ffffff", rgb: [255, 255, 255] },
    { key: "color.iceBlue", color: "#60a5fa", rgb: [96, 165, 250] },
    { key: "color.softPurple", color: "#c084fc", rgb: [192, 132, 252] },
    { key: "color.pastelPink", color: "#f472b6", rgb: [244, 114, 182] },
    { key: "color.coralRed", color: "#f87171", rgb: [248, 113, 113] }
  ];
  const commandFailed = (res) => res?.ok === false || res?.success === false || Boolean(res?.error);
  async function defaultCallService(domain, service, data = {}, providerType = "homeassistant") {
    return extFetch("/extensions/momai-smarthome/command", {
      toolName: "call_service",
      args: { domain, service, data, providerType }
    });
  }
  const executeService = async (domain, service, data) => {
    if (callServiceApi) {
      try {
        const res = await callServiceApi(domain, service, data, "homeassistant");
        if (res !== void 0) return res;
      } catch (err) {
        console.warn("[SmartHome] call_service_api_failed", err);
      }
    }
    const winApi = window.api;
    if (typeof winApi?.callService === "function") {
      try {
        return await winApi.callService(domain, service, data, "homeassistant");
      } catch (err) {
        console.warn("[SmartHome] window_api_call_service_failed", err);
      }
    }
    return defaultCallService(domain, service, data, "homeassistant");
  };
  const reportControlFailure = (err) => {
    if (err !== void 0) console.warn("[SmartHome] control_command_failed", err);
    setControlError(t("errors.commandFailed"));
    finishUserInteraction();
  };
  const sendThrottledService = (args) => {
    executeService("light", "turn_on", { entity_id: device.id, ...args }).then((res) => {
      if (commandFailed(res)) reportControlFailure();
    }).catch((err) => reportControlFailure(err));
  };
  const brightnessThrottle = useThrottledSend(SLIDER_THROTTLE_MS, (pct) => {
    if (!isOnline) return;
    sendThrottledService({ brightness_pct: pct });
  });
  const tempThrottle = useThrottledSend(SLIDER_THROTTLE_MS, (kelvin) => {
    if (!isOnline) return;
    sendThrottledService({ color_temp_kelvin: kelvin });
  });
  const colorThrottle = useThrottledSend(COLOR_THROTTLE_MS, (rgb) => {
    if (!isOnline) return;
    sendThrottledService({ rgb_color: rgb });
  });
  React3.useEffect(() => {
    if (device.domain !== "remote" && device.domain !== "media_player") return;
    let disposed = false;
    let syncing = false;
    let consecutiveErrors = 0;
    let backoffUntil = 0;
    const syncVolumeFromHomeAssistant = async () => {
      if (syncing || disposed || Date.now() < backoffUntil) return;
      syncing = true;
      try {
        const result = await extFetch(
          "/extensions/momai-smarthome/command",
          { toolName: "get_device_state", args: { deviceId: volumeDevice.id, providerType: "homeassistant" } },
          4e3
        );
        if (result?.ok === false) {
          consecutiveErrors++;
          if (consecutiveErrors >= 2) backoffUntil = Date.now() + 3e4;
          return;
        }
        consecutiveErrors = 0;
        backoffUntil = 0;
        const refreshedDevice = result?.device;
        if (disposed || refreshedDevice?.state?.volume == null) {
          return;
        }
        const nextVolumePercent = volumeToPercent(refreshedDevice.state.volume);
        volumePercentRef.current = nextVolumePercent;
        setVolumePercent(nextVolumePercent);
      } catch (err) {
        console.warn("[SmartHome] volume_sync_failed", err);
        consecutiveErrors++;
        if (consecutiveErrors >= 2) backoffUntil = Date.now() + 3e4;
      } finally {
        syncing = false;
      }
    };
    void syncVolumeFromHomeAssistant();
    const intervalId = window.setInterval(syncVolumeFromHomeAssistant, 5e3);
    return () => {
      disposed = true;
      window.clearInterval(intervalId);
    };
  }, [device.domain, volumeDevice.id]);
  const beginUserInteraction = () => {
    isUserInteractingRef.current = true;
    if (interactionResetTimerRef.current) {
      clearTimeout(interactionResetTimerRef.current);
    }
    interactionResetTimerRef.current = setTimeout(() => {
      finishUserInteraction();
    }, 4500);
  };
  const handleBrightnessChange = (pct) => {
    if (!isOnline) return;
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    setControlError(null);
    beginUserInteraction();
    setBrightnessState(clamped);
    brightnessRef.current = clamped;
    if (clamped > 0 && !isOn) {
      setIsOn(true);
      isOnRef.current = true;
    }
    if (clamped === 0 && isOn) {
      setIsOn(false);
      isOnRef.current = false;
    }
    brightnessThrottle.schedule(clamped);
  };
  const handleTempSliderChange = (pct) => {
    if (!isOnline) return;
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    setControlError(null);
    beginUserInteraction();
    setTempPctState(clamped);
    if (!isOn) {
      setIsOn(true);
      isOnRef.current = true;
    }
    tempThrottle.schedule(Math.round(6500 - clamped / 100 * (6500 - 2e3)));
  };
  const handleColorChange = (rgb, hex) => {
    if (!isOnline) return;
    setControlError(null);
    beginUserInteraction();
    setSelectedRgbHex(hex);
    if (!isOn) {
      setIsOn(true);
      isOnRef.current = true;
    }
    colorThrottle.schedule(rgb);
  };
  const pctFromPointer = (event) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.height) return 0;
    const offsetY = event.clientY - rect.top;
    return Math.max(0, Math.min(100, Math.round((rect.height - offsetY) / rect.height * 100)));
  };
  const startSliderDrag = (event, draggingRef) => {
    event.preventDefault();
    draggingRef.current = true;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch (err) {
      console.warn("[SmartHome] pointer_capture_failed", err);
    }
  };
  const endSliderDrag = (event, draggingRef, flush) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch (err) {
      console.warn("[SmartHome] pointer_release_failed", err);
    }
    flush();
  };
  const toggleDomain = (() => {
    if (device.domain === "remote") return "remote";
    if (device.domain === "media_player") return "media_player";
    return device.domain === "light" || device.domain === "switch" || device.domain === "fan" ? device.domain : "light";
  })();
  const isTogglingRef = React3.useRef(false);
  const desiredToggleStateRef = React3.useRef(null);
  const lastSentToggleStateRef = React3.useRef(null);
  const handleToggle = async () => {
    if (!isOnline) {
      setControlError(t("errors.serverUnavailable"));
      return;
    }
    setControlError(null);
    const nextState = !isOnRef.current;
    beginUserInteraction();
    setIsOn(nextState);
    isOnRef.current = nextState;
    desiredToggleStateRef.current = nextState;
    if (onToggle) {
      onToggle({ ...device, state: { ...device.state, on: nextState } });
    }
    if (isTogglingRef.current) {
      return;
    }
    isTogglingRef.current = true;
    const related = device.attributes?.relatedEntities || [device];
    try {
      while (desiredToggleStateRef.current !== null) {
        const targetState = desiredToggleStateRef.current;
        desiredToggleStateRef.current = null;
        if (lastSentToggleStateRef.current === targetState) {
          continue;
        }
        const service = targetState ? "turn_on" : "turn_off";
        const promises = related.map((target) => {
          const targetDomain = target.domain === "remote" || target.domain === "media_player" || target.domain === "light" || target.domain === "switch" || target.domain === "fan" ? target.domain : toggleDomain;
          return executeService(targetDomain, service, { entity_id: target.id });
        });
        try {
          const results = await Promise.all(promises);
          const failed = results.some((r) => !r || commandFailed(r));
          if (failed) {
            setControlError(t("errors.commandFailed"));
            if (desiredToggleStateRef.current === null) {
              const rollbackState = lastSentToggleStateRef.current !== null ? lastSentToggleStateRef.current : !targetState;
              setIsOn(rollbackState);
              isOnRef.current = rollbackState;
              if (onToggle) {
                onToggle({ ...device, state: { ...device.state, on: rollbackState } });
              }
            }
          } else {
            lastSentToggleStateRef.current = targetState;
            beginUserInteraction();
          }
        } catch (err) {
          console.warn("[SmartHome] toggle_command_failed", err);
          setControlError(t("errors.commandFailed"));
          if (desiredToggleStateRef.current === null) {
            const rollbackState = lastSentToggleStateRef.current !== null ? lastSentToggleStateRef.current : !targetState;
            setIsOn(rollbackState);
            isOnRef.current = rollbackState;
            if (onToggle) {
              onToggle({ ...device, state: { ...device.state, on: rollbackState } });
            }
          }
        }
      }
    } finally {
      isTogglingRef.current = false;
      lastSentToggleStateRef.current = null;
    }
  };
  const handleSendRemoteCommand = async (command) => {
    if (!isOnline) {
      setControlError(t("errors.serverUnavailable"));
      return false;
    }
    setControlError(null);
    const targetId = device.id;
    const domain = device.domain;
    const cmdUpper = command.toUpperCase();
    if (cmdUpper === "PLAY" || cmdUpper === "PAUSE" || cmdUpper === "PLAY_PAUSE") {
      try {
        const res = await executeService("media_player", "media_play_pause", { entity_id: mediaTargetId });
        return !commandFailed(res);
      } catch (err) {
        console.warn("[SmartHome] media_play_pause_failed", err);
        return false;
      }
    }
    if (cmdUpper === "PREV" || cmdUpper === "PREVIOUS") {
      try {
        const res = await executeService("media_player", "media_previous_track", { entity_id: mediaTargetId });
        return !commandFailed(res);
      } catch (err) {
        console.warn("[SmartHome] media_previous_track_failed", err);
        return false;
      }
    }
    if (cmdUpper === "NEXT") {
      try {
        const res = await executeService("media_player", "media_next_track", { entity_id: mediaTargetId });
        return !commandFailed(res);
      } catch (err) {
        console.warn("[SmartHome] media_next_track_failed", err);
        return false;
      }
    }
    if (cmdUpper === "YOUTUBE" || cmdUpper === "NETFLIX") {
      const sourceName = cmdUpper === "YOUTUBE" ? "YouTube" : "Netflix";
      const appId = cmdUpper === "YOUTUBE" ? "com.google.android.youtube.tv" : "com.netflix.ninja";
      const mediaPlayers = effectiveAllDevices.filter((d) => d.domain === "media_player");
      const mediaId = mediaPlayers.find((d) => d.state?.rawState !== "unavailable" && d.state?.volume != null)?.id || mediaPlayers.find((d) => d.state?.rawState !== "unavailable")?.id || volumeDevice?.id || targetId;
      const candidateRemote2 = effectiveAllDevices.find((d) => d.domain === "remote") || (targetId !== mediaId ? { id: targetId } : null);
      try {
        const res = await executeService("media_player", "play_media", {
          entity_id: mediaId,
          media_content_type: "app",
          media_content_id: appId
        });
        if (!commandFailed(res)) return true;
      } catch (err) {
        console.warn("[SmartHome] app_play_media_failed", err);
      }
      if (candidateRemote2) {
        try {
          const res = await executeService("remote", "turn_on", {
            entity_id: candidateRemote2.id,
            activity: appId
          });
          if (!commandFailed(res)) return true;
        } catch (err) {
          console.warn("[SmartHome] app_remote_turn_on_failed", err);
        }
      }
      try {
        const res = await executeService("media_player", "select_source", { entity_id: mediaId, source: sourceName });
        if (!commandFailed(res)) return true;
      } catch (err) {
        console.warn("[SmartHome] app_select_source_failed", err);
      }
    }
    const androidTvCommandMap = {
      UP: ["DPAD_UP", "UP"],
      DOWN: ["DPAD_DOWN", "DOWN"],
      LEFT: ["DPAD_LEFT", "LEFT"],
      RIGHT: ["DPAD_RIGHT", "RIGHT"],
      ENTER: ["DPAD_CENTER", "ENTER", "OK"],
      BACK: ["BACK"],
      HOME: ["HOME"]
    };
    const candidates = androidTvCommandMap[cmdUpper] || [cmdUpper];
    const candidateRemote = effectiveAllDevices.find((d) => d.domain === "remote");
    const remoteTargetId = domain === "remote" ? targetId : candidateRemote?.id || (domain === "media_player" ? targetId.replace("media_player.", "remote.") : null);
    if (remoteTargetId) {
      for (const cmdCandidate of candidates) {
        try {
          const res = await executeService("remote", "send_command", {
            entity_id: remoteTargetId,
            command: [cmdCandidate]
          });
          if (!commandFailed(res)) return true;
        } catch (err) {
          console.warn("[SmartHome] remote_send_command_failed", err);
        }
      }
    }
    for (const cmdCandidate of candidates) {
      try {
        const res = await executeService("media_player", "play_media", {
          entity_id: targetId,
          media_content_type: "action",
          media_content_id: cmdCandidate
        });
        if (!commandFailed(res)) return true;
      } catch (err) {
        console.warn("[SmartHome] media_play_media_action_failed", err);
      }
      try {
        const res = await executeService("media_player", "play_media", {
          entity_id: targetId,
          media_content_type: "key",
          media_content_id: cmdCandidate
        });
        if (!commandFailed(res)) return true;
      } catch (err) {
        console.warn("[SmartHome] media_play_media_key_failed", err);
      }
    }
    for (const cmdCandidate of candidates) {
      try {
        const res = await executeService("remote", "send_command", {
          entity_id: targetId,
          command: [cmdCandidate]
        });
        if (!commandFailed(res)) return true;
      } catch (err) {
        console.warn("[SmartHome] remote_send_command_fallback_failed", err);
      }
    }
    return false;
  };
  const handleSelectSource = async (source) => {
    if (!isOnline) {
      setControlError(t("errors.serverUnavailable"));
      return;
    }
    setControlError(null);
    try {
      const res = await extFetch("/extensions/momai-smarthome/command", {
        toolName: "control_tv_remote",
        args: { device_name: device.id, command: source }
      });
      if (commandFailed(res)) {
        setControlError(t("errors.commandFailed"));
        return;
      }
      setShowInputSelector(false);
    } catch (err) {
      console.warn("[SmartHome] select_source_failed", err);
      setControlError(t("errors.commandFailed"));
    }
  };
  const handleVolumeChange = async (direction) => {
    if (!isOnline) {
      setControlError(t("errors.serverUnavailable"));
      return;
    }
    setControlError(null);
    const previousPercent = volumePercentRef.current;
    const nextVolumePercent = Math.max(0, Math.min(100, previousPercent + (direction === "up" ? 1 : -1)));
    volumePercentRef.current = nextVolumePercent;
    setVolumePercent(nextVolumePercent);
    setActiveVolumeButton(direction);
    if (volumeFeedbackTimerRef.current) {
      clearTimeout(volumeFeedbackTimerRef.current);
    }
    volumeFeedbackTimerRef.current = setTimeout(() => setActiveVolumeButton(null), 1200);
    const volumeLevel = nextVolumePercent / 100;
    const task = volumeQueueRef.current.then(async () => {
      let result;
      try {
        result = await executeService("media_player", "volume_set", { entity_id: volumeDevice.id, volume_level: volumeLevel });
        if (commandFailed(result)) {
          const service = direction === "up" ? "volume_up" : "volume_down";
          result = await executeService("media_player", service, { entity_id: volumeDevice.id });
        }
      } catch (err) {
        console.warn("[SmartHome] volume_command_failed", err);
        result = { ok: false };
      }
      if (commandFailed(result)) {
        if (volumePercentRef.current === nextVolumePercent) {
          volumePercentRef.current = previousPercent;
          setVolumePercent(previousPercent);
        }
        setControlError(t("errors.commandFailed"));
      }
    });
    volumeQueueRef.current = task.catch((err) => {
      console.warn("[SmartHome] volume_queue_failed", err);
    });
    await task;
  };
  const handlePlayPause = async () => {
    if (!isOnline) {
      setControlError(t("errors.serverUnavailable"));
      return;
    }
    const previous = isPlaying;
    const next = !previous;
    setIsPlaying(next);
    const ok = await handleSendRemoteCommand(next ? "PLAY" : "PAUSE");
    if (!ok) {
      setIsPlaying(previous);
      setControlError(t("errors.commandFailed"));
    }
  };
  const handleMuteToggle = async () => {
    if (!isOnline) {
      setControlError(t("errors.serverUnavailable"));
      return;
    }
    setControlError(null);
    const previous = isMuted;
    const next = !previous;
    setIsMuted(next);
    try {
      const res = await executeService("media_player", "volume_mute", {
        entity_id: volumeDevice.id,
        is_volume_muted: next
      });
      if (commandFailed(res)) {
        setIsMuted(previous);
        setControlError(t("errors.commandFailed"));
      }
    } catch (err) {
      console.warn("[SmartHome] volume_mute_failed", err);
      setIsMuted(previous);
      setControlError(t("errors.commandFailed"));
    }
  };
  const runRemoteCommand = async (command) => {
    const ok = await handleSendRemoteCommand(command);
    if (!ok) setControlError(t("errors.commandFailed"));
  };
  const currentDynamicIcon = getDynamicSvgIcon(device, 20);
  const staleStatus = !isOnline ? t("status.reconnecting") : sseStatus === "reconnecting" || sseStatus === "connecting" ? t("status.stale") : "";
  const banners = /* @__PURE__ */ React3.createElement(React3.Fragment, null, staleStatus && /* @__PURE__ */ React3.createElement("div", { className: "sh-inline-status", role: "status" }, staleStatus), controlError && /* @__PURE__ */ React3.createElement("div", { className: "sh-inline-error", role: "alert" }, controlError));
  if (device.domain === "remote" || device.domain === "media_player") {
    const rawSources = device.attributes?.source_list || currentDevice.attributes?.source_list;
    const defaultSources = ["TV", "HDMI 1", "HDMI 2", "AV"];
    const baseSources = Array.isArray(rawSources) && rawSources.length > 0 ? rawSources : defaultSources;
    const inputSources = baseSources.filter((s) => {
      const lower = s.toLowerCase().trim();
      return lower !== "youtube" && lower !== "netflix";
    });
    return /* @__PURE__ */ React3.createElement("div", { className: "sh-modal-detail", style: isOverlay ? { WebkitAppRegion: "drag" } : void 0 }, /* @__PURE__ */ React3.createElement(
      "button",
      {
        type: "button",
        className: "sh-modal-close-btn",
        title: t("actions.close"),
        "aria-label": t("actions.close"),
        onClick: (e) => {
          e.stopPropagation();
          if (onClose) onClose();
        },
        style: { WebkitAppRegion: "no-drag", pointerEvents: "auto", cursor: "pointer" }
      },
      "\u2715"
    ), banners, /* @__PURE__ */ React3.createElement("div", { className: "sh-modal-remote-content" }, /* @__PURE__ */ React3.createElement("div", { className: "sh-remote-header" }, /* @__PURE__ */ React3.createElement("span", { className: "sh-remote-pill-tag" }, t("remote.smartRemote")), /* @__PURE__ */ React3.createElement("h3", { className: "sh-remote-title" }, device.name), /* @__PURE__ */ React3.createElement("p", { className: "sh-remote-state" }, isOn ? `\u25CF ${t("device.on")}` : `\u25CB ${t("device.off")}`, " \u2022 ", device.room || t("remote.defaultRoom"))), /* @__PURE__ */ React3.createElement("div", { className: "sh-dpad-ring", style: isOverlay ? { WebkitAppRegion: "no-drag" } : void 0 }, /* @__PURE__ */ React3.createElement("button", { type: "button", disabled: !isOnline, className: "sh-dpad-btn up", title: t("remote.navUp"), "aria-label": t("remote.navUp"), onClick: () => void runRemoteCommand("UP") }, "\u25B2"), /* @__PURE__ */ React3.createElement("button", { type: "button", disabled: !isOnline, className: "sh-dpad-btn down", title: t("remote.navDown"), "aria-label": t("remote.navDown"), onClick: () => void runRemoteCommand("DOWN") }, "\u25BC"), /* @__PURE__ */ React3.createElement("button", { type: "button", disabled: !isOnline, className: "sh-dpad-btn left", title: t("remote.navLeft"), "aria-label": t("remote.navLeft"), onClick: () => void runRemoteCommand("LEFT") }, "\u25C0"), /* @__PURE__ */ React3.createElement("button", { type: "button", disabled: !isOnline, className: "sh-dpad-btn right", title: t("remote.navRight"), "aria-label": t("remote.navRight"), onClick: () => void runRemoteCommand("RIGHT") }, "\u25B6"), /* @__PURE__ */ React3.createElement("button", { type: "button", disabled: !isOnline, className: "sh-dpad-center", title: t("remote.confirm"), "aria-label": t("remote.confirm"), onClick: () => void runRemoteCommand("ENTER") }, "OK")), /* @__PURE__ */ React3.createElement("div", { className: "sh-remote-actions-row", style: isOverlay ? { WebkitAppRegion: "no-drag" } : void 0 }, /* @__PURE__ */ React3.createElement("button", { type: "button", disabled: !isOnline, className: "sh-remote-action-btn", title: t("remote.back"), "aria-label": t("remote.back"), onClick: () => void runRemoteCommand("BACK") }, /* @__PURE__ */ React3.createElement(SvgBack, { size: 18 })), /* @__PURE__ */ React3.createElement("button", { type: "button", disabled: !isOnline, className: "sh-remote-action-btn", title: t("remote.home"), "aria-label": t("remote.home"), onClick: () => void runRemoteCommand("HOME") }, /* @__PURE__ */ React3.createElement(SvgHome, { size: 18 })), /* @__PURE__ */ React3.createElement(
      "button",
      {
        type: "button",
        disabled: !isOnline,
        "aria-expanded": showInputSelector,
        className: `sh-remote-action-btn ${showInputSelector ? "active" : ""}`,
        title: t("remote.inputs"),
        "aria-label": t("remote.inputs"),
        onClick: () => setShowInputSelector(!showInputSelector)
      },
      /* @__PURE__ */ React3.createElement(SvgTv, { size: 18 })
    ), /* @__PURE__ */ React3.createElement("button", { type: "button", disabled: !isOnline, className: "sh-remote-action-btn youtube-pill", title: t("remote.youtube"), "aria-label": t("remote.youtube"), onClick: () => void runRemoteCommand("YOUTUBE") }, /* @__PURE__ */ React3.createElement(SvgYoutube, null)), /* @__PURE__ */ React3.createElement(
      "button",
      {
        type: "button",
        disabled: !isOnline,
        "aria-pressed": isOn,
        className: `sh-remote-action-btn power ${isOn ? "active" : ""}`,
        title: isOn ? t("remote.powerOff") : t("remote.powerOn"),
        "aria-label": isOn ? t("remote.powerOff") : t("remote.powerOn"),
        onClick: () => void handleToggle()
      },
      /* @__PURE__ */ React3.createElement(SvgPower, { size: 18 })
    )), showInputSelector && /* @__PURE__ */ React3.createElement("div", { className: "sh-input-selector-popover", style: isOverlay ? { WebkitAppRegion: "no-drag" } : void 0 }, /* @__PURE__ */ React3.createElement("div", { className: "sh-input-grid" }, inputSources.map((src) => /* @__PURE__ */ React3.createElement(
      "button",
      {
        type: "button",
        disabled: !isOnline,
        key: src,
        className: "sh-input-chip",
        title: t("remote.switchToInput", { src }),
        "aria-label": t("remote.switchToInput", { src }),
        onClick: () => void handleSelectSource(src)
      },
      /* @__PURE__ */ React3.createElement(SvgTv, { size: 14 }),
      " ",
      src
    )))), /* @__PURE__ */ React3.createElement("div", { className: "sh-remote-media-row", style: isOverlay ? { WebkitAppRegion: "no-drag" } : void 0 }, /* @__PURE__ */ React3.createElement("button", { type: "button", disabled: !isOnline, className: "sh-remote-icon-btn", title: t("remote.prev"), "aria-label": t("remote.prev"), onClick: () => void runRemoteCommand("PREV") }, /* @__PURE__ */ React3.createElement(SvgPrev, { size: 18 })), /* @__PURE__ */ React3.createElement(
      "button",
      {
        type: "button",
        disabled: !isOnline,
        "aria-pressed": isPlaying,
        className: "sh-remote-icon-btn main",
        title: isPlaying ? t("remote.pause") : t("remote.play"),
        "aria-label": isPlaying ? t("remote.pause") : t("remote.play"),
        onClick: () => void handlePlayPause()
      },
      isPlaying ? /* @__PURE__ */ React3.createElement(SvgPause, { size: 18 }) : /* @__PURE__ */ React3.createElement(SvgPlay, { size: 18 })
    ), /* @__PURE__ */ React3.createElement("button", { type: "button", disabled: !isOnline, className: "sh-remote-icon-btn", title: t("remote.next"), "aria-label": t("remote.next"), onClick: () => void runRemoteCommand("NEXT") }, /* @__PURE__ */ React3.createElement(SvgNext, { size: 18 }))), /* @__PURE__ */ React3.createElement("div", { className: "sh-remote-vol-row", style: isOverlay ? { WebkitAppRegion: "no-drag" } : void 0 }, /* @__PURE__ */ React3.createElement(
      "button",
      {
        type: "button",
        disabled: !isOnline,
        "aria-pressed": isMuted,
        className: "sh-remote-icon-btn",
        title: isMuted ? t("remote.unmute") : t("remote.mute"),
        "aria-label": isMuted ? t("remote.unmute") : t("remote.mute"),
        onClick: () => void handleMuteToggle()
      },
      isMuted ? /* @__PURE__ */ React3.createElement(SvgMuteStrikethrough, { size: 18 }) : /* @__PURE__ */ React3.createElement(SvgMute, { size: 18 })
    ), /* @__PURE__ */ React3.createElement("div", { className: "sh-volume-control" }, /* @__PURE__ */ React3.createElement(
      "span",
      {
        className: `sh-volume-feedback ${activeVolumeButton === "down" ? "active" : ""}`,
        "aria-live": "polite"
      },
      volumePercent,
      "%"
    ), /* @__PURE__ */ React3.createElement(
      "button",
      {
        type: "button",
        disabled: !isOnline,
        className: "sh-remote-icon-btn",
        title: t("remote.volDown"),
        "aria-label": t("remote.volDown"),
        onClick: () => void handleVolumeChange("down")
      },
      /* @__PURE__ */ React3.createElement(SvgVolDown, { size: 18 })
    )), /* @__PURE__ */ React3.createElement("div", { className: "sh-volume-control" }, /* @__PURE__ */ React3.createElement(
      "span",
      {
        className: `sh-volume-feedback ${activeVolumeButton === "up" ? "active" : ""}`,
        "aria-live": "polite"
      },
      volumePercent,
      "%"
    ), /* @__PURE__ */ React3.createElement(
      "button",
      {
        type: "button",
        disabled: !isOnline,
        className: "sh-remote-icon-btn",
        title: t("remote.volUp"),
        "aria-label": t("remote.volUp"),
        onClick: () => void handleVolumeChange("up")
      },
      /* @__PURE__ */ React3.createElement(SvgVolUp, { size: 18 })
    )))));
  }
  if (device.domain === "light") {
    const brightnessSliderKeyDown = (e) => {
      if (!isOnline) return;
      let next = brightness;
      if (e.key === "ArrowUp" || e.key === "ArrowRight") next = Math.min(100, brightness + 5);
      else if (e.key === "ArrowDown" || e.key === "ArrowLeft") next = Math.max(0, brightness - 5);
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = 100;
      else return;
      e.preventDefault();
      e.stopPropagation();
      handleBrightnessChange(next);
      brightnessThrottle.flush();
    };
    const tempSliderKeyDown = (e) => {
      if (!isOnline) return;
      let next = tempPct;
      if (e.key === "ArrowUp" || e.key === "ArrowRight") next = Math.min(100, tempPct + 5);
      else if (e.key === "ArrowDown" || e.key === "ArrowLeft") next = Math.max(0, tempPct - 5);
      else if (e.key === "Home") next = 0;
      else if (e.key === "End") next = 100;
      else return;
      e.preventDefault();
      e.stopPropagation();
      handleTempSliderChange(next);
      tempThrottle.flush();
    };
    return /* @__PURE__ */ React3.createElement("div", { className: "sh-modal-detail", style: isOverlay ? { WebkitAppRegion: "drag" } : void 0 }, /* @__PURE__ */ React3.createElement(
      "button",
      {
        type: "button",
        className: "sh-modal-close-btn",
        title: t("actions.close"),
        "aria-label": t("actions.close"),
        onClick: (e) => {
          e.stopPropagation();
          if (onClose) onClose();
        },
        style: { WebkitAppRegion: "no-drag", pointerEvents: "auto", cursor: "pointer" }
      },
      "\u2715"
    ), banners, /* @__PURE__ */ React3.createElement("div", { className: "sh-detail-head" }, /* @__PURE__ */ React3.createElement("span", { className: "sh-detail-room" }, device.room || t("device.noRoom")), /* @__PURE__ */ React3.createElement("h2", { className: "sh-detail-title" }, device.name)), /* @__PURE__ */ React3.createElement("div", { className: "sh-light-readout" }, isOn ? `${brightness}%` : t("state.off")), /* @__PURE__ */ React3.createElement("div", { className: "sh-light-subreadout" }, isOn ? t("light.on") : t("light.off")), activeTab === "brightness" && /* @__PURE__ */ React3.createElement(
      "div",
      {
        className: `sh-pill-slider-container${!isOnline ? " is-disabled" : ""}`,
        style: isOverlay ? { WebkitAppRegion: "no-drag" } : void 0,
        role: "slider",
        tabIndex: isOnline ? 0 : -1,
        "aria-label": t("control.brightness"),
        "aria-valuemin": 0,
        "aria-valuemax": 100,
        "aria-valuenow": brightness,
        "aria-valuetext": `${brightness}%`,
        "aria-disabled": !isOnline || void 0,
        onKeyDown: brightnessSliderKeyDown,
        onPointerDown: (e) => {
          if (!isOnline) return;
          startSliderDrag(e, brightnessDraggingRef);
          handleBrightnessChange(pctFromPointer(e));
        },
        onPointerMove: (e) => {
          if (!isOnline || !brightnessDraggingRef.current) return;
          handleBrightnessChange(pctFromPointer(e));
        },
        onPointerUp: (e) => {
          if (!isOnline) return;
          handleBrightnessChange(pctFromPointer(e));
          endSliderDrag(e, brightnessDraggingRef, brightnessThrottle.flush);
        },
        onPointerCancel: (e) => endSliderDrag(e, brightnessDraggingRef, brightnessThrottle.flush)
      },
      /* @__PURE__ */ React3.createElement(
        "div",
        {
          className: `sh-pill-slider-fill ${isOn ? "sh-pill-slider-fill--brightness-on" : "sh-pill-slider-fill--brightness-off"}`,
          style: { height: `${brightness}%` }
        },
        /* @__PURE__ */ React3.createElement("div", { className: "sh-pill-handle" })
      )
    ), activeTab === "color" && /* @__PURE__ */ React3.createElement("div", { style: isOverlay ? { WebkitAppRegion: "no-drag" } : void 0 }, /* @__PURE__ */ React3.createElement(
      ColorWheelPicker,
      {
        selectedHex: selectedRgbHex,
        onChange: handleColorChange,
        onCommit: colorThrottle.flush,
        disabled: !isOnline,
        ariaLabel: t("control.color")
      }
    ), /* @__PURE__ */ React3.createElement("div", { className: "sh-color-grid" }, COLOR_PRESETS.map((preset) => /* @__PURE__ */ React3.createElement(
      "button",
      {
        type: "button",
        disabled: !isOnline,
        key: preset.key,
        className: "sh-color-circle",
        style: { background: preset.color },
        onClick: () => handleColorChange(preset.rgb, preset.color),
        title: t(preset.key),
        "aria-label": t(preset.key),
        "aria-pressed": selectedRgbHex.toLowerCase() === preset.color.toLowerCase()
      }
    )))), activeTab === "temp" && /* @__PURE__ */ React3.createElement(
      "div",
      {
        className: `sh-pill-slider-container${!isOnline ? " is-disabled" : ""}`,
        style: isOverlay ? { WebkitAppRegion: "no-drag" } : void 0,
        role: "slider",
        tabIndex: isOnline ? 0 : -1,
        "aria-label": t("control.temperature"),
        "aria-valuemin": 0,
        "aria-valuemax": 100,
        "aria-valuenow": tempPct,
        "aria-valuetext": `${tempPct}%`,
        "aria-disabled": !isOnline || void 0,
        onKeyDown: tempSliderKeyDown,
        onPointerDown: (e) => {
          if (!isOnline) return;
          startSliderDrag(e, tempDraggingRef);
          handleTempSliderChange(pctFromPointer(e));
        },
        onPointerMove: (e) => {
          if (!isOnline || !tempDraggingRef.current) return;
          handleTempSliderChange(pctFromPointer(e));
        },
        onPointerUp: (e) => {
          if (!isOnline) return;
          handleTempSliderChange(pctFromPointer(e));
          endSliderDrag(e, tempDraggingRef, tempThrottle.flush);
        },
        onPointerCancel: (e) => endSliderDrag(e, tempDraggingRef, tempThrottle.flush)
      },
      /* @__PURE__ */ React3.createElement(
        "div",
        {
          className: "sh-pill-slider-fill sh-pill-slider-fill--temp",
          style: { height: `${tempPct}%` }
        },
        /* @__PURE__ */ React3.createElement("div", { className: "sh-pill-handle" })
      )
    ), /* @__PURE__ */ React3.createElement("div", { className: "sh-light-ctrl-bar", style: isOverlay ? { WebkitAppRegion: "no-drag", pointerEvents: "auto" } : void 0 }, /* @__PURE__ */ React3.createElement(
      "button",
      {
        type: "button",
        className: `sh-light-ctrl-btn ${activeTab === "brightness" ? "active" : ""}`,
        onClick: () => setActiveTab("brightness"),
        "aria-label": t("control.brightness"),
        "aria-pressed": activeTab === "brightness",
        style: { WebkitAppRegion: "no-drag", pointerEvents: "auto" }
      },
      /* @__PURE__ */ React3.createElement(SvgSun, { size: 20 })
    ), /* @__PURE__ */ React3.createElement(
      "button",
      {
        type: "button",
        className: `sh-light-ctrl-btn ${activeTab === "color" ? "active" : ""}`,
        onClick: () => setActiveTab("color"),
        "aria-label": t("control.color"),
        "aria-pressed": activeTab === "color",
        style: { WebkitAppRegion: "no-drag", pointerEvents: "auto" }
      },
      /* @__PURE__ */ React3.createElement(SvgColorWheel, { size: 22 })
    ), /* @__PURE__ */ React3.createElement(
      "button",
      {
        type: "button",
        className: `sh-light-ctrl-btn ${activeTab === "temp" ? "active" : ""}`,
        onClick: () => setActiveTab("temp"),
        "aria-label": t("control.temperature"),
        "aria-pressed": activeTab === "temp",
        style: { WebkitAppRegion: "no-drag", pointerEvents: "auto" }
      },
      /* @__PURE__ */ React3.createElement(SvgTemp, { size: 22 })
    ), /* @__PURE__ */ React3.createElement(
      "button",
      {
        type: "button",
        disabled: !isOnline,
        className: `sh-light-ctrl-btn sh-light-ctrl-btn--power ${isOn ? "active" : ""}`,
        onClick: () => void handleToggle(),
        "aria-label": isOn ? t("device.turnOff") : t("device.turnOn"),
        "aria-pressed": isOn,
        style: { WebkitAppRegion: "no-drag", pointerEvents: "auto" }
      },
      /* @__PURE__ */ React3.createElement(SvgPower, { size: 20 })
    )));
  }
  return /* @__PURE__ */ React3.createElement("div", { className: "sh-modal-detail", style: isOverlay ? { WebkitAppRegion: "drag" } : void 0 }, /* @__PURE__ */ React3.createElement(
    "button",
    {
      type: "button",
      className: "sh-modal-close-btn",
      title: t("actions.close"),
      "aria-label": t("actions.close"),
      onClick: (e) => {
        e.stopPropagation();
        if (onClose) onClose();
      },
      style: { WebkitAppRegion: "no-drag", pointerEvents: "auto", cursor: "pointer" }
    },
    "\u2715"
  ), banners, /* @__PURE__ */ React3.createElement("div", { className: "sh-detail-head" }, /* @__PURE__ */ React3.createElement("div", { className: "sh-icon sh-detail-icon" }, currentDynamicIcon), /* @__PURE__ */ React3.createElement("h2", { className: "sh-detail-title" }, device.name), /* @__PURE__ */ React3.createElement("p", { className: "sh-detail-sub" }, device.room ? `${device.room} \u2022 ` : "", getDomainLabel(device.domain, t))), /* @__PURE__ */ React3.createElement("div", { className: "sh-detail-status-card" }, /* @__PURE__ */ React3.createElement("div", { className: "sh-detail-status-row" }, /* @__PURE__ */ React3.createElement("span", { className: "sh-detail-status-label" }, t("device.status")), /* @__PURE__ */ React3.createElement("span", { className: `sh-detail-status-value ${isOn ? "is-on" : "is-off"}` }, isOn ? t("device.statusOn") : t("device.statusOff"))), device.state?.temperature != null && /* @__PURE__ */ React3.createElement("div", { className: "sh-detail-status-row" }, /* @__PURE__ */ React3.createElement("span", { className: "sh-detail-status-label" }, t("control.temperature")), /* @__PURE__ */ React3.createElement("span", { className: "sh-detail-status-value is-accent" }, device.state.temperature, "\xB0C")), device.state?.humidity != null && /* @__PURE__ */ React3.createElement("div", { className: "sh-detail-status-row" }, /* @__PURE__ */ React3.createElement("span", { className: "sh-detail-status-label" }, t("device.humidity")), /* @__PURE__ */ React3.createElement("span", { className: "sh-detail-status-value is-accent" }, device.state.humidity, "%")), device.state?.value && /* @__PURE__ */ React3.createElement("div", { className: "sh-detail-status-row" }, /* @__PURE__ */ React3.createElement("span", { className: "sh-detail-status-label" }, t("device.value")), /* @__PURE__ */ React3.createElement("span", { className: "sh-detail-status-value" }, device.state.value, " ", device.state.unit || ""))), CONTROLLABLE_DOMAINS.includes(device.domain) && /* @__PURE__ */ React3.createElement(
    "button",
    {
      type: "button",
      className: "sh-btn-primary sh-detail-power-btn",
      disabled: !isOnline,
      "aria-pressed": isOn,
      onClick: () => void handleToggle()
    },
    /* @__PURE__ */ React3.createElement(SvgPower, { size: 18 }),
    isOn ? t("device.turnOff") : t("device.turnOn")
  ));
}

// src/styles.ts
import React4 from "react";
var SMART_HOME_CSS = `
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
`;
function SmartHomeStyles() {
  return React4.createElement("style", null, SMART_HOME_CSS);
}

// src/panel.tsx
function SmartHomePanelInner(props) {
  const data = props?.data || props;
  const device = data?.device;
  const { t } = useSmartHomeI18n();
  const [isOnline, setIsOnline] = useState4(() => {
    if (typeof data?.isConnected === "boolean") return data.isConnected;
    if (typeof data?.connected === "boolean") return data.connected;
    return true;
  });
  useEffect3(() => {
    if (typeof data?.isConnected === "boolean") setIsOnline(data.isConnected);
    else if (typeof data?.connected === "boolean") setIsOnline(data.connected);
  }, [data?.isConnected, data?.connected]);
  const sseStatus = useExtensionEvents({
    extensionId: "momai-smarthome",
    enabled: true,
    onEvent: (payload) => {
      if (payload?.eventType === "connection_changed") {
        setIsOnline(Boolean(payload?.data?.connected));
      }
    }
  });
  const handleClose = () => {
    const closeOverlay = window?.momaiAPI?.closeOverlay || window?.api?.closeOverlay;
    if (typeof closeOverlay === "function") {
      try {
        closeOverlay({ overlayId: device?.id });
      } catch (err) {
        console.warn("[SmartHome] overlay_close_failed", err);
      }
    }
  };
  return /* @__PURE__ */ React5.createElement(React5.Fragment, null, /* @__PURE__ */ React5.createElement(SmartHomeStyles, null), !device ? /* @__PURE__ */ React5.createElement("div", { className: "sh-modal-detail sh-panel-empty" }, /* @__PURE__ */ React5.createElement(
    "button",
    {
      type: "button",
      className: "sh-modal-close-btn",
      "aria-label": t("actions.close"),
      title: t("actions.close"),
      style: { WebkitAppRegion: "no-drag" },
      onClick: (e) => {
        e.stopPropagation();
        handleClose();
      }
    },
    "\u2715"
  ), /* @__PURE__ */ React5.createElement("p", { className: "sh-panel-empty-text" }, t("panel.noDevice"))) : /* @__PURE__ */ React5.createElement(
    DeviceControlCardContent,
    {
      device,
      allDevices: data?.allDevices || [],
      onClose: handleClose,
      isOnline: isOnline && sseStatus !== "reconnecting",
      callServiceApi: async (domain, service, serviceData, providerType) => {
        const winApi = window.api || window.momaiAPI;
        if (typeof winApi?.callService === "function") {
          return winApi.callService(domain, service, serviceData, providerType || "homeassistant");
        }
        return extFetch("/extensions/momai-smarthome/command", {
          toolName: "call_service",
          args: { domain, service, data: serviceData, providerType: providerType || "homeassistant" }
        });
      },
      isOverlay: true
    }
  ));
}
function SmartHomePanel(props) {
  return /* @__PURE__ */ React5.createElement(SmartHomeI18nProvider, null, /* @__PURE__ */ React5.createElement(SmartHomePanelInner, { ...props }));
}
var registerRenderer = (type, component) => {
  if (typeof window !== "undefined" && window.__skillRendererRegistry?.registerRenderer) {
    ;
    window.__skillRendererRegistry.registerRenderer(type, component);
  }
};
registerRenderer("momaismarthome-panel", SmartHomePanel);
var panel_default = SmartHomePanel;
export {
  SmartHomePanel,
  panel_default as default
};
