# 全球 BIM 机会雷达：每日数据更新

This is an owner-private Site. Do not make it public: `/api/update` relies on the Sites private dispatch access boundary. Never put service credentials in source, task text, browser JavaScript or logs.

## Unattended access
Call Sites get_site with the linked project ID. Obtain `siwc_bypass_bearer_token` from the response in memory only. Send `OAI-Sites-Authorization: Bearer <token>` ONLY to the returned current_live_url. This is service access, not user impersonation. If no supported credential is available, report the failure; do not change sharing or create credentials.

GET /api/data reads persisted data and its updatedAt revision. GET /api/update-guide returns these instructions.

## Daily discovery
Use web search, then open original notices to verify. Search in Chinese and English for BIM / Building Information Modelling / openBIM tenders, procurement intentions, project invitations and competitions published during the preceding 7 days. Prioritize China (国能e招, government procurement and public resource trading), UK Find a Tender and Sell2Wales, EU TED, Hong Kong EMSD, Singapore GeBIZ, and buildingSMART International and national chapters. Coverage is selective, not exhaustive. Observe access restrictions; do not bypass logins or anti-bot controls. Add sources only when actually checked. Record an inaccessible source as failure; do not claim an unsuccessful search means zero opportunities.

Recheck stored open opportunities and deadlines. Prefer genuine active procurement or calls; project case studies must have status 项目线索 and explicitly say they are not procurement invitations. Avoid flooding the database with generic BIM news. Do not invent records, project budgets, deadlines, phone numbers or locations. If only a country is known, use approximate country coordinates and label precision 国家级示意. If no safe location is inferable, omit the record until verified. A closed/awarded notice is not an open opportunity. The contract's overall construction investment is not the BIM service budget.

## Update schema
POST /api/update with JSON:
{"expectedRevision":"<GET /api/data updatedAt>","items":[...],"sources":[...]}
Each item: id (stable ASCII letters/digits/hyphen/underscore, max 100), title, type (招采/赛事/项目), country, city, lat, lon, status (招标中/征集中/采购意向/待核验/已中标/已截止/已结束/项目线索), summary (brief Chinese paraphrase), url (original HTTPS source), source (publisher), precision (location caveat), published (ISO date or null), deadline (ISO time with timezone or null), registrationDeadline (optional ISO time with timezone), amount (verified display string or null), organization, contact/phone (optional public business details). Open statuses require a verified deadline. Unknown deadline => 待核验, not 招标中. Date-only deadlines must be described as such in the summary; do not invent exact times.
Each source: {name,url,status}, e.g. 已核验；新增 2 条 / 检索完成，未发现新公告 / 抓取失败：403，保留旧数据. Names should be stable. Only mark success when inspected. On a fully failed run still write the failed source checks with empty items so readers see the failed attempt, not a fake successful refresh.

Use existing record IDs where possible. The server deduplicates by ID or identical title + source URL, preserves firstSeen, sets verifiedAt, and appends bounded update history. It never deletes old records during updates. Re-read and merge on HTTP 409 rather than overwriting a newer revision. Do not modify demo records. Keep each batch <=100 items and 500KB. POST once after gathering results. Then GET /api/data and confirm returned revision, counts and changed records. Report added count and failed sources. No redeployment is required for daily data updates.


## 中国优先与业务字段（2026-12-01修订）
每日先查中国大陆近30天采购意向、招标和邀请，按省份轮转并在固定来源status中记录已检索省份、日期区间及失败；没有查询不等于0条。优先广东、江苏、浙江、上海、北京、山东、河南、湖北、四川；其余省份继续轮转。完成近期机会后再做历史补录，避免用境外历史数量替代中国覆盖。
每条新增/更新保留原ID和原文，同时整理 titleZh、businessSummary、bimScope、province、qualification、amountBasis、contact/phone（仅公开业务信息）。金额未知区分 amountVerified=true且amount=null（核验原文未披露）与尚未提取，不猜金额。海外标题未翻译不得声称中文完成。
采购意向需记录预计采购月份，不设置虚构投标截止；招标须分别检查报名/购标和提交截止。前端只将近7天实际发布视为新发布，较早公告今日入库标为历史补录。历史中标和案例不冒充当前开放机会。
用户跟进存储在独立radar/ledger/路径，数据更新不可覆盖或删除。每条通过稳定ID关联，站点保持owner-private。
