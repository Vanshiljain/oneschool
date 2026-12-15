/* SchoolOS Admin: the panel the SchoolOS team uses to look after client schools, plans and modules.
   It is separate from the school dashboard and has its own page layout. */
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, Bell, Building2, Check, IndianRupee, KeyRound, Layers, Lock, LogOut, Moon, Pencil, Plus, Rocket, School, ShieldCheck, Sun, Users } from 'lucide-react'
import { Badge, Button, Empty, Field, Kpi, Modal, PageHead, SearchInput, Switch, Tabs, Who } from '../components/ui'
import { DEMO_CLIENT, DEMO_PASSWORD, UNLIMITED, capText, clientPrice, diffDays, fmtShort, num, relDay, rupees, rupeesShort, schoolSlug, timeAgo, todayISO, type Client, type Plan, type Tone } from '../lib/data'
import { CORE_INCLUDES, MODULES, ROADMAP, clientHas, lowerFirst, planOf, type ModuleId } from '../lib/modules'
import { useStore, useTheme, useToast } from '../lib/store'

const STATUS_TONE: Record<Client['status'], Tone> = { Active: 'good', Trial: 'accent', Paused: 'warn' }
const priceText = (c: Client, plans: Plan[]) => (c.status === 'Trial' ? 'Free trial' : c.status === 'Paused' ? 'Paused' : rupees(clientPrice(c, plans)))
const moduleCount = (c: Client, plan: Plan) => MODULES.filter(m => clientHas(c, plan, m.id)).length

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Opens a client school's dashboard the way its school admin sees it. */
function useOpenSchool() {
  const { actions } = useStore()
  const navigate = useNavigate()
  return (id: string) => { actions.openSchool(id); navigate('/') }
}

export function ConsolePage() {
  const { state, actions, account } = useStore()
  const { resolved, setChoice } = useTheme()
  const navigate = useNavigate()
  const today = todayISO()
  const [tab, setTab] = useState<'clients' | 'plans' | 'modules'>('clients')
  const { clients, plans } = state
  useEffect(() => { document.title = 'SchoolOS Admin' }, [])

  const income = clients.reduce((a, c) => a + clientPrice(c, plans), 0)
  const paying = clients.filter(c => c.status === 'Active').length
  const trials = clients.filter(c => c.status === 'Trial').length
  const requests = clients.filter(c => c.requestedPlan).length
  const renewing = clients.filter(c => c.status === 'Active' && diffDays(c.renewsOn, today) <= 7).length
  const students = clients.filter(c => c.status !== 'Paused').reduce((a, c) => a + c.students, 0)

  return (
    <div className="console">
      <header className="console-top">
        <span className="brand-mark"><ShieldCheck size={17} /></span>
        <div className="grow"><div className="brand-name">SchoolOS Admin</div><div className="brand-sub">Only for the SchoolOS team. Schools do not see this page.</div></div>
        <button className="btn" onClick={() => setChoice(resolved === 'dark' ? 'light' : 'dark')} aria-label={resolved === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}>{resolved === 'dark' ? <Sun size={15} /> : <Moon size={15} />}</button>
        <span className="small hide-sm" style={{ opacity: .75 }}>{account?.name}</span>
        <button className="btn" onClick={() => { actions.signOut(); navigate('/', { replace: true }) }}><LogOut size={15} /><span className="hide-sm">Sign out</span></button>
      </header>
      <main className="console-body">
        <PageHead title="Clients, plans and modules" subtitle="Who our schools are, which plan each one is on, and which modules every plan includes." />
        <div className="grid cols-4 section">
          <Kpi hue="indigo" icon={<Building2 size={19} />} label="Client schools" value={clients.length} hint={`${paying} paying · ${trials} on a free trial`} />
          <Kpi hue="mint" icon={<IndianRupee size={19} />} label="Income every month" value={rupees(income)} hint={`${rupeesShort(income * 12)} a year at this rate`} />
          <Kpi hue="sky" icon={<Users size={19} />} label="Students on SchoolOS" value={num(students)} hint={`In ${new Set(clients.map(c => c.city)).size} cities`} />
          <Kpi hue="amber" icon={<Bell size={19} />} label="Needs a reply" value={requests + trials} hint={`${requests} plan ${requests === 1 ? 'request' : 'requests'} · ${trials} ${trials === 1 ? 'trial' : 'trials'} · ${renewing} renewing soon`} />
        </div>
        <div className="card">
          <Tabs value={tab} onChange={setTab} tabs={[{ id: 'clients', label: 'Clients', count: clients.length }, { id: 'plans', label: 'Plans', count: plans.length }, { id: 'modules', label: 'Modules', count: MODULES.length }]} />
          {tab === 'clients' && <ClientsTab />}
          {tab === 'plans' && <PlansTab />}
          {tab === 'modules' && <ModulesTab />}
        </div>
      </main>
    </div>
  )
}

