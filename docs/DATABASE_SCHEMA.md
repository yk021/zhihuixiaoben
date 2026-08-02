# 校本运营服务小程序数据库表结构

版本：V0.3
日期：2026-08-01
适用范围：MVP 后端开发、MySQL 8.x 建表

## 1. 设计结论

第一版数据库围绕“学校”展开，先建 13 张核心表，覆盖驻校服务人员、区域经理、系统管理员三类内部角色的主流程。

```text
用户/权限
→ 学校
→ 每日标准化服务记录
→ 设备巡检照片
→ 资料配送
→ 消息转工单
→ 工单闭环
→ 每周服务报告
→ 知识库沉淀
```

## 2. MVP 表清单

| 模块 | 表名 | 说明 |
| --- | --- | --- |
| 账号权限 | `users` | 用户账号、微信身份、当前主角色 |
| 账号权限 | `user_school_relations` | 用户与学校的数据权限关系 |
| 学校项目 | `schools` | 学校档案、项目阶段、负责人、健康度 |
| 服务日报 | `daily_service_records` | 每日标准化服务记录，含高德定位结果 |
| 服务日报 | `service_record_photos` | 服务记录照片，第一版主要用于设备巡检 |
| 资料配送 | `delivery_records` | 驻校纸质资料配送统计 |
| 工单 | `ticket_drafts` | 消息转工单草稿 |
| 工单 | `tickets` | 工单主表 |
| 工单 | `ticket_logs` | 工单处理过程 |
| 健康度 | `health_assessments` | 学校健康度月度评估 |
| 报告 | `reports` | 每周服务报告及后续报告 |
| 报告 | `report_logs` | 报告生成、审核、发布日志 |
| 知识库 | `knowledge_items` | SOP、FAQ、故障处理和报告沉淀 |

## 3. 表结构

### 3.1 `users` 用户表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | 主键 |
| `openid` | VARCHAR(64) | 微信小程序 openid |
| `unionid` | VARCHAR(64) | 微信 unionid，可空 |
| `name` | VARCHAR(64) | 姓名 |
| `mobile` | VARCHAR(32) | 手机号 |
| `avatar_url` | VARCHAR(512) | 头像地址 |
| `role_code` | VARCHAR(32) | `admin` / `regional_manager` / `resident_manager` / `school_admin` / `teacher` |
| `org_name` | VARCHAR(128) | 所属组织或区域 |
| `status` | VARCHAR(20) | `pending` / `active` / `disabled` |
| `last_login_at` | DATETIME | 最近登录时间 |
| `created_at` | DATETIME | 创建时间 |
| `updated_at` | DATETIME | 更新时间 |

### 3.2 `schools` 学校表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | 主键 |
| `name` | VARCHAR(128) | 学校名称 |
| `province` / `city` / `district` | VARCHAR | 省市区 |
| `school_stage` | VARCHAR(32) | `junior` / `senior` / `complete` |
| `student_count` | INT UNSIGNED | 学生数 |
| `teacher_count` | INT UNSIGNED | 教师数 |
| `class_count` | INT UNSIGNED | 班级数 |
| `project_stage` | VARCHAR(32) | `delivery` / `growth` / `mature` |
| `health_level` | VARCHAR(20) | `green` / `yellow` / `red` |
| `service_start_date` | DATE | 服务开始日期 |
| `resident_manager_id` | BIGINT UNSIGNED | 驻校服务人员 |
| `regional_manager_id` | BIGINT UNSIGNED | 区域经理 |
| `primary_contact_name` | VARCHAR(64) | 校方主联系人 |
| `primary_contact_mobile` | VARCHAR(32) | 校方联系人手机号 |
| `status` | VARCHAR(20) | `active` / `inactive` |
| `created_at` / `updated_at` | DATETIME | 创建和更新时间 |

### 3.3 `user_school_relations` 用户学校关系表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | 主键 |
| `user_id` | BIGINT UNSIGNED | 用户 ID |
| `school_id` | BIGINT UNSIGNED | 学校 ID |
| `relation_type` | VARCHAR(32) | `resident` / `regional` / `school_admin` / `teacher` / `viewer` |
| `status` | VARCHAR(20) | `active` / `inactive` |
| `created_at` / `updated_at` | DATETIME | 创建和更新时间 |

