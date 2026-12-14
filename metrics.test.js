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
