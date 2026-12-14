const measures = ['visits','signups','paid','cost','revenue']
function valid(r) {
  return r && (r.date === undefined || r.date === "" || validDate(r.date)) && ['CN','Global'].includes(r.market) && ['Web','App'].includes(r.platform)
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

function validDate(value) {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value)
  return Number.isFinite(+date) && date.toISOString().slice(0,10) === value
}

function dailyTotals(rows) {
  const days = new Map()
  for (const row of rows) {
    if (!row.date) continue
    if (!days.has(row.date)) days.set(row.date, [])
    days.get(row.date).push(row)
  }
  return [...days.keys()].sort().map(date => ({date,...totals(days.get(date))}))
}

const columns = ['date','name','source','market','platform',...measures]
function readCSV(text) {
  // Quoted fields allow embedded commas, newlines and escaped double quotes.
  const records = []
  let row = [], field = '', quoted = false, closed = false
  const input = text.replace(/^\uFEFF/, '').replace(/\r\n?/g,'\n') + '\n'
  for (let i=0; i<input.length; i++) {
    const c = input[i]
    if (quoted) {
      if (c !== '"') field += c
      else if (input[i+1] === '"') { field += '"'; i++ }
      else { quoted = false; closed = true }
    } else if (c === ',' || c === '\n') {
      row.push(field.trim())
      field = ''
      closed = false
      if (c === '\n') {
        if (row.length > 1 || row[0]) records.push(row)
        row = []
      }
    } else if (c === '"' && !field && !closed) quoted = true
    else if (closed || c === '"') throw Error(records.length+1)
    else field += c
  }
  if (quoted) throw Error(records.length+1)
  const header = records.shift()
  if (!header || header.length !== columns.length || !columns.every(k=>header.includes(k))) throw Error(1)
  if (!records.length) throw Error(2)
  return records.map((cells,i)=>{
    if (cells.length !== header.length) throw Error(i+2)
    const r = Object.fromEntries(header.map((key,j)=>[key,cells[j]]))
    for (const k of measures) {
      if (!/^\d+(\.\d{1,2})?$/.test(r[k])) throw Error(i+2)
      r[k] = Number(r[k])
    }
    if (!validDate(r.date) || !valid(r)) throw Error(i+2)
    return r
  })
}

function appendDaily(existing,incoming) {
  const key = r => JSON.stringify([r.market,r.platform,r.source.trim(),r.name.trim(),r.date])
  const seen = new Set(existing.map(key))
  incoming.forEach((r,i)=>{
    if (seen.has(key(r))) throw Error(i+2)
    seen.add(key(r))
  })
  return existing.concat(incoming)
}
if(typeof module!=='undefined') Object.assign(module.exports,{readCSV,dailyTotals,appendDaily})
