## Why

O recorte do dsh-karval está documentado, mas ainda não há uma composição executável para iniciar um produto Web com agente. Precisamos provar que o mesmo shell e a mesma integração do agente funcionam com domínios diferentes, mantendo permissões, dados e regras de negócio nos respectivos donos.

## What Changes

- Criar as composições Cordis, Worker DSH e Web Starter com pacotes e capacidades selecionáveis.
- Entregar shell com login, perfil, espaço ativo, navegação de módulos e painel contextual do agente.
- Integrar o DSH pelo SDK oficial, com ferramentas explícitas e alterações de domínio realizadas pelo backend do produto.
- Disponibilizar arquivos privados, jobs, revisão e notificações como pacotes opcionais, cada um com entrega e aceite próprios.
- Provar o reuso com módulos de fixture neutros e isolados da distribuição padrão. Genealogia e trading são produtos posteriores.
- Alimentar a documentação de arquitetura, composição e uso sem anunciar os deltas como contratos já implementados.

**Três marcos de entrega:** primeiro, homologação DSH/Cordis e compositor verificável; depois, Web Starter executável, com login e uma ação de teste pelo DSH sem módulo de negócio; por último, o mesmo starter com fixtures neutras, opcionais verificáveis e guia de operação. Os critérios de cada marco estão no [plano](plan.md#marcos-de-entrega).

## Capabilities

### New Capabilities

- `skeleton-composition`: níveis de composição, dependências e desligamento de módulos.
- `product-web-shell`: autenticação, espaço e experiência Web comum.
- `domain-agent-runtime`: sessões DSH, ferramentas de domínio e reconciliação das ações.
- `optional-product-services`: arquivos privados, jobs, revisão e notificações.
- `reference-domain-proof`: prova de composição, reuso e ações compartilhadas com fixtures neutras.

### Modified Capabilities

Nenhuma; não há especificações principais vigentes.

## Impact

Novo workspace de aplicação em `apps/` e `packages/`, persistência PostgreSQL, runtime DSH versionado, fixtures e testes Web. O catálogo planejado está em [docs/architecture/packages.md](../../../../docs/architecture/packages.md). Ficam fora os módulos de genealogia e trading (mesmo sintéticos), corretora real, ordens, OCR/GEDCOM, publicação de código pelo agente de produção e operação dshcloud.
