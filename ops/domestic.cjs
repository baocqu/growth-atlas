const fs=require('node:fs'),path=require('node:path')
const out=path.resolve(__dirname,'../dist-cn')
fs.mkdirSync(path.join(out,'vendor'),{recursive:true})
for(const name of ['index.html','app.js','studio.js','metrics.js','channels.js','template.csv','vendor/qrcode.js','vendor/QR-LICENSE.txt','vendor/web-llm.mjs','vendor/WebLLM-LICENSE.txt','LICENSE']){
 const src=path.resolve(__dirname,'..',name),dest=path.join(out,name)
 if(name==='index.html'){
  fs.writeFileSync(dest,fs.readFileSync(src,'utf8')
   .replace('Growth Atlas · 增长地图','增长地图 · 国内版')
   .replace('<strong><i>↗</i>Growth Atlas','<strong><i>↗</i>增长地图 · 国内版')
   .replace('<main>','<main><small>国内渠道优先 · 请勿在推广素材中填写账号密钥。模型下载受网络限制时可复制提示词到 DeepSeek。</small>'))
 }else fs.copyFileSync(src,dest)
}
