# MomAI Smart Home: Technical Debt Audit

Data da auditoria: 2026-12-16
Repositório: `momai-smarthome` (commit base `c0fff15`, versão 1.7.0, com alteração local não commitada em `manifest.json`)
Escopo: código-fonte (`src/`, `runtime.ts`), manifesto, build, testes, CI, documentação e artefatos versionados.

## 1. Sumário executivo

A auditoria foi feita por 4 subagentes em paralelo (runtime/segurança, integrações Home Assistant, frontend/widgets/i18n e higiene de repositório/manifesto/build/docs). Foram encontradas 67 dívidas técnicas, incluindo 4 P0 e 20 P1.

Estado observado antes das correções:

- `node test-runner.ts`: 92 passaram, 1 falhou (`Test 21: catálogo de ferramentas do manifesto é idêntico ao do runtime`).
- `node sdk-backend.test.ts` e `node ipc-storage.test.ts`: passam isoladamente, mas não são executados por `pnpm test`.
- `manifest.json` local (não commitado) adicionou `permission: "allow"` e 16 ferramentas internas `uiOnly` com nomes `camelCase`, faltando no runtime: o contrato do host falha em 14 nomes inválidos, 16 ferramentas só no manifesto e 9 divergências de permissão.
- Build (`build.mjs`) não foi executado na auditoria para não alterar `dist/`; os bundles versionados foram comparados com o código.

Distribuição por severidade:

| Severidade | Runtime (RT) | Home Assistant (HA) | Frontend (UI) | Repositório (HY) | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| P0 | 3 | 0 | 0 | 1 | 4 |
| P1 | 6 | 7 | 5 | 2 | 20 |
| P2 | 6 | 8 | 10 | 5 | 29 |
| P3 | 2 | 3 | 3 | 6 | 14 |
| Total | 17 | 18 | 18 | 14 | 67 |

Os riscos mais urgentes são a integridade da persistência de credenciais (RT-02, RT-03), o contrato quebrado do manifesto (HY-01), a chave de criptografia no mesmo cofre do ciphertext (RT-01, arquitetural) e a perda silenciosa de cache com mais de 500 entidades (HA-01).

## 2. Plano de threads

As threads abaixo foram criadas a partir deste documento, cada uma em worktree e branch próprios. Threads complexas usam como agente principal `DeepSeek V4.1 Flash 1214` (variante `high`); threads simples usam `Muse Ember 1.1` (variante `max`). Subagentes continuam com o padrão `Muse Ember 1.1` (variante `max`).

| Thread | Modelo principal | Escopo | Dívidas |
| --- | --- | --- | --- |
| A: `fix/credentials-storage-integrity` | DeepSeek V4.1 Flash 1214 high | Credenciais, storage, cache de entidades, bridge IPC | RT-02, RT-03, RT-04, RT-07, RT-09 (storage), RT-11, HA-01, HA-07 |
| B1: `fix/ha-provider-lifecycle` | DeepSeek V4.1 Flash 1214 high | Provider Home Assistant, conexão, reconexão, comandos, normalização | RT-08, RT-12, HA-02..HA-06, HA-08..HA-15, HA-17, HA-18 |
| B2: `fix/runtime-tool-contract` | DeepSeek V4.1 Flash 1214 high | Runtime, catálogo de ferramentas, manifesto, validação, dedup de eventos | RT-05, RT-06, RT-10, RT-14, RT-16, RT-17, HA-16, HA-17 (logs), HY-01, HY-02, HY-03 (runtime), HY-13 (manifesto), HY-14 |
| C: `fix/frontend-state-a11y` | DeepSeek V4.1 Flash 1214 high | Página, painel, componentes, widgets, i18n, acessibilidade, renomear comandos UI | UI-01..UI-18, HY-03 (remover modal morto), renomeação dos comandos `sendCommand`/`toolName` |
| D1: `docs/sync-docs` | Muse Ember 1.1 max | Documentação e exemplos | HY-09, HY-10, HY-12 (`.env.example`/docs) |
| D2: `chore/build-ci-hygiene` | Muse Ember 1.1 max | Build, CI/workflows, scripts de teste, `package.json`, `tsconfig`, artefatos mortos | HY-04, HY-05, HY-06, HY-07 (limpeza), HY-08, HY-11, HY-12 (empacotamento), HY-13 (workflow) |

Dívidas arquiteturais que ficam documentadas sem alteração de comportamento nesta rodada:

- RT-01: separar a chave de criptografia do mesmo cofre do ciphertext exige uma API de segredo do host/OS.
- RT-15: migração completa para TypeScript estrito exige `typescript` como dependência e configuração de UI/JSX.
- HA-06: suporte real a múltiplas conexões Home Assistant simultâneas exige indexar providers por `connectionId`; a thread B1 aplica a mitigação fail-closed e a invariante de conexão única.
- UI-15: refatoração ampla de `page.tsx`/`DeviceControlContent.tsx` em componentes e hooks compartilhados pode ser feita de forma incremental; a thread C corrige os bugs e pode extrair apenas o necessário.

## 3. Runtime, backend, persistência e segurança

### RT-01: Chave de criptografia guardada no mesmo cofre do ciphertext [P0, security, L] (documentada)
- Arquivos: `src/auth/tokenManager.ts:18,86-116`, `src/sdk-backend.ts:13-16`, `manifest.json:670-677`.
- Evidência: a chave AES-256-GCM é gerada e salva em `smarthome_encryption_key` no mesmo `bridge.storage` das conexões criptografadas (`smarthome_connections`).
- Impacto: quem obtém o dump do cofre tem chave e ciphertext juntos; a criptografia vira ofuscação.
- Correção: mover a chave para armazenamento de segredo do host/OS ou API dedicada; até existir isso, documentar como ofuscação e permitir rotação. Não é resolvível só na extensão nesta rodada.

### RT-02: Falha transitória ao ler a chave gera chave nova e órfã todas as credenciais [P0, bug/security, M] (thread A)
- Arquivos: `src/auth/tokenManager.ts:86-117`.
- Evidência: `_resolveKey` captura qualquer erro de `storage.get` com `catch {}`, cai no fluxo de geração e faz `storage.set` de uma chave aleatória nova, também engolindo erro de escrita.
- Impacto: um timeout de IPC no boot rotaciona a chave; conexões salvas ficam indescrituráveis para sempre; se o `set` falha, a chave só existe em memória.
- Correção: distinguir "chave ausente" de "erro de leitura"; falhar fechado e nunca sobrescrever em erro; confirmar persistência (write + read-back) antes de retornar a chave; propagar erro.

### RT-03: Erro de leitura das conexões retorna `{}` e a escrita seguinte apaga todas [P0, bug, S] (thread A)
- Arquivos: `src/auth/tokenManager.ts:167-179,181-193,352-358,364-367`.
- Evidência: `_readConnections` retorna `{}` em qualquer exceção; `saveConnection`, `removeConnection` e `deactivateAllConnections` gravam esse mapa vazio modificado.
- Impacto: um erro transitório de storage durante conectar ou desconectar apaga permanentemente as demais conexões salvas.
- Correção: lançar erro em `_readConnections`; abortar escritas se a leitura falhar; adicionar mutex assíncrono nas mutações.

