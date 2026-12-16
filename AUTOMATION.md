# Guia de Automação: MomAI Smart Home

A extensão MomAI Smart Home integra o assistente ao Home Assistant e ecossistemas residenciais, permitindo reagir a mudanças de sensores e controlar dispositivos inteligentes da casa.

## Triggers (Gatilhos de Evento)

1. **`momai-smarthome.state_changed`** (Estado do Dispositivo Alterado)
   - Disparado em tempo real quando qualquer dispositivo ou sensor monitorado muda de estado no Home Assistant.
   - **Campos do Payload (`trigger.payload`)**:
     - `entityId`: Identificador único da entidade (ex.: `"light.sala_de_estar"`, `"binary_sensor.porta_entrada"`, `"climate.ar_condicionado"`, `"switch.ventilador"`)
     - `deviceState`: Novo estado assumido (`"on"`, `"off"`, `"open"`, `"closed"`, `"locked"`, `"unlocked"`, `"playing"`, `"paused"`, `"idle"`)
     - `deviceName`: Nome amigável do dispositivo (ex.: `"Luz da Sala"`, `"Porta da Frente"`, `"Ar Condicionado"`)
     - `deviceRoom`: Cômodo atribuído (ex.: `"Sala"`, `"Quarto"`, `"Garagem"`)

2. **`momai-smarthome.open_overlay`** (Controle Flutuante Aberto)
   - Disparado quando o controle flutuante de um dispositivo é aberto.

3. **`momai-smarthome.close_overlay`** (Controle Flutuante Fechado)
   - Disparado quando o controle flutuante de um dispositivo é fechado.

4. **`momai-smarthome.connection_changed`** (Conexão com Home Assistant Alterada)
   - Disparado quando o estado da conexão com o Home Assistant muda.

## Actions (Ações Executáveis)

1. **`momai-smarthome.control_device`**
   - Liga, desliga ou alterna o estado de um dispositivo inteligente.
   - **Parâmetros**:
     - `device_name`: Nome ou parte do nome do dispositivo (ex.: `"Luz da Sala"`, `"Ar Condicionado"`, `"Ventilador"`)
     - `action`: `"on"` (ligar), `"off"` (desligar) ou `"toggle"` (alternar)
     - `brightness` *(opcional)*: Brilho de 0 a 100% para lâmpadas dimerizáveis
     - `color` *(opcional)*: Cor da luz (ex.: `"vermelho"`, `"azul"`, `"#FF5500"`)
     - `color_temp` *(opcional)*: Temperatura da cor em Kelvin (ex.: `2700` luz quente, `6500` luz fria)

2. **`momai-smarthome.set_light_color`**
   - Ajusta cor, brilho ou temperatura de cor de lâmpadas ou fitas LED. Informe ao menos um entre `color`, `brightness` e `color_temp`.
   - **Parâmetros**:
     - `device_name`: Nome da lâmpada ou grupo de luzes (ex.: `"Fita LED TV"`)
     - `color` *(opcional)*: Cor desejada (ex.: `"roxo"`, `"#8B5CF6"`)
     - `brightness` *(opcional)*: Nível de brilho de 0 a 100%
     - `color_temp` *(opcional)*: Temperatura da cor em Kelvin (ex.: `2700` a `6500`)

3. **`momai-smarthome.control_tv_remote`**
   - Controle de TV e reprodutores de mídia. Informe `command` ou `action`.
   - **Parâmetros**:
     - `device_name`: Nome da TV ou Media Player
     - `command` *(opcional)*: Botão do controle remoto (`power`, `volume_up`, `volume_down`, `mute`, `channel_up`, `channel_down`, `play`, `pause`, `home`, `back`, `up`, `down`, `left`, `right`, `select`)
     - `action` *(opcional)*: Ação de mídia (`play`, `pause`, `stop`, `next`, `previous`, `volume_up`, `volume_down`, `mute`, `unmute`, `source`, `volume`)
     - `value` *(opcional)*: Valor para a ação (ex.: volume de 0 a 100, ou nome da entrada/fonte como `"HDMI 1"`, `"Netflix"`)

