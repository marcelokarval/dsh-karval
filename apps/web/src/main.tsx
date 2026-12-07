import React, { useEffect, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { StarterShell, type ShellSpace } from '@dsh-karval/web-shell'
import { readJson, readReceipt, RequestError, sendJson, type Contribution, type Receipt, type Revision } from './compositions.ts'

interface Profile { user: { name: string; email: string }; spaces: ShellSpace[] }
interface AgentState { configured: boolean; tools: string[] }

function Login({ onLogin }: { onLogin: () => Promise<void> }) {
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    setError('')
    setPending(true)
    try {
      await sendJson('/api/auth/sign-in/email', { email: data.get('email'), password: data.get('password') })
      await onLogin()
    } catch { setError('Não foi possível entrar. Confira os dados e tente novamente.') }
    finally { setPending(false) }
  }
  return <main className="login">
    <p className="eyebrow">dsh-karval</p>
    <h1>Entre no seu espaço</h1>
    <form onSubmit={submit}>
      <label>E-mail<input name="email" type="email" required autoComplete="username" /></label>
      <label>Senha<input name="password" type="password" required autoComplete="current-password" /></label>
      <button type="submit" disabled={pending}>{pending ? 'Entrando…' : 'Entrar'}</button>
      {error && <p role="alert">{error}</p>}
    </form>
  </main>
}

interface PendingEdit { key: string; objectId: string; expectedRevision: number; value: string }

function RecordEditor({ scope, endpoint, label, confirmed }: { scope: string; endpoint: string; label: string; confirmed?: Receipt }) {
  const [record, setRecord] = useState<Revision>()
  const [draft, setDraft] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [pendingEdit, setPendingEdit] = useState<PendingEdit>()
  const [receipt, setReceipt] = useState<Receipt>()
  useEffect(() => {
    const abort = new AbortController()
    readJson<Revision>(endpoint, { signal: abort.signal }).then(result => {
      if (!abort.signal.aborted) { setRecord(result); setDraft(result.value) }
    }).catch(() => { if (!abort.signal.aborted) setError('Registro indisponível.') })
    return () => abort.abort()
  }, [endpoint, confirmed])

  function confirm(result: Receipt) {
    setRecord(result)
    setDraft(result.value)
    setReceipt(result)
    setPendingEdit(undefined)
    setError('')
  }

  async function reconcile(command: PendingEdit) {
    try {
      confirm(await readReceipt(scope, command.key))
    } catch {
      setError('A alteração ainda não foi confirmada. Consulte o recibo ou tente o mesmo comando.')
    }
  }

  async function apply(command: PendingEdit) {
    setPendingEdit(command)
    setSaving(true)
    setReceipt(undefined)
    setError('')
    try {
      confirm(await sendJson<Receipt>(`${endpoint}/command`, command))
    } catch (failure) {
      if (failure instanceof RequestError && failure.statusCode === 409) {
        setPendingEdit(undefined)
        setError('O registro mudou. Consulte a revisão atual antes de salvar de novo.')
        try { setRecord(await readJson<Revision>(endpoint)) } catch { setRecord(undefined) }
      } else {
        await reconcile(command)
      }
    } finally { setSaving(false) }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!record || pendingEdit || saving) return
    void apply({ key: crypto.randomUUID(), objectId: record.objectId, expectedRevision: record.revision, value: draft })
  }

  return <section>
    <p className="eyebrow">Registro do espaço</p><h1>{label}</h1>
    {record && <form onSubmit={save}>
      <p role="status">Revisão {record.revision}</p>
      <label>Valor do registro<textarea value={draft} onChange={event => setDraft(event.target.value)} maxLength={4096} disabled={!!pendingEdit} /></label>
      <button type="submit" disabled={saving || !!pendingEdit}>Salvar valor</button>
    </form>}
    {pendingEdit && !saving && <div>
      <button onClick={() => { setSaving(true); void reconcile(pendingEdit).finally(() => setSaving(false)) }}>Consultar recibo da edição</button>
      <button onClick={() => { void apply(pendingEdit) }}>Tentar a mesma alteração</button>
    </div>}
    {receipt && <p role="status">Alteração confirmada · revisão {receipt.revision} <small>Recibo {receipt.id}</small></p>}
    {error && <p role="alert">{error}</p>}
  </section>
}