### RT-04: Credencial Home Assistant em texto puro: import legado, credencial transitória, `.env` [P1, security, M] (thread A)
- Arquivos: `src/sdk-backend.ts:151-179` (linha 165), `src/auth/tokenManager.ts:195-219`, `src/auth/haAuth.ts:6-7`, `runtime.ts:4-6`, `src/index.ts:4-6`.
- Evidência: `importLegacyState` copia `last_credentials.json` sem criptografia para o storage e não apaga o arquivo legado; `setLastCredentials` salva texto puro; `.env` pode carregar `HA_TOKEN`/`ENCRYPTION_KEY`.
- Impacto: token de longa duração fica legível em arquivo legado, no cofre e possivelmente em `.env`, anulando a criptografia das conexões.
- Correção: criptografar `last_credentials` com o envelope das conexões; remover o arquivo legado após import bem-sucedido; retirar leitura de `.env` do código empacotado.

### RT-05: `getLastConnection` devolve token em texto puro e runtime não restringe ferramentas `uiOnly` [P1, security, M] (thread B2)
- Arquivos: `manifest.json:605-664`, `runtime.ts:603,969-972`, `src/index.ts:225-247`.
- Evidência: 16 comandos internos são `permission: allow` e `uiOnly: true`, mas `executeTool` aceita qualquer nome sem verificar origem; `getLastConnection` retorna `{url, token}`.
- Impacto: se o host rotear chamadas do modelo por nome, o modelo pode ler o token ou chamar conectar/desconectar com argumentos do atacante.
- Correção: no runtime, separar canal confiável de UI e negar comandos `uiOnly` fora dele; limitar/redigir retorno de token quando não for o formulário; manter `uiOnly` no manifesto.

### RT-06: `call_ha_service` executa serviço arbitrário sem allowlist no runtime [P1, security, M] (thread B2)
- Arquivos: `manifest.json:403-429` (405), `runtime.ts:738-743`, `src/integrations/deviceManager.ts:185-200`.
- Evidência: qualquer domínio/serviço bem formado passa, incluindo `lock.unlock`, `alarm_control_panel.alarm_disarm`, `shell_command.*`; `deviceManager.callService` engole o erro do primeiro provider e tenta o próximo.
- Impacto: injeção de prompt vira atuação física perigosa (fechadura, alarme, comandos de shell).
- Correção: allowlist/regras de permissão no runtime e no manifesto (ex.: negar ou pedir confirmação para domínios perigosos); validar `data`; propagar o primeiro erro em vez de reexecutar em outro provider.

### RT-07: Read-modify-write sem sincronização no mapa de conexões [P1, bug, M] (thread A)
- Arquivos: `src/auth/tokenManager.ts:181-193,308-315,352-358,364-367`, `runtime.ts:215-220`.
- Evidência: `saveConnection`, reescrita de migração, `deactivateAllConnections` e `removeConnection` fazem ler, mutar e gravar sem lock; ids vindos do storage podem ser `__proto__`/`constructor`.
- Impacto: conectar e desconectar em paralelo pode ressuscitar conexão removida, perder conexão recém-salva ou desfazer `auto_connect=0`.
- Correção: mutex interno no TokenManager; validar id contra padrão esperado e rejeitar chaves de protótipo.

### RT-08: Corrida de single-flight em `ensureConnected` [P1, bug, S] (thread B1)
- Arquivos: `src/index.ts:14-21,113-160`.
- Evidência: `_ensureConnectedPromise` não é declarado na classe; o single-flight só vale se já houver `connections`; o `.finally` zera o campo incondicionalmente, podendo limpar uma tentativa mais nova.
- Impacto: dois providers/WebSockets órfãos no boot frio ou após desconectar.
- Correção: declarar o campo; aplicar single-flight sempre; no `finally`, limpar apenas se a promise ainda for a atual.

### RT-09: `catch {}` sistêmico esconde falhas de storage/credenciais [P1, bug/maintainability, M] (thread A/B2)
- Arquivos: `src/auth/tokenManager.ts` (21 ocorrências; linhas 34,67,94,104,108,115,200,212,225,229,243,258,264,295,315,361,374,376,386,388,403), `src/index.ts:144,233,244,258,276,348`, `runtime.ts:71,80`.
- Evidência: falha de import legado marca `_legacyDone=true` antes de concluir; erro de insert em `cacheEntities` some; falha de decrypt só vai para console em alguns caminhos.
- Impacto: perda silenciosa de dados, cache velho apresentado como sucesso e baixa diagnosticabilidade.
- Correção: logar com contexto (padrão de throttle já existente) e propagar em escritas/operações de chave; manter `catch {}` só em casos realmente benignos; marcar `_legacyDone` após sucesso.

### RT-10: Worker zumbi, `ready` enviado em falha de init e IPC pendente descartado [P2, bug, M] (thread B2)
- Arquivos: `runtime.ts:27-34,94-114,417-447`, `ipc-storage.ts:12-47`.
- Evidência: `uncaughtException`/`unhandledRejection` continuam rodando e batendo heartbeat; `init` envia `ready` mesmo em erro; `shutdown`/`disconnect` saem sem rejeitar `pending` do IPC.
- Impacto: worker meio inicializado persiste sem recuperação; requisições de storage pendentes ficam 30s até timeout.
- Correção: após erro não tratado, encerrar ou reinicializar de forma controlada; não enviar `ready` em falha de init; `abortAll(err)` no shutdown; limpar intervalos.

### RT-11: Fallback silencioso para memória perde todo o estado persistido [P2, bug, S] (thread A)
- Arquivos: `src/sdk-backend.ts:99-146`, `runtime.ts:44-49`.
- Evidência: sem `momai`/`process.send`, `resolveBridge` devolve bridge de memória descartável; se `momai` tem storage sem collections, cria collections de memória novas a cada chamada.
- Impacto: ambiente mal configurado "salva" conexões que somem no restart, sem erro.
- Correção: falhar alto fora de testes (flag explícita de memória); memoizar collections sintéticas por `momai`.

### RT-12: HTTP sem TLS aceito para transportar token; URL padrão `http://` [P2, security, S] (thread B1)
- Arquivos: `src/index.ts:162-169,178`, `src/auth/haAuth.ts:6`, `.env.example:2`.
- Evidência: `connectToHomeAssistant` aceita `http:` e `https:` sem aviso nem restrição de host; fallback é `http://homeassistant.local:8123`.
- Impacto: token Bearer de longa duração pode trafegar em texto puro para URL remota.
- Correção: exigir `https:` exceto loopback/faixa privada (ou confirmação explícita); avisar na UI quando http for usado.

### RT-13: `src/database` fantasma e build com fallback que omite widgets [P2, build/maintainability, S] (thread D2)
- Arquivos: `tsconfig.json:20`, `build.mjs:9-50,101-116`, `package.json:21-26`.
- Evidência: `src/database/` não existe, comentário de `build.mjs` cita bundle com `better-sqlite3` e `package-extension.mjs` inexistentes; fallback `npx esbuild` não compila widgets; erros de descoberta são engolidos; fallback busca `../momai/node_modules/esbuild`.
- Impacto: ZIP pode sair sem widgets ou com bundles velhos sem falhar o build; documentação de empacotamento enganosa.
- Correção: remover includes/comentários fantasmas; falhar se widget do manifesto não gerar saída; remover caminho irmão de esbuild.