唯一约束：`user_id + school_id + relation_type`。

### 3.4 `daily_service_records` 每日标准化服务记录表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | 主键 |
| `school_id` | BIGINT UNSIGNED | 学校 ID |
| `service_date` | DATE | 服务日期 |
| `arrival_time` | TIME | 到校时间 |
| `departure_time` | TIME | 离校时间 |
| `checkin_latitude` | DECIMAL(10,7) | 打卡纬度 |
| `checkin_longitude` | DECIMAL(10,7) | 打卡经度 |
| `checkin_accuracy` | DECIMAL(8,2) | 定位精度，单位米 |
| `checkin_provider` | VARCHAR(32) | 地图服务商，第一版固定 `amap` |
| `checkin_address_name` | VARCHAR(128) | 高德逆解析推荐位置名称 |
| `checkin_formatted_address` | VARCHAR(255) | 高德逆解析完整地址 |
| `checkin_regeo_status` | VARCHAR(20) | `success` / `failed` |
| `checkin_read_at` | DATETIME | 定位读取并完成逆解析时间 |
| `standard_items_json` | JSON | 标准服务项勾选结果 |
| `teacher_support_count` | INT UNSIGNED | 教师支持次数 |
| `ticket_follow_count` | INT UNSIGNED | 工单跟进数 |
| `summary` | TEXT | 今日服务总结 |
| `issues` | TEXT | 异常问题 |
| `creator_id` | BIGINT UNSIGNED | 创建人 |
| `status` | VARCHAR(20) | `submitted` / `voided` |
| `created_at` / `updated_at` | DATETIME | 创建和更新时间 |

关键规则：

- 未读取实时地点不得提交。
- 高德逆解析失败不得提交。
- `standard_items_json` 第一版包含：设备巡检、教师答疑、数据查看、工单跟进、管理沟通、教研支持。

### 3.5 `service_record_photos` 服务记录照片表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | 主键 |
| `daily_service_record_id` | BIGINT UNSIGNED | 每日服务记录 ID |
| `photo_type` | VARCHAR(32) | 第一版主要为 `equipment_inspection` |
| `file_url` | VARCHAR(512) | 图片地址 |
| `file_name` | VARCHAR(128) | 原始文件名 |
| `uploader_id` | BIGINT UNSIGNED | 上传人 |
| `created_at` | DATETIME | 上传时间 |

关键规则：选择“设备巡检”时至少上传 1 张照片。

### 3.6 `delivery_records` 资料配送表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | 主键 |
| `school_id` | BIGINT UNSIGNED | 学校 ID |
| `delivery_date` | DATE | 配送日期 |
| `grade` | VARCHAR(32) | 年级 |
| `subject` | VARCHAR(32) | 学科 |
| `material_type` | VARCHAR(32) | `学案` / `作业` / `试卷` / `其他` |
| `paper_type` | VARCHAR(16) | `16K` / `8K` |
| `content` | VARCHAR(255) | 配送内容 |
| `pages_per_set` | INT UNSIGNED | 每套页数 |
| `student_count` | INT UNSIGNED | 学生人数 |
| `total_pages` | INT UNSIGNED | 总页数，按 `pages_per_set * student_count` 生成 |
| `creator_id` | BIGINT UNSIGNED | 填写人 |
| `status` | VARCHAR(20) | `submitted` / `voided` |
| `created_at` / `updated_at` | DATETIME | 创建和更新时间 |

### 3.7 `ticket_drafts` 消息转工单草稿表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | 主键 |
| `school_id` | BIGINT UNSIGNED | 学校 ID，可空 |
| `source_type` | VARCHAR(32) | `copy_text` / `screenshot` / `api` |
| `raw_message` | TEXT | 原始消息 |
| `sender_name` | VARCHAR(64) | 发送人姓名 |
| `sender_role` | VARCHAR(64) | 发送人身份 |
| `message_time` | DATETIME | 原消息时间 |
| `parsed_title` | VARCHAR(128) | 识别标题 |
| `parsed_ticket_type` | VARCHAR(32) | 识别类型 |
| `parsed_priority` | VARCHAR(8) | 识别优先级 |
| `parsed_description` | TEXT | 识别描述 |
| `parsed_impact_scope` | VARCHAR(64) | 影响范围 |
| `confidence` | DECIMAL(5,2) | 置信度 |
| `status` | VARCHAR(32) | `pending_confirm` / `confirmed` / `ignored` / `merged` |
| `confirmed_ticket_id` | BIGINT UNSIGNED | 确认后生成的工单 |
| `creator_id` | BIGINT UNSIGNED | 创建人 |
| `confirmed_by` | BIGINT UNSIGNED | 确认人 |
| `confirmed_at` | DATETIME | 确认时间 |
| `created_at` / `updated_at` | DATETIME | 创建和更新时间 |

