# dsh-karval

Base Web modular para construir produtos com um agente integrado, sobre [DeepSeek Harness][dsh] e [Cordis][cordis]. A interface e o agente operam sobre os mesmos objetos do produto. O domínio define quais operações existem, quem pode executá-las e o que foi efetivamente alterado.

**Estado:** projeto em fundação documental. O recorte arquitetural está definido; ainda não há aplicação executável.

## O que estamos construindo

- **Cordis:** composição de capacidades e ciclo de vida de plugins.
- **Agente:** runtime DSH com composição explícita, ferramentas de domínio e integração pelo SDK.
- **Web Starter:** login, perfil, sidebar, header, área de trabalho e painel do agente. Cada produto fornece sua navegação, páginas e regras.

O Web Starter é o ponto de partida para produtos completos. Os níveis menores também podem servir a workers e integrações. A hospedagem é separada: [dshcloud][dshcloud] é uma referência para operar instâncias isoladas.

Vamos usar dois domínios para testar a separação: **genealogia**, da certidão ao vínculo confirmado, e **mesa de mercado**, do desenho criado pela IA à releitura da âncora editada pelo trader.

## Onde começar

| Preciso de… | Consulte |
| --- | --- |
| Entender o recorte, os limites e as provas de reuso | [Arquitetura do skeleton](docs/architecture/skeleton.md) |
| Saber onde documentar uma decisão ou escrever uma spec | [Guia de documentação e especificações](docs/README.md) |
| Abrir issue, criar commit, preparar PR ou integrar uma mudança | [Contribuição](CONTRIBUTING.md) |

[dsh]: https://github.com/deepseek-ai/deepseek-harness
[cordis]: https://github.com/cordiverse/cordis
[dshcloud]: https://github.com/eskim2001/dshcloud
