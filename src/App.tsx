import { useState, type ReactNode } from 'react'
import { NavLink, Route, Routes, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, Users, UserPlus, GraduationCap, ContactRound, ClipboardCheck,
  CalendarDays, FileCheck2, IndianRupee, CreditCard, Bus, MapPin, PartyPopper,
  Megaphone, CalendarClock, School, BarChart3, Settings, Search, Bell, ChevronLeft,
  ChevronRight, Menu, Plus, Download, MoreHorizontal, TrendingUp, TrendingDown,
  WalletCards, Clock3, CheckCircle2, X, UserRound, LogOut, RefreshCw
} from 'lucide-react'
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer,
  Tooltip, XAxis, YAxis
} from 'recharts'

const nav = [
  { section: 'MAIN', items: [
    ['Dashboard','/','layout'], ['Students','/students','users'], ['Admissions','/admissions','plus'],
    ['Academics','/academics','graduation'], ['Teachers & Staff','/teachers','staff'],
    ['Attendance','/attendance','check'], ['Timetable','/timetable','calendar'], ['Examinations','/examinations','exam']
  ]},
  { section: 'FINANCE', items: [
    ['Fee Management','/fees','rupee'], ['Payments & Transactions','/payments','card']
  ]},
  { section: 'OPERATIONS', items: [
    ['Transport Management','/transport','bus'], ['Bus Tracking','/bus-tracking','map'],
    ['Holiday Management','/holidays','party'], ['Announcements','/announcements','megaphone']
  ]},
  { section: 'ADMINISTRATION', items: [
    ['Academic Sessions','/sessions','session'], ['Classes & Sections','/classes','school'],
    ['Reports & Analytics','/reports','chart'], ['Settings','/settings','settings']
  ]}
] as const

const iconMap: Record<string, ReactNode> = {
  layout:<LayoutDashboard />, users:<Users />, plus:<UserPlus />, graduation:<GraduationCap />,
  staff:<ContactRound />, check:<ClipboardCheck />, calendar:<CalendarDays />, exam:<FileCheck2 />,
  rupee:<IndianRupee />, card:<CreditCard />, bus:<Bus />, map:<MapPin />, party:<PartyPopper />,
  megaphone:<Megaphone />, session:<CalendarClock />, school:<School />, chart:<BarChart3 />, settings:<Settings />
}

function SpecialPage({ path }: {path:string}) {
  const configs: Record<string,{cards:string[]; tableTitle:string; rows:string[][]}> = {
    '/academics':{cards:['Classes','Sections','Subjects','Allocations'],tableTitle:'Subject & class overview',rows:[['Mathematics','VII-A','Arun Verma','Active'],['Science','IX-B','Kavita Rao','Active'],['English','VI-C','Pooja Das','Active']]},
    '/transport':{cards:['Vehicles','Drivers','Routes','Assignments'],tableTitle:'Fleet and routes',rows:[['DL 1PC 2048','North Route','Rajesh Kumar','On trip'],['DL 1PC 7712','South Route','Mohit Singh','At school']]},
    '/examinations':{cards:['Examinations','Pending results','Published','Report cards'],tableTitle:'Examination schedule',rows:[['Mid-Term Examination','VII-X','20 Dec 2026','Scheduled'],['Unit Test 3','VI-XII','08 Dec 2026','Published']]},
    '/reports':{cards:['Student reports','Fee reports','Academic reports','Transport reports'],tableTitle:'Available reports',rows:[['Student Attendance','November 2026','CSV, PDF','Ready'],['Fee Collection','November 2026','CSV, PDF','Ready']]},
    '/classes':{cards:['38 Classes','76 Sections','1248 Students','18 Subjects'],tableTitle:'Classes and sections',rows:[['VII','A, B, C','132','Arun Verma'],['IX','A, B','118','Kavita Rao']]},
    '/admissions':{cards:['Applications','In review','Approved','Offers sent'],tableTitle:'Admission pipeline',rows:[['Aarav Sharma','ADM-1048','VII-A','Approved'],['Meera Kapoor','ADM-1047','IX-B','In review']]},
    '/payments':{cards:['₹18.45L Collected','₹4.25L Pending','₹72K Overdue','312 Transactions'],tableTitle:'Payment history',rows:[['TXN-88291','Aarav Sharma','₹24,500','UPI','02 Dec 2026'],['TXN-88290','Meera Kapoor','₹18,000','Cash','02 Dec 2026']]},
    '/settings':{cards:['Campus profile','Academic settings','Roles & permissions','Notifications'],tableTitle:'Configuration status',rows:[['Campus details','Delhi Public School','Configured','Active'],['SMS notifications','Twilio demo','Configured','Active']]},
  }
  const cfg = configs[path] || configs['/academics']
  return <>
    <div className="module-grid" style={{marginBottom:'14px'}}>{cfg.cards.map((name,i)=><div className="card module-card" key={name}><div className="module-icon">{i%2?<BarChart3 size={18}/>:<School size={18}/>}</div><h3>{name}</h3><p>{i%2?'View and manage records':'Demo configuration available'}</p></div>)}</div>
    <div className="card panel"><div className="panel-head"><div><h3 className="panel-title">{cfg.tableTitle}</h3><div className="panel-subtitle">Local demo records</div></div><button className="btn small"><RefreshCw size={13}/> Refresh</button></div><div className="table-wrap"><table><tbody>{cfg.rows.map((row,i)=><tr key={i}>{row.map((cell,j)=><td key={j}>{j===row.length-1?<Status label={cell} tone={cell==='Overdue'||cell==='At risk'?'red':'green'}/>:cell}</td>)}</tr>)}</tbody></table></div></div>
  </>
}

