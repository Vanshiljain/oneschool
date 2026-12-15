import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  DEMO_CLIENT, STATE_VERSION, addDays, annualFee, buildSeed, classKey, monthLabel, rupees, salaryOf, todayISO,
  type Account, type Activity, type Announcement, type AppState, type AttStatus, type Book, type Broadcast, type Certificate, type Client, type Expense, type GatePass, type Holiday, type Homework,
  type Lead, type LeaveRequest, type Payment, type Period, type Plan, type Staff, type StaffRole, type Student, type Tone, type Visitor,
} from './data'

const THEME_KEY = 'schoolos:theme'
const PALETTE_KEY = 'schoolos:palette'
/** SchoolOS-wide data: client schools, plans and every login. */
const PLATFORM_KEY = 'schoolos:platform'
/** Each school keeps its own records, so one school never sees another school's data. */
const schoolKey = (id: string) => `schoolos:school:${id}`
const SESSION_KEY = 'schoolos:session'

type Platform = Pick<AppState, 'version' | 'clients' | 'plans' | 'accounts'>
type SchoolData = Omit<AppState, 'clients' | 'plans' | 'accounts'>
const split = (s: AppState): [Platform, SchoolData] => { const { clients, plans, accounts, ...school } = s; return [{ version: s.version, clients, plans, accounts }, school] }
function read<T>(key: string): T | null {
  try { const raw = localStorage.getItem(key); if (raw) { const parsed = JSON.parse(raw); if (parsed.version === STATE_VERSION) return parsed as T } } catch { /* use a fresh seed */ }
  return null
}
function write(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage full or blocked */ } }
/** A school opened for the first time starts with its own copy of the sample data. */
const loadSchool = (id: string): SchoolData => read<SchoolData>(schoolKey(id)) ?? split(buildSeed())[1]
const loadPlatform = (): Platform => read<Platform>(PLATFORM_KEY) ?? split(buildSeed())[0]

/** Who is signed in. `schoolId` is the school the SchoolOS team has opened from the admin panel. */
export type Session = { accountId: string; schoolId?: string }
function loadSession(): Session | null { try { const raw = localStorage.getItem(SESSION_KEY); return raw ? JSON.parse(raw) as Session : null } catch { return null } }
const schoolOf = (accounts: Account[], session: Session | null) => {
  const acc = session ? accounts.find(a => a.id === session.accountId) : undefined
  return (acc?.kind === 'superadmin' ? session?.schoolId : acc?.clientId) ?? DEMO_CLIENT
}
export type SignInResult = { ok: true; account: Account } | { ok: false; error: string }

export type NewStudent = Pick<Student, 'name' | 'gender' | 'grade' | 'section' | 'guardian' | 'relation' | 'phone' | 'email' | 'dob'>
export type NewLead = Pick<Lead, 'child' | 'guardian' | 'phone' | 'grade' | 'source' | 'note' | 'followUp'>

