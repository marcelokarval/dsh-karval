# skeleton-composition Specification

## Purpose

Definir a seleção explícita de capacidades e o ciclo de vida das composições Cordis, Worker DSH e Web Starter.

## Requirements

### Requirement: Composição explícita por perfil
O skeleton SHALL admitir os perfis `cordis`, `agent-worker` e `web-starter`. O resolvedor SHALL incluir o núcleo declarado do perfil e somente módulos explicitamente selecionados; dependências de módulos ausentes, IDs duplicados e ciclos MUST ser rejeitados antes da montagem. A seleção vem da direção acordada em `docs/architecture/skeleton.md`.

Rule: BR-SK-COMP
Decision: approved

#### Scenario: Resolução dos perfis sem domínio
Scenario ID: AC-SK-COMP-VALID
- **WHEN** os três perfis são resolvidos sem módulos de domínio
- **THEN** os inventários resolvidos são determinísticos: Cordis não contém SDK nem HTTP; Worker declara o SDK sem UI; Web declara o shell, sem contribuições de domínio ou administração DSH. Resolver um inventário não é prova de boot

#### Scenario: Dependência ausente
Scenario ID: AC-SK-COMP-MISSING
- **WHEN** um manifesto habilita módulo que exige uma dependência que não foi selecionada
- **THEN** a composição falha antes de registrar contribuições, identifica módulo e dependência ausente e não inclui automaticamente o módulo omitido

#### Scenario: Manifesto com ciclo ou ID duplicado
Scenario ID: AC-SK-COMP-INVALID
- **WHEN** o grafo selecionado contém dependência circular ou IDs duplicados
- **THEN** o resolvedor rejeita o manifesto e não chama nenhum registro de plugin

#### Scenario: Montagem do perfil Cordis
Scenario ID: AC-SK-COMP-CORDIS-BOOT
- **WHEN** o perfil Cordis inicia num contexto real e recebe um módulo de prova selecionado e válido
- **THEN** o serviço fica utilizável, não nasce listener HTTP ou subprocesso SDK, e o encerramento executa os disposers da composição

#### Scenario: Desmontagem de módulo
Scenario ID: AC-SK-COMP-DETACH
- **WHEN** uma composição é encerrada ou remontada sem um módulo anteriormente ativo
- **THEN** as contribuições dele são retiradas e os dados persistidos permanecem disponíveis para reativação autorizada