### 3.8 `tickets` 工单表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | 主键 |
| `ticket_no` | VARCHAR(32) | 工单编号 |
| `school_id` | BIGINT UNSIGNED | 学校 ID |
| `title` | VARCHAR(128) | 工单标题 |
| `ticket_type` | VARCHAR(32) | `hardware` / `software` / `platform` / `data` / `resource` / `complaint` / `other` |
| `source_type` | VARCHAR(32) | `manual` / `copy_text` / `draft` / `api` |
| `source_ref` | VARCHAR(255) | 来源引用，如草稿 ID、外部消息 ID |
| `priority` | VARCHAR(8) | `P1` / `P2` / `P3` / `P4` |
| `status` | VARCHAR(32) | `pending` / `processing` / `verifying` / `resolved` / `closed` / `escalated` |
| `description` | TEXT | 问题描述 |
| `impact_scope` | VARCHAR(64) | 影响范围 |
| `submitter_id` | BIGINT UNSIGNED | 提交人 |
| `submitter_name` | VARCHAR(64) | 提交人姓名快照 |
| `assignee_id` | BIGINT UNSIGNED | 负责人 |
| `response_due_at` / `resolve_due_at` | DATETIME | SLA 截止时间 |
| `responded_at` / `resolved_at` / `closed_at` | DATETIME | 实际处理时间 |
| `sla_status` | VARCHAR(20) | `normal` / `warning` / `overdue` |
| `created_at` / `updated_at` | DATETIME | 创建和更新时间 |

### 3.9 `ticket_logs` 工单日志表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | 主键 |
| `ticket_id` | BIGINT UNSIGNED | 工单 ID |
| `operator_id` | BIGINT UNSIGNED | 操作人 |
| `operator_name` | VARCHAR(64) | 操作人姓名快照 |
| `action` | VARCHAR(32) | `create` / `accept` / `update` / `resolve` / `close` / `escalate` |
| `from_status` / `to_status` | VARCHAR(32) | 状态变化 |
| `content` | TEXT | 处理内容 |
| `created_at` | DATETIME | 创建时间 |

### 3.10 `health_assessments` 健康度评估表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | 主键 |
| `school_id` | BIGINT UNSIGNED | 学校 ID |
| `assessment_month` | VARCHAR(7) | `YYYY-MM` |
| `depth_score` / `breadth_score` / `effect_score` / `satisfaction_score` | DECIMAL(5,2) | 分项得分 |
| `total_score` | DECIMAL(5,2) | 总分 |
| `health_level` | VARCHAR(20) | `green` / `yellow` / `red` |
| `warning_reason` | TEXT | 预警原因 |
| `improvement_plan` | TEXT | 改进建议 |
| `summary` | TEXT | 评估说明 |
| `assessor_id` | BIGINT UNSIGNED | 评估人 |
| `created_at` / `updated_at` | DATETIME | 创建和更新时间 |

唯一约束：`school_id + assessment_month`。

### 3.11 `reports` 每周服务报告表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | 主键 |
| `school_id` | BIGINT UNSIGNED | 学校 ID |
| `report_type` | VARCHAR(32) | 第一版固定 `weekly` |
| `period_label` | VARCHAR(32) | 例如 `2026年第30周` |
| `period_start` / `period_end` | DATE | 报告周期 |
| `title` | VARCHAR(128) | 报告标题 |
| `content_json` | JSON | 报告结构化内容 |
| `source_json` | JSON | 引用数据，如日报、配送、工单 ID |
| `summary` | TEXT | 报告摘要 |
| `status` | VARCHAR(32) | `draft` / `pending_review` / `rejected` / `published` / `archived` |
| `creator_id` | BIGINT UNSIGNED | 创建人 |
| `reviewer_id` | BIGINT UNSIGNED | 审核人 |
| `review_comment` | TEXT | 审核意见 |
| `reviewed_at` | DATETIME | 审核时间 |
| `published_at` | DATETIME | 发布时间 |
| `created_at` / `updated_at` | DATETIME | 创建和更新时间 |

