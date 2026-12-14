const test=require('node:test')
const assert=require('node:assert/strict')
const {valid,totals,campaignURL}=require('./metrics')
const row={market:'CN',platform:'App',source:'wechat',name:'春',visits:100,signups:10,paid:5,cost:20,revenue:80}
test('funnel validation',()=>{
 assert.ok(valid(row))
 for(const patch of [{paid:12},{cost:-1},{visits:0},{signups:5.5},{market:'unknown'}])assert.ok(!valid({...row,...patch}))
})
test('weighted totals',()=>{
 const a=totals([row,{...row,visits:400}])
 assert.equal(a.rate,0.02)
 assert.equal(a.roas,4)
 assert.equal(a.cac,4)
})
test('empty denominators',()=>{
 for(const k of ['roas','rate','cac'])assert.equal(totals([])[k],null)
})
test('preserve query and fragment',()=>{
 const u=new URL(campaignURL({url:'https://example.org/?a=1&utm_source=x#top',source:'中文',medium:'social',campaign:'a & b'}))
 assert.equal(u.hash,'#top')
 assert.equal(u.searchParams.get('a'),'1')
 assert.deepEqual(u.searchParams.getAll('utm_source'),['中文'])
 assert.equal(u.searchParams.get('utm_campaign'),'a & b')
})
const {readCSV,dailyTotals,appendDaily}=require('./metrics')
const csv=require('node:fs').readFileSync(__dirname+'/template.csv','utf8')
test('CSV template, BOM, CRLF and quoted names',()=>{
 const rows=readCSV('\uFEFF'+csv.replace(/\r?\n/g,'\r\n').replace('Spring','"春季, ""测试"""'))
 assert.equal(rows[0].name,'春季, "测试"')
 assert.equal(rows.length,3)
})
test('reject malformed CSV, invalid dates, missing spend and invalid funnels',()=>{
 for(const s of ['','"Spring',csv.replace('03-01','02-30'),csv.replace(',600,',',,'),csv.replace(',100,',',3,'),csv.replace('date','day')])assert.throws(()=>readCSV(s))
 assert.ok(!valid({...row,date:'2025-02-29'}))
})
test('duplicate imports fail atomically',()=>{
 const rows=readCSV(csv)
 assert.throws(()=>appendDaily(rows,rows),/2/)
 assert.throws(()=>appendDaily([],rows.concat(rows)),/5/)
 assert.equal(rows.length,3)
})
test('days sorted and grouped, legacy aggregates excluded',()=>{
 const [a,b]=readCSV(csv)
 const days=dailyTotals([b,row,a,a])
 assert.deepEqual(days.map(d=>d.revenue),[3600,2000])
})

const {channels,destination,brief}=require('./channels')
test('ten distinct channel links preserve landing parameters',()=>{
 const links=Object.entries(channels).map(([source,[,medium]])=>{
  const url=campaignURL({url:'https://example.org/?id=2',source,medium,campaign:'首发'})
  const target=new URL(destination(source,url,'A & B'))
  assert.equal(target.protocol,'https:')
  if(['linkedin','reddit','x','weibo'].includes(source))assert.equal(target.searchParams.get('url'),url)
  return url
 })
 assert.equal(new Set(links).size,10)
})
test('AI brief includes channel format, language and product',()=>{
 assert.match(brief('douyin','TestKit','创作者','试用',false),/15 秒.*简体中文.*TestKit/s)
 assert.match(brief('reddit','TestKit','makers','Try',true),/Reddit.*English only/s)
})

