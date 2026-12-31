const art=`<svg class="botanical" viewBox="0 0 148 159" fill="none" aria-hidden="true">
<g stroke-linecap="round">
<path d="M151 164Q92 115 101 47M121 130Q99 100 64 90M133 144Q120 123 139 78M102 88Q102 65 120 50M112 111Q90 76 70 66M133 155Q85 127 55 134" stroke="#b4c6a7" stroke-width="1.7"/>
<path d="M101 65Q73 35 111 4Q121 40 101 65Z" fill="#99b493"/>
<path d="M105 93Q76 83 69 46Q100 55 105 93Z" fill="#799c80"/>
<path d="M105 79Q107 41 148 31Q135 67 105 79Z" fill="#afc4a3"/>
<path d="M98 108Q49 107 40 78Q81 77 98 108Z" fill="#91af8b"/>
<path d="M115 119Q107 88 135 70Q138 96 115 119Z" fill="#60856a"/>
<path d="M127 141Q123 102 158 86Q149 127 127 141Z" fill="#a3b996"/>
<path d="M109 137Q63 142 40 119Q79 107 109 137Z" fill="#678e71"/>
<path d="M137 160Q100 141 67 157Q102 165 137 160Z" fill="#abbc9c"/>
<path d="M101 64l6-44m-4 28 9-16M105 93 79 61m26 17 32-38m-18 24 14-5m-35 49L54 83m21 12-13-1m53 24 14-37m-2 60 22-42m-40 38-56-16m34 9-17 1" stroke="#cedac0" stroke-width="1.15"/>
<g fill="#decba2"><circle cx="69" cy="29" r="3"/><circle cx="59" cy="63" r="2"/><circle cx="129" cy="18" r="2.4"/><circle cx="32" cy="104" r="2.5"/></g></g></svg>`
const dot=(color)=>`<span class="dot" style="background:${color}"></span>`
const viewAll=(k,label='View all')=>`<button class="link" data-job="go" data-k="${k}">${label} ${icon('arrow',16)}</button>`
function small(job,i,label,attrs='',cls=''){
 return `<button type="button" class="iconbtn ${cls}" data-job="${job}" aria-label="${esc(label)}" title="${esc(label)}" ${attrs}>${icon(i)}</button>`
}
const tag=(i,c='sage',size=19)=>`<span class="tag ${c}">${icon(i,size)}</span>`
function empty(title,text='',job='',k='',label=''){
 return `<div class="empty"><strong>${esc(title)}</strong>${text?'<p>'+esc(text)+'</p>':''}${job?`<button class="link" data-job="${job}" data-k="${k}">${icon('plus',16)}${esc(label)}</button>`:''}</div>`
}
function head(title,actions=''){return `<div class="rowhead"><h2>${title}</h2>${actions}</div>`}
function monthButton(){
 return `<button class="btn period" data-job="period" aria-haspopup="dialog">${icon('calendar',17)}${prettyMonth(month)}${icon('down',16)}</button>`
}
function pageHead(k){
 const dash=k==='dashboard',hasMonth=['dashboard','transactions','budgets','calendar','savings','debts'].includes(k)
 const action=dash?`<button class="btn primary" data-job="quick" aria-haspopup="menu">${icon('plus')}Quick add ${icon('down',15)}</button>`:modules[k][2]?`<button class="btn primary" data-job="new" data-k="${k==='calendar'?'tasks':k}">${icon('plus',18)}Add ${modules[k][2]}</button>`:''
 return `<div class="pagehead"><div>${dash?`<h1>Welcome back${db.name==='Planner'?'':', '+esc(db.name.split(' ')[0])}! ${sunrise}</h1><p>${fmt(today,{weekday:'long',month:'long',day:'numeric',year:'numeric'})}</p>`:'<h1>'+modules[k][0]+'</h1>'}</div><div class="actions">${hasMonth?monthButton():''}${action}</div></div>`
}
function metric(label,n,old,i,c,reverse=false){
 const change=old?((n-old)/Math.abs(old)*100):0
 const trend=old?`<span class="trend ${(change<0)!==reverse?'rose':'mint'}">${icon(change<0?'downtrend':'uptrend',14)}${Math.abs(change).toFixed(1)}%</span>vs last month`:'No prior month total'
 return `<button class="card metric" data-job="metric" data-k="${i}"><span class="metricname">${tag(i,c,20)}${label}</span><strong>${money(n)}</strong><span class="submetric">${trend}</span></button>`
}
function chart(data){
 const list=Array.from({length:range},(_,i)=>{
  const m=move(month,1-range+i)
  return {m,...overview(m,data)}
 })
 const max=Math.max(10000,...list.flatMap(a=>[a.received,a.spent]))
 const unit=Math.pow(10,Math.floor(Math.log10(max/5)))
 const step=[1,1.5,2,2.5,3,4,5,6,8,10].map(n=>unit*n).find(v=>v>=max/5)||10*unit
 const axis=n=>{
  const [scale,suffix]=n>=1e11?[1e9,'b']:n>=1e8?[1e6,'m']:n>=1e5?[1e3,'k']:[1,'']
  const value=short(n/scale)+suffix
  return value.length<=6?value:(Math.round(n/scale)/100)+suffix
 }
 const bars=list.map(({m,received,spent})=>{
  const tip=prettyMonth(m)+'\nIncome   '+money(received)+'\nExpenses   '+money(spent)
  return `<button class="group" data-job="chooseMonth" data-k="${m}" data-tip="${esc(tip)}" aria-label="${esc(tip)}"><i style="height:${received/(5*step)*100}%"></i><i style="height:${spent/(5*step)*100}%"></i><span>${fmt(m,{month:'short'})}</span></button>`
 }).join('')
 return `<section class="card flow">${head('Income vs expenses',`<button class="btn mini" data-job="range">Last ${range} months ${icon('down',14)}</button>`)}
 <div class="legend">${dot('var(--bar)')} Income ${dot('var(--peach)')} Expenses</div>
 <div class="chart ${range===12?'many':''}"><div class="axis">${Array.from({length:6},(_,i)=>`<div><span>${axis(step*(5-i))}</span></div>`).join('')}</div><div class="bars">${bars}</div></div></section>`
}
function breakdown(a){
 let pieces=a.breakdown.slice(0,5)
 if(a.breakdown.length>5){
  pieces=a.breakdown.filter(p=>p.name!=='Other').slice(0,4)
  pieces.push({name:'Other categories',amount:a.spent-sum(pieces)})
 }
 const colors=['var(--bar)','#a7b9a0','var(--peach)','#e7c384','#b4adce']
 let pos=0
 const rings=pieces.map((p,i)=>{
  const len=p.amount/a.spent*100,gap=pieces.length>1?Math.min(.55,len*.1):0
  const circle=`<circle data-job="category" data-k="${i}" data-tip="${esc(p.name)} · ${money(p.amount)}" cx="100" cy="100" r="85" fill="none" pathLength="100" stroke="${colors[i]}" stroke-width="27" stroke-dasharray="${len-gap} ${100-len+gap}" stroke-dashoffset="${-pos}" transform="rotate(-90 100 100)"/>`
  pos+=len;return circle
 }).join('')
 shownCategories=pieces
 return `<section class="card split">${head('Spending breakdown',small('breakdown','expense','View spending details','','corner'))}
 ${a.spent?`<div class="donutwrap"><div class="donut"><svg viewBox="0 0 200 200" aria-hidden="true">${rings}</svg><div><span>Total spent</span><b>${short(a.spent)}</b></div></div>
 <div class="key">${pieces.map((p,i)=>`<button data-job="category" data-k="${i}" data-tip="${money(p.amount)}">${dot(colors[i])}<span>${esc(p.name)}</span><b>${pct(p.amount,a.spent)}%</b></button>`).join('')}</div></div>`:empty('No spending this month','Your chart will appear after your first expense.','new','transactions','Add transaction')}</section>`
}
const itemAttrs=(k,id)=>`data-k="${k}" data-id="${esc(id)}"`
function activity(t,full=false){
 const positive=plus(t),i=catIcon[t.category]||(positive?'income':'expense')
 const c=positive?'sage':({laptop:'lavender',box:'sand',home:'rose',payroll:'sky',tools:'rose',card:'rose',pig:'sage'}[i]||'sand')
 return `<button class="activity" data-job="edit" ${itemAttrs(t.source,t.id)}>${tag(i,c)}<span class="itemname">${esc(t.name)}<small>${esc(t.category)}${full?'<span class="mobile-date"> · '+fmt(t.date)+'</span>':''}${full&&t.source!=='transactions'?' · '+modules[t.source][2]:''}</small></span><time>${fmt(t.date)}</time><b class="money ${positive?'positive':''}">${positive?'+':'−'}${money(t.amount)}</b></button>`
}
function dueRow(t){
 return `<button class="activity due" data-job="edit" ${itemAttrs('bills',t.id)}><span class="datebox"><small>${fmt(t.date,{month:'short'})}</small>${Number(t.date.slice(8))}</span><span class="itemname">${esc(t.name)}<small class="${t.date<today?'negative':''}">${relative(t.date)}</small></span><b class="money">${money(t.amount)}</b></button>`
}
function relative(date){
 const days=Math.round((at(date)-at(today))/86400000)
 return days<0?Math.abs(days)+'d overdue':days===0?'Due today':days===1?'Due tomorrow':days<=14?'Due in '+days+' days':fmt(date,{month:'short',day:'numeric',year:'numeric'})
}
function progress(a,b){
 return `<div class="track"><span style="width:${Math.min(pct(a,b),100)}%"></span></div>`
}
function dashboard(){
 const data=ledger(),a=overview(month,data),prev=overview(move(month,-1),data)
 const upcoming=w.bills.filter(b=>b.status!=='Paid'&&(month===now||b.date.startsWith(month))).sort(asc).slice(0,4)
 const goals=balances('savings'),debt=balances('debts'),budget=sum(w.budgets.filter(b=>b.month===month))
 const totals=[
 ['budgets','Monthly budget',a.spent,budget,'spent'],
 ['savings','Total savings',sum(goals,'balance'),sum(goals),'saved'],
 ['debts','Total debt',sum(debt,'balance'),sum(debt),'remaining']
 ]
 return `<div class="metrics">
 <button class="card metric safe" data-job="safe">${art}<span class="metricname">${tag('shield','glass',20)}Safe to spend ${icon('info',15)}</span><strong>${money(a.safe)}</strong><span class="submetric">After upcoming payments</span></button>
 ${metric('Total income',a.received,prev.received,'income','mint')}
 ${metric('Total expenses',a.spent,prev.spent,'expense','rose',true)}
 ${metric('Remaining balance',a.balance,prev.balance,'wallet','sand')}</div>
 <div class="dashgrid">${chart(data)}${breakdown(a)}
 <section class="card feed">${head('Recent transactions',viewAll('transactions'))}
 ${a.tx.slice(0,5).map(t=>activity(t)).join('')||empty('No transactions yet','Log an expense or income for this month.','new','transactions','Add transaction')}</section>
 <section class="card feed">${head('Upcoming bills',viewAll('bills'))}
 ${upcoming.map(dueRow).join('')||empty('No bills coming up','Add a due date to get a reminder.','new','bills','Add bill')}</section>
 </div>
 <div class="trio">${totals.map(([k,label,n,target,verb])=>`<button class="card miniCard" data-job="go" data-k="${k}"><span>${label} ${icon('expense',17)}</span><strong>${money(n)}</strong>${progress(n,target)}<small>${target?pct(n,target)+'% '+verb+' of '+short(target):'Set up '+modules[k][0].toLowerCase()}</small></button>`).join('')}</div>`
}
