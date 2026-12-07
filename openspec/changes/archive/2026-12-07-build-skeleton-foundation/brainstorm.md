# Exploração do desenho

**Superpowers:** a capacidade `superpowers:brainstorming` foi invocada no OpenCode com o nome nativo `brainstorming`. A conversa confirmou o recorte antes desta proposta; decisões técnicas novas são recomendações para revisão, não autorizações de execução.

## Decisões reaproveitadas

- O produto nasce no nível Web: login, perfil, sidebar, header, área principal e painel de agente. Os níveis Cordis e Worker DSH também devem ser consumíveis isoladamente. Se o produto só precisa de processamento, montar o Web inteiro seria acoplamento desnecessário.
- Interface e agente atuam sobre o mesmo objeto de domínio. Se o usuário move uma âncora depois que a IA a leu, uma gravação sobre a versão antiga não pode mover silenciosamente a nova âncora. Se a versão continua atual e a edição é autorizada, a operação pode ser aplicada sem impor aprovação manual a toda mudança.
- Genealogia e mesa de mercado são controles de reuso. Certidão e vínculo testam evidência e revisão; candles e desenho testam edição nos dois sentidos. Nenhum domínio entra no núcleo. A decisão está documentada em [recorte do skeleton](../../../../docs/architecture/skeleton.md).

## Alternativas

1. **Compor sobre o DSH Web completo:** máxima reutilização da UI nativa, mas exige substituir dependências e entradas administrativas para obter um aplicativo de produto.
2. **Shell próprio + SDK oficial do DSH:** preserva o motor upstream e deixa identidade, experiência e dados sob posse do produto. Caminho escolhido na conversa.
3. **Extrair e manter um fork do DSH:** dá controle da distribuição física; troca o risco de composição pelo custo de manutenção e upgrade. Só reavaliar se uma medição mostrar restrição que a composição não atende.

## Proposta de concretização

Monorepo TypeScript com pnpm, React/Vite, API Fastify e PostgreSQL; Better Auth é a proposta para identidade local. Usar perfis explícitos, SDK em stdio e módulos sintéticos. Armazenamento privado, jobs, revisão e notificações são pacotes selecionáveis; GEDCOM, OCR, Pepperstone e integração de produção com dshcloud ficam fora. Não há comportamento existente no repositório a migrar.

## Refinamento autorizado após revisão do plano

Separar três marcos: compositor verificável, starter Web demonstrável sem domínio e reuso comprovado com dois domínios. Antecipar a homologação do pin DSH/Cordis sem banco ou UI. A resolução não inclui dependência omitida silenciosamente: entrada explícita válida monta; entrada incompleta falha antes de ativar. O Web vazio tem entrada e prova próprias antes das referências. Decompor os quatro serviços opcionais: a decisão pendente sobre upload não bloqueia jobs, revisão ou notificações. Centralizar alterações de dependências e separar recursos de teste por tarefa para permitir trabalho independente. A autorização desta revisão não aprovou a política de upload D4 nem iniciou a implementação.

## Decisão posterior de escopo — 2026-12-07

O usuário confirmou que a entrega atual termina no skeleton completo. Genealogia e trading entram depois, em mudanças próprias. Isso substitui o uso desses dois módulos como gates do skeleton. Os IDs 1.6 e 1.7 foram retirados antes de qualquer execução e não serão reutilizados nesta mudança; a 1.8 comprova o reuso com fixtures neutras. O usuário autorizou a frente 1.9, sem autorizar o início de suas sucessoras.
