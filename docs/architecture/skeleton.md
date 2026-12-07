# Recorte do skeleton

**Estado:** composições integradas em `main` para execução local, com provas sintéticas. O aceite está no [OpenSpec arquivado](../../openspec/changes/archive/2026-12-07-build-skeleton-foundation/verify.md).

Consulte o [catálogo de pacotes](packages.md), o [guia de extensão](../guides/extend-skeleton.md) e o [guia de execução](../guides/run-skeleton.md).

## Decisão

O Web Starter é a entrada padrão para um produto novo. Ele oferece um aplicativo Web com agente integrado e deixa o domínio registrar as próprias páginas, objetos e operações. Genealogia e mesa de mercado informam o recorte, mas serão implementadas em mudanças posteriores.

| Nível | Fronteira |
| --- | --- |
| Cordis | Composição, injeção de serviços, eventos e ciclo de vida. Pode sustentar uma aplicação sem agente. |
| Runtime do agente | Loader oficial do DSH, loop, modelo, sessões, ferramentas e SDK, em uma composição explícita. Pode rodar como worker sem tela. |
| Web Starter | Shell responsivo, perfil da conta, navegação, espaço ativo e painel contextual do agente. Upload privado, jobs, notificações e revisão são serviços compostos conforme a necessidade. |

## Donos dos contratos

- **Shell:** identidade de usuário e experiência comum. O painel do agente conhece o espaço e a seleção atual, sem carregar todas as informações do domínio na conversa.
- **Domínio:** fonte de verdade, autorização por objeto e operações tipadas, compartilhadas pela interface e pelo agente. O domínio confirma mutações sobre o estado atual e fornece o resultado. Se a versão mudou, a política do domínio determina a reconciliação.
- **DSH:** turnos, sessões, ferramentas e execução. O recibo de enfileiramento de uma mensagem no SDK não significa que a alteração de domínio foi aplicada.
- **Hospedagem:** provisionamento de instâncias, recursos e volumes pertence à plataforma, se necessária. [dshcloud](https://github.com/eskim2001/dshcloud) é uma referência; a compatibilidade com uma nova carga SDK precisa ser demonstrada.

Um pedido para compor uma vista com capacidades já disponíveis é diferente de um pedido para criar e instalar código. O primeiro pode ser atendido pelo agente do produto, dentro das permissões do domínio. Código novo segue o fluxo de desenvolvimento e PR.

## Escolha de composição

Começar com **shell Web do produto e integração pelo [SDK oficial do DSH](https://github.com/deepseek-ai/deepseek-harness/tree/master/packages/sdk)**. Usar [`sdk-minimal`](https://github.com/deepseek-ai/deepseek-harness/tree/master/packages/bundle/sdk-minimal) como referência de corte, não como perfil de permissões do produto. O launcher e os contratos upstream são preferíveis a um fork inicial. Reutilizar slots ou componentes do cliente Web do DSH pode ser avaliado quando tiver valor comprovado; esconder menus não equivale a remover capacidades. A árvore efetivamente montada e a distribuição física são cortes distintos.

## O que comprova o recorte

O aceite do skeleton usa composições com fixtures genéricas e uma composição vazia. No mesmo shell e integração DSH, troca-se a fixture selecionada, confirma-se a ausência das rotas e tools desligadas, e a interface e o agente leem a mesma revisão persistida. A prova inclui isolamento entre espaços e operações manuais quando o agente está indisponível.

## Exemplos para projetos posteriores

| Domínio | Jornada de referência |
| --- | --- |
| Genealogia | Enviar certidão sintética, extrair fatos com fonte, propor um vínculo, aprovar e conferir o vínculo persistido na árvore. |
| Mesa de mercado | Abrir candles, criar uma linha pelo agente, mover uma âncora no navegador e obter do agente a geometria da versão salva. [Dylan OpenCharts](https://github.com/dylanpersonguy/OpenCharts) é referência para o terminal Web; [Longsurf](https://github.com/longsurf-ai/openchart), para o contrato de objetos compartilhados com o agente. O feed Pepperstone é uma validação separada do conector. |

As jornadas acima são critérios para os respectivos produtos, não gates de aceite do skeleton.
