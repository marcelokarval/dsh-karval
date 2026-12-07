# Executar o dsh-karval localmente

Use Node `24.23.0` para reproduzir a homologação e Corepack para selecionar o pnpm `12.3.4` do projeto. O launcher DSH e o SDK vêm do lockfile; não é necessário configurar o DSH pessoal ou instalar outro launcher. A instalação congelada valida a política de dependências do pnpm. Uma máquina sem o cache de metadados atualizado precisa alcançar o registry para esse passo.

```bash
nvm use v24.23.0
corepack pnpm install --frozen-lockfile --ignore-scripts
```

## Web Starter

Use um PostgreSQL local ou uma instância de desenvolvimento exclusiva. Informe uma `DATABASE_URL` válida para esse banco e um `KARVAL_AUTH_SECRET` de pelo menos 32 caracteres; não reutilize banco ou segredo de produção. O starter aplica as migrations transacionalmente ao iniciar. A interface dev e a API escutam somente em loopback.

```bash
export KARVAL_WEB_ORIGIN=http://127.0.0.1:5173
export KARVAL_API_PORT=4100
```

Para criar a primeira conta no banco de desenvolvimento, forneça `KARVAL_SEED_EMAIL` e `KARVAL_SEED_PASSWORD` no ambiente e execute `corepack pnpm --filter @dsh-karval/api dev:starter --seed` uma única vez. Esse comando cria a conta e um espaço; a API HTTP não registra cadastro público. Depois inicie os dois processos em terminais do projeto:

```bash
corepack pnpm --filter @dsh-karval/api dev:starter
corepack pnpm --filter @dsh-karval/web dev
```

Abra `http://127.0.0.1:5173` e entre com a conta local. O Web faz proxy de `/api` para o listener interno. Altere `KARVAL_API_PORT` nos dois processos se `4100` estiver em uso. O perfil padrão inicia sem módulos de negócio ou fixtures.

Para habilitar o agente, informe `DSH_KARVAL_STATE` com um diretório absoluto privado que possa guardar histórico de sessões. Sem modelo externo configurado, o adaptador local informa a ausência de configuração; não simula respostas de domínio. Uma rota real requer `DEEPSEEK_API_KEY` e `DSH_MODEL` explícitos. O subprocesso recebe somente as variáveis que usa, não a URL do banco. Sem `DSH_KARVAL_STATE`, o painel informa indisponibilidade e o shell permanece operacional.

## Worker sem Web

Com banco, estado e conta de desenvolvimento já criados, use os IDs reais de usuário e espaço do ambiente:

```bash
corepack pnpm --filter @dsh-karval/worker dev --user "$USER_ID" --space "$SPACE_ID" --prompt 'Olá'
```

O comando imprime o ID da sessão. Passe `--session "$SESSION_ID"` com um novo prompt para retomar; o Worker verifica o vínculo de usuário e espaço antes de iniciar. O processo SDK encerra após o turno e preserva o histórico da sessão. Um ID de outro espaço é recusado.

Se o processo parar durante o primeiro turno, o Worker confere se o histórico existe antes de usar a nova entrada. Nunca reenvia automaticamente o prompt interrompido. Se o histórico já havia sido confirmado e está indisponível, o Worker retorna uma falha em vez de iniciar histórico vazio com o mesmo ID.

## Provas de desenvolvimento

Os testes de integração usam a distribuição PostgreSQL local (`pg_config`, `initdb`, `pg_ctl`), criam um banco descartável com socket Unix privado por suíte e não exigem um serviço PostgreSQL compartilhado. As jornadas de navegador exigem Chrome já instalado; `KARVAL_BROWSER_EXECUTABLE` pode apontar para seu binário no ambiente de testes.

```bash
corepack pnpm test --no-cache --maxWorkers=1
corepack pnpm test:e2e
```

`starter.spec.ts` cobre login no starter vazio, chamada pela fixture e leitura do recibo persistido, e edição manual com o agente indisponível. `skeleton.spec.ts` troca as fixtures de registros e notas no mesmo banco e shell, verifica a revisão compartilhada, o isolamento e os serviços opcionais. Os testes usam modelo local roteirizado e dados sintéticos, sem credenciais externas. Os comandos executam a prova com as fixtures; elas não são registradas pelas entradas de produção.

Se uma tool receber uma rejeição definitiva, o painel permite uma nova leitura para conferir a revisão atual. Se perder a resposta do turno, oferece consulta do recibo e suspende novo envio enquanto o resultado estiver incerto. No editor manual, se perder a resposta, consulte o recibo original ou use **Tentar a mesma alteração**: essa opção usa a mesma chave e os mesmos dados, sem gerar uma segunda operação.

## Arquivos e limites

O serviço opcional admite PDF, PNG e JPEG até 10 MiB: a detecção do tipo e a verificação estrutural mínima acontecem no servidor, antes de gravar. Isso não sanitiza nem torna confiável o original. Os bytes ficam no PostgreSQL e são lidos por associação ao espaço, exclusivamente para download privado como anexo. A fixture cria o job de ingestão depois da admissão. Transformação de prévia e OCR pertencem ao módulo de produto que precisar deles.
