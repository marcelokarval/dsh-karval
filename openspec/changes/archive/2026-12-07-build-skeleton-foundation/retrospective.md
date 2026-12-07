# Retrospectiva — build-skeleton-foundation

## Evidências

- **Candidato:** `f2678318635a04f49ab6085c7c818f85e4260ac64e3457f415ecf3d48dd5e5db`; base e HEAD `18dcfd13e5289de040c34c57aed4eb1956731777`, branch local `docs/plan-skeleton-foundation`.
- **Validação:** 11/11 tarefas; 25/25 Vitest e 9/9 Playwright no Chrome. TypeScript, build Vite, execução do Worker local, upgrade de migração 001 → 002 e lockfile congelado verificados. O `bridge_guard.py verify` passou antes desta retrospectiva. Resultados vinculados no [relatório de verificação](verify.md) e em [evidence.json](evidence.json).
- **Revisão:** o candidato integrado anterior recebeu ADJUST em R1–R3. A sessão independente sucessora `ses_dae6f6e3cffeEuEP3RO40dpvCt` aprovou o delta e repetiu 6/6 testes do Worker e de recibos. As nove jornadas de navegador foram executadas pela sessão principal.

## Acertos e correções

- A qualificação antecipada do SDK permitiu usar o launcher oficial sem fork; o starter padrão pôde continuar vazio e os testes trocaram módulos neutros com o mesmo shell e adaptador.
- Os caminhos felizes não demonstravam recuperação. A revisão encontrou três lacunas: rejeição definitiva confundida com efeito incerto, perda da chave após perda da resposta e tentativa de início confundida com histórico persistido. As correções ficaram na API do agente, no editor e no supervisor do SDK; a migration 002 é aditiva. As regressões reproduzem as transições e permanecem na suíte do projeto.
- O lockfile integrado passou a fixar os plugins do Cordis na mesma linha do núcleo homologado e a API OpenTelemetry na faixa aceita pelos SDKs. Better Auth `1.7.29` preservou a política de idade do pnpm. A checagem de peers passou antes do fechamento.

## Execução

| Capacidade | Skill / mecanismo | Uso observado |
| --- | --- | --- |
| Desenho e plano | `brainstorming`, `writing-plans`, OpenSpec + `superpowers-bridge` v2 | Um plano canônico com três marcos e 11 tarefas. |
| Implementação e testes | `openspec-apply-change`, `executing-plans`, `test-driven-development` | Implementação local em sequência no checkout autorizado, com RED/GREEN registrados. |
| Revisão | `requesting-code-review`, `receiving-code-review`, revisão nativa OpenCode | Qualificação, revisão integrada e revisão sucessora em sessões distintas. |
| Fechamento local | `verification-before-completion`, `bridge_guard.py verify` | Validação do candidato e dos registros; branch mantida localmente. |

## Limites

As provas são locais e sintéticas. A recuperação da chave manual vale enquanto o editor está aberto, a retomada depende do contrato do SDK fixado, e a validação de arquivo não oferece sanitização. A suíte positiva de upload usou PNG. Provedor externo, operação em produção, promoção das specs, publicação e integração em `main` não fazem parte deste fechamento.
