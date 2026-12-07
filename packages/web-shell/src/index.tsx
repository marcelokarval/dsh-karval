import React, { type ReactNode } from 'react'
import './shell.css'

export interface ShellSpace { id: string; name: string }
export interface ShellContribution { id: string; label: string }

interface ShellProps {
  user: { name: string; email: string }
  spaces: ShellSpace[]
  spaceId: string
  contributions: ShellContribution[]
  activeModule: string
  onSpace: (id: string) => void
  onModule: (id: string) => void
  onLogout: () => void
  children: ReactNode
  agent: ReactNode
}

export function StarterShell(props: ShellProps) {
  return <div className="starter">
    <a className="skip" href="#workspace">Ir para a área de trabalho</a>
    <header className="masthead">
      <div className="brand"><span aria-hidden="true">K</span><strong>dsh-karval</strong></div>
      <label className="workspace-select">Espaço ativo
        <select value={props.spaceId} onChange={event => props.onSpace(event.target.value)}>
          {!props.spaces.length && <option value="">Sem espaços atribuídos</option>}
          {props.spaces.map(space => <option value={space.id} key={space.id}>{space.name}</option>)}
        </select>
      </label>
      <div className="account">
        <div><strong>{props.user.name}</strong><small>{props.user.email}</small></div>
        <button onClick={props.onLogout}>Sair</button>
      </div>
    </header>
    <div className="workspace-grid">
      <nav aria-label="Módulos" className="modules">
        <h2>Módulos</h2>
        {props.contributions.length ? props.contributions.map(module => <button key={module.id}
          aria-current={props.activeModule === module.id ? 'page' : undefined}
          onClick={() => props.onModule(module.id)}>{module.label}</button>) : <p>Nenhum módulo ativo.</p>}
      </nav>
      <main id="workspace" className="workspace-main">{props.children}</main>
      <aside className="agent-panel" aria-labelledby="agent-heading">
        <h2 id="agent-heading">Agente</h2>
        {props.agent}
      </aside>
    </div>
  </div>
}
