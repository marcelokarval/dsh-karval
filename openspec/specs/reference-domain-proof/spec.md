# reference-domain-proof Specification

## Purpose

Comprovar que os mesmos componentes do skeleton atendem a composições distintas, sem acoplar as fixtures à montagem padrão.

## Requirements

### Requirement: Reuso do mesmo starter com fixtures neutras
A entrega SHALL demonstrar o starter vazio e duas fixtures genéricas em composições exclusivas, usando o mesmo shell e adaptador DSH. As fixtures MUST estar confinadas à montagem de teste. Genealogia e trading são entregas posteriores.

Rule: BR-SK-REUSE
Decision: approved

#### Scenario: Troca de fixture com a mesma base
Scenario ID: AC-SK-REUSE-SWITCH
- **WHEN** `fixture-records` e `fixture-notes` são executadas separadamente com os mesmos pacotes comuns
- **THEN** o navegador alcança a página do módulo selecionado, sua rota responde e o agente executa a tool correspondente; o guia reproduz as composições sem alterar shell ou adaptador DSH

#### Scenario: Módulo não selecionado
Scenario ID: AC-SK-REUSE-ABSENT
- **WHEN** uma ou ambas as fixtures não são selecionadas, incluindo o perfil padrão do starter
- **THEN** menu, rotas e tools correspondentes não estão registrados, a outra fixture permanece utilizável se selecionada, os dados persistidos não são apagados e o perfil padrão não expõe fixtures

#### Scenario: Pessoa e agente leem a revisão confirmada
Scenario ID: AC-SK-REUSE-SHARED-OBJECT
- **WHEN** a tool altera um registro sintético, a UI edita a revisão confirmada e o agente volta a consultá-la
- **THEN** UI e agente leem o mesmo ID, revisão e valor persistido; uma alteração rejeitada não é apresentada como confirmada
