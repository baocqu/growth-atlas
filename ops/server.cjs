const {api,specs}=require('./providers.cjs')
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto')
const base=path.join(require('node:os').homedir(),'.growth-atlas')
const file=name=>path.join(base,name+'.json')
function read(name,defaultValue){
 try{return JSON.parse(fs.readFileSync(file(name),'utf8').replace(/^\uFEFF/,''))}
 catch(e){if(e.code==='ENOENT')return defaultValue;throw e}
}
function write(name,value){
 const tmp=file(name)+'.'+crypto.randomUUID()
 fs.writeFileSync(tmp,JSON.stringify(value,null,2),{mode:0o600})
 fs.renameSync(tmp,file(name))
}
function validate(job,env,now=Date.now()){
 const {provider:p,action,account,at}=job
 const target={google:'GOOGLE_ACCOUNT_ID',tencent:'TENCENT_ACCOUNT_ID',wechat:'WECHAT_APP_ID',linkedin:'LINKEDIN_MEMBER_ID'}[p]
 if(!account||typeof account!=='string'||env[target]!==account)throw Error('Account mismatch')
 if(!Number.isFinite(Date.parse(at))||!/(Z|[+-]\d\d:\d\d)$/.test(at))throw Error('Invalid time')
 if(['google','tencent'].includes(p)){
  if(action==='enable'&&(!/^[A-Z]{3}$/.test(job.currency)||typeof job.dailyBudget!=='string'||!/^\d{1,10}(\.\d{1,2})?$/.test(job.dailyBudget)||Number(job.dailyBudget)<=0))throw Error('Missing approved daily budget')
  if(!['enable','pause'].includes(action)||typeof job.campaign!=='string'||!/^\d+$/.test(job.campaign))throw Error('Invalid campaign')
 }else if(action!=='post'||!(p==='wechat'?job.mediaId?.trim():p==='linkedin'&&job.text?.trim()))throw Error('Invalid post')
 if(action!=='pause'&&now-Date.parse(at)>300000)throw Error('Expired')
 return Date.parse(at)<=now
}
const hash=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex')
async function runJob(job,env,send,claim,now){
 if(!validate(job,env,now))return 'scheduled'
 if(!env.ATLAS_APPROVED?.split(',').includes(hash(job)))return 'preview'
 if(!claim(hash(job)))return 'already claimed'
 return send(job)
}
function start(env){
 fs.mkdirSync(base,{recursive:true,mode:0o700})
 const client=api(env), states=new Map(),tokens=read('tokens',{}),reports=read('reports',{})
 const pending=new Map()
 async function auth(p){
  let t=tokens[p]
  if(!t)throw Error('Authorize first')
  if(t.expires>Date.now()+120000)return t.access
  if(!t.refresh)throw Error('Reauthorize')
  if(!pending.has(p))pending.set(p,client.exchange(p,t.refresh,true).then(value=>{
   tokens[p]=value;write('tokens',tokens);return value.access
  }).finally(()=>pending.delete(p)))
  return pending.get(p)
 }
 const jobs=()=>read('jobs',[])
 const result=()=>jobs().map(j=>({job:j,digest:hash(j),result:read(hash(j),null)}))
 const server=require('node:http').createServer(async(req,res)=>{
  res.setHeader('Cache-Control','no-store')
  res.setHeader('Referrer-Policy','no-referrer')
  res.setHeader('Content-Type','text/plain; charset=utf-8')
  const fail=()=>{res.statusCode=400;res.end('Request failed. Check provider configuration.')}
  try{
   if(req.method!=='GET')return fail()
   const u=new URL(req.url,'http://localhost')
   const p=u.pathname.split('/')[2]
   if(Object.hasOwn(specs,p)&&u.pathname==='/oauth/'+p){
    const state=u.searchParams.get('state'),entry=states.get(state)
    if(!entry||entry.p!==p||entry.until<Date.now())return fail()
    states.delete(state)
    tokens[p]=await client.exchange(p,u.searchParams.get(p==='tencent'?'authorization_code':'code'))
    write('tokens',tokens)
    last=0
    return res.end('Authorized. Return to Growth Atlas.')
   }
   if(req.headers.host!=='127.0.0.1:8787'||req.headers['x-forwarded-for'])return fail()
   if(Object.hasOwn(specs,p)&&u.pathname==='/connect/'+p){
    const state=crypto.randomBytes(32).toString('hex')
    states.set(state,{p,until:Date.now()+600000})
    res.writeHead(302,{Location:client.authorize(p,state)});return res.end()
   }
   if(u.pathname==='/reports'){
    res.setHeader('Content-Type','application/json')
    return res.end(JSON.stringify({reports:Object.values(reports),jobs:result(),connected:Object.keys(tokens)}))
   }
   if(u.pathname==='/'){
    res.setHeader('Content-Type','text/html; charset=utf-8')
    return res.end(fs.readFileSync(path.join(__dirname,'console.html')))
   }
   fail()
  }catch{fail()}
 })
 let busy=false,last=0
 async function tick(){
  if(busy)return
  busy=true
  try{
   for(const j of jobs()){
    try{
     await runJob(j,env,async job=>{
      const p=job.provider
      try{
       const token=p==='wechat'?null:await auth(p)
       validate(job,env)
       const ref=job.action==='post'?await client.publish(job,token):await client.ads(p,token,null,job)
       write(hash(job),{status:'submitted',ref})
      }catch{write(hash(job),{status:'verify manually'})}
     },key=>{
      try{fs.writeFileSync(file(key),'{"status":"claimed"}',{flag:'wx',mode:0o600});return true}
      catch(e){if(e.code==='EEXIST')return false;throw e}
     })
    }catch(e){console.warn(hash(j).slice(0,8),e.message)}
   }
   if(Date.now()-last<3600000)return
   last=Date.now()
   for(const p of ['google','tencent']){
    const account=env[p.toUpperCase()+'_ACCOUNT_ID']
    if(!account||!tokens[p])continue
    try{
     const tz=env[p.toUpperCase()+'_TIMEZONE']||'Asia/Shanghai'
     const today=new Intl.DateTimeFormat('sv-SE',{timeZone:tz}).format(new Date())
     for(let n=1;n<=3;n++){
      const day=new Date(Date.parse(today)-n*86400000).toISOString().slice(0,10)
      let r
      try{r=await client.ads(p,await auth(p),day)}
      catch{console.warn(p,day,'report unavailable');continue}
      if(![r.impressions,r.clicks,r.cost].every(Number.isFinite))throw Error()
      reports[[p,account,day]]={provider:p,account,day,...r,updated:new Date().toISOString()}
      write('reports',reports)
     }
    }catch{console.warn(p,'sync failed; check account, permissions and report availability')}
   }
  }finally{busy=false}
 }
 server.listen(8787,'127.0.0.1',()=>{
  console.log('http://127.0.0.1:8787',base)
  const loop=()=>tick().catch(()=>console.warn('Check job file'))
  loop();setInterval(loop,30000)
 })
}
if(require.main===module)start(process.env)
module.exports={validate,hash,runJob}
