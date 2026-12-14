# Growth Atlas 运营服务

公开仪表盘和运营服务分开运行。后者面向单个运营人员，在受信任的机器上运行 Node.js 22。公开站点不会读取本机账户。不要把运行目录、配置文件或授权记录上传到静态托管。

## 国内静态版

在项目根目录运行 npm run build:domestic。使用干净的 dist-cn 目录作为静态托管根目录，入口为 index.html。可选本地 AI 仍依赖境外模型下载，国内访问受限时可用模板和复制提示词。控制台独立运行。

## 配置与授权

用仅本人可读的私有环境文件配置需要的平台，存放在仓库之外。未配置的平台可省略。PowerShell 启动命令如下。

    node --env-file="$HOME/.growth-atlas.env" ops/server.cjs

首次无配置预览可运行 npm run ops。打开 http://127.0.0.1:8787/ 。控制台仅绑定本机，勿公开端口。授权前用自己的 HTTPS 域名反向代理三个精确回调路径到本机对应路径，保留查询参数并关闭回调请求日志。禁止代理控制台、授权发起入口和报表。将相同地址登记到开发者应用。CALLBACK_ORIGIN 只填 HTTPS 源，不带尾斜杠。

| 平台 | 环境变量 | 回调路径及前提 |
| --- | --- | --- |
| 腾讯广告 | TENCENT_CLIENT_ID, TENCENT_CLIENT_SECRET, TENCENT_ACCOUNT_ID | /oauth/tencent，广告管理与报表权限，默认 v1.3 |
| Google Ads | GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_ACCOUNT_ID, GOOGLE_DEVELOPER_TOKEN | /oauth/google，广告账户 ID 去掉短横线，通过经理账号时另填 GOOGLE_MANAGER_ID，默认 v24 |
| LinkedIn | LINKEDIN_CLIENT_ID, LINKEDIN_CLIENT_SECRET, LINKEDIN_MEMBER_ID | /oauth/linkedin，开启 OpenID Connect 和 Share on LinkedIn，成员 ID 必须和 userinfo 的 sub 相同 |
| 微信公众号 | WECHAT_APP_ID, WECHAT_SECRET | 使用有发布权限的公众号和已审核的草稿 media_id，配置服务器 IP 白名单 |

Google 和腾讯广告可用 GOOGLE_API_VERSION、TENCENT_API_VERSION 指定应用支持的版本。点击本地控制台授权按钮，完成平台登录。凭据、任务和报表保存在用户主目录的 .growth-atlas 内，文件为明文，请限制操作系统访问权限。刷新令牌缺失或失效时重新授权。公众号会申请 access_token，与其他服务共用公众号时需先协调令牌管理。

## 定时任务

将以下数组另存为用户主目录下的 .growth-atlas/jobs.json，替换示例账号和带时区时间。服务每 30 秒检查一次。先保留 ATLAS_APPROVED 为空，查看本地控制台的任务与摘要。确认账号、原文、时间、平台现有预算和结束日期后，将明确批准的任务 digest 填入 ATLAS_APPROVED，多个用英文逗号分隔，重启服务。停用任务可从文件移除。请使用平台原生花费上限和结束日期，服务离线时无法代为暂停。

~~~json
[
  {"provider":"google","account":"123","campaign":"456","action":"enable","dailyBudget":"12.50","currency":"USD","at":"2030-01-01T09:00:00+08:00"},
  {"provider":"tencent","account":"123","campaign":"456","action":"pause","at":"2030-01-01T18:00:00+08:00"},
  {"provider":"linkedin","account":"member","action":"post","text":"Reviewed text","at":"2030-01-01T09:00:00+08:00"},
  {"provider":"wechat","account":"wxExample","action":"post","mediaId":"reviewed-draft-id","at":"2030-01-01T09:00:00+08:00"}
]
~~~

两家广告平台都支持 enable 和 pause，只切换已有计划。启用可能立即产生费用。enable 必须提供字符串 dailyBudget 和 currency，执行前查询平台核对已暂停的计划和日预算，Google 共享预算或非日预算会被拒绝。日预算是平台设置值，不保证实际当日花费上限。旧版启用任务需重新审核。发帖或启用逾期超过 5 分钟跳过，暂停允许补执行。每个任务先落盘占用，结果不明时请在平台核查，避免重复发布。公众号仅提交发布请求，最终结果需在后台核对，审批后请勿再修改草稿。LinkedIn 使用公开个人动态。

## 同步范围

服务启动和每小时读取已授权广告账号过去三天的账户日报。设置 GOOGLE_TIMEZONE、TENCENT_TIMEZONE 为对应账户的 IANA 时区，默认 Asia/Shanghai。按平台、账号和日期覆盖本地报表。空报表或请求失败时保留历史值并记录提示。检查同步时间。点击与曝光不会并入访问量，原币种保留。运行 npm test 执行无真实网络写入的测试。
