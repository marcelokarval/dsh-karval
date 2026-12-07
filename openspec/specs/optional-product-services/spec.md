# optional-product-services Specification

## Purpose

Definir os contratos selecionáveis de arquivos privados, jobs, revisão versionada e notificações por espaço.

## Requirements

### Requirement: Arquivos privados opcionais
O starter SHALL disponibilizar arquivos privados como pacote selecionável. A política inicial admite PDF, PNG e JPEG de até 10 MiB, com validação de conteúdo no servidor, armazenamento privado e leitura autenticada como anexo.

Rule: BR-SK-OPTIONAL
Decision: approved

#### Scenario: Arquivo compatível e autorizado
Scenario ID: AC-SK-OPTIONAL-FILE
- **WHEN** um membro autorizado envia um PDF, PNG ou JPEG válido de até 10 MiB
- **THEN** a API guarda o original em armazenamento privado, retorna um identificador e permite leitura autorizada como anexo

#### Scenario: Arquivo excede limite ou formato
Scenario ID: AC-SK-OPTIONAL-REJECT
- **WHEN** um arquivo mede mais de 10 MiB ou o conteúdo não corresponde a um formato aceito pelo servidor
- **THEN** a API rejeita antes de publicar uma referência de fonte ou criar um job correspondente

### Requirement: Jobs persistidos opcionais
O starter SHALL disponibilizar jobs persistidos como pacote selecionável. A recuperação MUST reconciliar um efeito persistido antes de repetir trabalho. A decisão separa o estado da execução do efeito confirmado no domínio.

Rule: BR-SK-JOBS
Decision: approved

#### Scenario: Trabalho interrompido
Scenario ID: AC-SK-OPTIONAL-JOB
- **WHEN** um job é interrompido depois de um efeito persistido, mas antes da marcação de conclusão
- **THEN** a retomada confirma o estado pelo recibo existente, sem repetir o efeito e sem exigir o módulo de notificações

#### Scenario: Trabalho ainda sem recibo
Scenario ID: AC-SK-JOBS-NO-RECEIPT
- **WHEN** o reconciliador não consegue confirmar o efeito de uma tentativa interrompida
- **THEN** não marca o job como concluído; qualquer repetição autorizada utiliza a mesma chave de operação

### Requirement: Revisão versionada opcional
O starter SHALL disponibilizar revisão como pacote selecionável. A aprovação é vinculada à versão da proposta e a alteração continua sujeita à autoridade do domínio. A decisão preserva a fronteira entre revisar e persistir.

Rule: BR-SK-REVIEW
Decision: approved

#### Scenario: Revisão desatualizada
Scenario ID: AC-SK-OPTIONAL-REVIEW
- **WHEN** o aprovador confirma uma proposta sobre uma revisão que o objeto já deixou de ter
- **THEN** a aprovação não muda o objeto e a interface solicita rever a proposta atualizada

#### Scenario: Aprovação vigente
Scenario ID: AC-SK-REVIEW-ALLOW
- **WHEN** um aprovador autorizado aceita proposta na revisão atual e o domínio valida a alteração
- **THEN** o domínio emite um recibo para a alteração, mesmo sem notificações ativadas

### Requirement: Notificações internas opcionais
O starter SHALL disponibilizar notificações internas como pacote selecionável. A projeção aplica autorização por espaço e só apresenta eventos confirmados. Desligar a projeção não altera jobs, decisões ou efeitos já confirmados.

Rule: BR-SK-NOTIFICATIONS
Decision: approved

#### Scenario: Evento confirmado visível
Scenario ID: AC-SK-NOTIFICATIONS-ALLOW
- **WHEN** o pacote está ativo e recebe evento confirmado de um espaço autorizado ao leitor
- **THEN** a notificação fica visível de acordo com a permissão daquele espaço

#### Scenario: Evento não autorizado ou pacote desligado
Scenario ID: AC-SK-NOTIFICATIONS-DENY
- **WHEN** o leitor pertence a outro espaço ou a composição não seleciona notificações
- **THEN** nenhum evento fica disponível para aquele leitor e o efeito original permanece inalterado
