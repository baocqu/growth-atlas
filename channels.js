const channels = {
 wechat:['微信','social','https://mp.weixin.qq.com/','公众号短文，开头说明读者的痛点'],
 xiaohongshu:['小红书','social','https://creator.xiaohongshu.com/','笔记标题、实用要点和两个相关话题'],
 douyin:['抖音','video','https://creator.douyin.com/','15 秒短视频口播，分开场、演示、行动三段'],
 weibo:['微博','social','https://service.weibo.com/share/share.php','一句亮点和一个话题'],
 baidu:['百度推广','cpc','https://e.baidu.com/','搜索广告标题和简短描述'],
 google:['Google Ads','cpc','https://ads.google.com/','Search ad headline and description'],
 reddit:['Reddit','social','https://www.reddit.com/submit','Transparent founder introduction and a feedback question'],
 linkedin:['LinkedIn','social','https://www.linkedin.com/sharing/share-offsite/','Professional post with a practical use case'],
 x:['X','social','https://twitter.com/intent/tweet','One concise post under 220 characters'],
 tiktok:['TikTok','video','https://www.tiktok.com/upload','15 second video script with hook, demo and CTA']
}
function destination(source,url,copy){
 const target=new URL(channels[source][2])
 const params={
  weibo:{url,title:copy},reddit:{url,title:copy.split('\n')[0].slice(0,200)},
  linkedin:{url},x:{url,text:copy}
 }[source]
 if(params)target.search=new URLSearchParams(params)
 return target.href
}
function brief(source,product,audience,cta,english){
 const [name,,,style]=channels[source]
 if(!english)return [
  '你是文案编辑。为'+name+'写一条简体中文推广文案。',style,
  '只允许使用以下产品事实，禁止添加功能、效果承诺、经历、数字、联系方式或网址。',
  '产品：'+product,'读者：'+audience,'结尾原样使用：'+cta,
  '只输出简体中文成稿，最多100字。不要复述要求，不要解释，不要标题标记。'
 ].join('\n')
 return ['Write one short marketing draft for '+name+'.',style,
  'Only use the following facts. Never add features, outcomes, user stories or statistics.',
  'Product: '+product,'Audience: '+audience,'End with: '+cta,
  'Output English only. Maximum 65 words. No commentary, formatting or URLs.'].join('\n')
}
if(typeof module!=='undefined')module.exports={channels,destination,brief}
