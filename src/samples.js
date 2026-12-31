// Only the demo and online builds include the example studio.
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
