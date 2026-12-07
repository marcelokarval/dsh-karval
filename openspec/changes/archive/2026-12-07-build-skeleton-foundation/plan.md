# Plano de implementação — fundação do skeleton

Bridge task contract: 1
Bridge rule contract: 1

**Goal:** entregar os três níveis do skeleton e provar reuso do Web Starter com fixtures neutras, antes de construir produtos.

**Architecture:** composição Cordis explícita, shell próprio, DSH supervisionado pelo SDK e PostgreSQL sob autoridade do produto. O [desenho](design.md), o [catálogo](../../../../docs/architecture/packages.md) e as [specs](specs/) governam o plano. TypeScript/pnpm, React/Vite, Fastify e Better Auth são escolhas propostas.

**Skill mapping and observed invocation:** `superpowers:brainstorming` → `brainstorming`; `superpowers:writing-plans` → `writing-plans`; ambas invocadas na sessão OpenCode. `openspec-propose` orientou o fluxo no schema `superpowers-bridge` v2. A aplicação e a verificação local da `1.9` usaram `openspec-apply-change`, `test-driven-development` e `verification-before-completion`; `requesting-code-review` e `receiving-code-review` orientaram a revisão independente e a incorporação do veredito.

## Condições comuns

Dados e credenciais sintéticos; sem OpenCharts ou Pepperstone live, OCR externo, publicação, deploy ou dshcloud. Uma única árvore de tarefas. As linhas RED/GREEN identificam provas planejadas ou observadas conforme o estado de cada tarefa. Antes de aplicar, confirmar workspace, base Git, manifesto explícito de candidato, escolhas técnicas propostas e mandato; antes de verificar, registrar testes e revisão independente vinculados ao candidato. Nenhum commit ou push é automático.

**Checkpoint:** branch local `docs/plan-skeleton-foundation`, base `18dcfd13e5289de040c34c57aed4eb1956731777`. A `1.9` teve prova local e revisão independente antes da continuação. Node `24.23.0` foi retido via NVM para o projeto. O alias móvel `default -> 24` passou a resolver a versão nova; por decisão do proprietário, foi fixado em `v24.20.0`, conferido em shell novo e o cache do instalador foi removido. O mandato seguinte autorizou implementar as dez tarefas restantes sem novas consultas. A implementação foi sequencial no checkout autorizado, com aceite local registrado em [evidence.json](evidence.json). A revisão independente do candidato integrado permanece pendente. As provas usam apenas fixtures neutras; genealogia e trading são produtos posteriores.

## Marcos de entrega

| Marco | Fechamento do marco | Evidência |
| --- | --- | --- |
| Fundação de composição | `1.9`, `1.1`, `2.1` | Launcher e SDK em subprocesso com pin validado; inventários dos três perfis resolvidos; composição Cordis montada e desmontada; workspace instalável pelo lockfile. O boot Worker de produto e Web é posterior. |
| Primeira entrega: Web Starter demonstrável | `1.2`, `1.3`, `1.4` | Login em espaço sintético, shell vazio e ação da fixture executada pelo DSH, com recibo persistido e lido no navegador. O mesmo starter sem fixture não expõe essa ação. |
| Aceite do skeleton reutilizável | `1.8` e suas dependências | Mesmo shell e adaptador em duas composições com fixtures neutras; presença e ausência de menus, rotas e tools; isolamento, modo manual e guia executável. |

## Paralelismo e integração

`1.9`, `1.1` e `2.1` são sequenciais; `2.1` congela manifests e lockfile. O responsável pelo workspace é o único escritor do lockfile. Consumidores instalam com `pnpm install --frozen-lockfile`; não adicionam dependências em paralelo. Qualquer dependência não prevista retorna ao responsável para integrar propositalmente, atualizar as declarações afetadas e revalidar. A instalação e o uso de recursos de teste dependem do ambiente autorizado.