function AgentPanel({ scope, state, onConfirm }: { scope: string; state?: AgentState; onConfirm: (receipt: Receipt) => void }) {
  const [session, setSession] = useState<string>()
  const [input, setInput] = useState('')
  const [text, setText] = useState('')
  const [receipt, setReceipt] = useState<Receipt>()
  const [pending, setPending] = useState(false)
  const [pendingReceipt, setPendingReceipt] = useState<string>()
  const [error, setError] = useState('')

  async function checkReceipt(key: string) {
    try {
      const result = await readReceipt(scope, key)
      setReceipt(result)
      setPendingReceipt(undefined)
      setError('')
      onConfirm(result)
    } catch {
      setPendingReceipt(key)
      setError('Ainda sem recibo confirmado para esta ação.')
    }
  }

  async function send(event: FormEvent) {
    event.preventDefault()
    if (!input.trim() || pending || pendingReceipt) return
    setPending(true)
    setError('')
    setText('')
    setReceipt(undefined)
    const key = crypto.randomUUID()
    try {
      const id = session ?? (await sendJson<{ sessionId: string }>(`${scope}/agent/sessions`, {})).sessionId
      setSession(id)
      try {
        const result = await sendJson<{ response: string; commandOutcome: 'none' | 'rejected' | 'reconcile' }>(`${scope}/agent/sessions/${id}/turns`, { input, key })
        setInput('')
        if (result.commandOutcome === 'rejected') {
          setError('O domínio recusou a alteração. Consulte a revisão atual.')
        } else {
          setText(result.response)
          if (result.commandOutcome === 'reconcile') await checkReceipt(key)
        }
      } catch {
        setError('O agente não concluiu a solicitação.')
        if (state?.tools.length) await checkReceipt(key)
      }
    } catch { setError('Agente indisponível.') }
    finally { setPending(false) }
  }

  if (!state) return <p>Consultando o agente…</p>
  if (!state.configured) return <p>Agente indisponível.</p>
  return <>
    <p>Envie uma mensagem para iniciar uma sessão no espaço ativo.</p>
    <form onSubmit={send}>
      <label>Mensagem para o agente<textarea value={input} onChange={event => setInput(event.target.value)} maxLength={12000} required /></label>
      <button type="submit" disabled={pending || !!pendingReceipt}>{pending ? 'Processando…' : 'Enviar ao agente'}</button>
    </form>
    {error && <p role="alert">{error}</p>}
    {pendingReceipt && <button onClick={() => { void checkReceipt(pendingReceipt) }}>Consultar recibo</button>}
    {receipt && <p role="status">Ação confirmada · revisão {receipt.revision} <small>Recibo {receipt.id}</small></p>}
    {text && <p>{text}</p>}
  </>
}

function Workspace({ profile, spaceId, setSpace, onLogout }: {
  profile: Profile; spaceId: string; setSpace: (value: string) => void; onLogout: () => void
}) {
  const [contributions, setContributions] = useState<Contribution[]>([])
  const [moduleId, setModuleId] = useState('')
  const [agent, setAgent] = useState<AgentState>()
  const [receipt, setReceipt] = useState<Receipt>()
  const [status, setStatus] = useState(spaceId ? 'loading' : '')
  const scope = `/api/spaces/${encodeURIComponent(spaceId)}`
  useEffect(() => {
    if (!spaceId) return
    const abort = new AbortController()
    const options = { signal: abort.signal }
    readJson<{ contributions: Contribution[] }>(`${scope}/composition`, options).then(result => {
      if (!abort.signal.aborted) {
        setContributions(result.contributions)
        setModuleId(result.contributions[0]?.id ?? '')
        setStatus('')
      }
    }).catch(() => { if (!abort.signal.aborted) setStatus('error') })
    readJson<AgentState>(`${scope}/agent`, options).then(result => {
      if (!abort.signal.aborted) setAgent(result)
    }).catch(() => { if (!abort.signal.aborted) setAgent({ configured: false, tools: [] }) })
    return () => abort.abort()
  }, [scope, spaceId])

  const module = contributions.find(item => item.id === moduleId)
  return <StarterShell user={profile.user} spaces={profile.spaces} spaceId={spaceId} activeModule={moduleId}
    contributions={contributions} onSpace={setSpace} onModule={setModuleId} onLogout={onLogout}
    agent={spaceId ? <AgentPanel scope={scope} state={agent} onConfirm={setReceipt} /> : <p>Agente indisponível.</p>}>
    {status === 'loading' ? <p role="status">Carregando espaço…</p> : status === 'error' ? <p role="alert">Não foi possível carregar o espaço.</p> : module?.kind === 'revision-editor'
      ? <RecordEditor key={module.id} scope={scope} endpoint={`${scope}/modules/${module.id}`} label={module.label} confirmed={receipt} />
      : <section><p className="eyebrow">Área de trabalho</p><h1>{profile.spaces.find(space => space.id === spaceId)?.name ?? 'Sem espaço ativo'}</h1>
        <p>Nenhum módulo neste espaço.</p></section>}
  </StarterShell>
}

function App() {
  const [profile, setProfile] = useState<Profile | null>()
  const [spaceId, setSpace] = useState('')
  const [error, setError] = useState('')
  function show(next: Profile) { setProfile(next); setSpace(next.spaces[0]?.id ?? '') }
  useEffect(() => {
    const abort = new AbortController()
    readJson<Profile>('/api/profile', { signal: abort.signal }).then(next => { if (!abort.signal.aborted) show(next) })
      .catch(failure => {
        if (abort.signal.aborted) return
        if (failure instanceof RequestError && failure.statusCode === 401) setProfile(null)
        else setError('A área de trabalho está indisponível.')
      })
    return () => abort.abort()
  }, [])
  async function logout() {
    try { await sendJson('/api/auth/sign-out', {}); setProfile(null) }
    catch { setError('Não foi possível encerrar a sessão.') }
  }
  return <>
    {error && <p role="alert">{error}</p>}
    {profile === undefined ? (error ? null : <p role="status">Consultando sessão…</p>) : profile === null
      ? <Login onLogin={async () => show(await readJson<Profile>('/api/profile'))} />
      : <Workspace key={spaceId} profile={profile} spaceId={spaceId} setSpace={setSpace} onLogout={() => { void logout() }} />}
  </>
}

createRoot(document.getElementById('root')!).render(<App />)