4. **`momai-smarthome.control_climate`**
   - Ajusta a temperatura alvo e o modo de operação do ar condicionado ou termostato. Informe `temperature` ou `hvac_mode`.
   - **Parâmetros**:
     - `device_name`: Nome do ar condicionado ou termostato
     - `temperature` *(opcional)*: Temperatura desejada em graus Celsius
     - `hvac_mode` *(opcional)*: Modo de operação (`cool`, `heat`, `fan_only`, `auto`, `off`)

5. **`momai-smarthome.call_ha_service`**
   - Executa um serviço arbitrário do Home Assistant, para automações avançadas e serviços não mapeados nas ferramentas acima.
   - **Parâmetros**:
     - `domain`: Domínio do serviço (ex.: `"light"`, `"media_player"`, `"climate"`, `"remote"`, `"cover"`, `"vacuum"`, `"scene"`)
     - `service`: Nome do serviço (ex.: `"turn_on"`, `"send_command"`, `"select_source"`, `"set_temperature"`)
     - `data` *(opcional)*: Dados adicionais em JSON para o serviço (ex.: `{ "entity_id": "light.sala", "rgb_color": [255, 0, 0] }`)

6. **`momai-smarthome.open_device_control`**
   - Abre a interface de controle flutuante (overlay) de um dispositivo específico.
   - **Parâmetros**:
     - `device_name`: Nome do dispositivo cujo controle deve ser exibido (ex.: `"televisão"`, `"luz da sala"`, `"ar condicionado"`)

7. **`momai-smarthome.close_device_control`**
   - Fecha a interface de controle flutuante (overlay). Com `device_name`, fecha o controle daquele dispositivo; sem ele, fecha o controle mais recente; com `all: true`, fecha todos os controles abertos.
   - **Parâmetros**:
     - `device_name` *(opcional)*: Nome do dispositivo cujo controle deve ser fechado
     - `all` *(opcional)*: `true` para fechar todos os controles abertos

## Padrões de Integração e Cenários

Esta extensão opera de forma totalmente desacoplada, servindo tanto como **Origem de Eventos** (sensores de porta, temperatura, presença, status de lâmpadas) quanto como **Destino de Ações** (acionar interruptores, luzes e eletrodomésticos).

### Exemplos Conceituais:

1. **Reagir a eventos de Sensores (Smart Home como Gatilho):**
   - **Trigger**: `momai-smarthome.state_changed`
   - **Filtro**: `trigger.payload.entityId == "binary_sensor.porta_entrada"` e `trigger.payload.deviceState == "open"`
   - **Ação**: Pode ser qualquer canal de notificação ou mensageiro ativo no sistema (ex.: `system.notify` para alerta local, ou uma extensão de mensagens/e-mail configurada pelo usuário).
   - **Mensagem interpolada**: `"O dispositivo {{trigger.payload.deviceName}} no cômodo {{trigger.payload.deviceRoom}} mudou para {{trigger.payload.deviceState}}!"`

2. **Acionar Dispositivos em reação a eventos externos (Smart Home como Ação):**
   - **Trigger**: Qualquer gatilho de detecção, horário ou evento do sistema (ex.: detecção de presença, horário agendado ou chegada de notificação importante).
   - **Ação**: `momai-smarthome.control_device`
     - `device_name`: `"Luz da Sala"`
     - `action`: `"on"`

## Modelo Se-em-lista (Hub de Automações)

- **Vários gatilhos (OU)**: `trigger_ids: ["momai-smarthome.state_changed", "<outra_ext>.<evento>"]`, qualquer um dispara. `trigger_configs` leva params por gatilho.
- **Condições (E)** em `global_conditions`, cada uma com `kind`:
  - `"trigger_field"` (padrão): `trigger.payload.<campo>` (ex: `entityId`, `deviceState`, `deviceName`, `deviceRoom`);
  - `"time_window"`: `time.time` (HH:MM, `between`/`equals`), `time.weekday` (`in`, 0=dom a 6=sáb), `time.hour`, `time.date`, ex: ligar a luz por presença só à noite;
  - `"extension_state"`: `extension.<id>.enabled` true/false.
- **Frequência (`policy`)**: `cooldownSeconds` (ex: 20, anti-trepidação de sensor), `maxPerDay`, `weekdays`, `startTime`/`endTime` (HH:MM, suporta 22:00-06:00), `expiresAt`. Omita para executar sempre.