type Actions = {
  addStudent: (s: NewStudent) => Student
  recordPayment: (studentId: string, amount: number, mode: string, note: string) => Payment
  sendReminders: (studentIds: string[], channel: string) => void
  saveAttendance: (date: string, key: string, marks: Record<string, AttStatus>) => void
  addLead: (l: NewLead) => void
  moveLead: (id: string, stage: string) => void
  markLeadLost: (id: string) => void
  sendBroadcast: (b: Omit<Broadcast, 'id' | 'sentOn' | 'delivered' | 'read'>) => void
  addAnnouncement: (a: Omit<Announcement, 'id' | 'date'>) => void
  addHoliday: (h: Omit<Holiday, 'id'>) => void
  addStaff: (s: Omit<Staff, 'id' | 'status' | 'joinedOn'>) => void
  setPeriods: (key: string, slots: string[], value: Period) => void
  replaceTimetable: (key: string, table: Record<string, Period> | null, note: string) => void
  addBook: (b: Omit<Book, 'id'>) => void
  issueBook: (bookId: string, studentId: string, days: number) => void
  returnBook: (issueId: string) => void
  addHomework: (h: Omit<Homework, 'id' | 'assignedOn'>) => void
  issueCertificate: (studentId: string, kind: string, purpose: string) => Certificate
  addLeave: (l: Omit<LeaveRequest, 'id' | 'status'>) => void
  decideLeave: (id: string, status: 'Approved' | 'Rejected') => void
  /** Marks salaries as paid and records them as one entry in Expenses. */
  paySalaries: (month: string, staffIds: string[]) => void
  addVisitor: (v: Omit<Visitor, 'id' | 'inTime' | 'outTime'>) => void
  checkoutVisitor: (id: string) => void
  addGatePass: (g: Omit<GatePass, 'id' | 'passNo' | 'time'>) => GatePass
  addExpense: (e: Omit<Expense, 'id'>) => void
  /** SchoolOS admin panel: change a client school (plan, status, module switches, price). */
  updateClient: (id: string, patch: Partial<Client>) => void
  /** Adds a client school and, when given, the login of its school admin. */
  addClient: (c: Omit<Client, 'id' | 'since' | 'renewsOn' | 'modules'>, admin?: Pick<Account, 'name' | 'email' | 'password'>) => void
  /** SchoolOS admin panel: change what a plan costs and includes. */
  updatePlan: (id: string, patch: Partial<Plan>) => void
  /** School side: ask the SchoolOS team to move this school to another plan. */
  requestPlan: (plan: string) => void
  readNotifications: () => void
  dismissSetup: () => void
  logActivity: (a: Omit<Activity, 'id' | 'time'>) => void
  resetDemo: () => void
  /* ---- logins ---- */
  signIn: (email: string, password: string) => SignInResult
  signOut: () => void
  /** SchoolOS team: open a client school's dashboard, as its school admin would see it. */
  openSchool: (clientId: string) => void
  addAccount: (a: Omit<Account, 'id' | 'active'>) => Account
  updateAccount: (id: string, patch: Partial<Account>) => void
  removeAccount: (id: string) => void
  /* ---- school admin: roles and parent access ---- */
  addRole: (r: Omit<StaffRole, 'id' | 'custom'>) => StaffRole
  updateRole: (id: string, patch: Partial<StaffRole>) => void
  removeRole: (id: string) => void
  setParentAccess: (moduleId: string, on: boolean) => void
}

type StoreValue = {
  state: AppState; actions: Actions
  session: Session | null
  /** The signed-in login, if any. */
  account: Account | undefined
  /** The staff role of the signed-in login (staff only). */
  role: StaffRole | undefined
  /** The client school whose dashboard is open. */
  schoolId: string
}
const StoreCtx = createContext<StoreValue | null>(null)