/* ---------- clients ---------- */
function ClientsTab() {
  const { state } = useStore()
  const open = useOpenSchool()
  const today = todayISO()
  const [q, setQ] = useState('')
  const [plan, setPlan] = useState('all')
  const [managing, setManaging] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const rows = state.clients.filter(c => (plan === 'all' || c.plan === plan) && `${c.name} ${c.city} ${c.contact}`.toLowerCase().includes(q.trim().toLowerCase()))

  return (
    <>
      <div className="toolbar">
        <SearchInput value={q} onChange={setQ} placeholder="Search a school, city or contact person" />
        <div className="row wrap">
          <button type="button" className="chip" aria-pressed={plan === 'all'} onClick={() => setPlan('all')}>All plans</button>
          {state.plans.map(p => <button type="button" key={p.id} className="chip" aria-pressed={plan === p.id} onClick={() => setPlan(p.id)}>{p.name} · {state.clients.filter(c => c.plan === p.id).length}</button>)}
        </div>
        <Button variant="primary" icon={<Plus size={15} />} onClick={() => setAdding(true)} style={{ marginLeft: 'auto' }}>Add client</Button>
      </div>
      {rows.length === 0 ? <Empty icon={<Building2 size={20} />} title="No school found" body="Try another name, or pick a different plan." /> : (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>School</th><th>Plan</th><th className="num">Students</th><th className="hide-sm">Modules</th><th className="num">Pays monthly</th><th>Status</th><th className="hide-sm">Renews</th><th /></tr></thead>
          <tbody>{rows.map(c => {
            const p = planOf(state.plans, c.plan)
            const wants = c.requestedPlan ? state.plans.find(x => x.id === c.requestedPlan) : undefined
            const over = c.students > p.students
            return (
              <tr key={c.id} className="clickable" onClick={() => setManaging(c.id)}>
                <td><Who name={c.name} sub={<>{c.city} · {c.contact}{c.id === DEMO_CLIENT && <> · <b style={{ color: 'var(--accent-text)' }}>Demo school</b></>}</>} /></td>
                <td><span className="row wrap" style={{ gap: 6 }}><Badge tone="accent">{p.name}</Badge>{wants && <Badge tone="warn" dot>Wants {wants.name}</Badge>}</span></td>
                <td className="num">{num(c.students)}<div className="small faint" style={{ fontWeight: 400 }}>{over ? <span style={{ color: 'var(--danger)' }}>over the {capText(p.students)} limit</span> : `of ${capText(p.students).toLowerCase()}`}</div></td>
                <td className="hide-sm">{moduleCount(c, p)} of {MODULES.length}{Object.keys(c.modules).length > 0 && <div className="small faint">changed for this school</div>}</td>
                <td className="num">{priceText(c, state.plans)}</td>
                <td><Badge tone={STATUS_TONE[c.status]} dot>{c.status === 'Trial' ? 'Free trial' : c.status}</Badge></td>
                <td className="hide-sm" style={{ whiteSpace: 'nowrap' }}>{fmtShort(c.renewsOn)}<div className="small faint">{relDay(c.renewsOn, today)}</div></td>
                <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}><Button size="sm" variant="ghost" onClick={e => { e.stopPropagation(); open(c.id) }}>Open<ArrowRight size={14} /></Button> <Button size="sm" onClick={e => { e.stopPropagation(); setManaging(c.id) }}>Manage</Button></td>
              </tr>
            )
          })}</tbody>
        </table></div>
      )}
      {managing && <ManageClientModal id={managing} onClose={() => setManaging(null)} />}
      {adding && <AddClientModal onClose={() => setAdding(false)} />}
    </>
  )
}

