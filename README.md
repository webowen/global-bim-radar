# 全球 BIM 机会雷达

基于 Three.js 的全球 BIM 招采、采购意向与项目案例雷达。包含筛选、地球聚合、中文业务详情、收藏及跟进台账。

## 本地运行

需要 Node.js 和 npm。

```sh
npm ci
npm run build
npm test
npm run validate
PORT=3000 npm run dev
```

访问 http://localhost:3000 。本地服务使用内存存储，重启会清空本地修改；初始记录来自 data/seed.json，不是线上完整数据库。

## 目录

- src/client.js、src/index.html：界面及 Three.js 地球
- src/fallback.js：兼容渲染模式
- src/server.js：Worker API 与 R2 存储
- scripts/build.mjs：当前构建入口
- tests/api.test.mjs：API 测试
- UPDATE_WORKFLOW.md：采集、核验与更新规范
- .openai/hosting.json：现有 Sites 项目及 BUCKET 绑定

worker/index.js 和 scripts/build.sh 是保留的早期模板；当前项目请使用 npm run build。

## 部署与数据

构建产物为 dist/server/index.js，运行于 Cloudflare Worker，生产存储绑定名 BUCKET（R2）。现有发布由 ChatGPT Sites 管理，访问权限由该平台提供。独立部署须配置身份认证与写接口访问控制，不能直接将写接口匿名公开。

线上机会库、个人收藏和跟进备注存储于服务端，不包含在此源码仓库。每日采集目前由 ChatGPT 自动任务执行；本仓库未配置 GitHub Actions 采集或自动部署。

这是已发布 V2 源码的独立快照，来源提交 41234e9864b56e25267154675dc16c72c00abd54。GitHub 与 Sites 当前不会双向自动同步。