function boot() {
  try { localStorage.removeItem('schoolos:demo-state') } catch { /* old single-school data, no longer used */ }
  const platform = loadPlatform()
  const session = loadSession()
  const valid = session && platform.accounts.some(a => a.id === session.accountId) ? session : null
  const schoolId = schoolOf(platform.accounts, valid)
  return { state: { ...loadSchool(schoolId), ...platform } as AppState, session: valid, schoolId }
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [initial] = useState(boot)
  const [state, setState] = useState<AppState>(initial.state)
  const [session, setSessionState] = useState<Session | null>(initial.session)
  const [schoolId, setSchoolId] = useState(initial.schoolId)
  const ref = useRef(state)
  ref.current = state
  const sidRef = useRef(schoolId)
  sidRef.current = schoolId
  const sessionRef = useRef(session)
  sessionRef.current = session

  useEffect(() => {
    const t = window.setTimeout(() => { const [platform, school] = split(state); write(PLATFORM_KEY, platform); write(schoolKey(schoolId), school) }, 250)
    return () => window.clearTimeout(t)
  }, [state, schoolId])
  // Save straight away when the tab closes or reloads, so the last change is never lost.
  useEffect(() => {
    const flush = () => { const [platform, school] = split(ref.current); write(PLATFORM_KEY, platform); write(schoolKey(sidRef.current), school) }
    window.addEventListener('pagehide', flush)
    return () => window.removeEventListener('pagehide', flush)
  }, [])

  const actions = useMemo<Actions>(() => {
    const now = () => new Date().toISOString()
    const setSession = (s: Session | null) => {
      sessionRef.current = s; setSessionState(s)
      try { if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s)); else localStorage.removeItem(SESSION_KEY) } catch { /* ignore */ }
    }
    /** Saves the open school's records and loads another school's. */
    const switchSchool = (id: string) => {
      if (id === sidRef.current) return
      const [platform, school] = split(ref.current)
      write(PLATFORM_KEY, platform); write(schoolKey(sidRef.current), school)
      const next = { ...loadSchool(id), ...platform } as AppState
      ref.current = next; sidRef.current = id
      setState(next); setSchoolId(id)
    }
    const uid = (prefix: string) => `${prefix}_${Date.now()}_${Math.round(Math.random() * 1e4)}`
    const act = (a: Omit<Activity, 'id' | 'time'>): Activity => ({ ...a, id: `a_${Date.now()}_${Math.round(Math.random() * 1e5)}`, time: now() })
    const enrol = (s: AppState, data: NewStudent): [AppState, Student] => {
      const seq = s.seq.student + 1
      const inst = Math.round(annualFee(data.grade) / 4)
      const roll = s.students.filter(x => x.grade === data.grade && x.section === data.section).length + 1
      const student: Student = {
        ...data, id: `stu_${seq}`, admissionNo: `ADM-${new Date().getFullYear()}-${seq}`, roll, bloodGroup: '—', address: 'Not added yet',
        status: 'Active', joinedOn: todayISO(), attendance: 100, attendanceTrend: [100, 100, 100, 100, 100, 100, 100, 100],
        score: 0, prevScore: 0, feeTotal: inst, feePaid: 0, dueDate: todayISO().slice(0, 8) + '28', route: null,
      }
      return [{ ...s, students: [student, ...s.students], seq: { ...s.seq, student: seq } }, student]
    }

    return {
      addStudent(data) {
        const [next, student] = enrol(ref.current, data)
        const final = { ...next, activity: [act({ title: 'New student added', detail: `${student.name} joined ${classKey(student)}`, kind: 'student' }), ...next.activity] }
        ref.current = final; setState(final)
        return student
      },
      recordPayment(studentId, amount, mode, note) {
        const s = ref.current
        const receipt = s.seq.receipt + 1
        const student = s.students.find(x => x.id === studentId)!
        const payment: Payment = { id: `pay_${receipt}`, receiptNo: `RCP-${receipt}`, studentId, amount, mode, date: todayISO(), note }
        const final: AppState = {
          ...s,
          students: s.students.map(x => (x.id === studentId ? { ...x, feePaid: x.feePaid + amount } : x)),
          payments: [payment, ...s.payments], seq: { ...s.seq, receipt }, setup: { ...s.setup, payment: true },
          activity: [act({ title: 'Fee payment received', detail: `${rupees(amount)} from ${student.name} · ${mode}`, kind: 'fee' }), ...s.activity],
        }
        ref.current = final; setState(final)
        return payment
      },
      sendReminders(ids, channel) {
        setState(s => {
          const reminders = { ...s.reminders }
          ids.forEach(id => { reminders[id] = now() })
          return { ...s, reminders, activity: [act({ title: 'Fee reminders sent', detail: `${ids.length} ${ids.length === 1 ? 'family' : 'families'} via ${channel}`, kind: 'message' }), ...s.activity] }
        })
      },
      saveAttendance(date, key, marks) {
        setState(s => {
          const done = new Set(s.submitted[date] ?? [])
          done.add(key)
          const absent = Object.values(marks).filter(m => m === 'A').length
          return {
            ...s, marks: { ...s.marks, [date]: { ...(s.marks[date] ?? {}), ...marks } }, submitted: { ...s.submitted, [date]: [...done] },
            setup: { ...s.setup, attendance: true },
            activity: [act({ title: 'Attendance submitted', detail: `${key} · ${absent} absent`, kind: 'attendance' }), ...s.activity],
          }
        })
      },
      addLead(l) {
        setState(s => {
          const seq = s.seq.lead + 1
          const lead: Lead = { ...l, id: `lead_${seq}`, stage: 'Enquiry', createdOn: todayISO(), owner: 'Anita Kapoor' }
          return {
            ...s, leads: [lead, ...s.leads], seq: { ...s.seq, lead: seq }, setup: { ...s.setup, enquiry: true },
            activity: [act({ title: 'New enquiry added', detail: `${lead.child} for Class ${lead.grade} · ${lead.source}`, kind: 'admission' }), ...s.activity],
          }
        })
      },
      moveLead(id, stage) {
        setState(s => {
          const lead = s.leads.find(l => l.id === id)
          if (!lead || (lead.stage === stage && !lead.lost)) return s
          let next: AppState = { ...s, leads: s.leads.map(l => (l.id === id ? { ...l, stage, lost: false, followUp: stage === 'Enrolled' ? null : l.followUp } : l)) }
          if (stage === 'Enrolled' && lead.stage !== 'Enrolled') {
            const [withStudent, student] = enrol(next, {
              name: lead.child, gender: 'F', grade: lead.grade, section: 'A', guardian: lead.guardian, relation: 'Parent', phone: lead.phone,
              email: '', dob: `${new Date().getFullYear() - 6}-06-15`,
            })
            next = { ...withStudent, activity: [act({ title: 'Admission confirmed', detail: `${student.name} enrolled in ${classKey(student)}`, kind: 'admission' }), ...withStudent.activity] }
          }
          return next
        })
      },
      markLeadLost(id) { setState(s => ({ ...s, leads: s.leads.map(l => (l.id === id ? { ...l, lost: true, followUp: null } : l)) })) },
      sendBroadcast(b) {
        setState(s => {
          const item: Broadcast = { ...b, id: `bc_${Date.now()}`, sentOn: now(), delivered: Math.round(b.recipients * 0.985), read: 0 }
          return {
            ...s, broadcasts: [item, ...s.broadcasts], setup: { ...s.setup, message: true },
            activity: [act({ title: 'Message sent', detail: `${b.title} · ${b.recipients} recipients`, kind: 'message' }), ...s.activity],
          }
        })
      },
      addAnnouncement(a) { setState(s => ({ ...s, announcements: [{ ...a, id: `an_${Date.now()}`, date: todayISO() }, ...s.announcements] })) },
      addHoliday(h) { setState(s => ({ ...s, holidays: [...s.holidays, { ...h, id: `hol_${Date.now()}` }] })) },
      addStaff(st) {
        setState(s => ({ ...s, staff: [...s.staff, { ...st, id: `EMP-${s.staff.length + 11}`, status: 'Present', joinedOn: todayISO() }] }))
      },
      setPeriods(key, slots, value) {
        setState(s => {
          const table = { ...(s.timetables[key] ?? {}) }
          slots.forEach(id => { table[id] = value })
          return {
            ...s, timetables: { ...s.timetables, [key]: table },
            activity: [act({ title: 'Timetable updated', detail: `Class ${key} · ${value ? value.subject : 'Free period'}`, kind: 'exam' }), ...s.activity],
          }
        })
      },
      replaceTimetable(key, table, note) {
        setState(s => {
          const timetables = { ...s.timetables }
          if (table) timetables[key] = table; else delete timetables[key]
          return { ...s, timetables, activity: [act({ title: 'New timetable created', detail: `Class ${key} · ${note}`, kind: 'exam' }), ...s.activity] }
        })
      },
      addBook(b) { setState(s => ({ ...s, books: [{ ...b, id: `book_${Date.now()}` }, ...s.books] })) },
      issueBook(bookId, studentId, days) {
        setState(s => {
          const book = s.books.find(b => b.id === bookId), student = s.students.find(x => x.id === studentId)
          if (!book || !student) return s
          const today = todayISO()
          return {
            ...s, issues: [{ id: `iss_${Date.now()}`, bookId, studentId, issuedOn: today, dueOn: addDays(today, days), returnedOn: null }, ...s.issues],
            activity: [act({ title: 'Library book issued', detail: `${book.title} to ${student.name}, ${classKey(student)}`, kind: 'office' }), ...s.activity],
          }
        })
      },
      returnBook(issueId) { setState(s => ({ ...s, issues: s.issues.map(i => (i.id === issueId ? { ...i, returnedOn: todayISO() } : i)) })) },
      addHomework(h) {
        setState(s => ({
          ...s, homework: [{ ...h, id: `hw_${Date.now()}`, assignedOn: todayISO() }, ...s.homework],
          activity: [act({ title: 'Homework posted', detail: `${h.classKey} · ${h.subject}: ${h.title}`, kind: 'exam' }), ...s.activity],
        }))
      },
      issueCertificate(studentId, kind, purpose) {
        const s = ref.current
        const seq = s.seq.cert + 1
        const student = s.students.find(x => x.id === studentId)!
        const cert: Certificate = { id: `cert_${seq}`, serial: `CERT-${seq}`, studentId, kind, purpose, issuedOn: todayISO() }
        const final: AppState = {
          ...s, certificates: [cert, ...s.certificates], seq: { ...s.seq, cert: seq },
          activity: [act({ title: `${kind} issued`, detail: `${student.name}, ${classKey(student)} · ${cert.serial}`, kind: 'office' }), ...s.activity],
        }
        ref.current = final; setState(final)
        return cert
      },
      addLeave(l) { setState(s => ({ ...s, leaves: [{ ...l, id: `lv_${Date.now()}`, status: 'Pending' }, ...s.leaves] })) },
      decideLeave(id, status) {
        setState(s => {
          const leave = s.leaves.find(l => l.id === id)
          if (!leave) return s
          const today = todayISO()
          const onLeaveNow = status === 'Approved' && leave.from <= today && leave.to >= today
          const person = s.staff.find(x => x.id === leave.staffId)
          return {
            ...s, leaves: s.leaves.map(l => (l.id === id ? { ...l, status } : l)),
            staff: onLeaveNow ? s.staff.map(x => (x.id === leave.staffId ? { ...x, status: 'On leave' } : x)) : s.staff,
            activity: [act({ title: `Leave ${status.toLowerCase()}`, detail: `${person?.name ?? 'Staff'} · ${leave.kind}`, kind: 'office' }), ...s.activity],
          }
        })
      },
      paySalaries(month, staffIds) {
        setState(s => {
          const already = new Set(s.salaryPaid[month] ?? [])
          const paying = s.staff.filter(x => staffIds.includes(x.id) && !already.has(x.id))
          if (paying.length === 0) return s
          const total = paying.reduce((a, x) => a + salaryOf(x), 0)
          const title = paying.length === 1 ? `Salary of ${paying[0].name} for ${monthLabel(month)}` : `Staff salaries for ${monthLabel(month)}`
          const expense: Expense = { id: `exp_${Date.now()}`, date: todayISO(), category: 'Salaries', title, paidTo: paying.length === 1 ? paying[0].name : `${paying.length} staff members`, amount: total, mode: 'Bank transfer' }
          return {
            ...s, salaryPaid: { ...s.salaryPaid, [month]: [...already, ...paying.map(x => x.id)] }, expenses: [expense, ...s.expenses],
            activity: [act({ title: 'Salaries paid', detail: `${rupees(total)} to ${paying.length} staff · ${monthLabel(month)}`, kind: 'fee' }), ...s.activity],
          }
        })
      },
      addVisitor(v) { setState(s => ({ ...s, visitors: [{ ...v, id: `vis_${Date.now()}`, inTime: now(), outTime: null }, ...s.visitors] })) },
      checkoutVisitor(id) { setState(s => ({ ...s, visitors: s.visitors.map(v => (v.id === id ? { ...v, outTime: now() } : v)) })) },
      addGatePass(g) {
        const s = ref.current
        const seq = s.seq.pass + 1
        const student = s.students.find(x => x.id === g.studentId)!
        const pass: GatePass = { ...g, id: `gp_${seq}`, passNo: `GP-${seq}`, time: now() }
        const final: AppState = {
          ...s, gatePasses: [pass, ...s.gatePasses], seq: { ...s.seq, pass: seq },
          activity: [act({ title: 'Gate pass issued', detail: `${student.name}, ${classKey(student)} · ${g.reason}`, kind: 'office' }), ...s.activity],
        }
        ref.current = final; setState(final)
        return pass
      },
      addExpense(e) {
        setState(s => ({
          ...s, expenses: [{ ...e, id: `exp_${Date.now()}` }, ...s.expenses],
          activity: [act({ title: 'Expense recorded', detail: `${rupees(e.amount)} · ${e.title}`, kind: 'fee' }), ...s.activity],
        }))
      },
      updateClient(id, patch) { setState(s => ({ ...s, clients: s.clients.map(c => (c.id === id ? { ...c, ...patch } : c)) })) },
      addClient(c, admin) {
        setState(s => {
          const id = `c_${Date.now()}`
          const accounts = admin ? [...s.accounts, { ...admin, id: uid('acc'), kind: 'schooladmin' as const, clientId: id, active: true }] : s.accounts
          return { ...s, accounts, clients: [...s.clients, { ...c, id, since: todayISO(), renewsOn: todayISO().slice(0, 8) + '28', modules: {} }] }
        })
      },
      updatePlan(id, patch) { setState(s => ({ ...s, plans: s.plans.map(p => (p.id === id ? { ...p, ...patch } : p)) })) },
      requestPlan(plan) { setState(s => ({ ...s, clients: s.clients.map(c => (c.id === sidRef.current ? { ...c, requestedPlan: plan } : c)) })) },
      readNotifications() { setState(s => ({ ...s, notifications: s.notifications.map(n => ({ ...n, read: true })) })) },
      dismissSetup() { setState(s => ({ ...s, setup: { ...s.setup, dismissed: true } })) },
      logActivity(a) { setState(s => ({ ...s, activity: [act(a), ...s.activity] })) },
      /** Resets this school's records only. Logins, plans and other schools stay as they are. */
      resetDemo() {
        const [platform] = split(ref.current)
        const fresh = { ...split(buildSeed())[1], ...platform } as AppState
        ref.current = fresh; setState(fresh)
      },
      signIn(email, password) {
        const s = ref.current
        const acc = s.accounts.find(a => a.email.toLowerCase() === email.trim().toLowerCase())
        if (!acc || acc.password !== password) return { ok: false, error: 'That email and password do not match. Check them and try again.' }
        if (!acc.active) return { ok: false, error: 'This login is switched off. Ask your school admin to switch it on.' }
        const client = acc.clientId ? s.clients.find(c => c.id === acc.clientId) : undefined
        if (acc.kind !== 'superadmin' && !client) return { ok: false, error: 'This school is no longer on SchoolOS.' }
        if (client?.status === 'Paused') return { ok: false, error: `${client.name} is paused on SchoolOS. Please contact the SchoolOS team.` }
        const signed = { ...acc, lastLogin: now() }
        const next = { ...s, accounts: s.accounts.map(a => (a.id === acc.id ? signed : a)) }
        ref.current = next; setState(next)
        setSession({ accountId: acc.id })
        switchSchool(acc.clientId ?? DEMO_CLIENT)
        return { ok: true, account: signed }
      },
      signOut() { setSession(null) },
      openSchool(clientId) { if (sessionRef.current) setSession({ ...sessionRef.current, schoolId: clientId }); switchSchool(clientId) },
      addAccount(a) {
        const acc: Account = { ...a, id: uid('acc'), active: true }
        setState(s => ({ ...s, accounts: [...s.accounts, acc] }))
        return acc
      },
      updateAccount(id, patch) { setState(s => ({ ...s, accounts: s.accounts.map(a => (a.id === id ? { ...a, ...patch } : a)) })) },
      removeAccount(id) { setState(s => ({ ...s, accounts: s.accounts.filter(a => a.id !== id) })) },
      addRole(r) {
        const role: StaffRole = { ...r, id: uid('role'), custom: true }
        setState(s => ({ ...s, roles: [...s.roles, role] }))
        return role
      },
      updateRole(id, patch) { setState(s => ({ ...s, roles: s.roles.map(r => (r.id === id ? { ...r, ...patch } : r)) })) },
      removeRole(id) { setState(s => ({ ...s, roles: s.roles.filter(r => r.id !== id) })) },
      setParentAccess(moduleId, on) { setState(s => ({ ...s, parentAccess: { ...s.parentAccess, [moduleId]: on } })) },
    }
  }, [])

  const account = session ? state.accounts.find(a => a.id === session.accountId) : undefined
  const role = account?.kind === 'staff' ? state.roles.find(r => r.id === account.roleId) : undefined
  const value = useMemo(() => ({ state, actions, session, account, role, schoolId }), [state, actions, session, account, role, schoolId])
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export function useStore() {
  const ctx = useContext(StoreCtx)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}

