import { expect, test } from '@playwright/test'
import { useFixtures } from './fixtures/modular-starter.ts'
import { logIn, otherAccount, startScenario } from './fixtures/starter-probe.ts'

test('swaps neutral compositions and keeps the same persisted revision across UI and agent', async ({ page, browser }) => {
  test.setTimeout(155_000)
  const scenario = await startScenario({ variant: 'empty', agent: true, configure: useFixtures('records') })
  try {
    await logIn(page, scenario)
    await expect(page.getByRole('heading', { name: 'Registros' })).toBeVisible()
    await expect(page.getByRole('navigation', { name: 'Módulos' }).getByText('Notas')).toHaveCount(0)
    expect((await page.request.get(`${scenario.scopeUrl}/modules/fixture-notes`)).status()).toBe(404)
    expect((await (await page.request.get(`${scenario.scopeUrl}/agent`)).json()).tools).toEqual(['read_fixture_records', 'write_fixture_records'])

    await page.getByLabel('Mensagem para o agente').fill('atualizar revisão 0')
    await page.getByRole('button', { name: 'Enviar ao agente' }).click()
    await expect(page.getByText(/Ação confirmada · revisão 1/)).toBeVisible()
    await expect(page.getByLabel('Valor do registro')).toHaveValue('verificado pelo agente')
    await page.getByLabel('Valor do registro').fill('edição da pessoa')
    await page.getByRole('button', { name: 'Salvar valor' }).click()
    await expect(page.getByText('Revisão 2', { exact: true })).toBeVisible()
    await page.getByLabel('Mensagem para o agente').fill('consultar a revisão')
    await page.getByRole('button', { name: 'Enviar ao agente' }).click()
    await expect(page.getByText(/"objectId":"neutral".*"revision":2.*"value":"edição da pessoa"/)).toBeVisible()

    const foreign = await browser.newPage()
    try {
      await logIn(foreign, scenario, otherAccount)
      expect((await foreign.request.get(`${scenario.scopeUrl}/modules/fixture-records`)).status()).toBe(404)
      expect((await foreign.request.get(`${scenario.scopeUrl}/agent`)).status()).toBe(404)
    } finally { await foreign.close() }

    await scenario.recompose(useFixtures('notes'))
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Notas' })).toBeVisible()
    expect((await page.request.get(`${scenario.scopeUrl}/modules/fixture-records`)).status()).toBe(404)
    expect((await page.request.get(`${scenario.scopeUrl}/notifications`)).status()).toBe(404)
    await page.getByLabel('Mensagem para o agente').fill('atualizar revisão 0')
    await page.getByRole('button', { name: 'Enviar ao agente' }).click()
    await expect(page.getByText(/Ação confirmada · revisão 1/)).toBeVisible()
    expect((await (await page.request.get(`${scenario.scopeUrl}/agent`)).json()).tools).toEqual(['read_fixture_notes', 'write_fixture_notes'])

    await scenario.recompose(useFixtures('records'))
    await page.reload()
    await expect(page.getByLabel('Valor do registro')).toHaveValue('edição da pessoa')
    await expect(page.getByText('Revisão 2', { exact: true })).toBeVisible()
  } finally { await scenario.close() }
})

test('registers optional services only in the selected composition', async ({ page }) => {
  const scenario = await startScenario({ variant: 'empty', configure: useFixtures('records') })
  try {
    await logIn(page, scenario)
    const headers = { origin: scenario.origin, 'content-type': 'image/png' }
    const rejected = await page.request.post(`${scenario.scopeUrl}/files`, { headers, data: Buffer.from('not a png') })
    expect(rejected.status()).toBe(415)
    expect((await scenario.db.query('SELECT id FROM durable_job')).rowCount).toBe(0)
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a41sAAAAASUVORK5CYII=', 'base64')
    const attached = await page.request.post(`${scenario.scopeUrl}/files`, { headers, data: png })
    expect(attached.status()).toBe(201)
    const { file, job } = await attached.json()
    expect(job.state).toBe('pending')
    const download = await page.request.get(`${scenario.scopeUrl}/files/${file.id}`)
    expect(await download.body()).toEqual(png)
    expect(await (await page.request.get(`${scenario.scopeUrl}/notifications`)).json()).toMatchObject([{ title: 'Arquivo recebido' }])

    const approvalHeaders = { origin: scenario.origin }
    const proposalResponse = await page.request.post(`${scenario.scopeUrl}/reviews`, { headers: approvalHeaders,
      data: { objectRevision: 0, value: 'proposta revisada' } })
    expect(proposalResponse.status()).toBe(201)
    const proposal = await proposalResponse.json()
    const approved = await page.request.post(`${scenario.scopeUrl}/reviews/${proposal.id}/approve`, {
      headers: approvalHeaders, data: { revision: proposal.revision },
    })
    expect(await approved.json()).toMatchObject({ state: 'approved', receipt: { revision: 1 } })
    await page.reload()
    await expect(page.getByLabel('Valor do registro')).toHaveValue('proposta revisada')
  } finally { await scenario.close() }
})
