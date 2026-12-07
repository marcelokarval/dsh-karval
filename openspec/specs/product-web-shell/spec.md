# product-web-shell Specification

## Purpose

Definir a identidade, os espaços e o shell Web comum, inclusive o uso manual quando o agente está indisponível.

## Requirements

### Requirement: Identidade e espaço do produto
O Web Starter SHALL oferecer login, logout, perfil e espaço ativo. O backend SHALL resolver a associação no servidor antes de ler ou alterar objetos, arquivos ou sessões de agente. Origem: recorte de produto acordado; a seleção da interface não é autorização.

Rule: BR-SK-IDENTITY
Decision: approved

#### Scenario: Conta autorizada
Scenario ID: AC-SK-IDENTITY-ALLOW
- **WHEN** uma conta autenticada abre um recurso no espaço de que é membro e dispõe da permissão exigida
- **THEN** a operação é permitida e a UI mostra o espaço e o perfil da conta

#### Scenario: Mesmo objeto fora do escopo
Scenario ID: AC-SK-IDENTITY-DENY
- **WHEN** uma segunda conta usa a referência de um recurso ou sessão do primeiro espaço, sem associação autorizada
- **THEN** API, acesso a arquivos e chamadas do agente recusam sem devolver dados nem registrar alteração de domínio

### Requirement: Shell reutilizável e modo manual
O Web Starter SHALL apresentar header, sidebar, navegação, área principal e painel de agente. O navegador SHALL continuar oferecendo ações manuais autorizadas enquanto o agente não está disponível.

Rule: BR-SK-WEB
Decision: approved

#### Scenario: Aplicação sem módulo
Scenario ID: AC-SK-WEB-EMPTY
- **WHEN** uma conta entra no Web Starter sem domínio instalado
- **THEN** ela chega ao shell autenticado com perfil e espaço, estado vazio explícito, sem navegação, rotas ou tools de domínio e sem a tool de qualificação

#### Scenario: Ação de teste confirmada antes dos domínios
Scenario ID: AC-SK-WEB-RECEIPT
- **WHEN** o navegador entra na composição de teste sem módulos de negócio e pede a ação da fixture ao DSH
- **THEN** o painel mostra conclusão somente depois de ler o recibo persistido; sem fixture selecionada, essa ação não é registrada

#### Scenario: Agente indisponível
Scenario ID: AC-SK-WEB-MANUAL
- **WHEN** um módulo está ativo e o worker do agente não está disponível
- **THEN** o painel mostra indisponibilidade, sem bloquear a leitura e edição manual que o módulo oferece