function AttendancePage() {
  const [tab,setTab]=useState('Student Attendance')
  const [selected,setSelected]=useState<Record<number,string>>({})
  const rows=['Aarav Sharma','Meera Kapoor','Vivaan Mehta','Ananya Singh','Ishaan Gupta','Sara Khan']
  return <><div className="page-header"><div><h1>Attendance Management</h1><p>Mark and review attendance records</p></div><button className="btn primary"><ClipboardCheck size={15}/> Mark Attendance</button></div>
    <div className="card panel"><div className="tabs"><button className={`tab ${tab==='Student Attendance'?'active':''}`} onClick={()=>setTab('Student Attendance')}>Student Attendance</button><button className={`tab ${tab==='Teacher Attendance'?'active':''}`} onClick={()=>setTab('Teacher Attendance')}>Teacher Attendance</button></div>
      <div className="filters"><input className="filter-select" type="date" defaultValue="2026-12-02"/><select className="filter-select"><option>VII</option><option>IX</option><option>XI</option></select><select className="filter-select"><option>A</option><option>B</option><option>C</option></select></div>
      <div className="kpi-grid" style={{gridTemplateColumns:'repeat(4,1fr)',marginBottom:'12px'}}><StatCard label="Present" value="1,156" change="92.6%" icon={<CheckCircle2 size={17}/>} tone="green"/><StatCard label="Absent" value="92" change="7.4%" icon={<UserRound size={17}/>} tone="red"/><StatCard label="Late" value="31" change="2.5%" icon={<Clock3 size={17}/>} tone="amber"/><StatCard label="Unmarked" value="0" change="Complete" icon={<ClipboardCheck size={17}/>}/></div>
      <div className="table-wrap"><table><thead><tr><th>{tab==='Student Attendance'?'Student':'Employee'}</th><th>ID</th><th>Class / Department</th><th>Status</th><th>Action</th></tr></thead><tbody>{rows.map((r,i)=><tr key={r}><td><strong>{r}</strong></td><td>{tab==='Student Attendance'?`ADM-${1048-i}`:`EMP-${24+i}`}</td><td>{i%2?'IX-B':'VII-A'}</td><td><Status label={selected[i]||'Present'} tone={selected[i]==='Absent'?'red':selected[i]==='Late'?'amber':'green'}/></td><td><select className="filter-select" value={selected[i]||'Present'} onChange={e=>setSelected({...selected,[i]:e.target.value})}><option>Present</option><option>Absent</option><option>Late</option></select></td></tr>)}</tbody></table></div>
    </div></>
}

function TimetablePage({onAdd,modal,onClose,onSave}:{onAdd:()=>void;modal:boolean;onClose:()=>void;onSave:()=>void}) {
  const days=['Time','Monday','Tuesday','Wednesday','Thursday','Friday']
  const lessons=[['08:00','Mathematics','Science','English','Social Science','Computer'],['09:00','English','Mathematics','Science','English','Mathematics'],['10:30','Science','Hindi','Mathematics','Science','English'],['11:30','Hindi','English','Hindi','Mathematics','Science'],['13:30','Computer','Science','Computer','Hindi','Art']]
  return <><div className="page-header"><div><h1>Timetable Management</h1><p>Weekly class schedule</p></div><div className="header-actions"><select className="filter-select"><option>VII-A</option><option>IX-B</option><option>XI-A</option></select><button className="btn primary" onClick={onAdd}><Plus size={15}/> Create Timetable</button></div></div><div className="card panel"><div className="table-wrap"><div className="week-grid"><div className="week-grid head" style={{display:'contents'}}>{days.map(d=><div className="head" key={d}>{d}</div>)}</div>{lessons.map((row,i)=>row.map((c,j)=>j===0?<div className="period" key={`${i}-${j}`}>{c}</div>:<div key={`${i}-${j}`}><div className="lesson" style={{margin:'0',width:'100%',height:'100%'}}><strong>{c}</strong><div style={{fontSize:'9px',color:'#8791a3',marginTop:'5px'}}>{j%2?'Mr. Verma':'Ms. Rao'}</div></div></div>))}</div></div></div>{modal&&<Modal title="Create Timetable" onClose={onClose} onSubmit={onSave}><div className="form-grid"><div className="field"><label>Class</label><select><option>VII-A</option><option>IX-B</option></select></div><div className="field"><label>Day</label><select><option>Monday</option><option>Tuesday</option></select></div><div className="field"><label>Period</label><select><option>08:00 - 09:00</option><option>09:00 - 10:00</option></select></div><div className="field"><label>Subject</label><select><option>Mathematics</option><option>Science</option></select></div></div></Modal>}</>
}

