const $=s=>document.querySelector(s)
const $$=s=>Array.from(document.querySelectorAll(s))
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
const uid=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2)
const pad=n=>String(n).padStart(2,'0')
const iso=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
const at=s=>new Date(s+(s.length===7?'-01':'')+'T12:00:00')
const shift=(s,n)=>{const d=at(s);d.setDate(d.getDate()+n);return iso(d)}
const move=(m,n)=>{const d=at(m.slice(0,7));d.setMonth(d.getMonth()+n);return iso(d).slice(0,7)}
const end=m=>shift(move(m,1),-1)
const nextDate=(d,frequency,day)=>frequency==='Weekly'?shift(d,7):move(d,frequency==='Yearly'?12:1)+'-'+pad(Math.min(day||+d.slice(-2),+end(move(d,frequency==='Yearly'?12:1)).slice(-2)))
const fmt=(d,options={month:'short',day:'numeric'})=>at(d).toLocaleDateString('en-US',options)
const prettyMonth=m=>fmt(m,{month:'long',year:'numeric'})
let today=iso(new Date()), now=today.slice(0,7), month=now
const sum=(arr,key='amount')=>arr.reduce((s,r)=>s+(r[key]||0),0)
const asc=(a,b)=>(a.date||'').localeCompare(b.date||'')
const desc=(a,b)=>asc(b,a)
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:db.currency,currencyDisplay:'narrowSymbol',minimumFractionDigits:2,maximumFractionDigits:2}).format(n/100)
const short=n=>money(n).replace(/\.00$/,'')
const pct=(n,d)=>d>0?Math.round(n/d*100):0
const cents=x=>Math.round((Number(x)+Number.EPSILON)*100)
const types=['Expense','Income','Savings deposit','Savings withdrawal','Debt payment']
const mainCats=['Payroll','Supplies','Rent','Software','Marketing','Utilities','Travel','Insurance','Taxes','Meals','Other']
const personalCats=['Housing','Groceries','Transport','Dining','Health','Shopping','Entertainment','Utilities','Subscriptions','Travel','Other']
const incCats=['Client payment','Sales','Salary','Freelance','Interest','Other']
const catIcon={Payroll:'payroll',Supplies:'box',Software:'laptop',Rent:'home',Marketing:'tools',Utilities:'bolt',Meals:'coffee',Shopping:'bag',Housing:'home',Groceries:'bag',Dining:'coffee',Subscriptions:'repeat','Client payment':'folder',Sales:'store',Salary:'payroll',Freelance:'laptop',Debt:'card',Savings:'pig'}
const modules={
 dashboard:['Dashboard','grid'],tasks:['Tasks','task','task'],calendar:['Calendar','calendar','task'],
 transactions:['Transactions','swap','transaction'],budgets:['Budgets','pie','budget'],bills:['Bills & subscriptions','bill','bill'],savings:['Savings goals','pig','goal'],debts:['Debt tracker','card','debt'],
 clients:['Clients & CRM','clients','client'],projects:['Projects','folder','project'],invoices:['Invoices','invoice','invoice'],payroll:['Payroll','payroll','payment'],inventory:['Inventory','box','item'],
 settings:['Settings','settings'],help:['Help & guide','help']
}
const businessKeys=['clients','projects','invoices','payroll','inventory']
const tables=['transactions','budgets','bills','savings','debts','clients','projects','invoices','payroll','inventory','tasks']