### RT-14: Testes satélites não rodam em `check`/CI e cobrem só caminho feliz [P2, tests, S] (thread A/B2/D2)
- Arquivos: `package.json:8-9`, `sdk-backend.test.ts:1-39`, `ipc-storage.test.ts:1-47`, `test-runner.ts:1-16,94-105,603-609`.
- Evidência: `pnpm test` só executa `node test-runner.ts`; os dois testes satélites ficam órfãos; cobertura só round-trip básico; Test 21 ignora `permission`/`uiOnly` e quebra com o manifesto local.
- Impacto: regressões de IPC/storage e contrato de ferramentas não têm sinal no CI.
- Correção: runner que descubra e execute todos os `*.test.ts`; incluir casos de timeout/erro/concorrência; comparar também `permission`/`uiOnly` no catálogo.

### RT-15: Tipagem desligada e sem typecheck/lint [P2, maintainability, M] (documentada)
- Arquivos: `tsconfig.json:7-11,15-25`, `runtime-shim.d.ts:5-28`, `package.json:6-10`.
- Evidência: `strict:false`, `noImplicitAny:false`, `skipLibCheck:true`, shims `any`, sem `typescript` nas dependências nem script `typecheck`; include omite UI, `sdk-backend.ts`, `ipc-storage.ts` e testes.
- Impacto: erros de import/tipo/argumento só aparecem em runtime; os maiores arquivos não têm checagem estática.
- Correção: adicionar `typescript` + `typecheck` no CI e alinhar includes/JSX/DOM; ligar `strict` incrementalmente. Fica como dívida documentada nesta rodada.

### RT-16: Validação de entrada fraca em ferramentas e automações salvas [P3, bug/security, M] (thread B2)
- Arquivos: `runtime.ts:51-53,627-736,897-914`.
- Evidência: `isValidAction` só exige `target` string; `set_actions` persiste `tool`/`args`/`when` sem validar; `control_climate` aceita temperatura de qualquer tipo/faixa; `control_tv_remote` aceita comando/ação livres; brilho/temperatura sem validação no runtime.
- Impacto: argumentos malformados do modelo falham no HA com erro opaco; payloads arbitrários são guardados como automação.
- Correção: validar no limite do runtime (faixas numéricas, enums espelhando o manifesto, `args` objeto, limite de tamanho/quantidade de ações).

### RT-17: Map de dedup chamado de LRU mas não atualiza recência [P3, bug/perf, S] (thread B2)
- Arquivos: `runtime.ts:116-134`.
- Evidência: `Map.set` em chave existente não move a entrada para o fim; eviction remove a primeira chave inserida.
- Impacto: entidade muito atualizada pode ser removida enquanto entradas velhas ficam.
- Correção: `delete` antes de `set` ou remover a alegação de LRU.

## 4. Integrações e protocolo Home Assistant

### HA-01: Cache de entidades duplica acima de 500 entidades [P1, data integrity, S] (thread A)
- Arquivos: `src/auth/tokenManager.ts:379-405`, `src/sdk-backend.ts:71`, `src/index.ts:281-292`, `runtime.ts:215-219`.
- Evidência: `cacheEntities` apaga no máximo 500 linhas (sem paginar), depois insere o conjunto inteiro; o ciclo de 5 min repete; `getCachedEntities` pagina e devolve duplicatas.
- Impacto: crescimento infinito de disco/coleção, dispositivos duplicados no fallback offline, cache parcial por delete+insert não atômico.
- Correção: paginar exclusão até esvaziar ou usar clear por filtro/upsert por `entity_id`; teste de regressão com >500 entidades em dois syncs.

### HA-02: WebSocket com reconexão a cada 5s em token inválido, sem backoff, keepalive ou timeout de auth [P1, lifecycle, M] (thread B1)
- Arquivos: `src/integrations/providers/homeAssistant.ts:259-331,401-463,465-507`.
- Evidência: delay fixo de 5000 ms sem jitter; `auth_invalid` não para reconnect nem fecha socket; close resultante agenda novo ciclo e loga a cada ~5s; sem ping/pong nem timeout de handshake; handler de `message` sem guarda de identidade do socket; `subscribe_events` não registrado em `_wsPending`; `wsConnected` fica true durante nova conexão.
- Impacto: log/HA martelados para sempre em credencial inválida; socket meio aberto congela updates; mensagem de socket antigo pode corromper sessão nova.
- Correção: backoff exponencial com jitter e teto; latch `authFailed` até trocar credencial; timeout de handshake (~10s); ping/pong com timeout; guarda de socket em todos os handlers; `wsConnected=false` ao iniciar; rastrear subscribe.

### HA-03: Sem ressincronização de estado após conectar WS e sem fallback REST quando WS cai [P1, state correctness, M] (thread B1)
- Arquivos: `src/integrations/providers/homeAssistant.ts:423-437,827-838`, `runtime.ts:212-220`.
- Evidência: `auth_ok` só carrega áreas; não reconcilia `cachedDevices`; única reconciliação é intervalo de 300s do runtime; provider não tem polling REST; SSE do host só repassa eventos WS.
- Impacto: após reconexão/blip, estados ficam velhos por até 5 min; automações externas parecem travadas.
- Correção: reconciliar `listDevices()` após subscribe com emissão de diff; polling 30-60s de `/api/states` com emissão só de mudanças enquanto WS estiver fora.

### HA-04: Corrida de fila de comandos pode deixar comando preso para sempre [P1, race condition, S] (thread B1)
- Arquivos: `src/integrations/providers/homeAssistant.ts:924-976,978-1015,1025-1092`.
- Evidência: `w.resolve()` roda o reaction do chamador antes do `.finally` que limpa `entry.inFlight`; um `await turnOn(); turnOn()` síncrono vê `inFlight` truthy, guarda `desired` e não inicia novo drain; o `.finally` limpa e o comando desejado nunca roda.
- Impacto: comandos pendurados (spinner até timeout), estado otimista sem chamada ao HA, toggles perdidos.
- Correção: limpar/reiniciar dentro do drain (no `finally`: `inFlight=null; if (desired) inFlight = drain(...)`); teste de regressão com sequência encadeada.

### HA-05: Desconectar não cancela comandos em voo; sucesso ressuscita provider e emite eventos fantasmas [P1, lifecycle, M] (thread B1)
- Arquivos: `src/integrations/providers/homeAssistant.ts:674-695,908-922,951-974,1373-1398`, `src/integrations/deviceManager.ts:76-83,104-111`.
- Evidência: `disconnect` só resolve waiters de `desired`; `_executePowerPost` em voo continua e no sucesso chama `_setConnected(true)` e emite `state_changed`; `unregisterProvider` não remove listeners registrados no provider.
- Impacto: desconectar ou trocar de servidor pode voltar a conectar, disparar automações fantasmas e executar serviços após desconexão.
- Correção: epoch/generation incrementado no disconnect; checar epoch antes de `_setConnected`/emitir; cancelar HTTP em voo; `removeAllListeners()` ao desregistrar.

### HA-06: Múltiplas conexões impossíveis por design; comando sem cache cai em provider arbitrário [P1, architecture, L/S] (thread B1 mitigação)
- Arquivos: `src/integrations/deviceManager.ts:11,52-85,225-233`, `src/index.ts:77-99,173-179,262-266`.
- Evidência: providers indexados por tipo; segunda conexão `homeassistant` desconecta a primeira; `init` registra todas mas só a última sobrevive; `getDevices(connectionId)` resolve por tipo e pode devolver o servidor errado; `_resolveProvider` cai no primeiro provider.
- Impacto: segunda casa/servidor cruza dispositivos e comandos, inclusive fechadura/alarme.
- Correção nesta rodada: validar invariante de conexão única (ignorar/logar excedentes) e falhar fechado quando o device não pertence ao provider; arquitetura completa por `connectionId` fica documentada.