function SessionsPage({onAdd,modal,onClose,onSave}:{onAdd:()=>void;modal:boolean;onClose:()=>void;onSave:()=>void}) {
  const rows=[['2025–26','01 Apr 2025','31 Mar 2026','Closed'],['2026–27','01 Apr 2026','31 Mar 2027','Active'],['2027–28','01 Apr 2027','31 Mar 2028','Upcoming']]
  return <><div className="page-header"><div><h1>Academic Sessions</h1><p>Configure academic year periods</p></div><button className="btn primary" onClick={onAdd}><Plus size={15}/> Create Session</button></div><div className="card panel"><div className="table-wrap"><table><thead><tr><th>Session</th><th>Start date</th><th>End date</th><th>Status</th><th>Action</th></tr></thead><tbody>{rows.map(r=><tr key={r[0]}><td><strong>{r[0]}</strong></td><td>{r[1]}</td><td>{r[2]}</td><td><Status label={r[3]} tone={r[3]==='Active'?'green':r[3]==='Upcoming'?'blue':'gray'}/></td><td><button className="btn small">{r[3]==='Active'?'Manage':'Activate'}</button></td></tr>)}</tbody></table></div></div>{modal&&<Modal title="Create Academic Session" onClose={onClose} onSubmit={onSave}><div className="form-grid"><div className="field"><label>Session name</label><input defaultValue="2027–28"/></div><div className="field"><label>Status</label><select><option>Upcoming</option><option>Active</option></select></div><div className="field"><label>Start date</label><input type="date" defaultValue="2027-04-01"/></div><div className="field"><label>End date</label><input type="date" defaultValue="2028-03-31"/></div></div></Modal>}</>
}

function HolidayPage({onAdd,modal,onClose,onSave}:{onAdd:()=>void;modal:boolean;onClose:()=>void;onSave:()=>void}) {
  const names=['','1','2','3','4','5','6','7','8','9','10','11','12','13','14','15','16','17','18','19','20','21','22','23','24','25','26','27','28','29','30','31','','']
  return <><div className="page-header"><div><h1>Holiday Management</h1><p>December 2026 calendar</p></div><button className="btn primary" onClick={onAdd}><Plus size={15}/> Add Holiday</button></div><div className="card panel"><div className="calendar"><div className="day-head">Mon</div><div className="day-head">Tue</div><div className="day-head">Wed</div><div className="day-head">Thu</div><div className="day-head">Fri</div><div className="day-head">Sat</div><div className="day-head">Sun</div>{names.map((n,i)=>n?<div className={['25','24'].includes(n)?'holiday':''} key={i}><strong>{n}</strong>{n==='25'&&<div style={{color:'#b45309',fontSize:'9px',marginTop:'8px'}}>Christmas</div>}{n==='24'&&<div style={{color:'#b45309',fontSize:'9px',marginTop:'8px'}}>Half day</div>}</div>:<div key={i}/>)}</div></div>{modal&&<Modal title="Add Holiday" onClose={onClose} onSubmit={onSave}><div className="form-grid"><div className="field"><label>Holiday name</label><input placeholder="e.g. Republic Day"/></div><div className="field"><label>Category</label><select><option>National holiday</option><option>School holiday</option><option>Regional holiday</option></select></div><div className="field"><label>Start date</label><input type="date"/></div><div className="field"><label>End date</label><input type="date"/></div></div></Modal>}</>
}

function BusTracking() {
  const buses=[
    {name:'DL 1PC 2048',route:'North Campus • Route 4',driver:'Rajesh Kumar',status:'Live',time:'Updated 18 sec ago',cls:'' ,left:'25%',top:'30%'},
    {name:'DL 1PC 7712',route:'South Campus • Route 2',driver:'Mohit Singh',status:'Delayed',time:'Updated 2 min ago',cls:'delayed',left:'66%',top:'48%'},
    {name:'DL 1PC 5521',route:'East Campus • Route 7',driver:'Sanjay Das',status:'GPS unavailable',time:'Last update 22 min ago',cls:'offline',left:'44%',top:'72%'},
  ]
  const [selected,setSelected]=useState(0)
  const b=buses[selected]
  return <><div className="page-header"><div><h1>Live Bus Tracking</h1><p>Mock GPS view • Demo fleet data</p></div><button className="btn"><RefreshCw size={14}/> Refresh</button></div><div className="tracking-layout"><div className="card live-map">{buses.map((x,i)=><button key={x.name} aria-label={x.name} className={`map-marker ${x.cls}`} style={{left:x.left,top:x.top}} onClick={()=>setSelected(i)}><Bus size={15}/></button>)}</div><div className="card panel"><div className="panel-head"><div><h3 className="panel-title">{b.name}</h3><div className="panel-subtitle">{b.route}</div></div><Status label={b.status} tone={b.status==='Live'?'green':b.status==='Delayed'?'amber':'gray'}/></div><div style={{borderTop:'1px solid #eef1f5',paddingTop:'14px'}}><div className="activity"><div className="activity-dot"><UserRound size={14}/></div><div><div className="activity-title">Driver</div><div className="activity-meta">{b.driver}</div></div></div><div className="activity"><div className="activity-dot"><MapPin size={14}/></div><div><div className="activity-title">Current route</div><div className="activity-meta">{b.route}</div></div></div><div className="activity"><div className="activity-dot"><Clock3 size={14}/></div><div><div className="activity-title">GPS update</div><div className="activity-meta">{b.time}</div></div></div></div><button className="btn" style={{width:'100%',justifyContent:'center',marginTop:'10px'}}>View trip details</button></div></div></>
}

