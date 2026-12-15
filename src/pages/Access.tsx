/* Logins & permissions: the school admin decides who can sign in and what each person can open.
   - Staff logins: give a staff member a login and a role, or switch a login off.
   - Roles & permissions: tick what each role can open. Ready-made roles can be edited; new roles can be added.
   - Parents: what the parent app shows, and which parents have a login. */
import { useMemo, useState } from 'react'
import { KeyRound, Lock, Plus, School, ShieldCheck, Smartphone, Trash2, UserRound, UserRoundPlus, Users } from 'lucide-react'
import { Badge, Button, Empty, Field, Kpi, Modal, PageHead, SearchInput, Switch, Tabs, Who } from '../components/ui'
import { DEMO_PASSWORD, UNLIMITED, capText, classKey, num, timeAgo, type Account, type Staff, type StaffRole } from '../lib/data'
import { AREAS, type Area } from '../lib/access'
import { MODULES, moduleOfPath, useModules, type ModuleId } from '../lib/modules'
import { useStore, useToast } from '../lib/store'
import { StudentPick } from './Office'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
/** Parts of the parent app the school admin can show or hide. */
const PARENT_PARTS: { id: ModuleId; text: string }[] = [
  { id: 'attendance', text: 'Whether their child reached school, and the last three weeks' },
  { id: 'homework', text: 'Homework for the class, with due dates' },
  { id: 'fees', text: 'Fee due, Pay now and receipts' },
  { id: 'communication', text: 'School notices and coming holidays' },
  { id: 'transport', text: 'Where the school bus is' },
  { id: 'exams', text: 'The latest exam result' },
  { id: 'library', text: 'Library books to return' },
]

function useSchoolAccounts() {
  const { state, schoolId } = useStore()
  return useMemo(() => state.accounts.filter(a => a.clientId === schoolId), [state.accounts, schoolId])
}
const lastSeen = (a: Account) => (a.lastLogin ? `Last signed in ${timeAgo(a.lastLogin)}` : 'Has not signed in yet')

export function AccessPage() {
  const { state } = useStore()
  const modules = useModules()
  const accounts = useSchoolAccounts()
  const [tab, setTab] = useState<'staff' | 'roles' | 'parents'>('staff')
  const staffLogins = accounts.filter(a => a.kind === 'staff')
  const parentLogins = accounts.filter(a => a.kind === 'parent')
  const admins = accounts.filter(a => a.kind === 'schooladmin')
  const limit = modules.plan.staff

  return (
    <>
      <PageHead title="Logins & permissions" subtitle={`Decide who can sign in to ${modules.client.name} and what each person can open. Modules come from your plan; the SchoolOS team manages that.`} />
      <div className="grid cols-4 section">
        <Kpi hue="indigo" icon={<ShieldCheck size={19} />} label="School admins" value={admins.length} hint="Full access, manage logins" />
        <Kpi hue="sky" icon={<UserRound size={19} />} label="Staff logins" value={staffLogins.length} hint={limit >= UNLIMITED ? 'Unlimited on your plan' : `${num(staffLogins.length + admins.length)} of ${capText(limit)} allowed on your plan`} />
        <Kpi hue="amber" icon={<KeyRound size={19} />} label="Roles" value={state.roles.length} hint={`${state.roles.filter(r => r.custom).length} made by your school`} />
        <Kpi hue="mint" icon={<Smartphone size={19} />} label="Parent logins" value={parentLogins.length} hint={modules.has('parentapp') ? 'Parent app is on' : 'Parent app is not in your plan'} />
      </div>
      <div className="card">
        <Tabs value={tab} onChange={setTab} tabs={[{ id: 'staff', label: 'Staff logins', count: staffLogins.length + admins.length }, { id: 'roles', label: 'Roles & permissions', count: state.roles.length }, { id: 'parents', label: 'Parents', count: parentLogins.length }]} />
        {tab === 'staff' && <StaffTab />}
        {tab === 'roles' && <RolesTab />}
        {tab === 'parents' && <ParentsTab />}
      </div>
    </>
  )
}

