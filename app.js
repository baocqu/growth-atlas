const $=s=>document.querySelector(s)
const key='growth-atlas-v1'
let en=false, saved=JSON.parse(localStorage.getItem(key)||'[]'), demo=!saved.length
const sample=[
 ['春季上新','wechat','CN','Web',8200,1350,264,4800,15000],
 ['种子用户','xiaohongshu','CN','App',5300,900,176,3600,8200],
 ['搜索推广','baidu','CN','Web',3200,460,64,2400,3000],
 ['Launch','reddit','Global','App',4200,950,140,1200,3800],
 ['Search','google','Global','Web',6100,880,152,1800,4500]
].map(([name,source,market,platform,visits,signups,paid,cost,revenue],i)=>({date:"2026-03-0"+(i%3+1),name,source,market,platform,visits,signups,paid,cost,revenue}))
const t=s=>s.split('|')[+en]||s.split('|')[0]
const fields={date:"日期（可选）|Date (optional)",name:'活动|Campaign',source:'渠道|Source',market:'市场|Market',platform:'平台|Platform',visits:'访问 / 安装|Visits / installs',signups:'注册|Signups',paid:'新增付费用户|New customers',cost:'花费|Spend',revenue:'收入|Revenue'}
const choices={market:{CN:'国内 · CNY|China · CNY',Global:'海外 · USD|Global · USD'},platform:{Web:'网站|Web',App:'App'}}
function options(k,all=false){
 return Object.entries(all?{'': '全部平台|All platforms',...choices[k]}:choices[k]).map(([v,l])=>'<option value="'+v+'">'+t(l)+'</option>').join('')
}
function button(label,action){
 const el=document.createElement('button')
 el.type='button'
 el.textContent=t(label)
 el.onclick=action
 return el
}
function save(rows){
 localStorage.setItem(key,JSON.stringify(rows))
 saved=rows
 demo=false
 render()
}
function edit(index=-1){
 const f=$('#editor'), original=saved[index]||{market:$('#market').value,platform:$('#platform').value||'Web'}
 f.innerHTML=Object.entries(fields).map(([k,l])=>'<label>'+t(l)+(k==='date'?'<input name="date" type="date" min="1000-01-01" max="9999-12-31">':choices[k]?'<select name="'+k+'">'+options(k)+'</select>':'<input required name="'+k+'" '+(measures.includes(k)?'type="number" min="0" max="1000000000000" step="'+(measures.indexOf(k)<3?'1':'0.01')+'"':'maxlength="100" '+(k==='source'?'list="sources"':''))+'>')+'</label>').join('')
 for(const k in fields) f.elements[k].value=original[k]??''
 const hint=document.createElement('small')
 hint.className='wide'
 hint.textContent=t('填日期时只录当天增量。留空表示累计值，避免与每日记录重叠。|Enter daily increments for dated rows. Leave blank for non-overlapping lifetime totals.')
 f.prepend(hint)
 const modal=$('dialog')
 f.append(button('取消|Cancel',()=>modal.close()))
 const submit=button('保存到我的数据|Save to my data',null)
 submit.type='submit'
 submit.className='primary wide'
 f.append(submit)
 f.onsubmit=e=>{
  e.preventDefault()
  const r=Object.fromEntries(new FormData(f))
  measures.forEach(k=>r[k]=Number(r[k]))
  if(!valid(r)) return alert(t('请填写名称和渠道，且访问 ≥ 注册 ≥ 付费|Enter name and source. Visits ≥ signups ≥ customers'))
  const rows=saved.slice()
  if(r.date){
   try{appendDaily(rows.filter((_,i)=>i!==index),[r])}
   catch{return alert(t('该渠道的活动当天已有记录，请编辑原记录|Daily entry exists. Edit the original row.'))}
  }
  rows[index<0?rows.length:index]=r
  $('#market').value=r.market
  $('#platform').value=r.platform
  save(rows)
  modal.close()
 }
 modal.showModal()
}
function render(){
 document.documentElement.lang=en?'en':'zh-CN'
 document.querySelectorAll('[data-t]').forEach(el=>el.textContent=t(el.dataset.t))
 $('#lang').textContent=en?'中文':'English'
 $('#mode').textContent=t(demo?'演示数据|Demo data':'我的数据|My data')
 $('#switcher').textContent=t(demo?'查看我的数据|My data':'查看演示|Demo')
 for(const k in choices){
  const el=$('#'+k), old=el.value
  el.innerHTML=options(k,k==='platform')
  if(old) el.value=old
 }
 const m=$('#market').value,p=$('#platform').value
 const rows=(demo?sample:saved).filter(r=>r.market===m&&(!p||p===r.platform))
 const a=totals(rows),num=n=>n.toLocaleString(en?'en-US':'zh-CN',{maximumFractionDigits:2})
 const money=n=>n===null?'—':(m==='CN'?'¥':'$')+num(n)
 const pct=n=>n===null?'—':num(n*100)+'%'
 const x=n=>n===null?'—':num(n)+'×'
 const days=dailyTotals(rows)
 const metric=$('#metric').value
 const peak=days.reduce((v,d)=>Math.max(v,d[metric]),1)
 $('#trend').innerHTML=days.map(d=>'<div class="day"><span>'+d.date+'</span><div class="track"><div class="fill" style="width:'+100*d[metric]/peak+'%"></div></div><span>'+(metric==='paid'?num:money)(d[metric])+'</span></div>').join('') || t('暂无每日数据|No daily entries')
 $('#cards').innerHTML=[['收入|Revenue',money(a.revenue)],['付费转化率|Paid conversion',pct(a.rate)],['获客成本|CAC',money(a.cac)],['广告支出回报|ROAS',x(a.roas)]].map(([l,v])=>'<article>'+t(l)+'<b>'+v+'</b></article>').join('')
 $('#bars').innerHTML=measures.slice(0,3).map(k=>{
 const ratio=a.visits?a[k]/a.visits:0
 return '<div class="row between">'+t(fields[k])+'<span>'+num(a[k])+' · '+pct(a.visits?ratio:null)+'</span></div><div class="track"><div class="fill" style="width:'+ratio*100+'%"></div></div>'
 }).join('')
 $('thead').innerHTML='<tr>'+[fields.name,'日期|Date',fields.source,fields.platform,fields.cost,fields.paid,fields.revenue,'ROAS',''].map(l=>'<th>'+t(l)+'</th>').join('')+'</tr>'
 const body=$('tbody')
 body.replaceChildren()
 for(const r of rows){
  const tr=body.insertRow()
  for(const v of [r.name,r.date||"—",r.source,r.platform,money(r.cost),num(r.paid),money(r.revenue),x(totals([r]).roas)]) tr.insertCell().textContent=v
  if(!demo) tr.insertCell().append(button('编辑|Edit',()=>edit(saved.indexOf(r))),button('删除|Delete',()=>{if(confirm(t('删除该活动？|Delete campaign?')))save(saved.filter(s=>s!==r))}))
 }
 $('#note').textContent=t(rows.length?'ROAS = 收入 ÷ 花费。跨活动用户未去重。|ROAS = revenue / spend. Customers may overlap.':'暂无活动，请新增或切换筛选条件。|No campaigns. Add one or change filters.')
 $('#exporter').disabled=demo||!saved.length
}
$('#metric').onchange=render
$('#csv').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 e.target.value=''
 try{
  const incoming=readCSV(await file.text())
  const rows=appendDaily(saved,incoming)
  if(!confirm(t('将以下数量的每日记录追加到我的数据，请确认与累计值没有重叠。|Check for overlap with lifetime totals before appending daily records. ')+incoming.length))return
  $('#market').value=incoming[0].market
  $('#platform').value=''
  save(rows)
 }catch(err){
  alert(/^\d+$/.test(err.message)?t('格式错误或重复记录，含表头的记录序号为 |Invalid or duplicate CSV record (including header) ')+err.message:t('读取或保存失败|Unable to read or save'))
 }
}
$('#switcher').onclick=()=>{demo=!demo;render()}
$('#lang').onclick=()=>{en=!en;render()}
$('#market').onchange=$('#platform').onchange=render
$('#add').onclick=()=>edit()
$('#builder').onsubmit=e=>{
 e.preventDefault()
 try{$('#link').textContent=campaignURL(Object.fromEntries(new FormData(e.target)))}
 catch{$('#link').textContent=t('请输入 HTTP(S) 地址并填写参数|Use HTTP(S) and fill all fields')}
}
$('#exporter').onclick=()=>{
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob([JSON.stringify(saved)],{type:'application/json'}))
 a.download='growth-atlas.json'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
$('#upload').onchange=async e=>{
 const file=e.target.files[0]
 if(!file)return
 e.target.value=''
 try{
  const rows=JSON.parse(await file.text())
  if(!Array.isArray(rows)||!rows.length||!rows.every(valid))throw Error()
  if(!saved.length||confirm(t('覆盖全部个人数据？|Replace all personal data?'))){
   $('#market').value=rows[0].market
   $('#platform').value=''
   save(rows)
  }
 }catch{alert(t('导入失败，请检查文件或存储空间|Check backup format or storage space'))}
}
render()