function AnnouncementsPage({onAdd,modal,onClose,onSave}:{onAdd:()=>void;modal:boolean;onClose:()=>void;onSave:()=>void}) {
  const items=[['Annual Sports Day','Registration closes Friday','02 Dec – 12 Dec','All students','High','Published'],['Parent-Teacher Meeting','Campus-wide Saturday PTM','05 Dec – 06 Dec','Parents','Medium','Published'],['Winter Uniform Notice','Updated dress code','01 Dec – 31 Dec','Students','Normal','Draft']]
  return <><div className="page-header"><div><h1>Announcements & Sliders</h1><p>Manage published banners and notices</p></div><button className="btn primary" onClick={onAdd}><Plus size={15}/> Add Banner</button></div><div className="dashboard-grid" style={{gridTemplateColumns:'1fr 1fr'}}><div className="card panel"><div className="panel-head"><h3 className="panel-title">Carousel Preview</h3><Status label="Live preview" tone="blue"/></div><div style={{height:'210px',borderRadius:'9px',background:'linear-gradient(135deg,#1d4ed8,#60a5fa)',color:'#fff',padding:'28px',position:'relative',overflow:'hidden'}}><div style={{fontSize:'11px',textTransform:'uppercase',letterSpacing:'1px',opacity:.75}}>SchoolOS Showcase</div><h2 style={{fontSize:'24px',margin:'18px 0 8px'}}>Annual Sports Day 2026</h2><p style={{fontSize:'12px',opacity:.85}}>Registrations close this Friday</p><button className="btn" style={{marginTop:'18px'}}>Register now</button></div></div><div className="card panel"><div className="panel-head"><h3 className="panel-title">Campaigns</h3><button className="text-btn">Manage</button></div><div className="table-wrap"><table><thead><tr><th>Title</th><th>Audience</th><th>Priority</th><th>Status</th></tr></thead><tbody>{items.map(r=><tr key={r[0]}><td><strong>{r[0]}</strong><div style={{fontSize:'10px',color:'#98a2b3',marginTop:'3px'}}>{r[2]}</div></td><td>{r[3]}</td><td>{r[4]}</td><td><Status label={r[5]} tone={r[5]==='Published'?'green':'gray'}/></td></tr>)}</tbody></table></div></div></div>{modal&&<Modal title="Add Announcement Banner" onClose={onClose} onSubmit={onSave}><div className="form-grid"><div className="field"><label>Title</label><input placeholder="Banner title"/></div><div className="field"><label>Target audience</label><select><option>All users</option><option>Students</option><option>Parents</option></select></div><div className="field" style={{gridColumn:'1/-1'}}><label>Description</label><textarea placeholder="Banner description"/></div><div className="field"><label>Start date</label><input type="date"/></div><div className="field"><label>Expiry date</label><input type="date"/></div></div></Modal>}</>
}

