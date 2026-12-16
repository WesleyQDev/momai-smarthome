---
name: Smart Home
description: Controla e monitora dispositivos inteligentes de automação residencial (lâmpadas, interruptores, termostatos, aparelhos de ar-condicionado, televisores, fechaduras e sensores de presença/temperatura) integrados ao ecossistema doméstico. Use quando o usuário pedir para ligar, desligar, ajustar brilho, cor, volume, temperatura ou checar o status de eletrodomésticos e equipamentos da casa.
---

Integração completa com Home Assistant e suporte a múltiplos provedores de automação residencial. Controle cores de luzes, brilho, TV, controle remoto, volume, climatização, sensores e muito mais.

As credenciais ficam no storage local do MomAI (`momai.storage`, conforme `manifest.storage`): as conexões salvas são criptografadas pela extensão, e a última credencial usada e a chave de criptografia também ficam nesse storage. Ao usar **Desconectar**, a extensão encerra a conexão, remove os caches e desativa a auto-reconexão, mas preserva a URL e o token para reconectar manualmente pelo formulário.

## Como usar (gramática)

- "abra o controle da televisão" / "abrir o controle da TV" / "mostrar o controle da tv" → `open_device_control { device_name: "televisão" }`
- "aumenta o volume da TV" / "liga a televisão" / "muda para o canal 5" / "coloca na HDMI 1" / "abre a Netflix na TV" → `control_tv_remote` com o `device_name` da TV
- "abaixa a temperatura" → `control_climate`
- "liga a luz da sala" / "acende a luz" → `control_device`
- "qual o estado da TV?" → `query_device`
- "que dispositivos tenho na sala?" → `list_devices { room }`
- "deixa a luz da sala azul com 50% de brilho" → `set_light_color { device_name: "luz da sala", color: "azul", brightness: 50 }`
- "coloca a luz do quarto em luz quente de 2700K" → `set_light_color { device_name: "luz do quarto", color_temp: 2700 }`
- "fecha o controle da TV" → `close_device_control { device_name: "televisão" }`; "fecha todos os controles flutuantes" → `close_device_control { all: true }`
- "ativa a cena Cinema" (serviço do HA sem ferramenta específica) → `call_ha_service { domain: "scene", service: "turn_on", data: { entity_id: "scene.cinema" } }`

Se o usuário pedir para **abrir/mostrar o controle** de um dispositivo (TV, ar-condicionado, lâmpada, etc.), use `open_device_control`, NÃO use `control_device` nem `control_tv_remote` para isso. Para fechar o controle flutuante, use `close_device_control`.