function ManageClientModal({ id, onClose }: { id: string; onClose: () => void }) {
  const { state, actions } = useStore()
  const toast = useToast()
  const open = useOpenSchool()
  const client = state.clients.find(c => c.id === id)
  if (!client) return null
  const plan = planOf(state.plans, client.plan)
  const wants = client.requestedPlan ? state.plans.find(p => p.id === client.requestedPlan) : undefined
  const changed = Object.keys(client.modules).length > 0
  const patch = (p: Partial<Client>) => actions.updateClient(id, p)
  const setPlan = (planId: string) => {
    const next = planOf(state.plans, planId)
    patch({ plan: planId, modules: {}, requestedPlan: undefined, price: next.custom ? client.price ?? 20000 : client.price })
    toast(`${client.name} is now on the ${next.name} plan`)
  }
  const toggle = (m: ModuleId, on: boolean) => {
    const modules = { ...client.modules }
    if (on === plan.modules.includes(m)) delete modules[m]; else modules[m] = on
    patch({ modules })
  }

  return (
    <Modal wide title={client.name} description={`${client.city} · ${client.contact} · +91 ${client.phone}`} onClose={onClose}
      footer={<><Button icon={<School size={15} />} onClick={() => open(id)}>Open its dashboard</Button><Button variant="primary" onClick={onClose}>Done</Button></>}>
      <div className="stack">
        {wants && (
          <div className="banner tone-warn" style={{ flexWrap: 'wrap' }}>
            <span className="grow">This school asked to move to the <b>{wants.name}</b> plan.</span>
            <Button size="sm" onClick={() => { patch({ requestedPlan: undefined }); toast('Request declined', { tone: 'warn' }) }}>Decline</Button>
            <Button size="sm" variant="primary" icon={<Check size={14} />} onClick={() => setPlan(wants.id)}>Approve</Button>
          </div>
        )}
        {id === DEMO_CLIENT && <div className="banner tone-accent">This is the demo school. Anything you change here shows in its dashboard straight away.</div>}
        <div className="form-grid">
          <Field label="Plan"><select className="select" value={client.plan} onChange={e => setPlan(e.target.value)}>{state.plans.map(p => <option key={p.id} value={p.id}>{p.name}{p.custom ? ' · custom price' : ` · ${rupees(p.monthly)} a month`}</option>)}</select></Field>
          <Field label="Status" hint="Trials and paused schools are not billed."><select className="select" value={client.status} onChange={e => patch({ status: e.target.value as Client['status'] })}><option value="Active">Active</option><option value="Trial">Free trial</option><option value="Paused">Paused</option></select></Field>
          <Field label="Number of students" hint={`${plan.name} plan allows ${capText(plan.students).toLowerCase()}`} error={client.students > plan.students ? `More than the ${plan.name} plan allows (${capText(plan.students)})` : ''}>
            <input className="input num" inputMode="numeric" value={client.students || ''} onChange={e => patch({ students: Number(e.target.value.replace(/[^\d]/g, '')) })} />
          </Field>
          {plan.custom
            ? <Field label="Agreed price per month (₹)" hint="Enterprise price is fixed with each school"><input className="input num" inputMode="numeric" value={client.price ?? ''} onChange={e => patch({ price: Number(e.target.value.replace(/[^\d]/g, '')) })} /></Field>
            : <Field label="Price per month"><input className="input num" value={rupees(plan.monthly)} disabled /></Field>}
        </div>
        <div>
          <div className="row-between" style={{ marginBottom: 10 }}>
            <div><div className="strong">Modules for this school</div><div className="small faint">The plan decides the modules. Use a switch to add or remove one for this school only.</div></div>
            {changed && <button type="button" className="link" onClick={() => patch({ modules: {} })}>Same as plan</button>}
          </div>
          <div className="mod-rows">
            {MODULES.map(m => {
              const on = clientHas(client, plan, m.id), inPlan = plan.modules.includes(m.id)
              return (
                <div key={m.id} className={`mod-row hue-${m.hue}${on ? '' : ' off'}`}>
                  <span className="mod-icon sm"><m.icon size={15} /></span>
                  <span className="grow"><span className="list-title" style={{ display: 'block' }}>{m.name}</span>
                    <span className="small faint">{on === inPlan ? (inPlan ? 'In the plan' : 'Not in the plan') : on ? <b style={{ color: 'var(--accent-text)' }}>Extra for this school</b> : <b style={{ color: 'var(--warn)' }}>Removed for this school</b>}</span></span>
                  <Switch checked={on} onChange={v => toggle(m.id, v)} label={`${m.name} for ${client.name}`} />
                </div>
              )
            })}
          </div>
        </div>
        <SchoolAdmins client={client} />
      </div>
    </Modal>
  )
}

