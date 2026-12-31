function sidebar(){
 const nav=k=>`<button class="nav ${view===k?'active':''}" data-job="go" data-k="${k}" ${view===k?'aria-current="page"':''}>${icon(modules[k][1])}${modules[k][0]}${k==='tasks'&&w.tasks.some(t=>t.status!=='Done')?'<span class="count">'+w.tasks.filter(t=>t.status!=='Done').length+'</span>':''}</button>`
 return `<div class="brand"><button data-job="go" data-k="dashboard">${logo}Clover</button>${small('menuClose','x','Close sidebar','','mobile')}</div>
 <button class="workspace-btn" data-job="spaces">${tag(personal()?'user':'store','sage',18)}<span>${esc(w.name)}</span>${icon('select',17)}</button>
 <nav>${[['Workspace',['dashboard','tasks','calendar']],['Finances',['transactions','budgets','bills','savings','debts']],['Business',businessKeys]].map(([title,arr])=>arr.some(enabled)?`<h3>${title}</h3>${arr.filter(enabled).map(nav).join('')}`:'').join('')}</nav>
 <div class="navfoot">${nav('settings')}${nav('help')}</div>`
}
function header(){
 const running=w.tasks.find(t=>t.started)
 const due=reminders().filter(t=>t.date<=shift(today,7))
 const initials=db.name.split(' ').slice(0,2).map(s=>s[0]).join('').toUpperCase()
 return `${small('menu','menu','Open sidebar','','mobile')}<button class="search" data-job="search" aria-label="Search workspace">${icon('search',20)}<span>Search workspace...</span><kbd>Ctrl K</kbd></button>
 <div class="topright">${hasDemo()?btn('removeDemo',EDITION==='demo'?'Free demo':'Sample data','','','demo','title="Set up your workspace"'):''}${running?`<button data-job="timer" class="chip rose" ${itemAttrs('tasks',running.id)}>${icon('stop',14)}<span data-clock>${duration(seconds(running))}</span></button>`:''}
 <button data-job="storage" class="saved">${icon('lock',15)} ${saveError?'Check storage':esc(edition.status())}</button>
 ${small('theme',db.theme==='dark'?'sun':'moon','Toggle theme','','theme')}
 <button class="iconbtn bell" aria-label="Reminders" data-job="alerts">${icon('bell',21)}${due.length?'<i></i>':''}</button>
 <span class="divider"></span><button data-job="profile" aria-label="Profile and settings" class="profile"><span>${esc(initials)}</span>${icon('down',16)}</button></div>`
}
function btn(job,label,i='',k='',classes='btn',args=''){
 return `<button type="button" data-job="${job}" data-k="${k}" class="${classes}" ${args}>${i?icon(i,17):''}${esc(label)}</button>`
}
function options(list,selected){
 return list.map(x=>{const [v,l]=Array.isArray(x)?x:[x,x];return `<option value="${esc(v)}" ${String(v)===String(selected)?'selected':''}>${esc(l)}</option>`}).join('')
}
const chip=(label,c='sage')=>`<span class="chip ${c}">${esc(label)}</span>`
const muted=s=>`<small>${esc(s)}</small>`
const stats=items=>!items.length?'':`<div class="trio stats">${items.map(([label,n])=>`<div class="card miniCard"><span>${label}</span><strong>${esc(n)}</strong></div>`).join('')}</div>`
function summaries(k){
 const all=w[k]||[],paid=all.filter(r=>r.status==='Paid'),due=all.filter(r=>r.status!=='Paid'&&r.status!=='Draft')
 const b=overview(month)
 switch(k){
 case 'transactions':return [['Income',money(b.received)],['Expenses',money(b.spent)],['Remaining balance',money(b.balance)]]
 case 'budgets':{
  const n=sum(all.filter(r=>r.month===month))
  return [['Planned',money(n)],['Spent',money(b.spent)],['Left in budget',money(n-b.spent)]]}
 case 'bills':case 'payroll':case 'invoices':return [['Outstanding',money(sum(due))],['Overdue',money(sum(due.filter(t=>t.date<today)))],['Paid to date',money(sum(paid))]]
 case 'clients':return [['Active clients',all.filter(r=>r.status==='Active').length],['Open leads',all.filter(r=>['Lead','Proposal'].includes(r.status)).length],['Outstanding invoices',money(sum(w.invoices.filter(r=>r.status==='Sent')))]]
 case 'projects':return [['Active projects',all.filter(r=>r.status==='In progress').length],['Total project value',money(sum(all))],['Completed',all.filter(r=>r.status==='Completed').length]]
 case 'inventory':return [['Products',all.length],['Stock at cost',money(all.reduce((s,r)=>s+r.qty*r.cost,0))],['Low stock',all.filter(r=>r.qty<=r.low).length]]
 case 'debts':case 'savings':{
  const n=sum(all),a=sum(balances(k),'balance')
  return k==='debts'?[['Total debt',money(a)],['Paid off',money(n-a)],['Original debt',money(n)]]:[['Saved',money(a)],['Goal total',money(n)],['Progress',pct(a,n)+'%']]}
 default:return []
 }
}
const statusOptions={clients:['Lead','Proposal','Active','Inactive'],projects:['Planned','In progress','On hold','Completed'],invoices:['Draft','Sent','Paid'],bills:['Unpaid','Paid'],payroll:['Pending','Paid'],tasks:['To do','In progress','Done'],inventory:['In stock','Low stock'],transactions:types}
function tableData(k){
 switch(k){
 case 'transactions':return overview(month).tx
 case 'savings':case 'debts':return balances(k)
 case 'budgets':return w[k].filter(r=>r.month===month)
 case 'bills':case 'payroll':case 'invoices':return [...w[k]].sort((a,b)=>Number(a.status==='Paid')-Number(b.status==='Paid')||asc(a,b))
 default:return w[k]
 }
}
function status(k,r){
 if(k==='inventory') return r.qty<=r.low?'Low stock':'In stock'
 if(k==='transactions') return r.type
 return r.status
}
function matches(k,t,q){
 return [t.name,t.email,t.sku,t.number,t.contact,t.phone,t.category,t.role,t.assignee,t.notes,nameOf('clients',t.client),nameOf('projects',t.project)].join(' ').toLowerCase().includes(q.trim().toLowerCase())
}
function filtered(){
 return tableData(view).filter(t=>matches(view,t,query)&&(!filter||status(view,t)===filter)&&(!subset||(spending(t)&&subset.includes(t.category))))
}
function row(k,r,board=false){
 const attrs=itemAttrs(k,r.id),s=status(k,r),late=r.date&&r.date<today&&!['Paid','Done','Completed','Draft'].includes(s)
 const details=[r.number,nameOf('clients',r.client),r.contact,r.email||r.phone,r.role,r.sku,r.frequency!=='Once'?r.frequency:'',nameOf('projects',r.project),r.assignee,r.priority==='High'?'High priority':''].filter(Boolean).join(' · ')
 const paid=['payroll','invoices','bills'].includes(k)
 let amount=paid||k==='projects'?money(r.amount):k==='inventory'?r.qty+' units':''
 let actions=''
 if(paid&&s!=='Paid') actions+=btn('paid','Mark paid','check',k,'btn mini',attrs)
 if(k==='invoices') actions+=small('print','print','Print invoice',attrs)
 if(k==='tasks'){
  actions+=`<span class="time" ${r.started?'data-clock':''}>${duration(seconds(r))}</span>`
  if(s!=='Done') actions+=small('timer',r.started?'stop':'play',r.started?'Stop timer':'Start timer',attrs)+small('done','check','Complete task',attrs)
 }
 if(k==='inventory') actions+=btn('adjust','Stock','box',k,'btn mini',attrs)
 const color=['Low stock','On hold'].includes(s)?'rose':['Done','Paid','Active','Completed','In stock'].includes(s)?'mint':s==='In progress'?'lavender':'sand'
 return `<div class="record ${board?'taskcard':''}" ${board?'draggable="true"':''} ${attrs}>
 <button class="recordbody" data-job="edit" ${attrs}><span class="itemname">${esc(r.name)}${muted(details)}</span>
 ${r.date?`<span class="when ${late?'negative':''}">${s==='Paid'?'Paid '+fmt(r.paid):fmt(r.date,{month:'short',day:'numeric',year:'numeric'})}${late?muted('Overdue'):''}</span>`:''}
 ${board?'':chip(s,color)}${amount?'<b>'+amount+'</b>':''}</button>
 <div class="recordtools">${actions}${small('edit','edit','Edit '+r.name,attrs)}</div></div>`
}
function recordList(){
 const k=view,items=filtered()
 if(k==='tasks'&&board) return `<div class="board">${statusOptions.tasks.map(s=>{
  const rows=items.filter(t=>t.status===s)
  return `<div class="lane" data-lane="${s}">${head(s,chip(rows.length))}${rows.map(t=>row('tasks',t,true)).join('')}${btn('new','Add task','plus','tasks','link',`data-status="${s}"`)}</div>`
 }).join('')}</div>`
 if(!items.length) return query||filter||subset?empty('No matching records','Try a different search or filter.') : empty('No '+modules[k][0].toLowerCase()+' yet','Add your first record to get started.','new',k,'Add '+modules[k][2])
 return items.map(t=>k==='transactions'?activity(t,true):row(k,t)).join('')
}
function records(k){
 const toggles=k==='tasks'?btn('board',board?'List view':'Board view',board?'list':'board'):''
 return stats(summaries(k))+`<div class="toolbar"><label class="inputsearch">${icon('search',17)}<input id="filterText" placeholder="Search ${modules[k][0].toLowerCase()}..." aria-label="Search records" value="${esc(query)}"></label>
 <select aria-label="Filter records" id="filter">${options([['','All '+(k==='transactions'?'types':'statuses')],...statusOptions[k]],filter)}</select>${toggles}${btn('csv','Export CSV','download')}</div>
 ${subset?btn('clear','Clear category filter','x','','link'):''}<section id="records" class="${k==='tasks'&&board?'':'card records'}">${recordList()}</section>`
}
function plans(k){
 const budgets=k==='budgets',debt=k==='debts',items=tableData(k),spent=overview(month).breakdown
 const missing=spent.filter(a=>!items.some(b=>b.name===a.name))
 return stats(summaries(k))+`<div class="planGrid">${items.map(t=>{
  const n=budgets?spent.find(a=>a.name===t.name)?.amount||0:t.balance
  const value=debt?t.amount-n:n
  return `<section class="card plan">${head(esc(t.name),small('edit','edit','Edit '+t.name,itemAttrs(k,t.id)))}
 <p class="${budgets&&n>t.amount?'negative':''}"><strong>${money(n)}</strong> ${debt?'left of':'of'} ${money(t.amount)}</p>${progress(value,t.amount)}
 <div class="line"><small>${pct(value,t.amount)}% ${debt?'paid':budgets?'spent':'saved'}${t.date?' · '+fmt(t.date,{month:'short',day:'numeric',year:'numeric'}):''}</small>${budgets?'':btn('transfer',debt?'Pay debt':'Deposit','plus',k,'link',itemAttrs(k,t.id))}</div></section>`
 }).join('')}</div>
 ${!items.length?`<div class="card">${empty('Start with one '+modules[k][2],'Choose a name and amount to track your progress.','new',k,'Add '+modules[k][2])}</div>`:''}
 ${budgets?`<section class="card plan">${head('Budget tools',btn('copy','Copy previous month','repeat','','btn mini'))}<p>Plans apply to ${prettyMonth(month)}. The monthly total includes all spending.</p>${missing.map(a=>`<div class="line"><span>${esc(a.name)} · ${money(a.amount)} unbudgeted</span>${btn('new','Set limit','plus','budgets','link',`data-name="${esc(a.name)}"`)}</div>`).join('')}</section>`:''}`
}
function calendar(){
 const offset=(at(month).getDay()-db.week+7)%7, events=reminders()
 const days=Array.from({length:Math.ceil((offset+Number(end(month).slice(-2)))/7)*7},(_,i)=>{
  const d=shift(month,i-offset),list=events.filter(r=>r.date===d)
  return `<button class="day ${d===today?'today':''} ${!d.startsWith(month)?'dim':''}" data-job="day" data-k="${d}"><strong>${+d.slice(-2)}</strong>${list.slice(0,3).map(t=>`<span class="event ${t.source==='tasks'?'sage':'sand'}">${esc(t.name)}</span>`).join('')}${list.length>3?muted('+'+(list.length-3)):''}</button>`
 }).join('')
 return `<section class="card plan">${head('Open tasks & due dates',`<div class="actions">${small('prev','left','Previous month')}${btn('today','Today','','','btn mini')}${small('next','right','Next month')}</div>`)}
 <div class="calendar">${Array.from({length:7},(_,i)=>'<b>'+['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][(i+db.week)%7]+'</b>').join('')}${days}</div></section>`
}
function settings(){
 return `<div class="config">${edition.extra()}<section class="card plan">${head('Profile & preferences',btn('preferences','Edit','edit','','btn mini'))}<p>${esc(db.name)} · ${esc(db.currency)} · ${esc(db.theme)} theme</p><p>Calendar weeks start on ${db.week?'Monday':'Sunday'}.</p></section>
 <section class="card plan">${head('Your workspace',btn('spaces','Switch','swap','','btn mini'))}<p>${esc(w.name)} · ${personal()?'Personal':'Business'}</p>
 ${btn('custom','Customize sidebar','grid','','btn mini')} ${hasDemo()?btn('removeDemo','Remove sample data','trash','','btn mini danger'):''}</section>
 <section class="card plan">${head('Local data & backups')}<p>${EDITION==='demo'?'Exports and backups are available in full editions. Trial changes last for this tab only.':'Records live in this browser on this device. Export both workspaces regularly, especially before moving the file, switching browsers or clearing site data.'}</p>
 <div class="actions">${btn('backup','Export backup','download','','btn primary')}${btn('restore','Restore backup','upload')}</div></section>
 <section class="card plan">${head('Appearance',btn('theme',db.theme==='light'?'Dark mode':'Light mode',db.theme==='light'?'moon':'sun','','btn mini'))}<p>Choose a light or dark workspace. Both themes use the same information and controls.</p></section>${installCard()}</div>`
}
function help(){
 const faqs=[
 ['How do I start?', EDITION==='demo'?'Choose Quick add to try up to five income or expense entries. Explore the other pages with sample data. Use Free demo to reset.':EDITION==='buyer'?'Business and Personal start empty. Set your name, workspace and currency in Settings. Choose Quick add on the dashboard to enter your first record. Switch workspaces using the menu under Clover.':'Use the workspace menu under Clover. Personal starts empty. Business contains sample records so you can explore. Choose Sample data at the top or Remove sample data in Settings to set up your own workspace. Edit your name, currency and workspace in Settings.'],
 ['How does my dashboard work?', 'Choose a month and use Quick add to enter income or expenses. Income less expenses and net savings deposits gives the remaining balance for that month. There is no automatic carryover. Safe to spend also deducts unpaid bills and pending payroll due through the end of the month. It never shows less than zero. Select the card for the calculation.'],
 ['How do budgets, savings and debts work?', 'Set one limit per category each month, or copy last month’s limits. Open a goal to set an opening amount. Deposits reduce available cash and withdrawals increase it. Debt payments count as expenses. Goal and debt balances include all entries through the selected month.'],
 ['How do I handle regular payments?', 'Choose a repeat interval on a task or bill. Completing it creates the next occurrence. To stop future repeats, edit the next one and choose Once. Changing a paid item back to unpaid leaves any next occurrence in place. Reminders appear in this app while it is open.'],
 ['How do business records connect?', 'Create a client before linking a project or invoice. Tasks can link to projects. Drag tasks on the board or edit their status. Paid invoices record income. Paid bills and payroll record expenses. Edit the source to change a linked transaction. Payroll tracks amounts you enter and does not calculate taxes. Inventory counts and costs are tracked separately from cash flow.'],
 ['How do I save or move my data?', EDITION==='demo'?'Trial entries stay in this tab until you close it or reset the demo. Full editions support backups and CSV exports.':'Use Settings to export a JSON backup. Restore it on another device to replace both workspaces. CSV exports contain the current filtered list only. Keep files private. Exported JSON and CSV files contain readable records. Private browsing, moving the HTML file or clearing site data can make records unavailable.'],
 ['What are the shortcuts?', 'Press Ctrl K or Command K to search this workspace. Escape closes menus and dialogs. Use Tab to move through controls and Enter to activate one.']
 ]
 return `<section class="card guide">${faqs.map(([q,a],i)=>`<details ${i===0?'open':''}><summary>${q}</summary><p>${a}</p></details>`).join('')}${btn('go','Open settings','settings','settings')}</section>`
}