Depois de `1.2`, `1.3`, `2.2`, `2.3`, `2.4` e `1.5` podem ser frentes independentes. Cada tarefa usa banco de teste próprio descartável, portas de loopback alocadas pelo SO, storage e `DSH_HOME` próprios, conforme o caso. Confirme esses recursos antes de executar em paralelo. Se o ambiente só fornecer recurso compartilhado, mantenha as tarefas em série e declare o conflito, sem inventar isolamento. A integração final e a revisão ficam vinculadas a um único candidato; essa topologia não altera as regras do método de execução delegado ou inline.

**Mandato de continuação:** o proprietário solicitou executar as 10 tarefas restantes sem novas consultas. A política D4 é adotada sem ampliar formatos ou limite propostos. A execução local é ordenada pelos insumos; o aceite independente do novo código permanece distinto das verificações locais. O mandato de modelo para a revisão da 1.9 era específico daquela tarefa.

**Revisão integrada:** a sessão `ses_dae7eacedffeZ6wUUrnQoHDfUQ` retornou ADJUST no candidato `90e68f3f998093c5059f7fff648c3dba7fd65ef23b09d953f8511646f5635704`. R1 (turno preso após conflito de revisão), R2 (perda de chave após resposta de edição perdida) e R3 (marcador de início sem histórico DSH) foram corrigidos no mesmo escopo de 1.3 e 1.4. O novo candidato exige provas dos três caminhos e revisão independente sucessora.

## Task 1.9: Homologar DSH, SDK e Cordis

- Depends on: none
- Needs: none
Rule scenario: BR-SK-RUNTIME => AC-SK-RUNTIME-PIN
Rule readiness: ready
- Outcome: Pin DSH/SDK/Cordis e requisito Node comprovados com `initialize` e uma chamada de tool roteirizada em subprocesso oficial, antes de incorporar identidade ou Web.
- Owner/resolver: Responsável pelo runtime e pelas primeiras dependências do workspace.
- Inputs: Referência 841f76d da linha 0.2.3-alpha.3, launcher oficial, defaults do perfil verificados e ambiente local de prova autorizado para dependências; sem chave, PostgreSQL ou UI.
- Produces: qualified-runtime-pin
- Write paths: package.json, pnpm-lock.yaml, tooling/dsh-qualification/cordis.patch.yml, tooling/dsh-qualification/runtime.spec.ts, tooling/dsh-qualification/fixture-tool.ts, tooling/dsh-qualification/compatibility.json
- Exclusions: apps, packages, openspec/specs
- Shared resources: workspace-lockfile, dsh-home-1.9
- Acceptance: Registrar versões efetivamente resolvidas, requisito Node, perfil e inventário; SDK invoca a tool sintética e recebe o marcador esperado; inventário ou versão divergente impede homologação. Usar o launcher oficial sem fork e armazenamento de teste isolado, sem tocar perfil pessoal.
- Stop: Antes de instalar as dependências ou executar o launcher, verificar o Node ativo em relação ao engines publicado, DSH 0.2.3-alpha.3, faixa ^24.22.3 ou >=26.13.1. Parar também se os pacotes não resolverem, a fixture não provar a chamada real ou a instalação padrão não atender ao ensaio.
- Resume: Selecionar explicitamente Node `24.23.0` para reproduzir a qualificação; o launcher pessoal continua em DSH `0.2.2-rc.4`. Se o launcher, SDK, Cordis, perfil ou lockfile qualificado mudar, repetir as provas afetadas e revisar o novo candidato antes de adotar a combinação.
- RED command and observed failure: `vitest run --no-cache --maxWorkers=1 tooling/dsh-qualification/runtime.spec.ts` sob Bubblewrap sem rede; dois testes falharam com `ENOENT` do overlay obrigatório, antes da integração. Controle adicional, com apenas o manifesto Cordis visível no sandbox sobreposto para `0.0.0`: o teste do pin falhou na asserção esperada, antes de abrir uma sessão.
- GREEN command and observed result: Mesmo runner e sandbox, com os manifests reais. Dois testes passaram: o SDK completou `initialize`, emitiu uma chamada e recebeu `dsh-karval/qualified:nonce-19`; com uma tool adicional na lista enviada ao modelo local, o ensaio recusou qualificação com zero chamadas. `corepack pnpm install --frozen-lockfile --ignore-scripts --offline` preservou o SHA-256 do lockfile.
- Review candidate identity and reviewer: O candidato histórico `2d9ef2f135b21ecde35521a72df8c9e838d5cc2ef7e4039379cdb251d15b8721` recebeu PASS da sessão independente `ses_daf069ba5ffer4487OllIvf7V3`, com 2/2 no sandbox. O pin direto foi mantido; o lockfile de integração evoluiu e precisou de novas provas locais e de revisão própria.
- Remaining gaps: Boot do worker de produto, autoridade e retomada ficam na `1.3`; o inventário comprovado nesta tarefa é o entregue ao modelo de teste. A verificação integral do bridge requer as demais tarefas.