/** The school admin logins of one client. The SchoolOS team creates them; the school admin does the rest. */
function SchoolAdmins({ client }: { client: Client }) {
  const { state, actions } = useStore()
  const toast = useToast()
  const admins = state.accounts.filter(a => a.kind === 'schooladmin' && a.clientId === client.id)
  const others = state.accounts.filter(a => a.clientId === client.id && a.kind !== 'schooladmin')
  const [adding, setAdding] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', password: DEMO_PASSWORD })
  const [touched, setTouched] = useState(false)
  const email = form.email.trim().toLowerCase()
  const errors = { name: form.name.trim().length < 3 ? 'Enter the full name' : '', email: !EMAIL.test(email) ? 'Enter an email address' : state.accounts.some(a => a.email.toLowerCase() === email) ? 'Another login already uses this email' : '', password: form.password.length < 6 ? 'Use at least 6 characters' : '' }
  const add = () => {
    setTouched(true)
    if (Object.values(errors).some(Boolean)) return
    actions.addAccount({ name: form.name.trim(), email, password: form.password, kind: 'schooladmin', clientId: client.id })
    toast(`${form.name.trim()} can now sign in as the admin of ${client.name}`)
    setAdding(false); setForm({ name: '', email: '', password: DEMO_PASSWORD }); setTouched(false)
  }
  return (
    <div>
      <div className="row-between" style={{ marginBottom: 10 }}>
        <div><div className="strong">School admin logins</div><div className="small faint">The school admin gives logins to staff and parents and sets their permissions. {others.length > 0 && `This school has ${others.length} staff and parent ${others.length === 1 ? 'login' : 'logins'}.`}</div></div>
        {!adding && <Button size="sm" icon={<Plus size={14} />} onClick={() => setAdding(true)}>Add school admin</Button>}
      </div>
      <div className="mod-rows">
        {admins.length === 0 && <div className="banner tone-warn">This school has no admin login yet, so nobody from the school can sign in.</div>}
        {admins.map(a => (
          <div key={a.id} className={`mod-row hue-indigo${a.active ? '' : ' off'}`}>
            <span className="mod-icon sm"><KeyRound size={15} /></span>
            <span className="grow"><span className="list-title" style={{ display: 'block' }}>{a.name}</span><span className="small faint">{a.email} · {a.lastLogin ? `signed in ${timeAgo(a.lastLogin)}` : 'not signed in yet'}</span></span>
            <Switch checked={a.active} onChange={v => { actions.updateAccount(a.id, { active: v }); toast(`${a.name} ${v ? 'can sign in again' : 'can no longer sign in'}`, { tone: v ? 'good' : 'warn' }) }} label={`Login of ${a.name}`} />
          </div>
        ))}
      </div>
      {adding && (
        <div className="access-add">
          <div className="form-grid">
            <Field label="Full name" error={touched ? errors.name : ''}><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder={client.contact} /></Field>
            <Field label="Email" error={touched ? errors.email : ''}><input className="input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder={`admin2@${schoolSlug(client.name)}.test`} /></Field>
            <Field label="First password" error={touched ? errors.password : ''}><input className="input" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></Field>
          </div>
          <div className="row" style={{ justifyContent: 'flex-end', marginTop: 12 }}><Button size="sm" onClick={() => setAdding(false)}>Cancel</Button><Button size="sm" variant="primary" onClick={add}>Add admin</Button></div>
        </div>
      )}
    </div>
  )
}

