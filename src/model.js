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
function initial(){
 const w=blank('Willow Studio'), day=+today.slice(-2)
 const add=(k,r)=>{const item={...r,id:uid(),sample:true};w[k].push(item);return item.id}
 const dated=n=>now+'-'+pad(Math.max(1,day-n))
 const names=['Olive & Co.','Juniper Goods','Northstar Studio','Luna Botanics','Ivy Lane']
 const clients=names.map((name,i)=>add('clients',{name,email:['ella','mia','sam','drew','lily'][i]+'@example.com',phone:'',status:['Active','Active','Active','Lead','Proposal'][i],contact:['Ella Moore','Mia Baker','Sam Hill','Drew Li','Lily Jones'][i]}))
 const projects=['Brand identity','Spring collection','Website redesign'].map((name,i)=>add('projects',{name,client:clients[i],date:shift(today,7+i*6),amount:[320000,455000,510000][i],status:i===2?'Completed':'In progress'}))
 ;['Send brand guidelines','Review packaging proofs','Plan next month’s budget','Prepare project proposal','Publish website'].forEach((name,i)=>add('tasks',{name,date:shift(today,[0,1,3,3,-2][i]),status:['In progress','To do','To do','To do','Done'][i],project:[projects[0],projects[1],'','',projects[2]][i],priority:i===0?'High':'Normal',frequency:'Once',seconds:0,assignee:''}))
 const tx=(name,type,category,amount,date)=>add('transactions',{name,type,category,amount:amount*100,date})
 ;[[6800,3200],[9250,4350],[7600,3850],[11400,5950],[10200,5200]].forEach(([inc,exp],i)=>{
  const m=move(now,i-5)
  tx('Studio retainers','Income','Sales',inc,m+'-10')
  ;['Payroll','Supplies','Rent','Software','Marketing'].forEach((cat,j)=>tx(cat,'Expense',cat,exp*[.4,.2,.2,.12,.08][j],m+'-'+pad(4+j*4)))
 })
 add('invoices',{name:'Brand identity design',number:'INV-104',client:clients[0],amount:320000,date:today,issued:dated(8),status:'Paid',paid:today})
 tx('Figma subscription','Expense','Software',75,dated(1))
 tx('Packaging supplies','Expense','Supplies',245,dated(2))
 tx('Spring collection','Income','Sales',4550,dated(3))
 tx('Social ads','Expense','Marketing',405,dated(5))
 tx('Design tools','Expense','Software',510,dated(6))
 tx('Studio rent','Expense','Rent',840,dated(10))
 tx('Printing & materials','Expense','Supplies',805,dated(11))
 tx('Website redesign','Income','Client payment',5100,dated(13))
 add('payroll',{name:'Avery Wilson',role:'Designer',amount:180000,date:dated(7),paid:dated(7),status:'Paid'})
 add('payroll',{name:'James Chen',role:'Studio assistant',amount:95000,date:shift(today,10),status:'Pending'})
 add('invoices',{name:'Packaging illustration',number:'INV-105',client:clients[1],amount:145000,date:shift(today,4),issued:today,status:'Sent'})
 ;[['Adobe Creative Cloud',60,'Software'],['Studio internet',85,'Utilities'],['Business insurance',225,'Insurance'],['Studio rent',840,'Rent']].forEach(([name,n,category],i)=>add('bills',{name,amount:n*100,date:shift(today,[1,3,4,8][i]),category,frequency:'Monthly',status:'Unpaid'}))
 ;[['Payroll',2500],['Supplies',1400],['Rent',840],['Software',750],['Marketing',650],['Utilities',260],['Insurance',300]].forEach(([name,n])=>add('budgets',{name,month:now,amount:n*100}))
 add('savings',{name:'Emergency fund',amount:1200000,opening:810000,date:shift(today,125)})
 add('savings',{name:'New equipment',amount:500000,opening:220000,date:shift(today,90)})
 add('debts',{name:'Equipment loan',amount:800000,opening:335000,date:shift(today,18)})
 ;[['Linen notebooks',36,10,12],['Thank you cards',8,15,2],['Cotton totes',17,5,8]].forEach(([name,qty,low,cost],i)=>add('inventory',{name,qty,low,cost:cost*100,sku:'W-00'+(i+1)}))
 return {version:1,name:'Olivia Morgan',currency:'USD',theme:'light',active:'business',business:w,personal:blank('Personal'),week:1}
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