### HA-07: Integridade de credenciais: fallback entre conexões, chave volátil silenciosa, escrita sem lock [P1, security/data loss, M] (thread A)
- Arquivos: `src/auth/tokenManager.ts:51-58,86-117,181-193,275-327,344-350`, `src/sdk-backend.ts:132-146`, `src/index.ts:56-61`.
- Evidência: falha ao descriptografar A substitui por `getLastCredentials()` (possivelmente de outro servidor) e regrava sob o id A; `_resolveKey` engole erro e gera chave efêmera; escritas sem serialização; `resolveBridge` cria wrapper/collections novos por chamada; `getLastConnection` ignora `auto_connect=0`.
- Impacto: conexão errada apresentada como correta; perda silenciosa de credenciais; desconexão explícita ressuscitada.
- Correção: falhar fechado por conexão (retornar null + log, nunca substituir por lastCredentials); propagar erro de persistência da chave; mutex nas mutações; memoizar bridge; filtrar `auto_connect !== 0` ou explicitar semântica.

### HA-08: Retry automático reenvia POST de serviço não idempotente [P2, service correctness, S] (thread B1)
- Arquivos: `src/integrations/providers/homeAssistant.ts:595-613,1054`.
- Evidência: `_requestWithRetry` reenvia uma vez em `ECONNRESET`/`EPIPE` qualquer método; `_post` cobre `toggle`, `remote/send_command`, mídia e vácuo.
- Impacto: toggle duplicado vira no-op/estado errado; tecla de controle e ações de mídia repetidas.
- Correção: GET pode repetir; POST só repetir operações idempotentes; passar flag `idempotent`.

### HA-09: Guarda otimista só cobre `on`; `callService` não faz rollback [P2, state correctness, M] (thread B1)
- Arquivos: `src/integrations/providers/homeAssistant.ts:49,712-789,1373-1398`.
- Evidência: guarda compara só `expectedOn`; brightness/cor/temperatura/posição/volume antigos sobrescrevem otimista; `_applyOptimisticDeviceState` só aplica brilho; janela fixa de 5s menor que integrações cloud; `callService` aplica otimista e não desfaz em erro.
- Impacto: sliders/cores "voltam" sozinhos; falha de serviço deixa estado falso por 5s; flicker em nuvem lenta.
- Correção: snapshot esperado por domínio dos campos relevantes; estender guarda até eco compatível com limite; rollback no catch de `callService`.

### HA-10: `sendRemoteCommand` busca `/api/states` inteiro, casa por substring e dispara fallback em cascata [P2, correctness/latency, M] (thread B1)
- Arquivos: `src/integrations/providers/homeAssistant.ts:1094-1243,1287-1299`.
- Evidência: cada comando remoto baixa todos os estados (erro engolido em 1107); relacionados por `id.includes(baseName)` (TV sala casa com TV sala 2); fallback dispara `turn_on` + 4 inputs por entidade mesmo após sucesso, sem deadline total; erro de mídia engolido em 1295.
- Impacto: comando em TV errada, rajada de entradas na TV e lentidão de dezenas de segundos por tecla.
- Correção: correlacionar entidades por id/device registry a partir do cache; parar no primeiro caminho confirmado; deadline total (~10s); propagar primeiro erro real.

### HA-11: Furos de correção em mídia e clima [P2, service correctness, S/M] (thread B1)
- Arquivos: `src/integrations/providers/homeAssistant.ts:859-906,1298,1301-1371`.
- Evidência: `controlMedia` usa domínio do dispositivo na URL de serviço; validação case-sensitive de `action` rejeita `PLAY`; `setClimate` aceita `hvacMode` fora de `hvac_modes`; `temperature: ''` com modo passa na checagem e vira 0°C; `_buildPowerRequest` espalha `params` extras arbitrários e `brightness_pct` direto sobrescreve clamp.
- Impacto: comandos válidos falham; modo inválido gera erro; setpoint 0°C pode ir para termostato real.
- Correção: normalizar ações em um só lugar; fixar domínio `media_player`; validar modo contra `hvac_modes` e temperatura finita/faixa/step; tratar `''` como ausente; allowlist/clamp de parâmetros de luz.

### HA-12: Normalização/descoberta: alarme invertido, heurística de `on`, catálogos inconsistentes [P2, state mapping, M] (thread B1)
- Arquivos: `src/integrations/providers/homeAssistant.ts:14-40,447-462,815-821,859-906,1400-1515`.
- Evidência: fallback `isOn` considera `disarmed` como ligado; não há mapeamento de `arm_*`/`disarm`; REST exige `friendly_name` e WS aceita qualquer entidade não excluída; metadados `services` omitem capacidades implementadas e viram `attributes.supported`; luz inventa brilho 100 e dimmable sem `supported_features`.
- Impacto: estado errado de alarme/cena/câmera, controles de alarme inúteis, entidades aparecem/somem entre poll e WS, UI desabilita recursos reais.
- Correção: tabela explícita de estado por domínio (default desconhecido/false); predicado único de descoberta; mapear alarme ou excluir do power genérico; derivar `supported` de features; não fabricar brilho.

### HA-13: `_confirmSource` desliga verificação de entrada para sempre e casa fontes por substring [P2, correctness, S] (thread B1)
- Arquivos: `src/integrations/providers/homeAssistant.ts:230-247,1168-1176,1194-1227`.
- Evidência: se o primeiro probe não tem atributo `source`, entidade entra em `_noSourceEntities` para sempre; match bidirecional `current.includes(wanted) || wanted.includes(current)` faz `TV` casar com `TV Box (HDMI)`; espera fixa de 700ms sem orçamento total.
- Impacto: spama cadeia de fallback em TVs que ocultaram `source` ou para no input errado.
- Correção: cache negativo com TTL e invalidação ao reconectar; igualdade normalizada como regra principal; polling com timeout limitado.

### HA-14: URL com subpath/reverse proxy é descartada; validação só em um caminho [P2, network/compat, M] (thread B1)
- Arquivos: `src/index.ts:162-169`, `src/integrations/providers/homeAssistant.ts:130,249-257,525-529`, `src/auth/haAuth.ts:6`.
- Evidência: provider reconstrói WS e REST a partir de `/api/...` absoluto, ignorando pathname configurado; construtor/`haAuth` aceitam URL sem validação; URL inválida faz `_getWsUrl` retornar null em silêncio e `new URL` lançar dentro do executor.
- Impacto: instalações HA em subpath falham como se estivessem offline/token errado.
- Correção: `normalizeBaseUrl()` único (http/https, sem credenciais/query/fragment, preservando pathname) usado por provider, `haAuth` e connector; juntar prefixo em REST e WS; falhar rápido com erro claro.

### HA-15: Máquina de falha transitória inalcançável; `ha_auth` em comando não desconecta [P2, error handling, M] (thread B1)
- Arquivos: `src/integrations/providers/homeAssistant.ts:360-399,557-560,951-974,1071-1080`.
- Evidência: `_handleTransientFailure` só é chamado recursivamente dentro do próprio probe; erros `ha_auth` em comandos retornam `{success:false}` sem `_setConnected(false)`; HTTP 403 tratado como token inválido.
- Impacto: status "conectado" com token expirado; blips sem degradação graciosa.
- Correção: centralizar tratamento de erro de request; 401 vira `_setConnected(false)` uma vez em qualquer caminho; 403 é erro de serviço/autorização, não de sessão.

