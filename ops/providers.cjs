const crypto=require('node:crypto')
const specs={
 google:['https://accounts.google.com/o/oauth2/v2/auth','https://oauth2.googleapis.com/token','https://www.googleapis.com/auth/adwords'],
 tencent:['https://developers.e.qq.com/oauth/authorize','https://api.e.qq.com/oauth/token',''],
 linkedin:['https://www.linkedin.com/oauth/v2/authorization','https://www.linkedin.com/oauth/v2/accessToken','openid profile w_member_social']
}
function required(v){
 if(!v)throw Error('Missing configuration')
 return v
}
function id(v){
 if(typeof v!=='string'||!/^\d{1,20}$/.test(v))throw Error('Invalid numeric ID')
 return v
}
function safeNumber(v){
 const n=Number(id(v))
 if(!Number.isSafeInteger(n))throw Error('ID exceeds safe range')
 return n
}
function checkDailyBudget(job,currency,amount,scale){
 if(typeof job.dailyBudget!=='string'||!/^\d{1,10}(\.\d{1,2})?$/.test(job.dailyBudget)
   ||!currency||job.currency!==currency||!Number.isSafeInteger(Number(amount))
   ||Number(amount)<=0||Math.round(Number(job.dailyBudget)*scale)!==Number(amount)){
  throw Error('Daily budget or currency mismatch')
 }
}
function api(env,request=fetch){
 const get=(p,k)=>required(env[p.toUpperCase()+'_'+k])
 const callback=p=>required(env.CALLBACK_ORIGIN)+'/oauth/'+p
 async function json(url,options={}){
  const res=await request(url,{...options,redirect:'error',signal:AbortSignal.timeout(30000)})
  if(!res.ok)throw Error('HTTP '+res.status)
  const data=await res.json()
  if(data.error||data.errcode||data.code)throw Error('Provider rejected request')
  return data
 }
 function authorize(p,state){
  const [url,,scope]=specs[p]
  const q={client_id:get(p,'CLIENT_ID'),redirect_uri:callback(p),state,response_type:'code'}
  if(scope)q.scope=scope
  if(p==='google')Object.assign(q,{access_type:'offline',prompt:'consent'})
  return url+'?'+new URLSearchParams(q)
 }
 async function exchange(p,value,refresh=false){
  const url=specs[p][1]
  const params=new URLSearchParams({client_id:get(p,'CLIENT_ID'),client_secret:get(p,'CLIENT_SECRET'),
   grant_type:refresh?'refresh_token':'authorization_code'})
  if(!refresh)params.set('redirect_uri',callback(p))
  params.set(refresh?'refresh_token':p==='tencent'?'authorization_code':'code',required(value))
  const result=p==='tencent'?(await json(url+'?'+params)).data:await json(url,{method:'POST',body:params})
  return {access:required(result.access_token),refresh:result.refresh_token||(refresh?value:null),
   expires:Date.now()+Number(result.expires_in||result.access_token_expires_in||3600)*1000}
 }
 const post=(data,headers={})=>({method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(data)})
 async function publish(job,token){
  if(job.provider==='wechat'){
   const base='https://api.weixin.qq.com/cgi-bin/'
   const q=new URLSearchParams({grant_type:'client_credential',appid:get('wechat','APP_ID'),secret:get('wechat','SECRET')})
   const access=required((await json(base+'token?'+q)).access_token)
   const r=await json(base+'freepublish/submit?access_token='+encodeURIComponent(access),post({media_id:required(job.mediaId)}))
   return required(r.publish_id)
  }
  if(job.provider!=='linkedin')throw Error('Invalid publisher')
  const headers={Authorization:'Bearer '+required(token)}
  const user=await json('https://api.linkedin.com/v2/userinfo',{headers})
  if(user.sub!==get('linkedin','MEMBER_ID'))throw Error('Account mismatch')
  const body={author:'urn:li:person:'+user.sub,lifecycleState:'PUBLISHED',
   specificContent:{'com.linkedin.ugc.ShareContent':{shareCommentary:{text:required(job.text)},shareMediaCategory:'NONE'}},
   visibility:{'com.linkedin.ugc.MemberNetworkVisibility':'PUBLIC'}}
  const r=await json('https://api.linkedin.com/v2/ugcPosts',post(body,{...headers,'X-Restli-Protocol-Version':'2.0.0'}))
  return required(r.id)
 }
 async function ads(p,token,day,job){
  const account=id(get(p,'ACCOUNT_ID'))
  if(p==='google'){
   const base='https://googleads.googleapis.com/'+(env.GOOGLE_API_VERSION||'v24')+'/customers/'+account+'/'
   const headers={Authorization:'Bearer '+required(token),'developer-token':get(p,'DEVELOPER_TOKEN')}
   if(env.GOOGLE_MANAGER_ID)headers['login-customer-id']=id(env.GOOGLE_MANAGER_ID)
   if(job){
    const resourceName='customers/'+account+'/campaigns/'+id(job.campaign)
    if(job.action==='enable'){
     const query='SELECT campaign.id, campaign.status, customer.currency_code, campaign_budget.amount_micros, campaign_budget.explicitly_shared, campaign_budget.period FROM campaign WHERE campaign.id = '+id(job.campaign)
     const found=await json(base+'googleAds:search',post({query},headers))
     const row=found.results?.[0]
     if(row?.campaign?.id!==job.campaign||row.campaign.status!=='PAUSED'
       ||row.campaignBudget?.explicitlyShared!==false||row.campaignBudget.period!=='DAILY')throw Error('Campaign mismatch')
     checkDailyBudget(job,row.customer.currencyCode,row.campaignBudget.amountMicros,1000000)
    }
    const status=job.action==='pause'?'PAUSED':'ENABLED'
    const r=await json(base+'campaigns:mutate',post({operations:[{update:{resourceName,status},updateMask:'status'}]},headers))
    if(r.results?.[0]?.resourceName!==resourceName)throw Error('Unconfirmed operation')
    return resourceName
   }
   const query="SELECT customer.currency_code, metrics.impressions, metrics.clicks, metrics.cost_micros FROM customer WHERE segments.date = '"+day+"'"
   const r=await json(base+'googleAds:search',post({query},headers))
   const row=required(r.results?.[0])
   return {currency:required(row.customer.currencyCode),impressions:+row.metrics.impressions,clicks:+row.metrics.clicks,cost:+row.metrics.costMicros/1e6}
  }
  if(p!=='tencent')throw Error('Invalid provider')
  const base='https://api.e.qq.com/'+(env.TENCENT_API_VERSION||'v1.3')+'/'
  const headers={access_token:required(token),timestamp:String(Math.floor(Date.now()/1000)),nonce:crypto.randomUUID().replaceAll('-','')}
  const q=new URLSearchParams()
  if(job){
   if(job.action==='enable'){
    q.set('account_id',account)
    q.set('fields',JSON.stringify(['campaign_id','configured_status','daily_budget']))
    q.set('filtering',JSON.stringify([{field:'campaign_id',operator:'EQUALS',values:[id(job.campaign)]}]))
    const found=await json(base+'campaigns/get?'+q,{headers})
    const row=found.data?.list?.[0]
    if(String(row?.campaign_id)!==job.campaign||row.configured_status!=='AD_STATUS_SUSPEND')throw Error('Campaign mismatch')
    checkDailyBudget(job,'CNY',row.daily_budget,100)
    headers.nonce=crypto.randomUUID().replaceAll('-','')
    headers.timestamp=String(Math.floor(Date.now()/1000))
   }
   const spec=[{campaign_id:safeNumber(job.campaign),configured_status:job.action==='pause'?'AD_STATUS_SUSPEND':'AD_STATUS_NORMAL'}]
   const body=new URLSearchParams({account_id:account,update_configured_status_spec:JSON.stringify(spec)})
   const r=await json(base+'campaigns/update_configured_status',{method:'POST',body,headers})
   const item=required(r.data?.list?.[0])
   if(item.code!==0||String(item.campaign_id)!==job.campaign)throw Error('Unconfirmed operation')
   return job.campaign
  }
  q.set('account_id',account)
  q.set('level','REPORT_LEVEL_ADVERTISER')
  q.set('date_range',JSON.stringify({start_date:day,end_date:day}))
  q.set('fields',JSON.stringify(['impression','click','cost']))
  const r=await json(base+'daily_reports/get?'+q,{headers})
  const row=required(r.data?.list?.[0])
  return {currency:'CNY',impressions:+row.impression,clicks:+row.click,cost:+row.cost/100}
 }
 return {authorize,exchange,publish,ads}
}
module.exports={api,specs}
