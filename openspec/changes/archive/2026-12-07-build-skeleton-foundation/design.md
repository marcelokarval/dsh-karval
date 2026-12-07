## Context

O repositório tem apenas fundação documental. Este desenho concretiza a [direção acordada](../../../../docs/architecture/skeleton.md) e a [exploração](brainstorm.md) sem promover comportamento proposto a implementado.

## Goals / Non-Goals

**Goals:** composição por lista explícita de módulos; UI operacional sem depender do modelo; ações de UI e agente com a mesma autoridade de domínio; dois casos sintéticos executados no mesmo shell; documentação de operadores e extensores.

**Non-Goals:** fork do DSH, marketplace, instalação de código pelo agente, paridade física com a menor imagem possível, orquestrador próprio, deploy público, multi-nó ou produtos verticais completos.

## Decisions

### D1. Composições e pacotes

Proposta: monorepo TypeScript, pnpm, Node 24 compatível com o DSH fixado, Fastify, React/Vite, PostgreSQL e Better Auth para sessão de produto. Aplicações são pontos de montagem; bibliotecas não dependem delas. O [catálogo de pacotes](../../../../docs/architecture/packages.md) é o mapa de dependências. `resolveComposition(profile, selectedModules)` ordena o núcleo declarado do perfil e os módulos selecionados; não acrescenta dependência de módulo omitida. Rejeita ID duplicado, ciclo e dependência ausente antes de registrar contribuições. `mountComposition(ctx, resolved)` monta em ordem, limpa em ordem inversa e não apaga armazenamento. Resolver inventário e observar boot são provas diferentes.

Antes do compositor, homologar o launcher, o SDK e a versão resolvida de Cordis num bundle de qualificação com modelo roteirizado, sem autenticação de produto, banco ou Web. Registrar versão, compatibilidade Node e inventário observado. A qualificação pode usar somente a instalação normal e os recursos de teste autorizados; uma falha devolve diagnóstico antes de fixar dependências em consumidores.

### D2. Fronteira da sessão

O servidor de produto resolve usuário, sessão e associação ao espaço. Sessões de agente mantêm associação persistida com usuário e espaço; seleção do cliente é apenas referência. A API usa cookies seguros no ambiente HTTPS e aplica proteção de origem às escritas autenticadas por cookie. Conta de usuário é distinta de persona do agente e de objetos do domínio. A primeira prova usa dois usuários de teste e dois espaços privados, sem serviço de e-mail ou cadastro público.

### D3. DSH e ações de domínio