## Task 1.1: Compor os níveis

- Depends on: 1.9
- Needs: 1.9 => qualified-runtime-pin
Rule scenario: BR-SK-COMP => AC-SK-COMP-VALID
Rule scenario: BR-SK-COMP => AC-SK-COMP-MISSING
Rule scenario: BR-SK-COMP => AC-SK-COMP-DETACH
Rule scenario: BR-SK-COMP => AC-SK-COMP-INVALID
Rule scenario: BR-SK-COMP => AC-SK-COMP-CORDIS-BOOT
Rule readiness: ready
- Outcome: Workspace pnpm e registro de contribuições Cordis com três perfis, ordem determinística e descarregamento com disposer.
- Owner/resolver: Implementador da fundação.
- Inputs: Catálogo de pacotes e spec skeleton-composition.
- Produces: profile-composer
- Write paths: package.json, pnpm-workspace.yaml, pnpm-lock.yaml, tsconfig.base.json, packages/contracts/package.json, packages/contracts/src/index.ts, packages/composition/package.json, packages/composition/src/index.ts, packages/composition/tests/profile.spec.ts
- Exclusions: apps, openspec/specs
- Shared resources: workspace-lockfile
- Acceptance: `resolveComposition(profile, selectedModules)` devolve inventários determinísticos e recusa dependência omitida, duplicata ou ciclo antes de efeitos. `mountComposition(ctx, resolved)` monta serviço em Cordis real, sem listener HTTP ou processo SDK, e desmonta em ordem inversa preservando o armazenamento. Os boots Worker e Web são aceites distintos de 1.3 e 1.4.
- Stop: A fronteira exigir importar app ou domínio no núcleo.
- Resume: Contrato de montagem explícita compatível com os três perfis.
- RED command and observed failure: `vitest run packages/composition/tests/profile.spec.ts` no Node 24.23.0 em Bubblewrap sem rede; a suíte falhou na importação porque o compositor ainda não existia.
- GREEN command and observed result: Mesmo runner com implementação: 5/5; a suíte completa da fundação teve 7/7 com a prova 1.9. Instalação congelada offline passou.
- Review candidate identity and reviewer: A verificação local permite consumir os contratos estáveis na execução sequencial. Revisão independente ainda não executada.
- Remaining gaps: Montagem efetiva de runtime e HTTP ficam nos consumidores.

## Task 2.1: Congelar manifests do workspace

