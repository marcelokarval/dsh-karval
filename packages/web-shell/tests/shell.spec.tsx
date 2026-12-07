import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { StarterShell } from '../src/index.tsx'

test('presents account, empty module navigation, and independent agent access', () => {
  const markup = renderToStaticMarkup(createElement(StarterShell, {
    user: { name: 'Pessoa de teste', email: 'fixture@example.test' },
    spaces: [{ id: 'work', name: 'Meu espaço' }], spaceId: 'work',
    contributions: [], activeModule: '', onSpace: () => {}, onModule: () => {}, onLogout: () => {},
    children: createElement('p', null, 'Nenhum módulo neste espaço.'),
    agent: createElement('p', null, 'Agente indisponível.'),
  }))
  expect(markup).toContain('Pessoa de teste')
  expect(markup).toContain('Meu espaço')
  expect(markup).toContain('Nenhum módulo neste espaço.')
  expect(markup).toContain('Agente indisponível.')
  expect(markup).not.toContain('fixture-records')
})