### HA-16: Dedup de eventos do runtime descarta mudança final de brilho/cor/temperatura/fonte [P3, event correctness, S] (thread B2)
- Arquivos: `runtime.ts:116-134,150-178`.
- Evidência: dedup de 800ms usa só `on/off` + volume; brilho/cor/temperatura/posição/fonte dentro da janela são descartados sem flush de borda final; LRU não atualiza recência.
- Impacto: slider/fonte pode ficar preso no valor antigo até próximo evento/poll.
- Correção: incluir campos relevantes do domínio na chave de dedup; adicionar flush final por timer; `delete`+`set` para LRU real.

### HA-17: Falhas silenciosas e dados sensíveis no log do host [P3, error handling/security hygiene, M] (thread B1/B2)
- Arquivos: `src/integrations/providers/homeAssistant.ts:254-256,342,556,836-856,1107,1295`, `src/integrations/deviceManager.ts:192-199`, `src/auth/tokenManager.ts:94-115,388-404`, `runtime.ts:984-994`.
- Evidência: ~40 `catch {}` em arquivos centrais; `call_ha_service` loga `data` inteiro e resultado, incluindo código de fechadura/alarme; falha de fetch de estados engolida.
- Impacto: falhas viram "lista vazia"/"não encontrado"; códigos sensíveis vão para `main.log`.
- Correção: códigos de erro tipados no provider; logar uma vez com throttle; redigir chaves sensíveis (`code`, `token`, `password`, `credential`) no log de `callService`.

### HA-18: Credencial duplicada, defaults triplicados e contrato de provider sem tipos [P3, maintainability, M] (thread B1)
- Arquivos: `src/auth/haAuth.ts:1-24`, `src/config/constants.ts:25`, `src/index.ts:28,176,351`, `src/integrations/providers/homeAssistant.ts:129-131`, `src/integrations/provider.ts:1-37`, `src/integrations/deviceManager.ts:152-199`, `runtime.ts:650,683,704,731`.
- Evidência: `HomeAssistantAuth` só é escrito, nunca lido; URL/token padrão duplicados em 3 lugares (`HA_DEFAULT_URL` sem uso); tipo `'homeassistant'` derivado do nome de exibição em 4 chamadas; `BaseProvider` não declara `toggle`/`controlMedia`/`setClimate`/`callService`; `EntityState` não reflete campos emitidos.
- Impacto: renomear provider quebra roteamento; código morto parece ativo; drift de contrato só aparece em runtime.
- Correção: remover `haAuth` ou torná-lo fonte única; exportar `HA_DEFAULT_URL` único; campo `type` estável no provider; tipar a interface completa.

## 5. Frontend, página, componentes, widgets e i18n

### UI-01: Automações mostram "salvo" mesmo com falha do backend [P1, error handling, S] (thread C; resolvido junto com HY-03)
- Arquivos: `src/shared/hostApi.ts:34-72`, `src/page.tsx:647-672,703-709`.
- Evidência: `extFetch` nunca rejeita; `persist()` faz `.then(() => setSaveState('saved'))` sem checar `ok`; estado otimista sem rollback; load engole erro.
- Impacto: UI diz "salvo automaticamente" mesmo quando a automação não foi persistida.
- Correção: se o modal morto for removido (HY-03), o fluxo some; se mantido, checar `ok`/`success`, desfazer estado em erro e mostrar retry.

### UI-02: Efeito SSE da página ignora visibilidade (dependência faltando) [P1, React bug, S] (thread C)
- Arquivos: `src/page.tsx:1369-1409,1412-1504`.
- Evidência: efeito retorna cedo se `!isPageActive`, mas dependências são só `[hasSavedConnection]`; efeito irmão de polling usa `[hasSavedConnection, isPageActive]`.
- Impacto: EventSource nunca abre se montar inativo ou continua ativo escondido.
- Correção: incluir `isPageActive` nas dependências para limpar ao esconder e criar ao mostrar.

### UI-03: EventSource duplicado por componente, filtro por nome e sem erro [P1, architecture/race, M] (thread C)
- Arquivos: `src/page.tsx:1418-1436`, `src/components/DeviceControlContent.tsx:339-406`.
- Evidência: página e cada card abrem `new EventSource('/extensions/events')` sem token de sessão e sem `onerror`; filtro não verifica id da extensão; card casa dispositivo por nome.
- Impacto: N conexões SSE, reconexões silenciosas e update de aparelho homônimo aplicado no card errado.
- Correção: hook único `useExtensionEvents` com ref-count, filtro por extensionId + entityId, estado de conexão; adquirir token de sessão como `extFetch`.

### UI-04: Widget quick-toggles com corrida de refresh, SSE limpa `pending` e estado vazio vira "off" [P1, race/React bug, M] (thread C)
- Arquivos: `src/widgets/hooks/useQuickTogglesWidget.ts:30-82,84-150`, `src/widgets/quick-toggles.tsx:48-57`.
- Evidência: `refresh` sem guarda de cancelamento/sequência e deps `[key]` lendo `entityIds`; SSE seta `pending:false` durante toggle em voo e `state: newState || ...` força off em payload vazio; falha só faz rollback silencioso.
- Impacto: linhas velhas após mudar configuração, duplo toggle e estado errado sem feedback.
- Correção: request-sequence ref; ignorar eco que contraria `latestIntendedRef`; não limpar pending de runner ativo; preservar estado anterior; erro localizado.

### UI-05: Controles remotos/mídia/volume engolem falha e podem mentir estado otimista [P1, error UX/race, M] (thread C)
- Arquivos: `src/components/DeviceControlContent.tsx:685-877,958-961,975-978`.
- Evidência: play/pause e mute usam closure velha, não aguardam nem checam resultado; loops de estratégia com catches vazios; fallback retorna sucesso incondicional após primeiro candidato; `handleSelectSource` esconde seletor antes de aguardar e nunca checa `ok:false`; rollback de volume subtrai 1% do ref atual.
- Impacto: UI confirma ações que o HA não aplicou; cliques repetidos disparam rajadas de serviços.
- Correção: aguardar e checar `ok` em play/mute/seleção; rollback com valor anterior capturado; serializar volume em fila; mostrar erro inline.

### UI-06: Fluxos assíncronos da página competem entre si; sem cancelamento após await [P2, React bug/stale closure, M] (thread C)
- Arquivos: `src/page.tsx:1337-1339,1375-1408,1432-1434,1546-1600,175,1201`.
- Evidência: poll checa `cancelled` só na entrada e faz setState após dois awaits; `loadStatus` sem guarda; efeito de mount com deps `[]` captura estado inicial; poll, SSE reconnect, resync manual e loadStatus escrevem `setDevices` independentes; timer de blur de 150ms não é limpo.
- Impacto: lista antiga sobrescreve lista nova; setState após unmount/hide.
- Correção: request-id monotônico ou AbortController em loadStatus/poll/resync; checar cancelado após cada await; armazenar/limpar blur timer.