- Depends on: 1.1
- Needs: 1.1 => profile-composer
- Outcome: Manifests e scripts mínimos dos apps e pacotes de destino, com um lockfile congelado para os implementadores; não declara app operacional.
- Owner/resolver: Um responsável por manifests e integração do lockfile.
- Inputs: Catálogo de pacotes, pin herdado da 1.9, Node/pnpm, dependências pertinentes propostas no desenho e runner de testes alinhado no workspace.
- Produces: frozen-workspace
- Write paths: package.json, pnpm-lock.yaml, apps/api/package.json, apps/worker/package.json, apps/web/package.json, packages/persistence/package.json, packages/identity/package.json, packages/agent-runtime/package.json, packages/web-shell/package.json, packages/private-files/package.json, packages/jobs/package.json, packages/review/package.json, packages/notifications/package.json, tooling/workspace.spec.ts
- Exclusions: openspec/specs
- Shared resources: workspace-lockfile
- Acceptance: O manifesto corresponde aos pacotes propostos e `pnpm install --frozen-lockfile` no ambiente autorizado não modifica o lockfile. Scripts `dev:starter`, `dev` e runners dos consumidores referenciam seus pontos de entrada acordados; as respectivas provas de boot pertencem aos consumidores.
- Stop: `frozen-lockfile` exige correção ou pacote precisa de dependência ainda não resolvida.
- Resume: O responsável reconcilia o lock e entrega uma versão única aos consumidores antes de reexecutar o check.
- RED command and observed failure: `vitest run tooling/workspace.spec.ts` falhou nas duas provas por ausência dos manifests de apps e pacotes.
- GREEN command and observed result: 2/2 no teste de manifests. A instalação congelada preservou o SHA-256 `0ce7a9c1483402f58c47dc3570642128f12f11fc997565cc147cedd1bc9d9f2a`; `pnpm peers check` aprovou após alinhar os plugins do Cordis à linha `alpha.2` e a API OpenTelemetry à faixa dos SDKs resolvidos. Better Auth 1.7.29 atende à política de idade do pnpm; a verificação congelada exige metadados atualizados do registry quando o cache expira.
- Review candidate identity and reviewer: Conferir pin, dependências e manifests congelados do candidato.
- Remaining gaps: Disponibilidade de instalações, navegador e bancos de teste será conferida no ambiente de aplicação.

## Task 1.2: Identidade e persistência

- Depends on: 2.1
- Needs: 2.1 => frozen-workspace
Rule scenario: BR-SK-IDENTITY => AC-SK-IDENTITY-ALLOW
Rule scenario: BR-SK-IDENTITY => AC-SK-IDENTITY-DENY
Rule readiness: ready
- Outcome: API de sessão, perfil e espaços com PostgreSQL, autorização do servidor e fixture de duas contas.
- Owner/resolver: Implementador de identidade e API.
- Inputs: Fastify, driver pg e Better Auth propostos; dois usuários sintéticos em banco de teste.
- Produces: scoped-product-api
- Write paths: apps/api/src/index.ts, apps/api/src/identity-routes.ts, apps/api/tests/identity.spec.ts, packages/identity/src/index.ts, packages/identity/migrations/001_identity.sql, packages/persistence/src/index.ts, tooling/test-postgres.ts
- Exclusions: packages/web-shell, openspec/specs, pnpm-lock.yaml
- Shared resources: postgres-test-1.2
- Acceptance: sessão acessa objeto autorizado, logout invalida sessão de conta, acesso por ID alheio falha e não altera dados, origem imprópria não aplica escrita via cookie.
- Stop: Permissão depende de ID, cookie ou papel aceito do navegador sem confirmação de associação.
- Resume: API resolve o principal e o espaço no servidor, e testes com banco real de teste provam a negação.
- RED command and observed failure: `vitest run apps/api/tests/identity.spec.ts` falhou ao importar o pacote de persistência ainda sem entrada.
- GREEN command and observed result: 2/2 com PostgreSQL 16 descartável, incluindo login, perfil, acesso autorizado, espaço alheio, origem externa, logout e cadastro público ausente.
- Review candidate identity and reviewer: Vincular no candidato à matriz de principal e recurso.
- Remaining gaps: Convites, e-mail e onboarding público excluídos.

## Task 1.3: Runtime DSH e autoridade comum