export default function App() {
  const [collapsed,setCollapsed]=useState(false)
  const [mobileOpen,setMobileOpen]=useState(false)
  const [profileOpen,setProfileOpen]=useState(false)
  const location=useLocation()
  const title=pageNames[location.pathname]||'Page'
  return <div className="app-shell"><aside className={`sidebar ${collapsed?'collapsed':''} ${mobileOpen?'mobile-open':''}`}>
    <div className="brand"><div className="brand-mark">S</div><div className="brand-name">SchoolOS</div></div>
    <nav className="nav-scroll">{nav.map(section=><div key={section.section}><div className="nav-section">{section.section}</div>{section.items.map(item=>{const [label,path,key]=item;return <NavLink key={path} to={path} title={collapsed?label:undefined} onClick={()=>setMobileOpen(false)} className={({isActive})=>`nav-item ${isActive?'active':''}`}><span>{iconMap[key]}</span><span className="nav-label">{label}</span></NavLink>})}</div>)}</nav>
    <div className="sidebar-footer"><button className="collapse-btn" onClick={()=>setCollapsed(!collapsed)}>{collapsed?<ChevronRight size={16}/>:<ChevronLeft size={16}/>}</button></div>
  </aside>
  <div className={`main-shell ${collapsed?'expanded':''}`}><header className="topbar"><div style={{display:'flex',alignItems:'center',gap:'10px'}}><button className="icon-btn mobile-menu" onClick={()=>setMobileOpen(!mobileOpen)}><Menu size={17}/></button><div className="top-left"><div className="page-title">{title}</div><div className="breadcrumb">Administration / {title}</div></div></div><div className="top-actions"><div className="global-search"><Search size={14}/><input placeholder="Search students, fees..."/></div><select className="top-select"><option>2026–27</option><option>2025–26</option></select><select className="top-select branch"><option>Delhi Public School – Demo Campus</option></select><button className="icon-btn"><Bell size={16}/><span className="unread">5</span></button><button className="avatar" style={{border:0}} onClick={()=>setProfileOpen(!profileOpen)}>AD</button></div>{profileOpen&&<div className="profile-menu"><button><UserRound size={14}/> Profile</button><button><Settings size={14}/> Settings</button><button><LogOut size={14}/> Logout</button></div>}</header><main className="content"><Routes><Route path="/" element={<Dashboard/>}/>{Object.keys(pageNames).filter(p=>p!=='/').map(p=><Route key={p} path={p} element={<ModulePage path={p}/>}/>)}</Routes></main></div></div>
}

const pageNames: Record<string,string> = {
  '/':'Dashboard','/students':'Students','/admissions':'Admissions','/academics':'Academics',
  '/teachers':'Teachers & Staff','/attendance':'Attendance','/timetable':'Timetable',
  '/examinations':'Examinations','/fees':'Fee Management','/payments':'Payments & Transactions',
  '/transport':'Transport Management','/bus-tracking':'Bus Tracking','/holidays':'Holiday Management',
  '/announcements':'Announcements','/sessions':'Academic Sessions','/classes':'Classes & Sections',
  '/reports':'Reports & Analytics','/settings':'Settings'
}

function Status({ label, tone='gray' }: {label:string; tone?:'green'|'blue'|'amber'|'red'|'gray'}) {
  return <span className={`status ${tone}`}>{label}</span>
}

function StatCard({ label, value, change, icon, tone='blue', down=false }: {
  label:string; value:string; change:string; icon:ReactNode; tone?:'blue'|'green'|'amber'|'red'; down?:boolean
}) {
  return <div className="card kpi-card">
    <div className="kpi-head"><span className="kpi-label">{label}</span><span className={`kpi-icon ${tone}`}>{icon}</span></div>
    <div className="kpi-value">{value}</div>
    <div className={`kpi-change ${down?'down':''}`}>{down?<TrendingDown size={11}/>:<TrendingUp size={11}/>} {change}</div>
  </div>
}

function Modal({ title, onClose, onSubmit, children }: { title:string; onClose:()=>void; onSubmit:()=>void; children:ReactNode }) {
  return <div className="modal-backdrop" onMouseDown={onClose}>
    <div className="modal" onMouseDown={e=>e.stopPropagation()}>
      <div className="modal-head"><h3>{title}</h3><button className="icon-btn" onClick={onClose}><X size={16}/></button></div>
      <div className="modal-body">{children}</div>
      <div className="modal-foot"><button className="btn" onClick={onClose}>Cancel</button><button className="btn primary" onClick={onSubmit}>Save</button></div>
    </div>
  </div>
}

function Toast({ message }: {message:string}) {
  return <div className="toast"><CheckCircle2 size={17}/>{message}</div>
}

