# Growth Atlas · 增长地图

A bilingual, offline campaign dashboard for websites and apps. Compare acquisition costs, inspect funnel losses and build UTM links without sending campaign figures to a server.

![Growth Atlas demo](preview.png)

## Quick start

Download the repository ZIP, extract it and open **index.html** in a modern browser with local storage enabled. Select **English**. Explore the sample campaigns or choose **+ Campaign** to start your own dataset. No build, account or API key is required.

1. Choose China (CNY) or Global (USD), then Web or App. Record cumulative totals for a single campaign. Edit the row when updating its totals.
2. Use visits for websites and installs for apps. Enter signups and new paying customers from the same cohort. Filter by platform to compare like denominators.
3. Build a tagged landing URL with source, medium and campaign. For example, use wechat / social / spring. Your analytics tool must collect the resulting traffic separately.
4. Export all personal rows as JSON regularly. Import replaces the full personal dataset after confirmation when data exists. Browser storage depends on the origin and may change when moving local files.

Paid conversion = new customers / visits or installs. CAC = spend / new customers. ROAS = attributed revenue / spend. Ratios use summed inputs. A dash indicates an undefined ratio. There is no currency conversion, cross-campaign deduplication, automatic ad sync or user tracking.

## 中文使用说明

下载源码并解压，双击 **index.html**。演示数据仅用于体验。点击“新增活动”录入真实汇总数据，按国内人民币、海外美元分开查看。每次更新累计值时编辑原活动，避免重复计算。

例如，网站活动有 1,000 次访问、100 次注册、20 位新增付费用户，花费 600 元、收入 1,800 元。付费转化率为 2%，获客成本为 30 元，广告支出回报为 3 倍。App 用安装量作为漏斗起点。跨活动用户未去重。

可为微信、小红书、Google 等渠道生成 UTM 链接。实际流量由落地页分析工具采集。本工具仅处理手动录入和 JSON 备份，数据保存在当前浏览器。移动文件或清理浏览器前请导出，恢复备份将覆盖全部个人活动。

## Contributing

Run **node metrics.test.js** with Node.js 22. For UI changes, check both languages and narrow screens. Include synthetic reproduction data and expected calculations in issues. Keep real customer data and backups private.

MIT © 2026 baocqu

