# Documentação e especificações

| Fonte | Para que serve |
| --- | --- |
| [README do projeto](../README.md) | Porta de entrada, objetivo e estado real do projeto. |
| [Arquitetura do skeleton](architecture/skeleton.md) | Recorte acordado, responsabilidades, alternativas e provas ainda necessárias. Novas decisões duráveis entram em `docs/architecture/`, com vínculo à decisão que substituem quando houver. |
| [Configuração OpenSpec](../openspec/config.yaml) | Contexto e schema do projeto. |
| [`openspec/specs/`](../openspec/specs/) | Especificações principais por capacidade. Em branco no bootstrap; passam a registrar contratos vigentes à medida que as mudanças são verificadas e promovidas pelo fluxo autorizado. |
| `openspec/changes/<nome>/` | Mudanças propostas: requisitos e cenários em specs delta, decisões em `design.md`, tarefas canônicas em `tasks.md` e seus contratos em `plan.md`, conforme o schema efetivo. |
| `openspec/changes/archive/` | Histórico de mudanças arquivadas pelo fluxo OpenSpec. O arquivamento tem autorização própria. |
| [Contribuição](../CONTRIBUTING.md) | Fluxo de issue, commit, PR, revisão e merge. |

## Como escrever uma mudança

Superpowers conduz entendimento, desenho, implementação e revisão. OpenSpec organiza os artefatos; o schema [superpowers-bridge](https://github.com/marcelokarval/openspec-schemas) liga os dois. Não mantenha uma segunda lista de tarefas no PR ou em `docs/`.

Para uma mudança não trivial, confirme o root do projeto com `openspec context --json`, resolva o schema com `openspec schema which superpowers-bridge --json` e consulte o README do bundle encontrado. Use `openspec new change <nome> --schema superpowers-bridge` na etapa de proposta autorizada e siga `openspec status --change <nome> --json` e `openspec instructions <artefato> --change <nome> --json`. O bridge é uma dependência do fluxo documental, separada do runtime do produto.

Escreva em português e preserve os cabeçalhos estruturais do OpenSpec, como `## ADDED Requirements`, `### Requirement:` e `#### Scenario:`. Descreva resultados verificáveis: o cenário positivo, o caso próximo que deve ter outro resultado e como conferir ambos. Use IDs estáveis nas tarefas. Registre hipóteses e decisões pendentes sem convertê-las em comportamento vigente.

Antes de propor a integração, confira a coerência entre decisão, requisitos, evidências e conteúdo da PR. Aprovar um desenho, verificar um candidato e promover uma spec são etapas distintas. Erratas e ajustes pequenos sem mudança de contrato usam validação proporcional e não exigem abrir uma mudança OpenSpec.
