import { expect, test } from '@playwright/test'
import { logIn, startScenario } from './fixtures/starter-probe.ts'

test('starter vazio faz login e não publica rotas ou ferramentas da fixture', async ({ page }) => {
  const scenario = await startScenario({ variant: 'empty' })
  try {
    await logIn(page, scenario)
    await expect(page.getByText('Nenhum módulo neste espaço.')).toBeVisible()
    expect((await (await page.request.get(`${scenario.scopeUrl}/agent`)).json()).tools).toEqual([])
    expect((await page.request.get(`${scenario.scopeUrl}/modules/starter-probe`)).status()).toBe(404)
  } finally { await scenario.close() }
})

test('tool do DSH produz recibo persistido visível sem módulo de negócio', async ({ page }) => {
  const scenario = await startScenario({ variant: 'probe', agent: true })
  try {
    await logIn(page, scenario)
    await page.getByRole('textbox', { name: 'Mensagem para o agente' }).fill('diagnóstico')
    await page.getByRole('button', { name: 'Enviar ao agente' }).click()
    await expect(page.getByText(/Ação confirmada · revisão 1/)).toBeVisible()
    await expect(page.getByLabel('Valor do registro')).toHaveValue('verificado pelo agente')
  } finally { await scenario.close() }
})

test('edição manual continua funcional quando o agente está indisponível', async ({ page }) => {
  const scenario = await startScenario({ variant: 'probe' })
  try {
    await logIn(page, scenario)
    await expect(page.getByText('Agente indisponível.')).toBeVisible()
    await page.getByLabel('Valor do registro').fill('mudança manual')
    await page.getByRole('button', { name: 'Salvar valor' }).click()
    await expect(page.getByText('Revisão 1', { exact: true })).toBeVisible()
    await page.reload()
    await expect(page.getByLabel('Valor do registro')).toHaveValue('mudança manual')
  } finally { await scenario.close() }
})

test('rejeição definitiva de uma revisão antiga permite um novo turno de leitura', async ({ page }) => {
  const scenario = await startScenario({ variant: 'probe', agent: true })
  try {
    await logIn(page, scenario)
    await page.getByLabel('Valor do registro').fill('revisão escrita pela pessoa')
    await page.getByRole('button', { name: 'Salvar valor' }).click()
    await expect(page.getByText('Revisão 1', { exact: true })).toBeVisible()

    const message = page.getByRole('textbox', { name: 'Mensagem para o agente' })
    const send = page.getByRole('button', { name: 'Enviar ao agente' })
    await message.fill('alterar a revisão 0')
    await send.click()
    await expect(page.getByText('O domínio recusou a alteração. Consulte a revisão atual.')).toBeVisible({ timeout: 15_000 })
    const receipts = await scenario.db.query('SELECT id FROM domain_receipt')
    expect(receipts.rowCount).toBe(1)

    await message.fill('consultar a revisão atual')
    await expect(send).toBeEnabled()
    await send.click()
    await expect(page.getByText(/"revision":1,"value":"revisão escrita pela pessoa"/)).toBeVisible()
    await expect(page.getByLabel('Valor do registro')).toHaveValue('revisão escrita pela pessoa')
  } finally { await scenario.close() }
})

test('perda da resposta de uma edição confirmada reconcilia o recibo original', async ({ page }) => {
  const scenario = await startScenario({ variant: 'probe' })
  try {
    await logIn(page, scenario)
    let originalId: string | undefined
    await page.route('**/modules/starter-probe/command', async route => {
      const response = await route.fetch()
      expect(response.ok()).toBe(true)
      originalId = (await response.json()).id
      await route.abort()
    }, { times: 1 })
    await page.getByLabel('Valor do registro').fill('confirmado antes da perda')
    await page.getByRole('button', { name: 'Salvar valor' }).click()
    const status = page.getByText(/Alteração confirmada · revisão 1/)
    await expect(status).toBeVisible({ timeout: 15_000 })
    expect(originalId).toBeTruthy()
    await expect(status).toContainText(originalId!)
    expect((await scenario.db.query('SELECT id FROM domain_receipt')).rows).toEqual([{ id: originalId }])
    await expect(page.getByText('Revisão 1', { exact: true })).toBeVisible()
  } finally { await scenario.close() }
})

test('repetir uma edição incerta preserva o conteúdo e a chave do envio original', async ({ page }) => {
  const scenario = await startScenario({ variant: 'probe' })
  try {
    await logIn(page, scenario)
    const commands: unknown[] = []
    await page.route('**/modules/starter-probe/command', async route => {
      commands.push(route.request().postDataJSON())
      if (commands.length === 1) return route.abort()
      await route.continue()
    })
    await page.getByLabel('Valor do registro').fill('valor a recuperar')
    await page.getByRole('button', { name: 'Salvar valor' }).click()
    await expect(page.getByRole('button', { name: 'Salvar valor' })).toBeDisabled()
    await page.getByRole('button', { name: 'Tentar a mesma alteração' }).click()
    await expect(page.getByText(/Alteração confirmada · revisão 1/)).toBeVisible()
    expect(commands).toHaveLength(2)
    expect(commands[0]).toEqual(commands[1])
    expect((await scenario.db.query('SELECT id FROM domain_receipt')).rowCount).toBe(1)
  } finally { await scenario.close() }
})

test('um turno incerto sem recibo continua protegido contra reenvio', async ({ page }) => {
  const scenario = await startScenario({ variant: 'probe', agent: true })
  try {
    await logIn(page, scenario)
    const routePattern = '**/agent/sessions/*/turns'
    await page.route(routePattern, route => route.abort(), { times: 1 })
    const message = page.getByRole('textbox', { name: 'Mensagem para o agente' })
    await message.fill('alterar revisão 0')
    const send = page.getByRole('button', { name: 'Enviar ao agente' })
    await send.click()
    await expect(page.getByText('Ainda sem recibo confirmado para esta ação.')).toBeVisible()
    await expect(send).toBeDisabled()
    await page.getByRole('button', { name: 'Consultar recibo' }).click()
    await expect(send).toBeDisabled()
    expect((await scenario.db.query('SELECT id FROM domain_receipt')).rowCount).toBe(0)
  } finally { await scenario.close() }
})