### UI-07: Card de dispositivo ignora props durante interação e nunca ressincroniza; defaults errados [P2, React bug, S] (thread C)
- Arquivos: `src/components/DeviceControlContent.tsx:228,247-253,278-285,293-330,534-543`.
- Evidência: efeito de sync pula `setCurrentDevice` enquanto `isUserInteractingRef`; timer de 4,5s limpa flag mas não reaplica prop; estado inicial ignora dispositivo (`isPlaying=true`, `isMuted=false`, `tempPct=85`, brilho 94).
- Impacto: card congela estado antigo; TV parada mostra ícone de pause.
- Correção: inicializar de `device.state`; guardar última prop e aplicar ao terminar interação.

### UI-08: Controles de clima/brilho da página usam alvo velho e rollback parcial [P2, race/optimistic, S] (thread C)
- Arquivos: `src/page.tsx:1776-1801,2181-2185`.
- Evidência: `adjustTemp` sem otimista/pending e calcula de closure; cliques rápidos mandam mesma temperatura; falha retorna em silêncio; `setBrightness` aplica `on:true` mas em erro restaura só brilho.
- Impacto: botões de clima parecem quebrados; luz desligada pode aparecer ligada após falha.
- Correção: calcular de ref com estado mais recente; pending/disabled e mensagem; rollback de `on` e `brightness`.

### UI-09: Tratamento offline inconsistente: página bloqueia, overlay/widgets continuam ativos [P2, offline consistency, M] (thread C)
- Arquivos: `src/page.tsx:1352-1363,2041-2045`, `src/styles.ts:787-808`, `src/panel.tsx:50-65`, `src/widgets/status.tsx:39-55`, `src/widgets/quick-toggles.tsx:48-57`.
- Evidência: página fecha popups, aplica `inert` e dim; painel flutuante não recebe estado de conexão; widgets sem indicador de stale e botões habilitados.
- Impacto: usuário opera superfície morta e cai nos erros silenciosos de UI-05.
- Correção: passar estado de conexão ao card/painel/widgets; desabilitar controles e mostrar selo "reconectando/desatualizado".

### UI-10: Acessibilidade: divs clicáveis sem teclado, modais sem diálogo/Escape, ícones sem rótulo [P2, a11y, M] (thread C)
- Arquivos: `src/page.tsx:222-256,754-766,1823-1878,2111-2126,2161-2175`, `src/components/DeviceControlContent.tsx:198-209,1044-1118,1121-1152`, `src/panel.tsx:35-44`, `src/components/ContextMenu.tsx:86-141`.
- Evidência: cards e sliders/color wheel são divs com onClick sem role/tabIndex/teclado; modais sem `role="dialog"`, `aria-modal`, Escape ou foco; botões ✕ sem `aria-label`; teclas de luz/power sem label/`aria-pressed`; menu sem navegação por setas.
- Impacto: usuários de teclado/leitor de tela não operam cards/sliders nem fecham modais.
- Correção: botões reais ou role+tabIndex+teclado para sliders/cards; labels e aria-pressed; diálogo+Escape+foco inicial.

### UI-11: i18n duplica inscrições e congela labels de customização de widget [P2, i18n/lifecycle, M] (thread C)
- Arquivos: `src/i18n/index.tsx:45-65,79-150`, `src/widgets/status.tsx:60-77`, `src/shared/hostApi.ts:63-70`.
- Evidência: provider e hook duplicam listeners/estado; hook sempre assina dois listeners mesmo com provider; `translateSh` prefere `window.__MOMAI_LOCALE__` mas `getInitialLocale`/provider ignoram; labels de customização são calculados no load do módulo; `hostApi` mostra `HTTP ${status}`/`err.message` crus.
- Impacto: custo em cada consumidor, divergência de locale e labels presos no idioma inicial.
- Correção: inscrição única no provider (hook só useContext); fonte única de locale; labels lazy/locale-aware; mensagens de erro localizadas.

### UI-12: Strings visíveis hardcoded; widgets/eventTypes do manifesto só em pt-BR [P2, i18n, S] (thread C/B2)
- Arquivos: `src/widgets/services/deviceApi.ts:29,44`, `src/widgets/hooks/useStatusWidget.ts:48`, `src/widgets/hooks/useQuickTogglesWidget.ts:47`, `src/widgets/status.tsx:24`, `src/widgets/quick-toggles.tsx:37`, `manifest.json:129-205,207-255`, `src/page.tsx:2031`, `src/components/SvgIcons.tsx:493-503`.
- Evidência: erros de widget em inglês (`Load failed.`, `Command failed`, `Device`); badge "Home Assistant" hardcoded; nome/descrição/setup/galleryPreview de widgets e labels de eventTypes só em português; ícones escolhidos por substring de nome em pt/en.
- Impacto: usuários de outros locales veem idiomas misturados e ícones errados.
- Correção: chaves i18n para erros de widget (C); localizar strings do manifesto via `manifest.locales` ou assumir pt-BR explicitamente (B2); escolher ícone por `deviceClass`/domínio (C).

### UI-13: Handle do color wheel ignora `selectedHex` e começa no canto [P2, functional bug, S] (thread C)
- Arquivos: `src/components/DeviceControlContent.tsx:171-210,1075`, `src/styles.ts:714-720`.
- Evidência: `ColorWheelPicker({ selectedHex })` nunca lê `selectedHex`; handle fixo em `{x:170,y:170}` e só move por pointer drag; presets e SSE mudam `selectedRgbHex` mas não o handle.
- Impacto: roda sempre indica cor errada.
- Correção: derivar posição do handle de `selectedHex` (hex->hsl->polar) e atualizar quando prop mudar.

### UI-14: Cores hardcoded burlam tokens de tema [P2, theming, M] (thread C)
- Arquivos: `src/page.tsx:754-1127,1132-1153`, `src/components/DeviceControlContent.tsx:1034-1203`, `src/panel.tsx:27-46`, `src/styles.ts:97-121,225-252,418-422,743-785`.
- Evidência: modal de automações tem ~370 linhas com paleta escura inline; cards e painel usam `#fff/#94a3b8/#38bdf8` etc.; primário/perigo em hex literal no CSS.
- Impacto: ilegível em tema claro e sem adaptação ao host.
- Correção: mover estilos inline para classes em `styles.ts` com tokens `--bg-card/--text-primary/--accent`; substituir hex primário/perigo por tokens.

### UI-15: Arquivos monolíticos e três cópias divergentes de toggle/SSE [P2, maintainability, L] (thread C parcial)
- Arquivos: `src/page.tsx:1-2300`, `src/components/DeviceControlContent.tsx:212-1220`.
- Evidência: toggle otimista/fila repetido em page, card e widget; SSE em 4 locais; formulário de conexão duplicado; editor genérico de automação de outras extensões dentro da página Smart Home.
- Impacto: correções precisam ser replicadas e se perdem.
- Correção: extrair `useDeviceToggle`, `useExtensionEvents`, `ConnectionForm`; separar modal/widgets. Pode ser incremental; priorizar os bugs listados.

### UI-16: Ciclo de vida dos widgets: tamanho ignorado, corte silencioso, sem fallback de polling [P3, widgets, M] (thread C)
- Arquivos: `src/widgets/types.ts:4-10`, `src/widgets/status.tsx:14-29,42`, `src/widgets/quick-toggles.tsx:24-37`, `src/widgets/hooks/useStatusWidget.ts:36-77`, `src/widgets/hooks/useQuickTogglesWidget.ts:36-60`, `manifest.json:136,167`.
- Evidência: ambos ignoram `size`/`appearance`/`onUpdateConfig`; status widget default 5 em slot `compact_2x1` corta sem "+N"; quick-toggles busca todos os devices antes de checar config vazia; ambos dependem só de evento e engolem erro de setup.
- Impacto: widget cortado, fetch desnecessário quando não configurado, estado congelado sem eventos.
- Correção: limitar linhas por tamanho ou mostrar overflow; pular fetch sem `entityIds`; poll/lazy refetch de fallback.

