const measures = ['visits','signups','paid','cost','revenue']
function valid(r) {
  return r && ['CN','Global'].includes(r.market) && ['Web','App'].includes(r.platform)
    && ['name','source'].every(k=>typeof r[k]==='string' && r[k].trim() && r[k].length<=100)
    && measures.every((k,i)=>Number.isFinite(r[k]) && r[k]>=0 && r[k]<=1e12 && (i>=3 || Number.isInteger(r[k])))
    && r.visits>=r.signups && r.signups>=r.paid
}
function totals(rows) {
  const t = Object.fromEntries(measures.map(k=>[k,rows.reduce((s,r)=>s+r[k],0)]))
  return {...t,rate:t.visits?t.paid/t.visits:null,cac:t.paid?t.cost/t.paid:null,roas:t.cost?t.revenue/t.cost:null}
}
function campaignURL({url,source,medium,campaign}) {
  const u=new URL(url)
  if(!['http:','https:'].includes(u.protocol)) throw Error()
  for(const [k,v] of Object.entries({source,medium,campaign})) {
    if(!v.trim()) throw Error()
    u.searchParams.set('utm_'+k,v.trim())
  }
  return u.href
}
if(typeof module!=='undefined') module.exports={valid,totals,campaignURL}
