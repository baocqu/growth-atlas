const {test}=require('node:test')
const assert=require('node:assert/strict')
const {api}=require('./providers.cjs')
const {hash,runJob,validate}=require('./server.cjs')
const env={GOOGLE_ACCOUNT_ID:'123',GOOGLE_DEVELOPER_TOKEN:'demo',TENCENT_ACCOUNT_ID:'456',LINKEDIN_MEMBER_ID:'member',WECHAT_APP_ID:'wx',WECHAT_SECRET:'demo',CALLBACK_ORIGIN:'https://example.org'}
const job={provider:'google',account:'123',action:'enable',campaign:'22',at:'2026-03-01T10:00:00Z'}
const now=Date.parse(job.at)
const mock=data=>({ok:true,json:async()=>data})
test('approval is tied to exact job, account and time',async()=>{
 const used=new Set()
 const execute=(j,t)=>runJob(j,{...env,ATLAS_APPROVED:hash(job)},()=>1,k=>!used.has(k)&&used.add(k),t)
 assert.equal(await execute(job,now-1),'scheduled')
 assert.equal(await execute({...job,campaign:'23'},now),'preview')
 assert.equal(await execute(job,now),1)
 assert.equal(await execute(job,now),'already claimed')
 assert.throws(()=>validate({...job,action:'delete'},env,now))
 assert.throws(()=>validate({...job,account:'42'},env,now))
 assert.throws(()=>validate(job,env,now+300001))
})
test('OAuth state, callback and token exchange',async()=>{
 for(const p of ['tencent','google','linkedin']){
  const client=api({...env,[p.toUpperCase()+'_CLIENT_ID']:'11',[p.toUpperCase()+'_CLIENT_SECRET']:'test'},async(url,opt)=>{
   const args=opt.body||new URL(url).searchParams
   assert.equal(args.get('redirect_uri'),env.CALLBACK_ORIGIN+'/oauth/'+p)
   const data={access_token:'mock',expires_in:3600}
   return mock(p==='tencent'?{data}:data)
  })
  assert.equal(new URL(client.authorize(p,'state')).searchParams.get('state'),'state')
  assert.equal((await client.exchange(p,'code')).access,'mock')
 }
})
test('report currencies and cost conversion',async()=>{
 const client=api(env,async url=>mock(url.includes('google')?{results:[{customer:{currencyCode:'USD'},metrics:{impressions:'10',clicks:'1',costMicros:'1250000'}}]}:{data:{list:[{impression:12,click:2,cost:230}]}}))
 assert.equal((await client.ads('google','mock','2026-01-01')).cost,1.25)
 assert.equal((await client.ads('tencent','mock','2026-01-01')).cost,2.3)
})
test('status changes leave existing budgets unchanged',async()=>{
 const client=api(env,async(url,opt)=>{
  if(url.includes('google')){
   const op=JSON.parse(opt.body).operations[0]
   assert.equal(op.updateMask,'status')
   assert.equal(op.update.status,'ENABLED')
   return mock({results:[op.update]})
  }
  assert.equal(JSON.parse(opt.body.get('update_configured_status_spec'))[0].configured_status,'AD_STATUS_SUSPEND')
  return mock({data:{list:[{code:0,campaign_id:'22'}]}})
 })
 await client.ads('google','mock',null,job)
 await client.ads('tencent','mock',null,{...job,action:'pause'})
})
test('publishing calls are scoped to the configured publisher',async()=>{
 const client=api(env,async url=>mock(url.includes('userinfo')?{sub:'member'}:url.includes('ugcPosts')?{id:'urn:post'}:url.includes('submit')?{publish_id:'ref'}:{access_token:'test'}))
 assert.equal(await client.publish({provider:'linkedin',text:'hello'},'mock'),'urn:post')
 assert.equal(await client.publish({provider:'wechat',mediaId:'draft'}),'ref')
 await assert.rejects(api(env,async()=>mock({sub:'other'})).publish({provider:'linkedin',text:'test'},'mock'))
})
