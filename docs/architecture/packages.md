# Catálogo de pacotes e composições

Este catálogo mapeia a estrutura entregue pela [mudança inicial](../../openspec/changes/archive/2026-12-07-build-skeleton-foundation/proposal.md). Consulte o [guia de execução](../guides/run-skeleton.md) para operar e testar a base local. As regras e critérios testáveis vigentes ficam nas [especificações OpenSpec](../../openspec/specs/).

## Pacotes do projeto

| Caminho | Responsabilidade | Depende de |
| --- | --- | --- |
| `packages/contracts` | Tipos e schemas compartilhados, contexto autorizado, comandos, revisões e recibos. Sem React, DSH ou banco. | Utilitários de validação selecionados. |
| `packages/composition` | Manifests de módulos, dependências, seleção de perfil, montagem e desmontagem Cordis. | `contracts`, Cordis da linha DSH escolhida. |
| `packages/persistence` | Conexão PostgreSQL e suporte a migrations. Cada módulo possui seu esquema e regras. | Driver PostgreSQL. |
| `packages/identity` | Login, sessão, perfil, associação ao espaço e autorização do principal. | `contracts`, `persistence`. |
| `packages/agent-runtime` | Bundle, plugin de tools, supervisor SDK, vínculo da sessão e recibos. | `persistence`, launcher/SDK e serviços DSH. A tool chama a API interna com vínculo efêmero de turno. |
| `packages/web-shell` | Áreas comuns de navegação, header, conteúdo e painel; cliente para APIs do produto. | `contracts`, React; sem import de módulos de negócio ou do processo DSH. |
| `packages/private-files` | Metadados, bytes privados no PostgreSQL e leitura autorizada como anexo. | `identity`, `persistence`, detecção de tipo de arquivo. |
| `packages/jobs` | Persistência, retomada e observação de jobs. | `contracts`, `persistence`. |
| `packages/review` | Proposta, decisão, revisão de origem e histórico. O domínio tem a palavra final sobre a mutação. | `contracts`, `persistence`. |
| `packages/notifications` | Projeção de estados observáveis com filtro de visibilidade. | `contracts`, `persistence`; consome eventos por contrato. |
| `apps/worker`, `apps/api`, `apps/web` | Pontos de montagem executáveis: worker sem UI, API do produto e interface Web. | Apenas os pacotes selecionados na composição. |
| `tests/e2e/fixtures/` | Módulos neutros de teste para provar composição e ações compartilhadas. | Contratos comuns; presentes apenas na montagem de teste. |

Cada domínio exporta um manifesto pequeno. A montagem conecta as contribuições declaradas: páginas, navegação, serviços, tools e jobs. Nenhum módulo recebe acesso por aparecer no menu. A verificação de permissões fica no servidor. A ausência de um módulo deve ser observável na API e no catálogo de tools, além da UI.

## Composição DSH

Referências: [YAML do sdk-minimal](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/bundle/sdk-minimal/cordis.patch.yml), [launcher e perfis](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/apps/cli/reference/README.md) e [protocolo SDK](https://github.com/deepseek-ai/deepseek-harness/blob/841f76d3c51966375ebed9b25512ebce4ac02079/packages/sdk/protocol/README.md), no commit `841f76d`. Os nomes abaixo são IDs de linhas upstream, não promessas de disponibilidade em outras versões.

| Disposição proposta | Linhas de referência upstream |
| --- | --- |
| Núcleo e transporte | `sdk-app-startup`, `sdk-jsonrpc-server`, `agent`, `agent-loop`, `session`, `session-projection`, `system-prompt`, `llm`, `tools`, `tool-registry-native`. |
| Persistência e dependências a comprovar | `sessions`, `session-checkpoint-policy`, `working-directory`, `filesystem`, `timer`, `session-title`, `llm-retry`, `token-meter`, `sandbox`, `sandbox-policy`, `jobs`, `mcp-resources`. Preservar quando requeridas; a presença do serviço não autoriza suas tools. Não herdar `danger-full-access`. |
| Famílias fora do primeiro perfil, salvo dependência interna provada e sem exposição | `attachment-local`, `tool-fs`, `compaction-basic`, `image-offload`, `subprocess`, `pty`, `terminal-bash`, `terminal-pwsh`, `persistent-bash`, `persistent-pwsh`. |
| Provedor, se selecionado | `deepseek-llm-api-extensions`, `session-log-deepseek`, `plugin-package-inventory-deepseek`, `deepseek-auth`, `llm-deepseek`. Aceite inicial com adaptador de teste; não exige conta real. |

O Worker usa um overlay de `sdk-minimal`, com ferramentas genéricas de arquivos e shell desativadas. Antes de executar um turno, compara as tools do registro Cordis carregado com a lista da composição. O starter sem módulo espera lista vazia. O SDK não oferece cancelamento por sessão nessa referência; no timeout, o supervisor encerra o processo dedicado e o consumidor reconcilia pelo recibo antes de repetir trabalho.

Para homologar a linha de referência `0.2.3-alpha.3`, compare `node --version` com `engines.node` do [manifesto publicado do launcher](https://registry.npmjs.org/@deepseek-ai/dsh/0.2.3-alpha.3) **antes** de instalar dependências, preparar fixtures executáveis ou iniciar o SDK. A faixa dessa versão é `^24.22.3 || >=26.13.1`. Confirme o launcher selecionado pelo projeto, pois um `dsh` no PATH pode pertencer a outro runtime ou versão. Não contorne a faixa nem trate metadados publicados como prova de boot.

O workspace mantém os plugins `group`, `include`, `loader` e `timer` na linha `alpha.2` compatível com o Cordis homologado; a API OpenTelemetry fica em `1.9.1`, aceita pelos SDKs resolvidos. Ao mudar os pins, rode `corepack pnpm peers check` e repita as provas locais de composição, Worker e navegador.

A [prova da tarefa 1.9](../../tooling/dsh-qualification/compatibility.json) usou Node `24.23.0`, launcher e SDK `0.2.3-alpha.3` e Cordis `4.2.0-alpha.2`. Se usar NVM, selecione a versão de Node do ensaio com `nvm use v24.23.0` no shell do projeto; mudar o alias `default` não é necessário. Com dependências locais preparadas por `corepack pnpm install --frozen-lockfile --ignore-scripts`, rode `corepack pnpm exec vitest run --no-cache --maxWorkers=1 tooling/dsh-qualification/runtime.spec.ts` em ambiente de teste sem rede, com HOME e diretório temporário descartáveis. O ensaio inicia o launcher oficial via stdio, completa `initialize` e executa a única tool apresentada ao adaptador determinístico. Com uma tool adicional apresentada, recusa a qualificação antes de qualquer chamada. As [evidências arquivadas](../../openspec/changes/archive/2026-12-07-build-skeleton-foundation/evidence.json) registram tanto a revisão da qualificação quanto a prova do perfil e da retomada do Worker na tarefa 1.3.