const dbKey={demo:'clover-demo-v1',buyer:'clover-budget-ops-v1',online:'clover-online-local-v1'}[EDITION]
function blank(name){
 return {name,address:'',hidden:[],...Object.fromEntries(tables.map(k=>[k,[]]))}
}
let db, w, saveError='', previousRaw=null,readFailed=false
function initialize(){
try{
 previousRaw=edition.storage().getItem(dbKey)
 db=previousRaw?JSON.parse(previousRaw):initial()
 if(previousRaw)validate(db)
}catch{db=initial();readFailed=true;saveError='Storage unavailable. Export a backup before closing.'}
w=db[db.active]
}
const personal=()=>db.active==='personal'
const cats=()=>personal()?personalCats:mainCats
const find=(k,id)=>w[k]?.find(t=>t.id===id)
const nameOf=(k,id)=>find(k,id)?.name||''
const hasDemo=()=>tables.some(k=>w[k].some(i=>i.sample))
const enabled=k=>!w.hidden.includes(k)&&!(personal()&&businessKeys.includes(k))
const monthDate=()=>month===now?today:month+'-01'
const income=t=>t.type==='Income'
const spending=t=>t.type==='Expense'||t.type==='Debt payment'
const plus=t=>income(t)||t.type==='Savings withdrawal'
function ledger(){
 const items=w.transactions.map(t=>({...t,source:'transactions'}))
 for(const source of ['invoices','bills','payroll']){
  for(const t of w[source]) if(t.status==='Paid'){
   const inv=source==='invoices'
   items.push({...t,source,date:t.paid,type:inv?'Income':'Expense',category:inv?'Client payment':source==='payroll'?'Payroll':t.category,name:inv?(nameOf('clients',t.client)||t.name):t.name})
  }
 }
 return items.sort((a,b)=>desc(a,b)||(a.source==='invoices'?-1:b.source==='invoices'?1:0))
}
function balances(k,m=month){
 return w[k].map(a=>{
  const delta=w.transactions.filter(t=>t.account===a.id&&t.date.slice(0,7)<=m).reduce((n,t)=>n+(t.type==='Savings deposit'?1:-1)*t.amount,0)
  return {...a,balance:a.opening+delta}
 })
}
function overview(m,entries=ledger()){
 const tx=entries.filter(t=>t.date.startsWith(m)), expenses=tx.filter(spending)
 const received=sum(tx.filter(income)),spent=sum(expenses)
 const saved=sum(tx.filter(t=>t.type==='Savings deposit'))-sum(tx.filter(t=>t.type==='Savings withdrawal'))
 const balance=received-spent-saved
 const due=[...w.bills,...w.payroll].filter(b=>b.status!=='Paid'&&b.date<=end(m))
 const reserved=sum(due)
 const groups=new Map()
 expenses.forEach(t=>groups.set(t.category,(groups.get(t.category)||0)+t.amount))
 const breakdown=Array.from(groups,([name,amount])=>({name,amount})).sort((a,b)=>b.amount-a.amount)
 return {tx,expenses,received,spent,balance,saved,reserved,safe:Math.max(0,balance-reserved),breakdown}
}
function reminders(){
 const list=[]
 for(const k of ['bills','payroll','invoices','tasks','debts','projects']){
  if(!enabled(k)) continue
  const records=k==='debts'?balances(k,now).filter(r=>r.balance>0):w[k]
  records.filter(t=>t.date&&!['Paid','Done','Completed','Draft'].includes(t.status)).forEach(t=>list.push({...t,source:k}))
 }
 return list.sort(asc)
}
function duration(s){
 return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(pad).join(':')
}
function seconds(r){return (r.seconds||0)+(r.started?Math.max(0,Math.floor((Date.now()-r.started)/1000)):0)}
function pause(r){r.seconds=seconds(r);delete r.started}
function complete(k,r,old){
 if(k==='tasks'&&r.status==='Done') pause(r)
 const status=k==='tasks'?'Done':'Paid'
 if(!['tasks','bills'].includes(k)||r.status!==status||old?.status===status||!r.frequency||r.frequency==='Once'||!r.date||w[k].some(x=>x.previous===r.id)) return
 const day=r.day||+r.date.slice(-2)
 const next={...r,id:uid(),previous:r.id,day,date:nextDate(r.date,r.frequency,day),status:k==='tasks'?'To do':'Unpaid',paid:'',seconds:0}
 w[k].push(next)
}
function financialIssue(){
 const ids=new Set([...w.savings,...w.debts].map(a=>a.id))
 if(w.transactions.some(t=>types.indexOf(t.type)>=2&&!ids.has(t.account))) return 'Reassign the linked transactions before removing this account.'
 for(const k of ['savings','debts']) for(const a of w[k]){
  let n=a.opening
  for(const t of w.transactions.filter(t=>t.account===a.id).sort((a,b)=>asc(a,b)||(a.type==='Savings deposit'?-1:1))){
   n+=t.type==='Savings deposit'?t.amount:-t.amount
   if(n<0) return 'This change would make the balance of '+a.name+' negative. Check the amount and date.'
  }
 }
 return ''
}