function AddClientModal({ onClose }: { onClose: () => void }) {
  const { state, actions } = useStore()
  const toast = useToast()
  const [form, setForm] = useState({ name: '', city: '', contact: '', phone: '', plan: 'standard', students: '', status: 'Trial' as Client['status'], price: '', email: '', password: DEMO_PASSWORD })
  const [touched, setTouched] = useState(false)
  const plan = planOf(state.plans, form.plan)
  const digits = form.phone.replace(/\D/g, '')
  const email = form.email.trim().toLowerCase()
  const errors = {
    name: form.name.trim().length < 3 ? 'Enter the school name' : '', city: form.city.trim().length < 2 ? 'Enter the city' : '', phone: digits.length !== 10 ? 'Enter a 10-digit mobile number' : '',
    contact: form.contact.trim().length < 3 ? 'Enter who will run SchoolOS at the school' : '',
    email: !EMAIL.test(email) ? 'Enter an email address' : state.accounts.some(a => a.email.toLowerCase() === email) ? 'Another login already uses this email' : '',
    password: form.password.length < 6 ? 'Use at least 6 characters' : '',
  }
  const save = () => {
    setTouched(true)
    if (Object.values(errors).some(Boolean)) return
    actions.addClient({ name: form.name.trim(), city: form.city.trim(), contact: form.contact.trim(), phone: `${digits.slice(0, 5)} ${digits.slice(5)}`, plan: form.plan, students: Number(form.students) || 0, status: form.status, price: plan.custom ? Number(form.price) || 0 : undefined }, { name: form.contact.trim(), email, password: form.password })
    toast(`${form.name.trim()} added on the ${plan.name} plan. ${form.contact.trim()} can sign in as its school admin.`)
    onClose()
  }
  return (
    <Modal title="Add a client school" description="The school gets its own dashboard with the modules of the plan you pick, and a school admin login." onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Add client</Button></>}>
      <div className="form-grid">
        <Field label="School name" span error={touched ? errors.name : ''}><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. St. Mary’s Convent School" /></Field>
        <Field label="City" error={touched ? errors.city : ''}><input className="input" value={form.city} onChange={e => setForm({ ...form, city: e.target.value })} placeholder="e.g. Kota" /></Field>
        <Field label="Number of students"><input className="input num" inputMode="numeric" value={form.students} onChange={e => setForm({ ...form, students: e.target.value.replace(/[^\d]/g, '') })} placeholder="e.g. 450" /></Field>
        <Field label="School admin (contact person)" error={touched ? errors.contact : ''}><input className="input" value={form.contact} onChange={e => setForm({ ...form, contact: e.target.value })} placeholder="Principal or owner" /></Field>
        <Field label="Mobile number" error={touched ? errors.phone : ''}><input className="input" inputMode="numeric" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} placeholder="98765 43210" /></Field>
        <Field label="Plan"><select className="select" value={form.plan} onChange={e => setForm({ ...form, plan: e.target.value })}>{state.plans.map(p => <option key={p.id} value={p.id}>{p.name}{p.custom ? ' · custom price' : ` · ${rupees(p.monthly)} a month`}</option>)}</select></Field>
        <Field label="Start as"><select className="select" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as Client['status'] })}><option value="Trial">Free trial</option><option value="Active">Active (paying)</option></select></Field>
        <Field label="School admin's login email" error={touched ? errors.email : ''} hint="They sign in with this, then add staff and parents"><input className="input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder={form.name.trim() ? `admin@${schoolSlug(form.name) || 'school'}.test` : 'admin@school.test'} /></Field>
        <Field label="First password" error={touched ? errors.password : ''} hint="Share it with the school admin"><input className="input" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></Field>
        {plan.custom && <Field label="Agreed price per month (₹)" span><input className="input num" inputMode="numeric" value={form.price} onChange={e => setForm({ ...form, price: e.target.value.replace(/[^\d]/g, '') })} placeholder="e.g. 24000" /></Field>}
      </div>
    </Modal>
  )
}

