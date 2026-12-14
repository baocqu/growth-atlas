const channel=$('#channel'), form=$('#prepare'), draft=$('#draft')
const statusText=message=>$('#feedback').textContent=message
let engine, version=0
for(const [id,[name]] of Object.entries(channels)) channel.add(new Option(name,id))
function resetKit(){
 version++
 $('#kit').hidden=true
 statusText('')
}
function selectChannel(){
 resetKit()
 const source=channel.value
 form.elements.language.value=['wechat','xiaohongshu','douyin','weibo','baidu'].includes(source)?'zh':'en'
 $('#format').textContent=channels[source][3]
}
function data(){
 return Object.fromEntries([...new FormData(form)].map(([k,v])=>[k,v.trim()]))
}
function promptForKit(){
 const {product,audience,cta,language}=data()
 return brief(channel.value,product,audience,cta,language==='en')
}
function refreshShare(){
 const source=channel.value
 $('#share').href=destination(source,$('#tagged').textContent,draft.value)
 $('#share').textContent=t('打开 |Open ')+channels[source][0]+' ↗'
}
function buildKit(){
 if(!form.reportValidity())return false
 const {product,audience,cta,language,url,campaign}=data()
 const source=channel.value
 if(!product||!audience||!cta||!campaign){
  statusText(t('请填写完整信息|Complete all fields'))
  return false
 }
 try{
  const base=new URL(url)
  if(base.username||base.password)throw Error()
  const link=campaignURL({url,campaign,source,medium:channels[source][1]})
  const code=qrcode(0,'M')
  code.addData(link)
  code.make()
  const img=new Image()
  img.alt='QR'
  img.src=code.createDataURL(5)
  $('#qr').replaceChildren(img)
  $('#qr').href=img.src
  $('#tagged').textContent=link
  draft.value=language==='en'?'For '+audience+' — '+product+'\n\n'+cta:'为'+audience+'推荐：'+product+'\n\n'+cta
  refreshShare()
  $('#kit').hidden=false
  statusText(t('已生成基础模板，尚未使用 AI。|Template ready. AI has not run.'))
  return true
 }catch{
  statusText(t('请使用较短且不含登录信息的 HTTP(S) 链接|Use a shorter HTTP(S) URL without credentials'))
  return false
 }
}
function ready(){return !$('#kit').hidden||buildKit()}
async function copyText(value){
 try{
  await navigator.clipboard.writeText(value)
  statusText(t('已复制|Copied'))
 }catch{window.prompt(t('请手动复制|Copy manually'),value)}
}
channel.onchange=selectChannel
form.oninput=resetKit
form.onsubmit=e=>{e.preventDefault();version++;buildKit()}
draft.oninput=()=>{version++;refreshShare()}
$('#lang').addEventListener('click',refreshShare)
$('#copyKit').onclick=()=>copyText(draft.value+'\n'+$('#tagged').textContent)
$('#promptCopy').onclick=()=>{if(ready())copyText(promptForKit())}
$('#generate').onclick=async()=>{
 if(!ready())return
 const fallback=t('本地模型不可用。请复制 AI 提示词到 ChatGPT 或 DeepSeek。|Local model unavailable. Copy the prompt to ChatGPT or DeepSeek.')
 if(!navigator.gpu||location.protocol==='file:')return statusText(fallback)
 if(!engine&&!confirm(t('首次使用可能下载数百 MB 模型，继续？|First use may download several hundred MB. Continue?')))return
 const token=version, prompt=promptForKit()
 const report=msg=>{if(token===version)statusText(msg)}
 $('#generate').disabled=true
 try{
  report(t('正在加载模型…|Loading model…'))
  if(!engine){
   const {CreateMLCEngine}=await import('./vendor/web-llm.mjs')
   engine=await CreateMLCEngine('Qwen2.5-0.5B-Instruct-q4f32_1-MLC',{
    initProgressCallback:p=>report(p.text)
   })
  }
  if(token!==version)return
  report(t('正在生成文案…|Writing copy…'))
  const result=await engine.chat.completions.create({
   messages:[{role:'user',content:prompt}],max_tokens:240,temperature:0.55
  })
  const text=result.choices[0].message.content.trim()
  if(!text)throw Error()
  if(token!==version)return
  draft.value=text
  refreshShare()
  report(t('AI 草稿已生成，请核对事实。|AI draft ready. Verify all claims.'))
 }catch{report(fallback)}
 finally{$('#generate').disabled=false}
}
selectChannel()