function Dashboard() {
  const [range,setRange] = useState('Today')
  const attendance = [
    {name:'Mon',Present:1120,Absent:85,Late:43},{name:'Tue',Present:1148,Absent:72,Late:28},
    {name:'Wed',Present:1132,Absent:79,Late:37},{name:'Thu',Present:1156,Absent:92,Late:31},
    {name:'Fri',Present:1171,Absent:64,Late:25},{name:'Sat',Present:1104,Absent:103,Late:41}
  ]
  const fees = [
    {name:'Jan',Due:22,Collected:17,Outstanding:5},{name:'Feb',Due:24,Collected:19,Outstanding:5},
    {name:'Mar',Due:23,Collected:20,Outstanding:3},{name:'Apr',Due:26,Collected:21,Outstanding:5},
    {name:'May',Due:25,Collected:23,Outstanding:2},{name:'Jun',Due:27,Collected:24,Outstanding:3}
  ]
  const admissions = [
    ['Aarav Sharma','ADM-2026-1048','VII-A','Rajesh Sharma','02 Dec 2026','Approved','green'],
    ['Meera Kapoor','ADM-2026-1047','IX-B','Anita Kapoor','02 Dec 2026','Pending','amber'],
    ['Vivaan Mehta','ADM-2026-1046','V-C','Kunal Mehta','01 Dec 2026','Approved','green'],
    ['Ananya Singh','ADM-2026-1045','XI-A','Priya Singh','30 Nov 2026','Review','blue'],
  ] as const
  return <>
    <div className="welcome">
      <div><h1>Good Morning, Administrator!</h1><p>Here is what's happening at your school today.</p></div>
      <div style={{display:'flex',alignItems:'center'}}><span>{new Intl.DateTimeFormat('en-IN',{weekday:'long',day:'2-digit',month:'short',year:'numeric'}).format(new Date())}</span><span className="demo-pill">Demo data</span></div>
    </div>
    <div className="kpi-grid">
      <StatCard label="Total Students" value="1,248" change="3.2% vs last month" icon={<Users size={17}/>} />
      <StatCard label="Total Teachers" value="68" change="2 new this month" icon={<ContactRound size={17}/>} tone="green"/>
      <StatCard label="Present Today" value="1,156" change="92.6% attendance" icon={<CheckCircle2 size={17}/>} tone="green"/>
      <StatCard label="Absent Today" value="92" change="1.8% vs yesterday" icon={<UserRound size={17}/>} tone="red" down/>
      <StatCard label="Fees Collected" value="₹18.45L" change="12.4% vs last month" icon={<WalletCards size={17}/>} tone="amber"/>
      <StatCard label="Pending Fees" value="₹4.25L" change="₹72K overdue" icon={<IndianRupee size={17}/>} tone="red"/>
    </div>
    <div className="dashboard-grid">
      <div className="card panel">
        <div className="panel-head"><div><h3 className="panel-title">Attendance Analytics</h3><div className="panel-subtitle">Student attendance overview</div></div><div className="segmented">{['Today','This Week','This Month'].map(x=><button key={x} className={range===x?'active':''} onClick={()=>setRange(x)}>{x}</button>)}</div></div>
        <div className="chart-wrap"><ResponsiveContainer><AreaChart data={attendance}><defs><linearGradient id="p" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#2563eb" stopOpacity={0.18}/><stop offset="95%" stopColor="#2563eb" stopOpacity={0}/></linearGradient></defs><CartesianGrid stroke="#edf0f5" vertical={false}/><XAxis dataKey="name" tick={{fontSize:10,fill:'#929baa'}} axisLine={false} tickLine={false}/><YAxis tick={{fontSize:10,fill:'#929baa'}} axisLine={false} tickLine={false}/><Tooltip/><Area type="monotone" dataKey="Present" stroke="#2563eb" fill="url(#p)" strokeWidth={2}/><Area type="monotone" dataKey="Absent" stroke="#ef4444" fill="transparent" strokeWidth={1.5}/><Area type="monotone" dataKey="Late" stroke="#f59e0b" fill="transparent" strokeWidth={1.5}/></AreaChart></ResponsiveContainer></div>
      </div>
      <div className="card panel">
        <div className="panel-head"><div><h3 className="panel-title">Fee Collection</h3><div className="panel-subtitle">Monthly collection performance</div></div><span className="status blue">91.2% collected</span></div>
        <div className="chart-wrap"><ResponsiveContainer><BarChart data={fees}><CartesianGrid stroke="#edf0f5" vertical={false}/><XAxis dataKey="name" tick={{fontSize:10,fill:'#929baa'}} axisLine={false} tickLine={false}/><YAxis tick={{fontSize:10,fill:'#929baa'}} axisLine={false} tickLine={false}/><Tooltip formatter={(v)=>`₹${v}L`}/><Legend iconType="circle" wrapperStyle={{fontSize:'10px'}}/><Bar dataKey="Collected" fill="#2563eb" radius={[3,3,0,0]} barSize={12}/><Bar dataKey="Outstanding" fill="#dce4ef" radius={[3,3,0,0]} barSize={12}/></BarChart></ResponsiveContainer></div>
      </div>
    </div>
    <div className="dashboard-grid" style={{gridTemplateColumns:'1.45fr 1fr'}}>
      <div className="card panel">
        <div className="panel-head"><div><h3 className="panel-title">Recent Admissions</h3><div className="panel-subtitle">Latest student applications</div></div><button className="text-btn">View All <ChevronRight size={14}/></button></div>
        <div className="table-wrap"><table><thead><tr><th>Student name</th><th>Admission no.</th><th>Class</th><th>Parent</th><th>Date</th><th>Status</th></tr></thead><tbody>{admissions.map(r=><tr key={r[1]}><td><strong>{r[0]}</strong></td><td>{r[1]}</td><td>{r[2]}</td><td>{r[3]}</td><td>{r[4]}</td><td><Status label={r[5]} tone={r[6]}/></td></tr>)}</tbody></table></div>
      </div>
      <div className="card panel">
        <div className="panel-head"><div><h3 className="panel-title">Today's Timetable</h3><div className="panel-subtitle">Upcoming classes</div></div><button className="text-btn">View timetable <ChevronRight size={14}/></button></div>
        {[['09:00','Mathematics','Mr. Arun Verma • VII-A • Room 204'],['10:30','Science','Ms. Kavita Rao • IX-B • Lab 2'],['12:15','English','Mrs. Pooja Das • VI-C • Room 108'],['14:00','Computer Science','Mr. Vikram Jain • XI-A • Lab 4']].map(r=><div className="timetable-row" key={r[0]}><span className="time">{r[0]}</span><div><div className="class-name">{r[1]}</div><div className="class-meta">{r[2]}</div></div><ChevronRight size={14} color="#a4adba"/></div>)}
      </div>
    </div>
    <div className="bottom-grid">
      <div className="card panel"><div className="panel-head"><div><h3 className="panel-title">Recent Activities</h3></div><button className="text-btn">View all</button></div>
        {[['New student admission','Aarav Sharma admitted to VII-A','12 min ago',<UserPlus size={14}/>],['Fee payment received','₹24,500 received from Meera Kapoor','28 min ago',<IndianRupee size={14}/>],['Teacher attendance updated','Updated by Kavita Rao','1 hr ago',<ClipboardCheck size={14}/>],['Examination results published','XII Final • Mathematics','2 hrs ago',<FileCheck2 size={14}/>],['Holiday announcement','Winter break notice published','3 hrs ago',<Megaphone size={14}/>]].map(a=><div className="activity" key={a[1] as string}><div className="activity-dot">{a[3]}</div><div><div className="activity-title">{a[0]}</div><div className="activity-meta">{a[1]} • {a[2]}</div></div></div>)}
      </div>
      <div className="card panel"><div className="panel-head"><div><h3 className="panel-title">Transport Overview</h3><div className="panel-subtitle">Live fleet summary</div></div><button className="text-btn">Live tracking</button></div>
        <div className="transport-map"><div className="road"/><div className="bus-marker" style={{left:'18%',top:'38%'}}><Bus size={10}/></div><div className="bus-marker" style={{left:'58%',top:'56%',background:'#16a34a'}}><Bus size={10}/></div><div className="bus-marker" style={{left:'78%',top:'25%'}}><Bus size={10}/></div></div>
        <div className="transport-stats"><div className="transport-stat"><strong>8</strong><span>Total buses</span></div><div className="transport-stat"><strong>6</strong><span>Active</span></div><div className="transport-stat"><strong>2</strong><span>Inactive</span></div><div className="transport-stat"><strong>4</strong><span>Trips</span></div><div className="transport-stat"><strong>7</strong><span>On duty</span></div></div>
      </div>
      <div className="card panel"><div className="panel-head"><div><h3 className="panel-title">Announcements</h3></div><button className="text-btn"><Plus size={13}/> Add</button></div>
        {[['Annual Sports Day','Registrations close this Friday','02 Dec','All students','High'],['Parent-Teacher Meeting','PTM scheduled for Saturday','01 Dec','Parents','Medium'],['Winter Uniform','Updated dress code notice','29 Nov','Students','Normal']].map((a,i)=><div className="announcement" key={a[0]}><h4>{a[0]}</h4><p>{a[1]}</p><div className="announcement-meta"><span>{a[2]} • {a[3]}</span><Status label={a[4]} tone={i===0?'red':i===1?'amber':'gray'}/></div></div>)}
      </div>
    </div>
  </>
}

