# MVP 数据库建表说明

版本：V0.3
日期：2026-08-01

## 1. 第一版先建哪些表

第一版建议先建 13 张 MVP 核心表：

| 表名 | 作用 |
| --- | --- |
| `users` | 用户账号、角色、微信身份绑定 |
| `schools` | 学校档案、项目阶段、负责人、当前健康度 |
| `user_school_relations` | 用户和学校的数据权限关系 |
| `daily_service_records` | 每日标准化服务记录，包含高德定位逆解析结果 |
| `service_record_photos` | 服务记录照片，第一版用于设备巡检照片 |
| `delivery_records` | 驻校服务纸质资料配送统计 |
| `ticket_drafts` | 消息转工单草稿 |
| `tickets` | 工单主表 |
| `ticket_logs` | 工单处理过程 |
| `health_assessments` | 学校健康度月度评估 |
| `reports` | 每周服务报告 |
| `report_logs` | 报告生成、审核、发布日志 |
| `knowledge_items` | 知识库内容 |

对应 SQL 文件：

[mvp_schema.sql](/Users/apple/Desktop/智慧校本运营小程序/database/mvp_schema.sql)

完整字段说明：

[DATABASE_SCHEMA.md](/Users/apple/Desktop/智慧校本运营小程序/docs/DATABASE_SCHEMA.md)

## 2. 表关系

```text
users
  ├─ schools.resident_manager_id / regional_manager_id
  ├─ user_school_relations.user_id
  ├─ daily_service_records.creator_id
  ├─ service_record_photos.uploader_id
  ├─ delivery_records.creator_id
  ├─ tickets.submitter_id / assignee_id
  ├─ ticket_logs.operator_id
  ├─ health_assessments.assessor_id
  ├─ reports.creator_id / reviewer_id
  └─ knowledge_items.creator_id / reviewer_id

schools
  ├─ user_school_relations.school_id
  ├─ daily_service_records.school_id
  ├─ delivery_records.school_id
  ├─ ticket_drafts.school_id
  ├─ tickets.school_id
  ├─ health_assessments.school_id
  └─ reports.school_id

daily_service_records
  └─ service_record_photos.daily_service_record_id

tickets
  └─ ticket_logs.ticket_id

reports
  └─ report_logs.report_id
```

## 3. 导入方式

本地 MySQL：

```bash
mysql --default-character-set=utf8mb4 -u root -p < database/mvp_schema.sql
```

如果已经创建好数据库，只想导入表，可以把 SQL 文件开头的：

```sql
CREATE DATABASE IF NOT EXISTS zhihuixiaoben ...;
USE zhihuixiaoben;
```

改成你自己的数据库名。

## 4. 第一版业务闭环

这 13 张表可以跑通：

```text
驻校服务人员登录
→ 根据 user_school_relations 找到负责学校
→ 创建 daily_service_records
→ 读取实时地点并保存高德逆解析结果
→ 设备巡检照片写入 service_record_photos
→ 填写 delivery_records
→ 复制教师反馈消息生成 ticket_drafts
→ 人工确认生成 tickets
→ 记录 ticket_logs
→ 区域经理查看 health_assessments 和待处理工单
→ 系统生成 reports 周报草稿
→ 区域经理审核，写入 report_logs
→ 高频问题沉淀到 knowledge_items
```

注意：这里的“驻校服务人员”是内部派驻服务人员，不是学校教师。第一版不要求学校教师登录。

## 5. 什么时候再扩表

第一版先不要急着扩太多表。等服务记录、工单、周报跑稳定后，再加：

| 模块 | 建议新增表 |
| --- | --- |
| 资产台账 | `assets` |
| 独立巡检任务 | `inspections` |
| 作业运营指标 | `usage_metrics` |
| 预警干预 | `warnings`、`interventions` |
| 培训会议 | `training_meetings` |
| 满意度 | `feedbacks`、`questionnaires` |
| 通用附件 | `attachments` |
| 审计 | `audit_logs` |
