/* Who can open what.
   - The SchoolOS team (super admin) adds client schools and decides their plan and modules, in the admin panel.
   - A school admin runs one school: gives staff and parents their logins and decides what each staff role can open.
   - Staff see only the areas their role allows, and only for modules the school has.
   - Parents see the parent app for their own child, with the parts the school admin allows. */
import type { Account, StaffRole } from './data'

export type AreaId =
  | 'students' | 'admissions' | 'staff' | 'hr' | 'attendance' | 'academics' | 'exams' | 'library'
  | 'fees' | 'expenses' | 'messages' | 'transport' | 'office' | 'reports' | 'settings' | 'access'

export type Area = { id: AreaId; name: string; desc: string; paths: string[] }

/** The parts of the school dashboard a role can be given. Home is open to every staff login. */
export const AREAS: Area[] = [
  { id: 'students', name: 'Students', desc: 'Student records, profiles and parents’ numbers', paths: ['/students'] },
  { id: 'admissions', name: 'Admissions', desc: 'Enquiries and new admissions', paths: ['/admissions'] },
  { id: 'staff', name: 'Teachers & staff', desc: 'The staff list and contacts', paths: ['/teachers'] },
  { id: 'hr', name: 'Leave & payroll', desc: 'Approve leave and pay salaries', paths: ['/staff-hr'] },
  { id: 'attendance', name: 'Attendance', desc: 'Mark and correct class attendance', paths: ['/attendance'] },
  { id: 'academics', name: 'Classes, timetable & homework', desc: 'Class lists, the weekly timetable and homework', paths: ['/classes', '/timetable', '/homework'] },
  { id: 'exams', name: 'Exams & results', desc: 'Exam schedule and marks', paths: ['/examinations'] },
  { id: 'library', name: 'Library', desc: 'Issue and return books', paths: ['/library'] },
  { id: 'fees', name: 'Fees & payments', desc: 'Collect fees, print receipts, send reminders', paths: ['/fees', '/payments'] },
  { id: 'expenses', name: 'Expenses', desc: 'Record what the school spends', paths: ['/expenses'] },
  { id: 'messages', name: 'Messages & notices', desc: 'Message parents, notice board, holidays, parent app', paths: ['/messages', '/announcements', '/holidays', '/parent-app'] },
  { id: 'transport', name: 'Transport', desc: 'Buses, routes and live tracking', paths: ['/transport', '/bus-tracking'] },
  { id: 'office', name: 'Front office & certificates', desc: 'Visitors, gate passes, certificates and ID cards', paths: ['/front-office', '/certificates'] },
  { id: 'reports', name: 'Insights & reports', desc: 'Early warnings and downloadable reports', paths: ['/insights', '/reports'] },
  { id: 'settings', name: 'School settings & plan', desc: 'School profile, alerts, modules, sessions, plan & billing', paths: ['/settings', '/billing', '/modules', '/sessions'] },
  { id: 'access', name: 'Logins & permissions', desc: 'Give staff and parents logins and change these permissions', paths: ['/users'] },
]

export const ROLE_LABEL: Record<Account['kind'], string> = { superadmin: 'SchoolOS team', schooladmin: 'School admin', staff: 'Staff', parent: 'Parent' }

const areaOfPath = (path: string) => AREAS.find(a => a.paths.includes(path.split('?')[0]))

/** Can this login open this page of the school dashboard? Pages outside every area (Home) are open to all staff. */
export function canOpen(account: Account | undefined, role: StaffRole | undefined, path: string) {
  if (!account) return false
  if (account.kind === 'superadmin' || account.kind === 'schooladmin') return true
  if (account.kind === 'parent') return false
  const area = areaOfPath(path)
  return !area || !!role?.areas.includes(area.id)
}

/** What a login is called in the account menu: "Teacher · Silver Oak Academy". */
export function accountLabel(account: Account, role?: StaffRole) {
  return account.kind === 'staff' ? role?.name ?? 'Staff' : ROLE_LABEL[account.kind]
}
