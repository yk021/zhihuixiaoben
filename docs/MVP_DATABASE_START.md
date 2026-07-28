# MVP 数据库建表说明

版本：V0.1  
日期：2026-07-28

## 1. 先建哪几张表

第一版建议先建 10 张 MVP 表：

| 表名 | 作用 |
| --- | --- |
| `users` | 用户账号、角色、微信身份绑定 |
| `schools` | 学校档案、项目阶段、当前健康度 |
| `user_school_relations` | 用户和学校的数据权限关系 |
| `service_records` | 驻校服务记录 |
| `delivery_records` | 驻校服务纸质资料配送统计 |
| `tickets` | 工单主表 |
| `ticket_drafts` | 群消息识别工单草稿 |
| `ticket_logs` | 工单处理过程 |
| `health_assessments` | 学校健康度月度评估 |
| `reports` | 服务日报、周报、月报、季报 |

对应 SQL 文件：

[mvp_schema.sql](/Users/apple/Desktop/智慧校本运营小程序/database/mvp_schema.sql)

## 2. 表关系

```text
users
  ├─ schools.resident_manager_id
  ├─ schools.regional_manager_id
  ├─ user_school_relations.user_id
  ├─ service_records.creator_id
  ├─ delivery_records.creator_id
  ├─ tickets.submitter_id
  ├─ tickets.assignee_id
  ├─ ticket_logs.operator_id
  ├─ health_assessments.assessor_id
  └─ reports.creator_id / reviewer_id

schools
  ├─ user_school_relations.school_id
  ├─ service_records.school_id
  ├─ delivery_records.school_id
  ├─ tickets.school_id
  ├─ health_assessments.school_id
  └─ reports.school_id

tickets
  └─ ticket_logs.ticket_id
```

## 3. 导入方式

本地 MySQL：

```bash
mysql -u root -p < database/mvp_schema.sql
```

如果已经创建好数据库，只想导入表，可以把 SQL 文件开头的：

```sql
CREATE DATABASE IF NOT EXISTS zhihuixiaoben ...;
USE zhihuixiaoben;
```

改成你自己的数据库名。

## 4. 第一版业务闭环

这 10 张表可以跑通：

```text
驻校服务人员登录
→ 根据 user_school_relations 找到负责学校
→ 创建 service_records
→ 填写 delivery_records
→ 创建 tickets
→ 可选：从群消息生成 ticket_drafts，再确认成 tickets
→ 记录 ticket_logs
→ 每月填写 health_assessments
→ 自动汇总 reports
```

注意：这里的“驻校服务人员”是豫慧学内部派驻人员，不是学校教师。学校教师对应 `teacher` 角色，主要用于提交问题、查看本人反馈、参与培训和满意度评价。

## 5. 什么时候再扩表

第一版先不要急着扩太多表。等服务记录和工单跑稳定后，再加：

| 模块 | 建议新增表 |
| --- | --- |
| 资产巡检 | `assets`、`inspections` |
| 作业运营指标 | `usage_metrics` |
| 预警干预 | `warnings`、`interventions` |
| 培训会议 | `training_meetings` |
| 知识库 | `knowledge_articles` |
| 满意度 | `feedbacks` |
| 附件 | `attachments` |
| 审计 | `audit_logs` |