/* ---------- toasts ---------- */
type ToastItem = { id: number; message: string; tone: Tone; actionLabel?: string; onAction?: () => void }
const ToastCtx = createContext<(message: string, opts?: { tone?: Tone; actionLabel?: string; onAction?: () => void }) => void>(() => {})
export const useToast = () => useContext(ToastCtx)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const push = useCallback((message: string, opts?: { tone?: Tone; actionLabel?: string; onAction?: () => void }) => {
    const id = Date.now() + Math.random()
    setItems(list => [...list.slice(-2), { id, message, tone: opts?.tone ?? 'good', actionLabel: opts?.actionLabel, onAction: opts?.onAction }])
    window.setTimeout(() => setItems(list => list.filter(t => t.id !== id)), 4200)
  }, [])
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {items.map(t => (
          <div key={t.id} className={`toast tone-${t.tone}`}>
            <span className="toast-dot" />
            <span>{t.message}</span>
            {t.actionLabel && <button className="toast-action" onClick={() => { t.onAction?.(); setItems(l => l.filter(x => x.id !== t.id)) }}>{t.actionLabel}</button>}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  )
}

/* ---------- theme ---------- */
export type ThemeChoice = 'light' | 'dark' | 'system'
/** Colour themes a school can pick. Each one is a set of CSS tokens in style.css under [data-palette]. */
export const PALETTES = [
  { id: 'midnight', name: 'Midnight & Gold', swatch: ['#0e1631', '#0e6a85', '#e8b54a'] },
  { id: 'sapphire', name: 'Sapphire & Saffron', swatch: ['#0b1d4f', '#2251e0', '#ff9f1c'] },
  { id: 'emerald', name: 'Emerald & Lime', swatch: ['#052e26', '#0b7a5e', '#c6f36b'] },
  { id: 'plum', name: 'Plum & Coral', swatch: ['#2b0d35', '#a3306e', '#ff7d5c'] },
] as const
export type PaletteId = typeof PALETTES[number]['id']
const isPalette = (v: string | null): v is PaletteId => PALETTES.some(p => p.id === v)
const ThemeCtx = createContext<{ choice: ThemeChoice; resolved: 'light' | 'dark'; setChoice: (c: ThemeChoice) => void; palette: PaletteId; setPalette: (p: PaletteId) => void }>({ choice: 'system', resolved: 'light', setChoice: () => {}, palette: 'midnight', setPalette: () => {} })
export const useTheme = () => useContext(ThemeCtx)

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [choice, setChoiceState] = useState<ThemeChoice>(() => (localStorage.getItem(THEME_KEY) as ThemeChoice) || 'light')
  const [systemDark, setSystemDark] = useState(() => window.matchMedia('(prefers-color-scheme: dark)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const fn = (e: MediaQueryListEvent) => setSystemDark(e.matches)
    mq.addEventListener('change', fn)
    return () => mq.removeEventListener('change', fn)
  }, [])
  const [palette, setPaletteState] = useState<PaletteId>(() => { const v = localStorage.getItem(PALETTE_KEY); return isPalette(v) ? v : 'midnight' })
  useEffect(() => { document.documentElement.dataset.palette = palette }, [palette])
  const setPalette = useCallback((p: PaletteId) => { setPaletteState(p); try { localStorage.setItem(PALETTE_KEY, p) } catch { /* ignore */ } }, [])
  const resolved = choice === 'system' ? (systemDark ? 'dark' : 'light') : choice
  useEffect(() => { document.documentElement.dataset.theme = resolved }, [resolved])
  const setChoice = useCallback((c: ThemeChoice) => { setChoiceState(c); try { localStorage.setItem(THEME_KEY, c) } catch { /* ignore */ } }, [])
  const value = useMemo(() => ({ choice, resolved, setChoice, palette, setPalette }), [choice, resolved, setChoice, palette, setPalette])
  return <ThemeCtx.Provider value={value}>{children}</ThemeCtx.Provider>
}