const moduleRows: Record<string, {title:string; subtitle:string; cols:string[]; rows:string[][]}[]> = {
  '/students':[{
    title:'Student Directory',subtitle:'1,248 enrolled students',
    cols:['Student','Admission No.','Class','Parent','Status',''],
    rows:[['Aarav Sharma','ADM-2026-1048','VII-A','Rajesh Sharma','Active',''],['Meera Kapoor','ADM-2026-1047','IX-B','Anita Kapoor','Active',''],['Vivaan Mehta','ADM-2026-1046','V-C','Kunal Mehta','Active',''],['Ananya Singh','ADM-2026-1045','XI-A','Priya Singh','Inactive','']]
  }],
  '/teachers':[{
    title:'Employee Directory',subtitle:'68 teaching and non-teaching employees',
    cols:['Employee','ID','Designation','Assigned','Contact','Status',''],
    rows:[['Arun Verma','EMP-024','Mathematics Teacher','VII-A, VIII-B','98765 43210','Present',''],['Kavita Rao','EMP-031','Science Teacher','IX-B, X-A','98111 22045','Present',''],['Pooja Das','EMP-018','English Teacher','VI-C, VII-A','99002 18765','Absent','']]
  }],
  '/fees':[{
    title:'Student Fee Records',subtitle:'Current academic session',
    cols:['Student','Admission','Class','Amount due','Paid','Status',''],
    rows:[['Aarav Sharma','ADM-1048','VII-A','₹84,000','₹84,000','Paid',''],['Meera Kapoor','ADM-1047','IX-B','₹92,000','₹68,000','Partial',''],['Vivaan Mehta','ADM-1046','V-C','₹78,000','₹78,000','Paid',''],['Ananya Singh','ADM-1045','XI-A','₹96,000','₹24,000','Overdue','']]
  }]
}