/* ---------- plans ---------- */
function PlansTab() {
  const { state } = useStore()
  const [editing, setEditing] = useState<string | null>(null)
  return (
    <div className="card-body">
      <div className="grid cols-4">
        {state.plans.map(p => {
          const on = state.clients.filter(c => c.plan === p.id)
          const income = on.reduce((a, c) => a + clientPrice(c, state.plans), 0)
          return (
            <div key={p.id} className="card plan" style={{ boxShadow: 'none', background: 'var(--surface-2)' }}>
              <div><h3 className="card-title" style={{ fontSize: 18 }}>{p.name}</h3><div className="small faint" style={{ marginTop: 3 }}>{p.tagline}</div></div>
              <div>{p.custom ? <span className="plan-price">Custom</span> : <><span className="plan-price num">{rupees(p.monthly)}</span> <small className="faint">a month</small></>}</div>
              <ul>
                <li><Check size={14} />{p.students >= UNLIMITED ? 'Unlimited students' : `Up to ${num(p.students)} students`}</li>
                <li><Check size={14} />{p.staff >= UNLIMITED ? 'Unlimited staff logins' : `${num(p.staff)} staff logins`}</li>
                <li><Check size={14} />{p.credits >= UNLIMITED ? 'Unlimited message credits' : `${num(p.credits)} message credits`}</li>
                <li><Check size={14} />{p.modules.length} of {MODULES.length} modules</li>
                {p.extras.map(x => <li key={x}><Check size={14} />{x}</li>)}
              </ul>
              <div className="plan-stat"><span><b className="num">{on.length}</b> {on.length === 1 ? 'school' : 'schools'}</span><span><b className="num">{rupees(income)}</b> a month</span></div>
              <Button block icon={<Pencil size={14} />} onClick={() => setEditing(p.id)}>Edit plan</Button>
            </div>
          )
        })}
      </div>
      <p className="small faint" style={{ marginTop: 16 }}>Every plan is one fixed price for the whole school each month. To change which modules a plan includes, open the Modules tab.</p>
      {editing && <EditPlanModal id={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

function EditPlanModal({ id, onClose }: { id: string; onClose: () => void }) {
  const { state, actions } = useStore()
  const toast = useToast()
  const plan = state.plans.find(p => p.id === id)!
  const cap = (n: number) => (n >= UNLIMITED ? '' : String(n))
  const [form, setForm] = useState({ name: plan.name, tagline: plan.tagline, monthly: String(plan.monthly), students: cap(plan.students), staff: cap(plan.staff), credits: cap(plan.credits) })
  const limit = (v: string) => (v === '' ? UNLIMITED : Number(v))
  const digits = (v: string) => v.replace(/[^\d]/g, '')
  const bad = form.name.trim().length < 2
  const save = () => {
    if (bad) return
    actions.updatePlan(id, { name: form.name.trim(), tagline: form.tagline.trim(), monthly: plan.custom ? 0 : Number(form.monthly) || 0, students: limit(form.students), staff: limit(form.staff), credits: limit(form.credits) })
    toast(`${form.name.trim()} plan saved. Schools on this plan see the change straight away.`)
    onClose()
  }
  return (
    <Modal title={`Edit the ${plan.name} plan`} description="Changes apply to every school on this plan." onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Save plan</Button></>}>
      <div className="form-grid">
        <Field label="Plan name" error={bad ? 'Give the plan a name' : ''}><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></Field>
        {plan.custom
          ? <Field label="Price per month"><input className="input" value="Fixed with each school" disabled /></Field>
          : <Field label="Price per month (₹)"><input className="input num" inputMode="numeric" value={form.monthly} onChange={e => setForm({ ...form, monthly: digits(e.target.value) })} /></Field>}
        <Field label="One line about the plan" span><input className="input" value={form.tagline} onChange={e => setForm({ ...form, tagline: e.target.value })} /></Field>
        <Field label="Students allowed" hint="Leave empty for unlimited"><input className="input num" inputMode="numeric" value={form.students} onChange={e => setForm({ ...form, students: digits(e.target.value) })} placeholder="Unlimited" /></Field>
        <Field label="Staff logins" hint="Leave empty for unlimited"><input className="input num" inputMode="numeric" value={form.staff} onChange={e => setForm({ ...form, staff: digits(e.target.value) })} placeholder="Unlimited" /></Field>
        <Field label="SMS and WhatsApp credits a month" span hint="Leave empty for unlimited"><input className="input num" inputMode="numeric" value={form.credits} onChange={e => setForm({ ...form, credits: digits(e.target.value) })} placeholder="Unlimited" /></Field>
      </div>
    </Modal>
  )
}

/* ---------- modules ---------- */
function ModulesTab() {
  const { state, actions } = useStore()
  const toast = useToast()
  const toggle = (plan: Plan, id: ModuleId, name: string) => {
    const has = plan.modules.includes(id)
    actions.updatePlan(plan.id, { modules: MODULES.map(m => m.id).filter(m => (m === id ? !has : plan.modules.includes(m))) })
    toast(`${name} ${has ? 'removed from' : 'added to'} the ${plan.name} plan`, { tone: has ? 'warn' : 'good' })
  }
  return (
    <>
      <div className="toolbar"><div className="grow"><div className="strong">Which plan gets which module</div><div className="small faint">Tick a box to add a module to a plan. Every school on that plan gets it straight away.</div></div><Badge tone="accent"><Layers />{MODULES.length} modules live</Badge></div>
      <div className="table-wrap"><table className="table matrix">
        <thead><tr><th>Module</th>{state.plans.map(p => <th key={p.id}>{p.name}</th>)}<th>Schools using it</th></tr></thead>
        <tbody>
          <tr>
            <td><div className="mod-cell hue-indigo"><span className="mod-icon"><School size={17} /></span><div><div className="strong">School basics</div><div className="small faint">{CORE_INCLUDES.slice(1, 5).join(', ')}</div></div></div></td>
            {state.plans.map(p => <td key={p.id}><Lock size={14} className="faint" aria-label="Always included" /></td>)}
            <td><b className="num">{state.clients.length}</b></td>
          </tr>
          {MODULES.map(m => (
            <tr key={m.id}>
              <td><div className={`mod-cell hue-${m.hue}`}><span className="mod-icon"><m.icon size={17} /></span><div><div className="strong">{m.name}</div><div className="small faint">Replaces: {lowerFirst(m.replaces)}</div></div></div></td>
              {state.plans.map(p => <td key={p.id}><input type="checkbox" className="check" checked={p.modules.includes(m.id)} onChange={() => toggle(p, m.id, m.name)} aria-label={`${m.name} in the ${p.name} plan`} /></td>)}
              <td><b className="num">{state.clients.filter(c => clientHas(c, planOf(state.plans, c.plan), m.id)).length}</b></td>
            </tr>
          ))}
        </tbody>
      </table></div>
      <div className="card-body" style={{ borderTop: '1px solid var(--border)' }}>
        <div className="row" style={{ marginBottom: 12 }}><Rocket size={16} style={{ color: 'var(--accent)' }} /><div><div className="strong">Coming next</div><div className="small faint">Ideas for new modules. These are not built yet.</div></div></div>
        <div className="roadmap">{ROADMAP.map(r => <div key={r.name} className="roadmap-item"><div className="row-between"><span className="strong">{r.name}</span><Badge>Planned</Badge></div><div className="small faint">Replaces: {lowerFirst(r.replaces)}</div></div>)}</div>
      </div>
    </>
  )
}