- Depends on: 1.1, 1.2
- Needs: 1.1 => profile-composer
- Needs: 1.2 => scoped-product-api
Rule scenario: BR-SK-RUNTIME => AC-SK-RUNTIME-READY
Rule scenario: BR-SK-RUNTIME => AC-SK-RUNTIME-EXTRA
Rule scenario: BR-SK-RUNTIME => AC-SK-RUNTIME-WORKER-BOOT
Rule scenario: BR-SK-RECEIPT => AC-SK-RECEIPT-COMMIT
Rule scenario: BR-SK-RECEIPT => AC-SK-RECEIPT-STALE
Rule scenario: BR-SK-RECEIPT => AC-SK-RECEIPT-REPLAY
Rule scenario: BR-SK-RECEIPT => AC-SK-RECEIPT-QUEUED
Rule readiness: ready
- Outcome: Worker DSH de produto sobre o pin homologado, supervisor stdio e adaptador de comandos com contexto vinculado e confirmação persistida.
- Owner/resolver: Implementador do runtime; devolve incompatibilidade de versão ao proprietário.
- Inputs: tooling/dsh-qualification/compatibility.json, entregue transitivamente por 1.9; modelo roteirizado; PostgreSQL e sessões exclusivos da tarefa.
- Produces: domain-agent-adapter
- Write paths: apps/worker/src/index.ts, apps/api/src/agent-routes.ts, packages/agent-runtime/cordis.patch.yml, packages/agent-runtime/migrations/001_session_binding.sql, packages/agent-runtime/migrations/002_session_history.sql, packages/agent-runtime/src/index.ts, packages/agent-runtime/src/tool-plugin.ts, packages/agent-runtime/tests/runtime.spec.ts, packages/agent-runtime/tests/receipts.spec.ts, packages/agent-runtime/tests/interrupted-model.ts
- Exclusions: packages/web-shell, openspec/specs, pnpm-lock.yaml
- Shared resources: postgres-test-1.3, loopback-1.3, dsh-home-1.3
- Acceptance: Worker real inicializa via stdio sem servir UI; detecta tool fora do inventário antes da prontidão; retoma o mesmo ID, rejeita sessão alheia e não vaza eventos. Revisão vencida ou interrupção não desloca nem duplica recibo.
- Stop: Perfil requer desvio do pin, shell, montagem aberta, credencial de banco no subprocesso DSH ou alteração do SDK fora do escopo.
- Resume: Inventário e worker provados no pin da 1.9; mudanças de dependência retornam ao responsável da 2.1.
- RED command and observed failure: `vitest run packages/agent-runtime/tests` falhou por ausência do adaptador. No desenvolvimento, o teste identificou também a publicação prematura do inventário antes de o registro nativo montar.
- GREEN command and observed result: 3/3 com launcher oficial em subprocesso stdio e PostgreSQL: retomada com mesmo ID, recusa de sessão alheia, recusa de catálogo com tool extra antes do prompt, concorrência/replay de recibo e conflito de revisão. O inventário é lido após o loader concluir. A jornada de navegador usa a API interna para leitura ou mutação vinculadas ao turno.
- Remediação R3: o teste de retomada sem histórico falhou em `session ... not found` usando o estado legado `started=true`. A migration 002 preserva estados antigos e separa tentativa de histórico confirmado. No smoke, o starter aplicou a migration sobre um banco já migrado até 001 e o Worker confirmou histórico após um turno local. O Vitest completo passou 25/25, incluindo recuperação antes da admissão, morte do subprocesso após a admissão com apenas uma ocorrência da entrada original e ausência de recriação quando havia histórico confirmado.
- Review candidate identity and reviewer: Vincular manifesto do runtime observado, pin, escopo da API interna e trilha de recibos.
- Remaining gaps: O painel e a prova de navegador ficam na 1.4.

## Task 1.4: Shell Web e painel