/* ================= staff logins ================= */
function StaffTab() {
  const { state, actions, account: me } = useStore()
  const modules = useModules()
  const toast = useToast()
  const accounts = useSchoolAccounts()
  const [q, setQ] = useState('')
  const [giving, setGiving] = useState<Staff | null>(null)
  const [addingAdmin, setAddingAdmin] = useState(false)
  const [removing, setRemoving] = useState<Account | null>(null)
  const admins = accounts.filter(a => a.kind === 'schooladmin')
  const loginOf = (staffId: string) => accounts.find(a => a.kind === 'staff' && a.staffId === staffId)
  const rows = state.staff.filter(s => `${s.name} ${s.role} ${s.department}`.toLowerCase().includes(q.trim().toLowerCase()))
  const used = accounts.filter(a => a.kind === 'staff' || a.kind === 'schooladmin').length
  const full = used >= modules.plan.staff

  return (
    <>
      <div className="card-body" style={{ borderBottom: '1px solid var(--border)' }}>
        <div className="row-between" style={{ marginBottom: 12 }}>
          <div><div className="strong">School admins</div><div className="small faint">They can open everything and manage logins. The SchoolOS team created the first one.</div></div>
          <Button size="sm" icon={<Plus size={14} />} disabled={full} onClick={() => setAddingAdmin(true)}>Add an admin</Button>
        </div>
        <div className="access-admins">
          {admins.map(a => (
            <div key={a.id} className="access-admin">
              <Who name={a.name} sub={<>{a.email}<br />{lastSeen(a)}</>} />
              {a.id === me?.id ? <Badge tone="accent">You</Badge> : <Switch checked={a.active} label={`Login of ${a.name}`} onChange={v => { actions.updateAccount(a.id, { active: v }); toast(`${a.name} ${v ? 'can sign in again' : 'can no longer sign in'}`, { tone: v ? 'good' : 'warn' }) }} />}
            </div>
          ))}
        </div>
      </div>
      <div className="toolbar">
        <SearchInput value={q} onChange={setQ} placeholder="Search staff by name, job or department" />
        <span className="small faint" style={{ marginLeft: 'auto' }}>{full ? <b style={{ color: 'var(--warn)' }}>All {capText(modules.plan.staff)} logins on your plan are used</b> : `${num(used)} of ${capText(modules.plan.staff).toLowerCase()} logins used`}</span>
      </div>
      <div className="table-wrap"><table className="table">
        <thead><tr><th>Staff member</th><th>Login</th><th>Role decides what they see</th><th>Can sign in</th><th /></tr></thead>
        <tbody>{rows.map(s => {
          const acc = loginOf(s.id)
          return (
            <tr key={s.id}>
              <td><Who name={s.name} sub={`${s.role} · ${s.department}`} /></td>
              <td>{acc ? <><div>{acc.email}</div><div className="small faint">{lastSeen(acc)}</div></> : <span className="faint">No login yet</span>}</td>
              <td>{acc
                ? <select className="select" style={{ maxWidth: 200 }} value={acc.roleId ?? ''} aria-label={`Role of ${s.name}`} onChange={e => { actions.updateAccount(acc.id, { roleId: e.target.value }); toast(`${s.name} is now ${state.roles.find(r => r.id === e.target.value)?.name}`) }}>
                    {!state.roles.some(r => r.id === acc.roleId) && <option value="">Pick a role</option>}
                    {state.roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                : <span className="faint">—</span>}</td>
              <td>{acc ? <Switch checked={acc.active} label={`Login of ${s.name}`} onChange={v => { actions.updateAccount(acc.id, { active: v }); toast(`${s.name} ${v ? 'can sign in again' : 'can no longer sign in'}`, { tone: v ? 'good' : 'warn' }) }} /> : <span className="faint">—</span>}</td>
              <td style={{ textAlign: 'right' }}>{acc
                ? <Button size="sm" variant="ghost" icon={<Trash2 size={14} />} onClick={() => setRemoving(acc)}>Remove login</Button>
                : <Button size="sm" icon={<UserRoundPlus size={14} />} disabled={full} onClick={() => setGiving(s)}>Give login</Button>}</td>
            </tr>
          )
        })}</tbody>
      </table></div>
      {rows.length === 0 && <Empty icon={<Users size={20} />} title="No staff member found" body="Try another name. Add new staff in Teachers & staff." />}
      {giving && <LoginModal staff={giving} onClose={() => setGiving(null)} />}
      {addingAdmin && <LoginModal admin onClose={() => setAddingAdmin(false)} />}
      {removing && (
        <Modal title={`Remove the login of ${removing.name}?`} description="They will not be able to sign in. Their staff record and everything they entered stay." onClose={() => setRemoving(null)}
          footer={<><Button onClick={() => setRemoving(null)}>Keep login</Button><Button variant="danger" onClick={() => { actions.removeAccount(removing.id); toast(`Login of ${removing.name} removed`, { tone: 'warn' }); setRemoving(null) }}>Remove login</Button></>}>
          <p className="muted">To stop them signing in for a while, switch the login off instead.</p>
        </Modal>
      )}
    </>
  )
}

/** Gives a staff member a login, or adds another school admin. */
function LoginModal({ staff, admin, onClose }: { staff?: Staff; admin?: boolean; onClose: () => void }) {
  const { state, actions, schoolId } = useStore()
  const toast = useToast()
  const [form, setForm] = useState({ name: staff?.name ?? '', email: '', roleId: state.roles.find(r => staff && /teacher|coach|librarian/i.test(staff.role) ? r.id === 'teacher' : r.id === 'principal')?.id ?? state.roles[0]?.id ?? '', password: DEMO_PASSWORD })
  const [touched, setTouched] = useState(false)
  const email = form.email.trim().toLowerCase()
  const errors = {
    name: form.name.trim().length < 3 ? 'Enter the full name' : '',
    email: !EMAIL.test(email) ? 'Enter an email address' : state.accounts.some(a => a.email.toLowerCase() === email) ? 'Another login already uses this email' : '',
    password: form.password.length < 6 ? 'Use at least 6 characters' : '',
    role: !admin && !form.roleId ? 'Pick a role' : '',
  }
  const save = () => {
    setTouched(true)
    if (Object.values(errors).some(Boolean)) return
    actions.addAccount({ name: form.name.trim(), email, password: form.password, kind: admin ? 'schooladmin' : 'staff', clientId: schoolId, roleId: admin ? undefined : form.roleId, staffId: staff?.id })
    toast(admin ? `${form.name.trim()} is now a school admin` : `${form.name.trim()} can now sign in as ${state.roles.find(r => r.id === form.roleId)?.name}`)
    onClose()
  }
  return (
    <Modal title={admin ? 'Add a school admin' : `Give ${staff?.name} a login`} description={admin ? 'A school admin can open everything and manage logins and permissions.' : 'They sign in with this email. Their role decides what they can open.'} onClose={onClose}
      footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>{admin ? 'Add admin' : 'Give login'}</Button></>}>
      <div className="form-grid">
        {admin && <Field label="Full name" span error={touched ? errors.name : ''}><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Rakesh Sharma" /></Field>}
        <Field label="Email they sign in with" span error={touched ? errors.email : ''}><input className="input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="name@school.test" /></Field>
        {!admin && <Field label="Role" span error={touched ? errors.role : ''} hint={state.roles.find(r => r.id === form.roleId)?.desc}>
          <select className="select" value={form.roleId} onChange={e => setForm({ ...form, roleId: e.target.value })}>{state.roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
        </Field>}
        <Field label="First password" span error={touched ? errors.password : ''} hint="Share it with them. In this demo every login uses demo1234."><input className="input" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></Field>
      </div>
    </Modal>
  )
}

/* ================= roles & permissions ================= */
function RolesTab() {
  const { state, actions } = useStore()
  const modules = useModules()
  const toast = useToast()
  const accounts = useSchoolAccounts()
  const [adding, setAdding] = useState(false)
  const [deleting, setDeleting] = useState<StaffRole | null>(null)
  const inPlan = (a: Area) => a.paths.some(p => { const id = moduleOfPath(p); return !id || modules.has(id) })
  const people = (r: StaffRole) => accounts.filter(a => a.kind === 'staff' && a.roleId === r.id).length
  const toggle = (r: StaffRole, area: Area) => {
    const on = r.areas.includes(area.id)
    actions.updateRole(r.id, { areas: on ? r.areas.filter(x => x !== area.id) : [...r.areas, area.id] })
    toast(`${r.name}: ${area.name} ${on ? 'removed' : 'allowed'}`, { tone: on ? 'warn' : 'good' })
  }

  return (
    <>
      <div className="toolbar">
        <div className="grow"><div className="strong">What each role can open</div><div className="small faint">Tick a box and everyone with that role sees the change the next time a page opens. Home is open to every staff login.</div></div>
        <Button variant="primary" icon={<Plus size={15} />} onClick={() => setAdding(true)}>Add a role</Button>
      </div>
      <div className="table-wrap"><table className="table matrix access-matrix">
        <thead><tr>
          <th>Part of SchoolOS</th>
          <th><div className="access-role"><span>School admin</span><small>Everything</small></div></th>
          {state.roles.map(r => (
            <th key={r.id}><div className="access-role">
              <span>{r.name}</span>
              <small>{people(r)} {people(r) === 1 ? 'person' : 'people'}</small>
              {r.custom && <button type="button" className="link" onClick={() => setDeleting(r)}>Delete</button>}
            </div></th>
          ))}
        </tr></thead>
        <tbody>{AREAS.map(area => {
          const ok = inPlan(area)
          return (
            <tr key={area.id} className={ok ? undefined : 'access-off'}>
              <td><div className="strong">{area.name}</div><div className="small faint">{ok ? area.desc : 'Not in your plan. Ask the SchoolOS team to add it.'}</div></td>
              <td><Lock size={14} className="faint" aria-label="Always allowed" /></td>
              {state.roles.map(r => <td key={r.id}><input type="checkbox" className="check" checked={r.areas.includes(area.id)} disabled={!ok} onChange={() => toggle(r, area)} aria-label={`${r.name} can open ${area.name}`} /></td>)}
            </tr>
          )
        })}</tbody>
      </table></div>
      <div className="card-body small muted" style={{ borderTop: '1px solid var(--border)' }}>A part only shows when your plan has its module. Changing your plan or modules is done by the SchoolOS team.</div>
      {adding && <RoleModal onClose={() => setAdding(false)} />}
      {deleting && (
        <Modal title={`Delete the ${deleting.name} role?`} description={people(deleting) ? `${people(deleting)} ${people(deleting) === 1 ? 'person has' : 'people have'} this role. Give them another role first.` : 'Nobody has this role. You can add it again later.'} onClose={() => setDeleting(null)}
          footer={<><Button onClick={() => setDeleting(null)}>Keep role</Button><Button variant="danger" disabled={people(deleting) > 0} onClick={() => { actions.removeRole(deleting.id); toast(`${deleting.name} role deleted`, { tone: 'warn' }); setDeleting(null) }}>Delete role</Button></>}>
          <p className="muted">Ready-made roles cannot be deleted, only edited.</p>
        </Modal>
      )}
    </>
  )
}

function RoleModal({ onClose }: { onClose: () => void }) {
  const { state, actions } = useStore()
  const toast = useToast()
  const [form, setForm] = useState({ name: '', desc: '', from: state.roles[0]?.id ?? '' })
  const [touched, setTouched] = useState(false)
  const name = form.name.trim()
  const error = name.length < 2 ? 'Give the role a name' : state.roles.some(r => r.name.toLowerCase() === name.toLowerCase()) ? 'A role with this name already exists' : ''
  const save = () => {
    setTouched(true)
    if (error) return
    const from = state.roles.find(r => r.id === form.from)
    actions.addRole({ name, desc: form.desc.trim() || 'Made by your school', areas: from ? [...from.areas] : [] })
    toast(`${name} role added. Tick what it can open.`)
    onClose()
  }
  return (
    <Modal title="Add a role" description="For example Librarian, Transport incharge or Exam coordinator." onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Add role</Button></>}>
      <div className="form-grid">
        <Field label="Role name" span error={touched ? error : ''}><input className="input" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="e.g. Librarian" /></Field>
        <Field label="What this role does" span><input className="input" value={form.desc} onChange={e => setForm({ ...form, desc: e.target.value })} placeholder="e.g. Runs the library" /></Field>
        <Field label="Start with the permissions of" span>
          <select className="select" value={form.from} onChange={e => setForm({ ...form, from: e.target.value })}><option value="">Nothing ticked</option>{state.roles.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}</select>
        </Field>
      </div>
    </Modal>
  )
}

/* ================= parents ================= */
function ParentsTab() {
  const { state, actions } = useStore()
  const modules = useModules()
  const toast = useToast()
  const accounts = useSchoolAccounts()
  const [giving, setGiving] = useState(false)
  const parents = accounts.filter(a => a.kind === 'parent')
  const byId = useMemo(() => new Map(state.students.map(s => [s.id, s])), [state.students])

  if (!modules.has('parentapp')) {
    return <Empty icon={<Smartphone size={22} />} title="The parent app is not in your plan" body="Parents sign in to the parent app. Ask the SchoolOS team to add it to your school." />
  }
  return (
    <div className="access-parents">
      <div>
        <div className="toolbar"><div className="grow"><div className="strong">What parents can see</div><div className="small faint">Applies to every parent of your school.</div></div></div>
        <div className="list">
          {PARENT_PARTS.map(p => {
            const m = MODULES.find(x => x.id === p.id)!
            return (
              <div className="list-row" key={p.id}>
                <span className={`mod-icon sm hue-${m.hue}`}><m.icon size={15} /></span>
                <span className="grow"><span className="list-title" style={{ display: 'block' }}>{m.name}</span><span className="list-sub">{modules.has(p.id) ? p.text : 'Not in your plan'}</span></span>
                {modules.has(p.id)
                  ? <Switch checked={modules.parentSees(p.id)} label={`Show ${m.name} to parents`} onChange={v => { actions.setParentAccess(p.id, v); toast(`${m.name} ${v ? 'is now shown to' : 'is now hidden from'} parents`, { tone: v ? 'good' : 'warn' }) }} />
                  : <Badge>Not in plan</Badge>}
              </div>
            )
          })}
        </div>
      </div>
      <div>
        <div className="toolbar">
          <div className="grow"><div className="strong">Parent logins</div><div className="small faint">Each parent sees only their own child.</div></div>
          <Button variant="primary" size="sm" icon={<Plus size={14} />} onClick={() => setGiving(true)}>Give a parent login</Button>
        </div>
        {parents.length === 0 ? <Empty icon={<Users size={20} />} title="No parent logins yet" body="Give a parent a login so they can open the app for their child." /> : (
          <div className="list">
            {parents.map(a => {
              const child = a.studentId ? byId.get(a.studentId) : undefined
              return (
                <div className="list-row" key={a.id}>
                  <Who name={a.name} sub={<>{child ? `Parent of ${child.name}, Class ${classKey(child)}` : 'Child not found'} · {a.email}</>} />
                  <span className="grow" />
                  <Switch checked={a.active} label={`Login of ${a.name}`} onChange={v => { actions.updateAccount(a.id, { active: v }); toast(`${a.name} ${v ? 'can sign in again' : 'can no longer sign in'}`, { tone: v ? 'good' : 'warn' }) }} />
                  <Button size="sm" variant="ghost" icon={<Trash2 size={14} />} aria-label={`Remove login of ${a.name}`} onClick={() => { actions.removeAccount(a.id); toast(`Login of ${a.name} removed`, { tone: 'warn' }) }} />
                </div>
              )
            })}
          </div>
        )}
      </div>
      {giving && <ParentLoginModal onClose={() => setGiving(false)} />}
    </div>
  )
}

function ParentLoginModal({ onClose }: { onClose: () => void }) {
  const { state, actions, schoolId } = useStore()
  const toast = useToast()
  const [studentId, setStudentId] = useState<string | undefined>()
  const [form, setForm] = useState({ email: '', password: DEMO_PASSWORD })
  const [touched, setTouched] = useState(false)
  const child = state.students.find(s => s.id === studentId)
  const email = form.email.trim().toLowerCase()
  const errors = {
    child: !child ? 'Pick the child' : '',
    email: !EMAIL.test(email) ? 'Enter an email address' : state.accounts.some(a => a.email.toLowerCase() === email) ? 'Another login already uses this email' : '',
    password: form.password.length < 6 ? 'Use at least 6 characters' : '',
  }
  const save = () => {
    setTouched(true)
    if (Object.values(errors).some(Boolean) || !child) return
    actions.addAccount({ name: child.guardian, email, password: form.password, kind: 'parent', clientId: schoolId, studentId: child.id })
    toast(`${child.guardian} can now sign in to the parent app`)
    onClose()
  }
  return (
    <Modal title="Give a parent a login" description="They sign in to the parent app and see only this child." onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" onClick={save}>Give login</Button></>}>
      <div className="stack">
        <div><div className="label" style={{ marginBottom: 6 }}>Child</div><StudentPick id={studentId} onPick={setStudentId} />{touched && errors.child && <div className="small" style={{ color: 'var(--danger)', marginTop: 6 }}>{errors.child}</div>}</div>
        {child && <div className="banner tone-accent"><School size={15} /><span>Login for <b>{child.guardian}</b> ({child.relation}), parent of {child.name}, Class {classKey(child)}</span></div>}
        <div className="form-grid">
          <Field label="Parent's email" span error={touched ? errors.email : ''}><input className="input" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} placeholder="parent@email.test" /></Field>
          <Field label="First password" span error={touched ? errors.password : ''} hint="Share it with the parent on WhatsApp or SMS."><input className="input" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} /></Field>
        </div>
      </div>
    </Modal>
  )
}
