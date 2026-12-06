# Contribuição

## 1. Issue quando agrega valor

Abra ou vincule uma issue quando a mudança exigir coordenação, acompanhamento separado ou uma decisão ainda aberta. Correções pequenas e PRs autossuficientes podem registrar o contexto no próprio PR. Se o trabalho já for acompanhado em outro tracker, use essa referência quando puder ser divulgada em público, sem criar uma issue duplicada. Nunca publique dados privados para justificar uma mudança.

Para usar as issues deste repositório, escolha [Relatar um problema](.github/ISSUE_TEMPLATE/bug_report.md) ou [Propor uma melhoria](.github/ISSUE_TEMPLATE/feature_request.md). Registre o efeito esperado e como verificá-lo. Use `Closes #123` no PR somente quando integrar a mudança realmente encerrar a issue; para associação sem fechamento, use `Refs #123`.

## 2. Branch e commit

Crie uma branch curta e descritiva a partir de `main`, por exemplo `docs/architecture` ou `feat/agent-panel`. Use [Conventional Commits](https://www.conventionalcommits.org/): `type(scope): descrição`. O escopo é opcional; use `feat`, `fix`, `docs`, `refactor`, `test`, `ci`, `build` ou `chore` de acordo com a finalidade. Exemplo: `docs(skeleton): document the domain boundary`.

Cada commit deve ter um propósito verificável. Faça TDD para mudanças de comportamento; para documentação pura, revise conteúdo, links e exemplos. O [guia documental](docs/README.md) indica quando abrir uma mudança OpenSpec.

Antes do push, confira `git status --short --untracked-files=all` e `git diff --cached --check`: inclua todos os arquivos necessários à entrega, inclusive marcadores de diretórios, e mantenha fora os arquivos locais ou alheios à mudança.

## 3. PR obrigatório

Toda mudança que entra em `main` passa por um pull request, inclusive documentação. O [modelo de PR](.github/pull_request_template.md) pede contexto, escopo, critérios de aceite, evidências no candidato e pendências. Use draft quando o candidato ainda não estiver pronto. Relacione a mudança OpenSpec ou a issue quando existir.

## 4. Revisão e merge

- Confira a branch de destino, o HEAD, ausência de conflitos, conversas de revisão relevantes e checks aplicáveis. Se o candidato mudar, revalide a evidência afetada.
- Mudança substantiva exige revisão independente do candidato; o autor não aprova a própria PR. Checks ausentes ou não executados devem ser identificados como tal.
- O merge requer autorização humana para o PR, seu HEAD e a branch de destino. Prefira **squash merge** para uma mudança coesa, com título no padrão de commits, salvo decisão explícita por outra estratégia.
- Após integrar, confirme no GitHub o estado `MERGED` e o commit em `main`, e atualize o checkout local com fast-forward. PR aprovado ou integrado não equivale a release ou deploy.