- Depends on: 1.1, 1.2, 1.3
- Needs: 1.1 => profile-composer
- Needs: 1.2 => scoped-product-api
- Needs: 1.3 => domain-agent-adapter
Rule scenario: BR-SK-WEB => AC-SK-WEB-EMPTY
Rule scenario: BR-SK-WEB => AC-SK-WEB-RECEIPT
Rule scenario: BR-SK-WEB => AC-SK-WEB-MANUAL
Rule readiness: ready
- Outcome: Web Starter vazio executável com login, perfil, header, sidebar e painel. Prova no navegador com ação sintética via DSH e recibo persistido, antes dos módulos de negócio.
- Owner/resolver: Implementador Web.
- Inputs: Shell React/Vite; API de produto e estado de sessão do adaptador.
- Produces: product-web-shell
- Write paths: apps/api/src/starter.ts, apps/api/src/compositions.ts, apps/api/src/composition-routes.ts, apps/web/index.html, apps/web/vite.config.ts, apps/web/src/main.tsx, apps/web/src/compositions.ts, packages/web-shell/src/index.tsx, packages/web-shell/src/shell.css, packages/web-shell/tests/shell.spec.tsx, playwright.config.ts, tests/e2e/starter.spec.ts, tests/e2e/fixtures/starter-probe.ts, tests/e2e/fixtures/probe-model.ts, tests/e2e/fixtures/probe-model.yml, docs/guides/run-skeleton.md
- Exclusions: packages/reference-genealogy, packages/reference-market, pnpm-lock.yaml
- Shared resources: postgres-test-1.4, loopback-1.4, dsh-home-1.4, browser-1.4
- Acceptance: `pnpm --filter @dsh-karval/api run dev:starter` e `pnpm --filter @dsh-karval/web run dev` iniciam a composição starter sem domínio; o guia documenta configuração, migration e conta sintética. No teste, launcher DSH oficial e modelo roteirizado executam a tool de fixture, e o navegador lê o recibo persistido. Sem fixture, não há tool de prova nem contribuições de domínio. Se o agente cair, shell e ação manual de prova continuam operacionais, e o painel indica indisponibilidade.
- Stop: Web exige credencial DSH do navegador ou começa a importar módulos de negócio diretamente no shell.
- Resume: Dados e rotas fornecidos por bindings do app, sessão e operações mediadas pela API de produto.
- RED command and observed failure: `vitest run packages/web-shell/tests/shell.spec.tsx` falhou pela ausência do shell; `playwright test tests/e2e/starter.spec.ts` falhou pela ausência da fixture que inicia a jornada.
- GREEN command and observed result: 1/1 no shell e 3/3 no navegador com API, Vite, PostgreSQL e launcher oficiais. Provas: login e starter vazio sem rotas de fixture, leitura de recibo persistido e edição manual sem agente. A entrada CLI da API também respondeu com 401 sem sessão, e a Web compilou.
- Remediação R1/R2: o RED do navegador observou falta de um desfecho de rejeição após conflito e falta do recibo original após perda da resposta de uma escrita confirmada. Playwright completo passou 9/9: novo turno após rejeição, turno incerto bloqueado sem reenvio, resposta perdida reconciliada com o recibo original e repetição explícita do comando com chave e conteúdo idênticos.
- Review candidate identity and reviewer: Vincular prova de shell autenticado e degradação.
- Remaining gaps: Sem integração da UI do DSH nesta fatia.

## Task 1.5: Arquivos privados

- Depends on: 1.1, 1.2
- Needs: 1.1 => profile-composer
- Needs: 1.2 => scoped-product-api
Rule scenario: BR-SK-OPTIONAL => AC-SK-OPTIONAL-FILE
Rule scenario: BR-SK-OPTIONAL => AC-SK-OPTIONAL-REJECT
Rule readiness: ready
- Outcome: Upload, leitura autenticada e armazenamento privado em módulo selecionável.
- Owner/resolver: Implementador de arquivos responde pelo resultado sob a política D4 adotada na continuação.
- Inputs: Formatos, limite e armazenamento privado em D4; banco e storage de teste dedicados.
- Produces: private-source-storage
- Write paths: packages/private-files/src/index.ts, packages/private-files/migrations/001_files.sql, packages/private-files/tests/files.spec.ts
- Exclusions: packages/jobs, packages/review, packages/notifications, pnpm-lock.yaml
- Shared resources: postgres-test-1.5, storage-test-1.5
- Acceptance: Conteúdo válido tem referência e leitura privadas; formato inválido ou tamanho excedido não gera referência; leitura em outro espaço é recusada. O consumidor de ingestão só cria job depois de admissão confirmada; a integração é provada com fixture neutra em 1.8.
- Stop: Storage perde vínculo com o espaço ou o servidor não consegue aplicar a política D4 antes de criar a referência.
- Resume: Vínculo com espaço e negativas de upload e leitura comprovados.
- RED command and observed failure: `vitest run packages/private-files/tests` falhou por entrada ausente.
- GREEN command and observed result: 2/2 com PostgreSQL 16; leitura privada do original e rejeições por escopo, formato, tamanho e declaração divergente sem criar referência.
- Review candidate identity and reviewer: Vincular autorização e validação de upload.
- Remaining gaps: Prévia transformada e OCR ficam fora desta fatia.

## Task 2.2: Jobs e reconciliação

