# Growth Atlas · 增长地图

A bilingual, offline campaign dashboard for websites and apps. Compare acquisition costs, inspect funnel losses and build UTM links without sending campaign figures to a server.

![Growth Atlas demo](preview.png)

## Quick start

Download the repository ZIP, extract it and open **index.html** in a modern browser with local storage enabled. Select **English**. Explore the sample campaigns or choose **+ Campaign** to start your own dataset. No build, account or API key is required.

1. Choose China (CNY) or Global (USD), then Web or App. Leave the date blank for cumulative totals or enter a date for daily increments. Edit the row when updating its totals.
2. Use visits for websites and installs for apps. Enter signups and new paying customers from the same cohort. Filter by platform to compare like denominators.
3. Build a tagged landing URL with source, medium and campaign. For example, use wechat / social / spring. Your analytics tool must collect the resulting traffic separately.
4. Export all personal rows as JSON regularly. Import replaces the full personal dataset after confirmation when data exists. Browser storage depends on the origin and may change when moving local files.

Paid conversion = new customers / visits or installs. CAC = spend / new customers. ROAS = attributed revenue / spend. Ratios use summed inputs. A dash indicates an undefined ratio. There is no currency conversion, cross-campaign deduplication, automatic ad sync or user tracking.

## 中文使用说明

下载源码并解压，双击 **index.html**。演示数据仅用于体验。点击“新增活动”录入真实汇总数据，按国内人民币、海外美元分开查看。累计值留空日期，每次更新时编辑原活动，避免重复计算。

例如，网站活动有 1,000 次访问、100 次注册、20 位新增付费用户，花费 600 元、收入 1,800 元。付费转化率为 2%，获客成本为 30 元，广告支出回报为 3 倍。App 用安装量作为漏斗起点。跨活动用户未去重。

可为微信、小红书、Google 等渠道生成 UTM 链接。实际流量由落地页分析工具采集。本工具支持手动录入、CSV 追加和 JSON 备份，数据保存在当前浏览器。移动文件或清理浏览器前请导出，恢复备份将覆盖全部个人活动。

## Contributing

Run **node metrics.test.js** with Node.js 22. For UI changes, check both languages and narrow screens. Include synthetic reproduction data and expected calculations in issues. Keep real customer data and backups private.




## Daily reports · 每日数据

Download [template.csv](template.csv), replace its sample rows and save as UTF-8 CSV. Choose **Append CSV** and confirm the number of records. Each row represents one day of activity. Use YYYY-MM-DD, CN or Global, Web or App, integer counts and unformatted amounts with up to two decimal places. A duplicate date, campaign, source, market and platform combination rejects the whole batch. Edit the existing entry for corrections. JSON restore still replaces all personal rows.

Use either daily increments or undated cumulative figures for a given period. Combining overlapping figures double-counts totals. The trend chart excludes undated rows and skips missing dates. Select spend, revenue or new paying customers to compare days.

下载 [CSV 模板](template.csv)，用实际数据替换示例后保存为 UTF-8 CSV。选择“追加 CSV”并核对条数。日期用 YYYY-MM-DD，市场填 CN 或 Global，平台填 Web 或 App。人数用整数，金额最多两位小数，不带货币符号。日期、活动、渠道、市场和平台完全相同的记录会导致整批拒绝，请编辑原记录修正。

有日期的记录只填当天新增量。无日期的旧记录仍计入总览，不计入每日表现。请避免重复录入同一时期的累计值和每日增量。JSON 恢复仍会覆盖所有个人记录。

MIT © 2026 baocqu

## [Online dashboard · 在线使用](https://baocqu.github.io/growth-atlas/)

Choose a channel, landing page, campaign ID, product facts, audience and CTA. Build a kit to get a deterministic template, a tagged link and a downloadable QR. Weibo, Reddit, LinkedIn and X open share forms with supported fields prefilled. WeChat, Xiaohongshu, Douyin, Baidu, Google Ads and TikTok open platform portals for manual use. No automatic posting, ad purchases, account sync or conversion collection. Opening a share form sends its prefilled fields to that platform.

在渠道推广区选择渠道，填写落地页、活动标识、卖点、受众和行动号召。生成推广包后可编辑文案、下载二维码或打开平台。微博、Reddit、LinkedIn 和 X 使用分享链接，其他渠道请手动粘贴。打开分享页会把预填内容传给相应平台。请勿填写敏感信息。线上与本地数据分开，可用 JSON 备份迁移。

**Optional AI** · Click local AI on HTTPS with WebGPU to generate from the brief using Qwen2.5 0.5B via WebLLM. First use downloads model assets from Hugging Face and GitHub, which may be unavailable on some networks. Inference runs in your browser. Check generated claims. On unsupported devices, copy the prompt into your preferred AI service manually.

**可选 AI** · 在线版使用 WebGPU 运行 Qwen2.5 0.5B。首次使用会从 Hugging Face 和 GitHub 下载数百 MB 模型资源，受设备和网络限制。文案在浏览器生成，请人工核对。离线文件版可使用模板和提示词复制。AI 根据表单内容重新生成，会覆盖当前草稿。

Vendored files come from qrcode-generator 2.0.4 (MIT) and @mlc-ai/web-llm 0.2.80 (Apache-2.0). Licenses are in vendor/. Model weights are downloaded separately.

## Operator service · 运营控制台

[Setup and job examples / 授权与任务配置](ops/README.md). Run npm run ops on a private machine. Includes Tencent Ads and Google Ads account reports and campaign status scheduling, LinkedIn member posts and WeChat draft submission. Requires separate platform credentials and permissions. Integrations have mock tests only. The public demo has no account access.