### UI-17: `console.log` de debug em produção e warns só em português [P3, hygiene/privacy, S] (thread C)
- Arquivos: `src/components/DeviceControlContent.tsx:720-758,857-868,444,453,841`, `src/page.tsx:216,1399,1492-1750`.
- Evidência: 13 `console.log` imprimem entity ids, cada clique de volume e resultados JSON; warns restantes em pt-BR.
- Impacto: ruído e vazamento de ids no console; triagem de log inconsistente.
- Correção: remover logs por interação (ou logger com flag debug); normalizar warns para códigos em inglês.

### UI-18: Código morto: imports, exports, props e flags [P3, dead code, S] (thread C)
- Arquivos: `src/page.tsx:15-71`, `src/components/DeviceControlContent.tsx:6,100-138,167-169`, `src/widgets/services/deviceApi.ts:55-57`, `src/components/ContextMenu.tsx:9`.
- Evidência: 28 imports de ícones sem uso em page; `DOMAIN_KEYS`, `DOMAIN_ICONS`, `getDynamicIcon`, bloco de reexport de Svg, `toggleWidgetDevice` sem consumidores; `ContextMenuOption.danger` nunca renderizado; chaves duplicadas de lock em locale.
- Impacto: ruído, bundle maior (tree-shake parcial) e manutenção duplicada.
- Correção: remover imports/exports mortos, usar ou remover `danger`, unificar chaves de lock.

## 6. Manifesto, build, testes, CI, documentação e repositório

### HY-01: Alteração local do manifesto quebra contrato, checker e `pnpm test` [P0, manifest/compliance, M] (thread B2/C)
- Arquivos: `manifest.json:259,299,329,372,405,432,451,469,487,505-664`, `runtime.ts:222-415,897-995`, `test-runner.ts:603-609`.
- Evidência: alteração local adicionou `permission: "allow"` aos 25 tools, incluindo 16 `uiOnly` novos com nomes `camelCase` (`connectToHomeAssistant`, `getDevices`, ...) fora do padrão `^[a-z][a-z0-9_]{1,63}$`; checker do host acusa 14 nomes inválidos, 16 tools ausentes no runtime (`get_actions`/`set_actions` também) e 9 divergências de permissão; Test 21 falha; `properties` dos `uiOnly` está vazio apesar de o runtime ler `url`, `token`, `deviceId`, `domain`, `service`, `data`, `actions`, `connectionId`, etc.
- Impacto: `pnpm check:extensions` e release falham; UI não consegue chamar comandos `uiOnly` sem declaração válida; fallback do manifesto fica sem schemas.
- Correção: renomear os 14 comandos internos para snake_case no runtime, página, painel e componentes (`connect_to_home_assistant`, `get_devices`, `sync_devices`, `get_device_state`, `turn_on_device`, `turn_off_device`, `toggle_device`, `set_climate`, `list_connections`, `get_status`, `get_last_connection`, `disconnect_all`, `remove_connection`, `call_service`); declarar todos os 16 comandos internos (incluindo `get_actions`/`set_actions`) em `runtime.ts` `tools[]` com `permission: "allow"`, `uiOnly: true` e schemas reais; espelhar no manifesto com `permission`/`uiOnly`; normalizar Test 21 para comparar nome, descrição, parâmetros, permissão e uiOnly; atualizar `dist` na integração final.

### HY-02: `permission: "allow"` em tudo remove aprovação de comandos físicos [P1, security posture, decisão S] (thread B2)
- Arquivos: `manifest.json:259,329,372,405`.
- Evidência: `control_device`, `control_tv_remote`, `control_climate` e `call_ha_service` estão `allow`; `call_ha_service` executa serviço arbitrário.
- Impacto: comandos do modelo mudam dispositivos e executam serviços sem confirmação; injeção de prompt tem efeito físico.
- Correção: manter `allow` para leitura (`list_devices`, `query_device`, `list_connections`, `get_status`, etc.) e avaliar `ask`/regras de permissão (`permission.rules`) para `call_ha_service` (por exemplo negar/confirmar domínios perigosos como `lock`, `alarm_control_panel`, `shell_command`). A convenção das demais extensões é `allow` para todas as tools; a decisão de UX deve ser explícita e espelhada em manifesto e runtime.

### HY-03: Modal de automações morto; `get_actions`/`set_actions` inalcançáveis pela UI [P1, dead code/docs drift, M] (thread C/B2)
- Arquivos: `src/page.tsx:634-1154,1297`, `runtime.ts:897-914`, `test-runner.ts:477-490`.
- Evidência: `AutomationsModal` (~520 linhas) e `showAutomations` não são renderizados em lugar nenhum; `dist/page.js` não contém o modal; runtime e testes ainda suportam get/set_actions.
- Impacto: código morto grande em source, editor de automações in-page inexistente para o usuário, estado enganoso.
- Correção: remover `AutomationsModal` e estado não usado (C); manter handlers runtime `get_actions`/`set_actions` declarados como `uiOnly` se o hub do host precisar, ou removê-los também se não houver consumidor.

### HY-04: Workflow de release sem `.sha256`, dispatch manual gera nome inválido e checksums órfãos [P2, CI/release, S] (thread D2)
- Arquivos: `.github/workflows/release.yml:44-54`, `release/MomAISmartHome-v1.0.18.zip.sha256`, `release/MomAISmartHome-v1.0.19.zip.sha256`, `.gitignore:7`.
- Evidência: publica só o ZIP, sem SHA-256 (o host recusa release sem checksum); `GITHUB_REF_NAME` em workflow_dispatch vira `MomAISmartHome-main.zip`; checksums v1.0.18/1.0.19 estão versionados sem ZIPs correspondentes (versão atual 1.7.0).
- Impacto: instalação pelo fluxo de release/registry sem checksum falha; artefatos órfãos confundem auditoria.
- Correção: gerar e anexar `sha256sum "$ZIP" > "$ZIP.sha256"`; restringir a tags ou derivar versão do manifesto e validar contra a tag; remover checksums órfãos.

### HY-05: Sem CI de push/PR e testes satélites fora do `pnpm test` [P2, CI/tests, S] (thread D2)
- Arquivos: `.github/workflows/release.yml:3-7,30-31`, `package.json:8`, `sdk-backend.test.ts`, `ipc-storage.test.ts`.
- Evidência: único workflow dispara em tags `v*`/manual; CI roda só `pnpm test` que executa apenas `test-runner.ts`; testes satélites não rodam em script/CI.
- Impacto: regressões como HY-01 só aparecem na hora do release.
- Correção: workflow de CI em push/PR rodando contrato/extensões, todos os testes e build; script de teste que descubra `*.test.ts`; validar versão do manifesto vs `package.json` vs tag no release.