- Depends on: 1.2
- Needs: 1.2 => scoped-product-api
Rule scenario: BR-SK-JOBS => AC-SK-OPTIONAL-JOB
Rule scenario: BR-SK-JOBS => AC-SK-JOBS-NO-RECEIPT
Rule readiness: ready
- Outcome: Serviço selecionável de jobs com estado durável, reconciliação de efeito e publicação de estado confirmado sem exigir notificações.
- Owner/resolver: Implementador de jobs.
- Inputs: Banco de teste próprio, operação de fixture com chave e recibo e contrato de principal do produto.
- Produces: durable-jobs
- Write paths: packages/jobs/src/index.ts, packages/jobs/migrations/001_jobs.sql, packages/jobs/tests/jobs.spec.ts
- Exclusions: packages/private-files, packages/notifications, pnpm-lock.yaml
- Shared resources: postgres-test-2.2
- Acceptance: Após interrupção, recibo existente encerra job sem repetir. Sem recibo confirmado, mantém estado recuperável, sem afirmar conclusão ou trocar a chave da operação.
- Stop: O contrato exigiria tratar efeito externo incerto como confirmado ou gerar nova chave a cada repetição.
- Resume: Provar retorno consistente com e sem recibo em banco dedicado.
- RED command and observed failure: `vitest run packages/jobs/tests` falhou por entrada ausente.
- GREEN command and observed result: 2/2 com PostgreSQL 16; recibo existente reconcilia sem repetir; caso sem recibo preserva estado recuperável e chave original.
- Review candidate identity and reviewer: Vincular histórico, chave e efeito observado ao candidato.
- Remaining gaps: Não inclui promessa de entrega exatamente uma vez.

## Task 2.3: Revisão versionada

- Depends on: 1.2
- Needs: 1.2 => scoped-product-api
Rule scenario: BR-SK-REVIEW => AC-SK-OPTIONAL-REVIEW
Rule scenario: BR-SK-REVIEW => AC-SK-REVIEW-ALLOW
Rule readiness: ready
- Outcome: Proposta e decisão persistidas, com revisão esperada e delegação da autoridade de escrita ao domínio.
- Owner/resolver: Implementador de revisão.
- Inputs: Proposta e serviço de domínio sintéticos; duas revisões e dois atores de prova em banco dedicado.
- Produces: versioned-review
- Write paths: packages/review/src/index.ts, packages/review/migrations/001_review.sql, packages/review/tests/review.spec.ts
- Exclusions: packages/jobs, packages/notifications, pnpm-lock.yaml
- Shared resources: postgres-test-2.3
- Acceptance: Aprovação vigente só aplica após validação do domínio e emite recibo; aprovação vencida ou sem autorização não modifica o objeto. Notificações não são necessárias.
- Stop: A UI ou o serviço de revisão substituir a autoridade final do domínio.
- Resume: Provar o comando atual e o conflito de revisão pelo mesmo contrato.
- RED command and observed failure: `vitest run packages/review/tests` falhou por entrada ausente.
- GREEN command and observed result: 2/2 com PostgreSQL 16 e mutação de fixture real: aprovação e recibo, objeto desatualizado, revisão de proposta divergente e ator alheio.
- Review candidate identity and reviewer: Vincular proposta, versão, ator e recibo ao candidato.
- Remaining gaps: Autorização de aprovação específica pertence ao domínio consumidor.

## Task 2.4: Notificações autorizadas