Usar o launcher oficial com bundle próprio; consultar o [inventário upstream](../../../../docs/architecture/packages.md#composição-dsh). O SDK de referência não expõe cancelamento por sessão e emite eventos de todas as sessões do processo. Na primeira fatia, o supervisor mantém um único processo por sessão ativa, com limite de concorrência, saída de eventos filtrada e encerramento supervisionado do processo para cancelamento. Reconcilia efeitos que já possam ter sido gravados antes de declarar o resultado. O vínculo persistido com o espaço e o mesmo armazenamento de sessão permitem retomar o ID original; não reenviar automaticamente a última mensagem. API e tools chamam os mesmos serviços de domínio. O subprocesso usa uma credencial efêmera e vinculada à execução para chamar a API interna por loopback, sem credenciais de banco. Para cada chamada, a API resolve o vínculo e revalida a permissão. Cada mutação recebe revisão esperada e chave de idempotência com escopo de ator/espaço; a mesma chave com outro conteúdo é conflito. Só um recibo de domínio confirmado atualiza a projeção Web; eventos de sessão e de jobs são evidências de execução, não de efeito de negócio.

A tentativa inicial registrada no PostgreSQL não confirma que o SDK criou histórico. Depois de interrupção, o Worker consulta a retomada oficial sob o lock da sessão. Retoma histórico existente pelo mesmo ID. Se o SDK confirmar ausência e nunca houve histórico confirmado, a próxima entrada explícita pode iniciar a sessão com esse ID; outros erros preservam o vínculo e impedem recriação. O Worker nunca reenvia o prompt interrompido.

Uma rejeição definitiva do domínio libera outra leitura ou turno. Sem desfecho definitivo, o painel consulta o recibo pelo mesmo identificador e não reenvia o prompt. Para uma edição manual com resposta perdida, o editor consulta primeiro o recibo; enquanto a tela estiver aberta, oferece repetir somente o comando exato com a mesma chave.

### D4. Serviços opcionais

`private-files` valida e autoriza ingestão/leitura; `jobs` guarda estado e tentativas; `review` liga a aprovação a uma proposta e revisão; `notifications` apresenta eventos autorizados de estados confirmados. Para a 1.5 sob o mandato de executar todas as tarefas sem novas consultas, adota-se a política proposta: PDF, PNG e JPEG, até 10 MiB, detecção pelo servidor, armazenamento privado, processamento com limites e leitura autenticada como anexo. Uso de prévia fica restrito a derivados controlados por módulo; original não é executado nem anexado integralmente ao prompt.

Jobs persistidos reconciliam tentativa interrompida antes de repetir efeitos, sem prometer entrega exatamente uma vez. Revisão valida proposta e versão; o domínio autoriza e confirma a alteração. Notificações internas consomem eventos confirmados por contrato e aplicam visibilidade por espaço; podem ser provadas com produtor sintético e não são pré-condição para aprovação ou jobs. Os quatro serviços não importam uns aos outros para executar suas responsabilidades; a composição liga os consumidores necessários.

### D5. Fixtures neutras e isolamento

Duas fixtures pequenas provam a substituição de módulos: `fixture-records` registra um objeto genérico versionado e uma ação compartilhada; `fixture-notes` registra uma página, rota e tool distintas. A composição de teste pode ligar os serviços opcionais a um registro genérico; nenhum workflow específico de genealogia ou mercado é implementado. O perfil padrão não registra essas fixtures. A instrumentação é exclusiva de teste e os dados são sintéticos.

### D6. Web base antes dos domínios e isolamento de execução

O starter tem composição `starter` iniciável sem domínio. O servidor seleciona uma composição pelo manifesto e expõe ao cliente autenticado somente os IDs de contribuições Web habilitadas para ele. A UI não define quais rotas ou tools a API monta. Para a prova do marco Web, uma fixture exclusivamente de teste monta uma tool de diagnóstico com comando idempotente e recibo persistido; o starter sem fixture não anuncia essa tool. A entrega inclui entrada API/Web e um teste de navegador que demonstra login, shell, ação, recibo e indisponibilidade do agente. O aceite final usa as mesmas entradas para montar, separadamente, as duas fixtures descritas em D5.

O responsável pelo workspace mantém manifests e lockfile numa etapa explícita. As tarefas consumidoras trabalham sobre o lockfile congelado, cada qual com seu banco de teste, portas atribuídas pelo SO, armazenamento e `DSH_HOME` privados quando aplicável. Se surgir dependência nova ou recurso não isolável, a alteração volta ao responsável pelo workspace ou as tarefas conflitantes rodam em série; não se ignora o conflito.

## Risks / Trade-offs

- **Versão DSH:** a matriz upstream varia entre versões. A referência de fonte é `841f76d`, linha `0.2.3-alpha.3`; o executor registra pacote, Node, árvore de serviços, schemas e prova antes de fixar o runtime suportado. Se a versão de referência falhar, a tarefa devolve o diagnóstico; não muda de runtime silenciosamente.
- **Dependência lógica versus física:** presença em lockfile não implica montagem. O aceite mede superfície efetiva, e registra dependências da imagem separadamente.
- **Consistência:** solicitações de tool podem ser repetidas ou chegar sobre revisão obsoleta. Sessão do agente e banco do domínio têm ciclos diferentes; confirmar após persistência e reconciliar resultados incertos.
- **Segurança:** Cordis e visibilidade de tools não isolam código nem tenants. Não montar tools genéricas no perfil de produto; aplicar autorização no servidor, e verificar caminhos UI/API/agent/file separadamente.

## Migration Plan

Greenfield, sem dados anteriores. Aplicar migrations no banco de prova antes de montar módulos. Exercitar seleção vazia e perfis separados; comparar as duas ativações independentes. Retirar um módulo desmonta contribuições e mantém dados. Abertura pública, instalação em outro host e destruição de dados não fazem parte desta mudança.

## Open Questions

- **Piloto real:** proprietário do produto. Escolha de distribuição dshcloud, produção de identidade e direitos de feed ficam para outra mudança; as provas sintéticas não dependem disso.
- **Prontidão:** arquitetura geral veio da conversa; contratos operacionais novos deste desenho seguem propostos até revisão. Nenhum estado de planejamento constitui autorização de aplicação.

## Verification

- **Pin executável — 1.9:** o [ensaio local](../../../../tooling/dsh-qualification/compatibility.json) comprovou launcher/SDK `0.2.3-alpha.3`, Cordis `4.2.0-alpha.2`, `initialize` e a tool roteirizada sem chave real. A [revisão independente](evidence.json) confirmou a qualificação. Retomada e autoridade de domínio ficam na 1.3.
