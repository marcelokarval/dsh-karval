# Como um produto entra no skeleton

A estrutura está no [catálogo](../architecture/packages.md); os comandos estão no [guia de execução local](run-skeleton.md). Os cenários de aceite ficam na [mudança OpenSpec](../../openspec/changes/build-skeleton-foundation/proposal.md).

1. Escolha a composição: Cordis para serviços modulares; Worker DSH para execução de agentes; Web Starter para interface com conta, espaço e agente.
2. Declare no manifesto as páginas, serviços e tools do domínio e os pacotes opcionais consumidos. O shell não precisa saber o que uma certidão ou uma âncora de preço significa.
3. Faça UI e tool usarem o mesmo comando do domínio. Passe o objeto em foco por referência; o servidor resolve o espaço, aplica autorização, verifica a revisão e devolve um recibo depois de persistir.
4. Verifique presença e ausência. Com o módulo ativo, prove a jornada completa; desativado, verifique que suas rotas e tools não estão registradas. Repita com outro espaço e com o agente indisponível.

Para um exemplo executável, acompanhe a [fixture de registros](../../tests/e2e/fixtures/records.ts) e a [fixture de notas](../../tests/e2e/fixtures/notes.ts). Ambas usam os contratos do `createStarterApi`, as contribuições Web publicadas pela API e o mesmo adaptador SDK. O módulo fornece a operação autorizada de domínio; o adaptador fornece a sessão e entrega a chamada. O navegador lê o recibo da API para confirmar uma mutação.

## Exemplos de fronteira

- **Genealogia:** pacote registra Árvore, Fontes e Revisões. Um vínculo proposto carrega referência à fonte; o revisor decide e o domínio confirma a mudança.
- **Mercado:** pacote registra a mesa e suas ferramentas de desenho. A sessão recebe símbolo, timeframe e referência do desenho. Se o operador arrasta a ponta da linha, a próxima leitura do agente encontra a revisão salva.

Esses módulos são exemplos de produtos futuros. O primeiro aceite usa fixtures neutras, fora do perfil padrão. Instalação e operação no dshcloud também não fazem parte desse aceite.