- Depends on: 1.2
- Needs: 1.2 => scoped-product-api
Rule scenario: BR-SK-NOTIFICATIONS => AC-SK-NOTIFICATIONS-ALLOW
Rule scenario: BR-SK-NOTIFICATIONS => AC-SK-NOTIFICATIONS-DENY
Rule readiness: ready
- Outcome: Projeção interna selecionável de eventos confirmados e visíveis ao espaço, desacoplada do produtor.
- Owner/resolver: Implementador de notificações.
- Inputs: Contrato de evento confirmado, produtor sintético e dois espaços de teste em banco dedicado.
- Produces: scoped-notifications
- Write paths: packages/notifications/src/index.ts, packages/notifications/migrations/001_notifications.sql, packages/notifications/tests/notifications.spec.ts
- Exclusions: packages/jobs, packages/review, pnpm-lock.yaml
- Shared resources: postgres-test-2.4
- Acceptance: Evento confirmado aparece para membro autorizado; evento incerto ou alheio não aparece. Desmontar a projeção não modifica efeito do produtor nem exige jobs montados no teste do módulo.
- Stop: Projeção exige visão global, divulga payload alheio ou passa a controlar o efeito de negócio.
- Resume: Filtro por espaço e teste com produtor independente.
- RED command and observed failure: `vitest run packages/notifications/tests` falhou por entrada ausente.
- GREEN command and observed result: 1/1 com PostgreSQL 16; confirmação, deduplicação e escopo, sem montar jobs. A ausência da projeção desativada será conferida na 1.8.
- Review candidate identity and reviewer: Vincular exposição e ausência ao candidato.
- Remaining gaps: Sem e-mail, webhook ou envio externo nesta entrega.

## Task 1.8: Prova de reuso e documentação operacional

- Depends on: 1.4, 1.5, 2.2, 2.3, 2.4
- Needs: 1.4 => product-web-shell
- Needs: 1.5 => private-source-storage
- Needs: 2.2 => durable-jobs
- Needs: 2.3 => versioned-review
- Needs: 2.4 => scoped-notifications
Rule scenario: BR-SK-REUSE => AC-SK-REUSE-SWITCH
Rule scenario: BR-SK-REUSE => AC-SK-REUSE-ABSENT
Rule scenario: BR-SK-REUSE => AC-SK-REUSE-SHARED-OBJECT
Rule readiness: ready
- Outcome: Aplicação executa shell vazio e duas fixtures neutras independentes; `docs/` permite reproduzir a composição validada.
- Owner/resolver: Integrador do candidato e responsável pela documentação.
- Inputs: Shell, contratos dos opcionais, PostgreSQL, SDK executável e navegador de teste; somente perfis e dados sintéticos.
- Produces: reproducible-skeleton-proof
- Write paths: tests/e2e/skeleton.spec.ts, tests/e2e/fixtures/records.ts, tests/e2e/fixtures/notes.ts, tests/e2e/fixtures/modular-starter.ts, docs/README.md, docs/architecture/packages.md, docs/guides/extend-skeleton.md, docs/guides/run-skeleton.md
- Exclusions: openspec/specs, apps/api/src/compositions.ts, apps/web/src/compositions.ts, packages/web-shell, packages/agent-runtime, packages/reference-genealogy, packages/reference-market, pnpm-lock.yaml
- Shared resources: postgres-test-1.8, loopback-1.8, storage-test-1.8, dsh-home-1.8, browser-1.8
- Acceptance: Reusar as entradas injetáveis e a configuração de navegador de 1.4 no mesmo candidato. Exercitar starter, fixture-records e fixture-notes; conferir registro e ausência de menu/rota/tool, revisão compartilhada, isolamento e operação manual. Fixture de registros integra opcionais com dados neutros, inclusive arquivo recusado sem job e notificação conforme seleção. Nenhuma fixture entra no perfil padrão. Guia registra comandos reais, versões, fixtures e limites.
- Stop: Não há provas no candidato atual ou a segunda fixture exige mudança do shell comum para carregar.
- Resume: Ajustar a composição no contrato responsável, refazer provas afetadas e documentar o resultado observado.
- RED command and observed failure: `playwright test tests/e2e/skeleton.spec.ts` falhou antes da implementação porque a seleção de fixtures ainda não existia.
- GREEN command and observed result: Duas jornadas passaram com API, Vite, PostgreSQL e DSH: composição de registros e de notas sem trocar shell/adaptador; revisão 2 persistida lida por ambos os lados; troca e reativação mantendo dados; isolamento de outro usuário; negativos, download e job/revisão/notificação na composição que os seleciona.
- Review candidate identity and reviewer: Verificar candidato completo, incluindo matriz de presença/ausência e os comandos do guia.
- Remaining gaps: DSH atualizado, multiusuário de produção e parceiros externos exigem provas próprias.
