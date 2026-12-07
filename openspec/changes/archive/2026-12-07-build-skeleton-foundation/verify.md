# Verificação — build-skeleton-foundation

## Candidate

f2678318635a04f49ab6085c7c818f85e4260ac64e3457f415ecf3d48dd5e5db

## Mandatory checks

- [x] structural
- [x] tests
- [x] review

## Overall Decision

- [x] PASS

## Evidências e limites

- **Estrutura:** `openspec validate build-skeleton-foundation --strict`, `bridge_guard.py planning`, conferência dos 81 caminhos do [manifesto](candidate-manifest.json) e `git diff --check`. Base e HEAD: `18dcfd13e5289de040c34c57aed4eb1956731777`. O OpenSpec registra 11/11 tarefas.
- **Execução local:** TypeScript passou; Vitest 25/25 e Playwright no Chrome 9/9 em Bubblewrap sem rede externa. O starter aplicou a migration 002 a um banco já migrado até 001; o Worker CLI criou uma sessão e confirmou seu histórico. O build Vite passou. A instalação congelada e `pnpm peers check` passaram para o lockfile de SHA-256 `0ce7a9c1483402f58c47dc3570642128f12f11fc997565cc147cedd1bc9d9f2a`.
- **Revisão:** a revisão integrada `ses_dae7eacedffeZ6wUUrnQoHDfUQ` retornou ADJUST no candidato `90e68f3f998093c5059f7fff648c3dba7fd65ef23b09d953f8511646f5635704`. A revisão sucessora `ses_dae6f6e3cffeEuEP3RO40dpvCt` conferiu o digest acima antes e depois, aprovou R1–R3 em conformidade e qualidade e executou 5/5 testes de runtime e 1/1 teste de recibos em sandbox. Inspecionou as regressões de navegador; a execução do Chrome foi da sessão principal.
- **Cenários:** [evidence.json](evidence.json) vincula RED, GREEN e os pares de regra e cenário às tarefas. R1/R2 têm regressões de rejeição definitiva, perda de resposta, repetição do mesmo comando e turno incerto sem reenvio. R3 cobre interrupção antes e depois da admissão, o mesmo ID e a não duplicação da entrada, além da recusa de recriar histórico antes confirmado.
- **Compatibilidade:** DSH e SDK `0.2.3-alpha.3`, Cordis `4.2.0-alpha.2`, Node `24.23.0`. A prova usa PostgreSQL 16 descartável, fixtures neutras e um modelo roteirizado. A chave da edição manual fica disponível enquanto o editor estiver aberto; não há garantia de continuidade dessa chave após fechar a página. A verificação de arquivos é estrutural e mínima, não sanitização; a prova positiva automatizada de upload usou PNG. Não houve validação com provedor externo ou em produção.