function ModulePage({ path }: {path:string}) {
  const [modal,setModal] = useState(false)
  const [toast,setToast] = useState('')
  const [tab,setTab] = useState(path==='/attendance'?'Student Attendance':'')
  const [search,setSearch] = useState('')
  const title = pageNames[path] || 'Page'
  const addLabels: Record<string,string> = {'/students':'Add Student','/teachers':'Add Employee','/fees':'Record Payment','/transport':'Add Vehicle','/holidays':'Add Holiday','/announcements':'Add Banner','/sessions':'Create Session','/examinations':'Create Examination','/timetable':'Create Timetable','/academics':'Add Subject','/admissions':'New Admission','/attendance':'Mark Attendance','/bus-tracking':'Refresh Tracking','/payments':'Record Transaction','/classes':'Add Class','/reports':'Generate Report','/settings':'Save Settings'}
  const isSpecial = ['/attendance','/timetable','/holidays','/bus-tracking','/announcements','/sessions','/academics','/examinations','/transport','/reports','/payments','/classes','/admissions','/settings'].includes(path)
  const table = moduleRows[path]?.[0]
  const save = () => { setModal(false); setToast(`${title} updated successfully`); window.setTimeout(()=>setToast(''),2600) }

  if(path==='/bus-tracking') return <BusTracking/>
  if(path==='/holidays') return <HolidayPage onAdd={()=>setModal(true)} modal={modal} onClose={()=>setModal(false)} onSave={save}/>
  if(path==='/timetable') return <TimetablePage onAdd={()=>setModal(true)} modal={modal} onClose={()=>setModal(false)} onSave={save}/>
  if(path==='/attendance') return <AttendancePage/>
  if(path==='/sessions') return <SessionsPage onAdd={()=>setModal(true)} modal={modal} onClose={()=>setModal(false)} onSave={save}/>
  if(path==='/announcements') return <AnnouncementsPage onAdd={()=>setModal(true)} modal={modal} onClose={()=>setModal(false)} onSave={save}/>

  return <>
    <div className="page-header"><div><h1>{title}</h1><p>Manage {title.toLowerCase()} records and operations</p></div><div className="header-actions">{isSpecial&&<button className="btn"><Download size={15}/><span>Export</span></button>}<button className="btn primary" onClick={()=>setModal(true)}><Plus size={15}/><span>{addLabels[path]||'Add New'}</span></button></div></div>
    {path==='/academics'||path==='/transport'||path==='/examinations'||path=== '/reports'||path=== '/classes' || path=== '/admissions'||path=== '/payments'||path=== '/settings' ? <SpecialPage path={path}/> : null}
    {table && <div className="card panel">
      {tab&&<div className="tabs"><button className={`tab ${tab==='Student Attendance'?'active':''}`} onClick={()=>setTab('Student Attendance')}>Student Attendance</button><button className={`tab ${tab==='Teacher Attendance'?'active':''}`} onClick={()=>setTab('Teacher Attendance')}>Teacher Attendance</button></div>}
      <div className="filters"><div className="search-box"><Search size={14}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={`Search ${title.toLowerCase()}`}/></div><select className="filter-select"><option>All classes</option><option>VI</option><option>VII</option><option>VIII</option><option>IX</option></select><select className="filter-select"><option>All sections</option><option>A</option><option>B</option><option>C</option></select><select className="filter-select"><option>All status</option><option>Active</option><option>Inactive</option></select></div>
      <div className="table-wrap"><table><thead><tr>{table.cols.map((c,i)=><th key={i}>{c}</th>)}</tr></thead><tbody>{table.rows.filter(r=>r.join(' ').toLowerCase().includes(search.toLowerCase())).map((r,i)=><tr key={i}>{r.map((c,j)=><td key={j}>{j===r.length-1?<button className="icon-btn" style={{width:'30px',height:'30px'}}><MoreHorizontal size={14}/></button>:j===r.length-2&&['Active','Paid','Present'].includes(c)?<Status label={c} tone="green"/>:j===r.length-2&&['Inactive','Absent','Overdue'].includes(c)?<Status label={c} tone={c==='Overdue'?'red':'gray'}/>:j===r.length-2&&c==='Partial'?<Status label={c} tone="amber"/>:c}</td>)}</tr>)}</tbody></table></div>
    </div>}
    {modal&&<Modal title={addLabels[path]||'Add Record'} onClose={()=>setModal(false)} onSubmit={save}>
      <div className="form-grid"><div className="field"><label>Full name</label><input placeholder="Enter full name"/></div><div className="field"><label>Class / Category</label><select><option>VII-A</option><option>IX-B</option><option>XI-A</option></select></div><div className="field"><label>Phone number</label><input placeholder="+91 98765 43210"/></div><div className="field"><label>Status</label><select><option>Active</option><option>Pending</option></select></div><div className="field" style={{gridColumn:'1/-1'}}><label>Notes</label><textarea placeholder="Optional information"/></div></div>
    </Modal>}
    {toast&&<Toast message={toast}/>}
  </>
}