### HY-06: Harness de teste monolítico, singleton mutável e asserção por leitura de fonte [P2, tests, M] (thread B2/D2)
- Arquivos: `test-runner.ts:16-29,193-199,259-263,450-451,603-609,898-904`.
- Evidência: um único `runTests()` com `assert(name, condition)` e `process.exit`; testes mutam singleton `MomAIHomeConnector`; um teste lê `src/auth/tokenManager.ts` como texto; satélites não usam `node:test`.
- Impacto: ordem importa, flaky, sem isolamento/filtro; contrato fora dos campos comparados escapa.
- Correção: migrar incrementalmente para `node:test` com instâncias frescas; substituir leitura de fonte por teste comportamental; comparar todos os campos de contrato.

### HY-07: Sem typecheck/lint e `tsconfig.json` com include fantasma e UI fora [P2, build/tooling, M] (thread D2 limpeza, resto documentado)
- Arquivos: `package.json:6-10,21-23`, `tsconfig.json:7-8,15-25`.
- Evidência: só `esbuild` em devDependencies; sem `typescript`/ESLint/scripts `typecheck`/`lint`; include `src/database/*.ts` inexistente; UI/`sdk-backend`/`ipc-storage`/testes fora; sem jsx/DOM; `strict:false`.
- Impacto: 2.300 linhas de `page.tsx` sem checagem estática; config não reflete layout atual.
- Correção: remover includes fantasmas e alinhar include/JSX/DOM; adicionar `typescript` + `typecheck` quando viável no CI; habilitar strict incrementalmente (parte fica documentada).

### HY-08: `build.mjs` documenta empacotamento inexistente e fallback omite widgets [P3, build, S] (thread D2)
- Arquivos: `build.mjs:28-30,35-38,44-48,78-90,102-115`.
- Evidência: comentário cita `src/database`, `better-sqlite3`, `package-extension.mjs (--prod)` que não existem; fallback `npx esbuild` só compila page/panel/runtime; `readManifestWidgets` engole erro e retorna `[]`; require de esbuild cai em `../momai/node_modules/esbuild`.
- Impacto: build sem esbuild local publica widgets velhos/faltando sem falhar; comentário engana manutenção.
- Correção: atualizar comentário para o bundle real (host storage via SDK + ipc-storage, dotenv externo); fallback compila widgets ou falha; logar erros e remover caminho irmão.

### HY-09: `SKILL.md` afirma SQLite e omite ferramentas implementadas [P2, docs drift, S] (thread D1)
- Arquivos: `SKILL.md:3,8,10-19`, `src/sdk-backend.ts:1-8,148-150`.
- Evidência: texto diz credenciais no SQLite; arquitetura atual usa host-owned store sem banco; gramática não cobre `set_light_color`, `close_device_control`, `call_ha_service`.
- Impacto: descoberta/instrução do modelo desatualizada e frases comuns sem roteamento.
- Correção: descrever storage criptografado do host (connections, last credentials, encryption key); adicionar exemplos das ferramentas faltantes.

### HY-10: `AUTOMATION.md` incompleto e fora do ZIP de release [P3, docs drift, S] (thread D1/D2)
- Arquivos: `AUTOMATION.md:7-30`, `manifest.json:207-255`, `.github/workflows/release.yml:47-48`.
- Evidência: documenta só `state_changed` e 2 ações, omite outros 3 eventTypes, outras ferramentas de ação e `color_temp`; ZIP não inclui `AUTOMATION.md`.
- Impacto: guia parcial em relação ao manifesto real.
- Correção: completar eventos/ações e parâmetros; incluir `AUTOMATION.md` no ZIP (D2) ou fazer o manifesto ser a fonte única.

### HY-11: Metadados de `package.json` contradizem manifesto/licença e descrição está mojibake [P3, repo hygiene, S] (thread D2)
- Arquivos: `package.json:4-5,19`, `manifest.json:687`, `LICENSE:3`.
- Evidência: descrição `ExtensÃ£o de automaÃ§Ã£o...` (UTF-8 duplamente codificado); author "MomAI Team" vs "WesleyQDev" no manifesto/LICENÇA; `main: src/index.ts` mas pacote publica `dist/runtime.js` sem `src/` no ZIP.
- Impacto: catálogo mostra texto quebrado, autor divergente e entry point inútil no publicado.
- Correção: corrigir encoding, alinhar author e apontar `main` para `dist/runtime.js` ou remover.

### HY-12: `dotenv` carregado duas vezes (um caminho morto no bundle) e `.env.example` sugere fluxo que a UI não usa [P3, config, S] (thread B2/D1)
- Arquivos: `runtime.ts:4-6`, `src/index.ts:5`, `.env.example:2-7`, `src/auth/haAuth.ts:6-7`, `src/integrations/providers/homeAssistant.ts:130-131`.
- Evidência: `runtime.ts` carrega `dist/.env` (inexistente no ZIP) e `src/index.ts` carrega raiz; `.env.example` apresenta `HA_URL`/`HA_TOKEN` como configuração principal, mas o fluxo é formulário na UI; precedência não documentada.
- Impacto: configuração confusa/duplicada e arquivo de exemplo enganoso.
- Correção: carregar `.env` uma única vez na raiz (ou remover dotenv) e reescrever `.env.example` como fallback opcional de desenvolvedor.

### HY-13: `dist/` versionado duplica build do CI e manifesto omite chave de storage e i18n de widgets [P3, build/manifest, S] (thread D2/B2)
- Arquivos: `dist/*`, `.github/workflows/release.yml:34`, `manifest.json:132-133,163-164,670-686`, `src/sdk-backend.ts:15`.
- Evidência: CI reconstrói tudo mas banners ficam em git (~977 KB); `manifest.storage.locations` não declara `smarthome_legacy_imported`; widgets têm nome/descrição pt-BR hardcoded apesar do contrato de `manifest.locales`.
- Impacto: risco de drift entre fonte e bundle; storage subdeclarado; experiência multilíngue parcial.
- Correção: manter `dist` apenas se o fluxo dev symlink exigir e adicionar checagem de build limpo no CI (D2); declarar `smarthome_legacy_imported` no manifesto e localizar widgets via `locales` (B2).

### HY-14: `required` do schema não expressa restrições "pelo menos um" de três ferramentas [P3, manifest/tool contract, S] (thread B2)
- Arquivos: `manifest.json:304-306,334-336,377-379`, `runtime.ts:672-674,706-712,720-722`.
- Evidência: `set_light_color` exige só `device_name` mas runtime rejeita sem cor/brilho/temp; `control_climate` idem sem temperatura/modo; `control_tv_remote` idem sem comando/ação.
- Impacto: modelo emite chamada válida no schema que falha garantido em runtime.
- Correção: alinhar descrições/validação entre manifesto e runtime (JSON Schema não expressa bem o grupo "anyOf" sem mudar formato); manter validação runtime e documentar nas descrições.

## 7. Referências verificadas sem achados

- Versões de `package.json` e `manifest.json` são 1.7.0 e batem com a tag `v1.7.0`.
- Todos os 6 `readme` do manifesto apontam para arquivos existentes.
- Os 6 arquivos de locale cobrem as mesmas 232 chaves sem divergência entre si.
- Entradas `ui.page`, `ui.panel` e widgets existem em `dist/`.
- Todos os 4 `eventTypes` declarados são disparados em `runtime.ts`.
- As chaves de storage declaradas batem com o código, exceto `smarthome_legacy_imported` (HY-13).
- `pnpm-lock.yaml` (lockfileVersion 9.0) bate com `package.json` e o CI instala com `--frozen-lockfile` em pnpm 9 / Node 22.
- Nenhum sink de XSS (`dangerouslySetInnerHTML`/`innerHTML`) no frontend auditado.
