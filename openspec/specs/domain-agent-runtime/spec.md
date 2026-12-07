# domain-agent-runtime Specification

## Purpose

Definir a execução do Worker DSH, seu inventário de ferramentas e a confirmação de operações do domínio por recibos persistidos.

## Requirements

### Requirement: Runtime do agente com superfície explícita
O worker SHALL usar o launcher e o SDK oficiais com um perfil explícito. SHALL afirmar prontidão somente após iniciar o SDK e verificar as tools previstas. No perfil de produto, shell, edição genérica, marketplace e instalação de plugins não são ferramentas do agente. A decisão segue as fronteiras do recorte acordado.

Rule: BR-SK-RUNTIME
Decision: approved

#### Scenario: Homologação do launcher e SDK
Scenario ID: AC-SK-RUNTIME-PIN
- **WHEN** a composição isolada de qualificação roda com o pin exato de DSH/SDK/Cordis e um modelo roteirizado local
- **THEN** `initialize` e uma chamada à tool de fixture completam via subprocesso oficial, sem Web, PostgreSQL ou credenciais reais; se a composição não inicializar, nenhum pin é homologado

#### Scenario: Worker inicia sem UI
Scenario ID: AC-SK-RUNTIME-WORKER-BOOT
- **WHEN** o perfil `agent-worker` é inicializado com seu manifesto e uma sessão de prova autorizada
- **THEN** o SDK inicia via stdio, prova o inventário de tools definido e o worker não serve a interface Web nem o painel administrativo do DSH

#### Scenario: Sessão autorizada retoma
Scenario ID: AC-SK-RUNTIME-READY
- **WHEN** o worker inicializa com o perfil fixado e recebe uma retomada autorizada de uma sessão persistida
- **THEN** retoma a sessão original, expõe apenas as tools previstas pelo produto e não reenvia automaticamente a última entrada. Se só há uma tentativa inicial registrada e o SDK confirma ausência de histórico, uma nova entrada explícita pode usar o mesmo ID. A perda de histórico já confirmado não permite iniciar uma sessão vazia com esse ID.

#### Scenario: Catálogo inesperado
Scenario ID: AC-SK-RUNTIME-EXTRA
- **WHEN** uma tool genérica de shell, edição ou instalação aparece no catálogo do perfil de produto
- **THEN** o supervisor não anuncia prontidão nem admite uma sessão de produto nesse processo

### Requirement: Efeito de domínio confirmado
A UI e as tools SHALL usar o mesmo contrato de domínio, com revisão esperada e recibo após persistência. O aceite de `session/prompt` é enfileiramento, e não efeito de negócio. O recorte acordado exige que a UI e a IA compartilhem a versão real do objeto.

Rule: BR-SK-RECEIPT
Decision: approved

#### Scenario: Mudança atual com recibo
Scenario ID: AC-SK-RECEIPT-COMMIT
- **WHEN** a ação é autorizada e a revisão esperada corresponde à versão atual
- **THEN** o domínio grava uma alteração e devolve a revisão resultante, que pode ser lida na UI e pelo agente

#### Scenario: Revisão antiga
Scenario ID: AC-SK-RECEIPT-STALE
- **WHEN** uma ação com revisão antiga chega após uma edição concorrente confirmada
- **THEN** o domínio devolve conflito, preserva a alteração mais recente e a interface permite um novo turno para reler a versão atual após a rejeição definitiva

#### Scenario: Repetição após interrupção
Scenario ID: AC-SK-RECEIPT-REPLAY
- **WHEN** a mesma ação já aplicada chega novamente com a mesma chave e conteúdo
- **THEN** o domínio devolve o recibo original sem gravar de novo; com a mesma chave e conteúdo diferente, devolve conflito. Se a resposta da edição manual se perde, a interface consulta o recibo original e qualquer repetição da mesma edição usa a chave e o conteúdo originais.

#### Scenario: Enfileiramento sem confirmação
Scenario ID: AC-SK-RECEIPT-QUEUED
- **WHEN** o SDK admite o prompt ou a execução é interrompida sem recibo de domínio confirmado
- **THEN** o consumidor não anuncia a mudança como aplicada e reconcilia qualquer efeito incerto antes de reenviar