### 3.12 `report_logs` 报告日志表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | 主键 |
| `report_id` | BIGINT UNSIGNED | 报告 ID |
| `operator_id` | BIGINT UNSIGNED | 操作人 |
| `action` | VARCHAR(32) | `create` / `submit_review` / `reject` / `publish` / `archive` |
| `content` | TEXT | 操作说明 |
| `created_at` | DATETIME | 创建时间 |

### 3.13 `knowledge_items` 知识库表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | BIGINT UNSIGNED | 主键 |
| `category` | VARCHAR(64) | `设备巡检` / `工单处理` / `教师支持` / `报告沉淀` 等 |
| `title` | VARCHAR(128) | 标题 |
| `summary` | VARCHAR(255) | 摘要 |
| `content` | MEDIUMTEXT | 正文 |
| `tags_json` | JSON | 标签 |
| `source_type` | VARCHAR(32) | `manual` / `ticket` / `service_record` / `report` |
| `source_id` | BIGINT UNSIGNED | 来源数据 ID |
| `status` | VARCHAR(32) | `draft` / `pending_review` / `published` / `offline` |
| `version_no` | INT UNSIGNED | 版本号 |
| `view_count` | INT UNSIGNED | 查看次数 |
| `creator_id` | BIGINT UNSIGNED | 创建人 |
| `reviewer_id` | BIGINT UNSIGNED | 审核人 |
| `published_at` | DATETIME | 发布时间 |
| `created_at` / `updated_at` | DATETIME | 创建和更新时间 |

## 4. 主要关系

```text
users
  ├─ schools.resident_manager_id / regional_manager_id
  ├─ user_school_relations.user_id
  ├─ daily_service_records.creator_id
  ├─ delivery_records.creator_id
  ├─ tickets.submitter_id / assignee_id
  ├─ reports.creator_id / reviewer_id
  └─ knowledge_items.creator_id / reviewer_id

schools
  ├─ daily_service_records
  ├─ delivery_records
  ├─ ticket_drafts
  ├─ tickets
  ├─ health_assessments
  └─ reports

daily_service_records
  └─ service_record_photos

tickets
  └─ ticket_logs

reports
  └─ report_logs
```

## 5. 索引建议

| 表 | 索引 |
| --- | --- |
| `users` | `role_code + status`、`mobile`、`openid` |
| `schools` | `resident_manager_id`、`regional_manager_id`、`health_level` |
| `user_school_relations` | `user_id + status`、`school_id + relation_type` |
| `daily_service_records` | `school_id + service_date`、`creator_id + service_date` |
| `service_record_photos` | `daily_service_record_id + photo_type` |
| `delivery_records` | `school_id + delivery_date`、`creator_id + delivery_date` |
| `ticket_drafts` | `school_id + status`、`creator_id + status` |
| `tickets` | `school_id + status`、`assignee_id + status`、`sla_status + response_due_at + resolve_due_at` |
| `ticket_logs` | `ticket_id + created_at` |
| `health_assessments` | `school_id + assessment_month` |
| `reports` | `school_id + report_type + period_start + period_end`、`status` |
| `report_logs` | `report_id + created_at` |
| `knowledge_items` | `category + status`、`creator_id + status` |

## 6. 暂不进入第一版的表

以下模块先不建独立表，等业务跑起来后再扩展：

| 模块 | 后续表 |
| --- | --- |
| 资产台账 | `assets` |
| 独立巡检任务 | `inspections` |
| 应用数据运营 | `usage_metrics` |
| 预警干预 | `warnings`、`interventions` |
| 培训会议 | `training_meetings` |
| 满意度问卷 | `feedbacks`、`questionnaires` |
| 通用附件 | `attachments` |
| 审计日志 | `audit_logs` |
