/* Sign in. One screen for everybody: the SchoolOS team, school admins, staff and parents.
   Where a login lands is decided in App by the kind of login. */
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff, KeyRound, LockKeyhole, Moon, School, ShieldCheck, Smartphone, Sun, UserRound } from 'lucide-react'
import { Badge, Button } from '../components/ui'
import { DEMO_CLIENT, DEMO_PASSWORD, type Account } from '../lib/data'
import { ROLE_LABEL } from '../lib/access'
import { useStore, useTheme } from '../lib/store'

const KIND_ICON = { superadmin: <ShieldCheck size={16} />, schooladmin: <School size={16} />, staff: <UserRound size={16} />, parent: <Smartphone size={16} /> }

export function LoginPage({ onSignedIn }: { onSignedIn: (account: Account) => void }) {
  const { state, actions } = useStore()
  const { resolved, setChoice } = useTheme()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  useEffect(() => { document.title = 'Sign in · SchoolOS' }, [])

  const school = (id?: string) => state.clients.find(c => c.id === id)
  const roleName = (a: Account) => (a.kind === 'staff' ? state.roles.find(r => r.id === a.roleId)?.name ?? 'Staff' : ROLE_LABEL[a.kind])
  const groups = useMemo(() => {
    const live = state.accounts.filter(a => a.active)
    const demo = school(DEMO_CLIENT)
    return [
      { title: 'SchoolOS team', sub: 'Adds client schools and decides their plan and modules', rows: live.filter(a => a.kind === 'superadmin') },
      { title: demo?.name ?? 'Demo school', sub: 'One school: its admin, staff with different roles, and a parent', rows: live.filter(a => a.clientId === DEMO_CLIENT) },
      { title: 'Other client schools', sub: 'The school admin of each school', rows: live.filter(a => a.kind === 'schooladmin' && a.clientId !== DEMO_CLIENT) },
    ].filter(g => g.rows.length > 0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.accounts, state.clients, state.roles])

  const attempt = (e: string, p: string) => {
    const result = actions.signIn(e, p)
    if (result.ok) onSignedIn(result.account)
    else setError(result.error)
  }
  const submit = (ev: FormEvent) => {
    ev.preventDefault()
    if (!email.trim() || !password) { setError('Enter your email and password.'); return }
    attempt(email, password)
  }

  return (
    <div className="login">
      <section className="login-hero">
        <div className="login-brand"><span className="brand-mark"><School size={17} /></span><span className="brand-name">SchoolOS</span></div>
        <div className="login-pitch">
          <h1>One login for the <em>whole school</em>.</h1>
          <p>Every person sees only what their job needs: the SchoolOS team runs the schools, the school admin decides what staff and parents can open.</p>
        </div>
        <ol className="login-tiers">
          <li><span><ShieldCheck size={15} /></span><div><b>SchoolOS team</b><small>Adds client schools, picks their plan and modules</small></div></li>
          <li><span><School size={15} /></span><div><b>School admin</b><small>Gives staff and parents their logins and permissions</small></div></li>
          <li><span><UserRound size={15} /></span><div><b>Staff</b><small>See only the parts their role allows</small></div></li>
          <li><span><Smartphone size={15} /></span><div><b>Parents</b><small>See their own child in the parent app</small></div></li>
        </ol>
      </section>

      <section className="login-side">
        <button className="icon-btn login-theme" onClick={() => setChoice(resolved === 'dark' ? 'light' : 'dark')} aria-label={resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>{resolved === 'dark' ? <Sun size={17} /> : <Moon size={17} />}</button>
        <div className="login-card">
          <h2>Sign in</h2>
          <p className="muted">Use the email and password your school gave you.</p>
          <form onSubmit={submit} className="stack" noValidate>
            <label className="field"><span className="label">Email</span>
              <input className="input" type="email" autoComplete="username" value={email} onChange={e => { setEmail(e.target.value); setError('') }} placeholder="you@school.test" />
            </label>
            <label className="field"><span className="label">Password</span>
              <span className="login-pass">
                <input className="input" type={show ? 'text' : 'password'} autoComplete="current-password" value={password} onChange={e => { setPassword(e.target.value); setError('') }} />
                <button type="button" className="icon-btn" onClick={() => setShow(v => !v)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <EyeOff size={16} /> : <Eye size={16} />}</button>
              </span>
            </label>
            {error && <div className="banner tone-danger" role="alert"><LockKeyhole size={15} /><span>{error}</span></div>}
            <Button variant="primary" block type="submit" icon={<ArrowRight size={16} />}>Sign in</Button>
          </form>

          <div className="login-demo">
            <div className="row-between"><span className="eyebrow">Demo logins</span><span className="small faint"><KeyRound size={12} /> Password for all: <b className="num">{DEMO_PASSWORD}</b></span></div>
            <p className="small faint">Click one to sign in. Logins live in this browser only.</p>
            {groups.map(g => (
              <div key={g.title} className="login-group">
                <div className="login-group-head"><span className="strong">{g.title}</span><small className="faint">{g.sub}</small></div>
                {g.rows.map(a => {
                  const c = school(a.clientId)
                  return (
                    <button key={a.id} type="button" className="login-acc" onClick={() => { setEmail(a.email); setPassword(DEMO_PASSWORD); attempt(a.email, a.password) }}>
                      <span className={`login-acc-icon kind-${a.kind}`}>{KIND_ICON[a.kind]}</span>
                      <span className="grow"><span className="strong">{a.name}</span><small>{a.email}</small></span>
                      <span className="login-acc-tag">{a.clientId !== DEMO_CLIENT && c ? <><small className="faint">{c.name}</small>{c.status !== 'Active' && <Badge tone={c.status === 'Paused' ? 'warn' : 'accent'}>{c.status === 'Trial' ? 'Trial' : c.status}</Badge>}</> : <Badge tone={a.kind === 'superadmin' ? 'accent' : 'neutral'}>{roleName(a)}</Badge>}</span>
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
