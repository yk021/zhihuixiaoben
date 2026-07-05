# 豫慧学智慧校本运营小程序数据库表结构

版本：V0.1  
日期：2026-07-04  
适用范围：MVP 后端数据模型设计草案

## 1. 设计原则

- 以学校 `schools` 作为核心业务主线，工单、服务记录、报告、指标、健康度都挂到学校。
- 以用户 `users` 和角色 `roles` 做权限基础，MVP 可先使用简单角色字段，后续扩展 RBAC。
- 高频运营数据保留结构化字段，避免全部写在备注里。
- 指标类数据按周期沉淀，便于生成月报、季报和趋势。
- 工单、报告、预警、知识库都保留状态字段，支持审核和闭环。

## 2. 表清单

| 模块 | 表名 | 说明 |
| --- | --- | --- |
| 账号权限 | users | 用户账号 |
| 账号权限 | roles | 角色定义 |
| 账号权限 | user_school_relations | 用户负责学校关系 |
| 学校项目 | schools | 学校档案 |
| 学校项目 | school_contacts | 校方联系人 |
| 学校项目 | stage_targets | 项目阶段指标目标 |
| 服务执行 | service_records | 驻校服务记录 |
| 服务执行 | tasks | 待办任务 |
| 工单 SLA | tickets | 工单主表 |
| 工单 SLA | ticket_logs | 工单处理记录 |
| 资产巡检 | assets | 资产设备 |
| 资产巡检 | inspections | 巡检记录 |
| 应用运营 | usage_metrics | 应用过程指标 |
| 健康预警 | health_assessments | 健康度评估 |
| 健康预警 | warnings | 预警记录 |
| 健康预警 | interventions | 干预计划 |
| 培训会议 | training_meetings | 培训和会议 |
| 报告 | reports | 服务报告 |
| 知识库 | knowledge_articles | 知识库文章 |
| 反馈满意度 | feedbacks | 反馈与满意度 |
| 文件附件 | attachments | 附件 |
| 操作审计 | audit_logs | 操作日志 |

## 3. 核心字段说明

### 3.1 users 用户表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | BIGINT | 主键 |
| openid | VARCHAR(64) | 微信 openid |
| unionid | VARCHAR(64) | 微信 unionid，可空 |
| name | VARCHAR(64) | 姓名 |
| mobile | VARCHAR(32) | 手机号 |
| avatar_url | VARCHAR(255) | 头像 |
| role_code | VARCHAR(32) | 当前主角色 |
| org_name | VARCHAR(128) | 所属组织 |
| status | VARCHAR(20) | active/disabled |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

### 3.2 schools 学校表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | BIGINT | 主键 |
| name | VARCHAR(128) | 学校名称 |
| province | VARCHAR(64) | 省 |
| city | VARCHAR(64) | 市 |
| district | VARCHAR(64) | 区县 |
| school_stage | VARCHAR(32) | 学段 |
| student_count | INT | 学生数 |
| teacher_count | INT | 教师数 |
| class_count | INT | 班级数 |
| project_stage | VARCHAR(32) | delivery/growth/mature |
| health_level | VARCHAR(20) | green/yellow/red |
| service_start_date | DATE | 服务开始日期 |
| resident_manager_id | BIGINT | 驻校服务经理 |
| regional_manager_id | BIGINT | 区域项目经理 |
| status | VARCHAR(20) | active/inactive |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

### 3.3 service_records 服务记录表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | BIGINT | 主键 |
| school_id | BIGINT | 学校 |
| record_type | VARCHAR(32) | 服务类型 |
| service_target | VARCHAR(32) | 服务对象 |
| content | TEXT | 服务内容 |
| result | TEXT | 服务结果 |
| next_action | TEXT | 后续待办 |
| service_date | DATE | 服务日期 |
| creator_id | BIGINT | 创建人 |
| status | VARCHAR(20) | draft/submitted |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

### 3.4 tickets 工单表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | BIGINT | 主键 |
| ticket_no | VARCHAR(32) | 工单编号 |
| school_id | BIGINT | 学校 |
| title | VARCHAR(128) | 标题 |
| ticket_type | VARCHAR(32) | hardware/software/platform/suggestion/complaint |
| priority | VARCHAR(8) | P1/P2/P3/P4 |
| status | VARCHAR(32) | pending/processing/verifying/resolved/closed/escalated |
| description | TEXT | 问题描述 |
| impact_scope | VARCHAR(64) | 影响范围 |
| submitter_id | BIGINT | 提交人 |
| assignee_id | BIGINT | 负责人 |
| response_due_at | DATETIME | 响应截止时间 |
| resolve_due_at | DATETIME | 解决截止时间 |
| responded_at | DATETIME | 实际响应时间 |
| resolved_at | DATETIME | 实际解决时间 |
| closed_at | DATETIME | 关闭时间 |
| sla_status | VARCHAR(20) | normal/warning/overdue |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

### 3.5 usage_metrics 应用指标表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | BIGINT | 主键 |
| school_id | BIGINT | 学校 |
| metric_date | DATE | 指标日期 |
| grade_name | VARCHAR(32) | 年级，可空 |
| class_name | VARCHAR(32) | 班级，可空 |
| subject_name | VARCHAR(32) | 学科，可空 |
| active_rate | DECIMAL(5,2) | 日活跃用户占比 |
| lesson_prep_rate | DECIMAL(5,2) | 教师备课使用率 |
| scan_rate | DECIMAL(5,2) | 作业扫描率 |
| lecture_rate | DECIMAL(5,2) | 精准讲评率 |
| retry_rate | DECIMAL(5,2) | 错题重练率 |
| satisfaction_score | DECIMAL(5,2) | 满意度 |
| created_at | DATETIME | 创建时间 |

### 3.6 health_assessments 健康度评估表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | BIGINT | 主键 |
| school_id | BIGINT | 学校 |
| assessment_month | VARCHAR(7) | 月份，YYYY-MM |
| depth_score | DECIMAL(5,2) | 应用深度分 |
| breadth_score | DECIMAL(5,2) | 应用广度分 |
| effect_score | DECIMAL(5,2) | 应用效果分 |
| satisfaction_score | DECIMAL(5,2) | 满意度分 |
| total_score | DECIMAL(5,2) | 总分 |
| health_level | VARCHAR(20) | green/yellow/red |
| summary | TEXT | 评估说明 |
| assessor_id | BIGINT | 评估人 |
| created_at | DATETIME | 创建时间 |

### 3.7 reports 报告表

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| id | BIGINT | 主键 |
| school_id | BIGINT | 学校 |
| report_type | VARCHAR(32) | daily/weekly/monthly/quarterly/annual |
| period_start | DATE | 周期开始 |
| period_end | DATE | 周期结束 |
| title | VARCHAR(128) | 报告标题 |
| content_json | JSON | 报告结构化内容 |
| status | VARCHAR(32) | draft/pending_review/rejected/published/archived |
| creator_id | BIGINT | 创建人 |
| reviewer_id | BIGINT | 审核人 |
| published_at | DATETIME | 发布时间 |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

## 4. 状态枚举

### 4.1 项目阶段

| 值 | 说明 |
| --- | --- |
| delivery | 交付期 |
| growth | 成长期 |
| mature | 成熟期 |

### 4.2 健康度

| 值 | 说明 |
| --- | --- |
| green | 健康 |
| yellow | 预警 |
| red | 危险 |

### 4.3 工单优先级

| 值 | 响应时间 | 解决时间 |
| --- | --- | --- |
| P1 | 15 分钟 | 2 小时 |
| P2 | 30 分钟 | 4 小时 |
| P3 | 1 小时 | 8 小时 |
| P4 | 4 小时 | 24 小时 |

## 5. 索引建议

- `schools`: `idx_schools_region_manager`，按区域项目经理查询学校。
- `service_records`: `idx_service_records_school_date`，按学校和日期生成报告。
- `tickets`: `idx_tickets_school_status`，按学校和状态查工单。
- `tickets`: `idx_tickets_assignee_status`，按负责人查待办。
- `tickets`: `idx_tickets_sla`，按 SLA 截止时间扫描超时。
- `usage_metrics`: `idx_usage_metrics_school_date`，按学校和日期查趋势。
- `health_assessments`: `idx_health_school_month`，按学校和月份查健康度。
- `reports`: `idx_reports_school_period`，按学校和周期查报告。

## 6. 后续扩展

- 引入 `permissions` 和 `role_permissions` 实现完整 RBAC。
- 引入 `report_templates` 支持报告模板配置。
- 引入 `questionnaires`、`questionnaire_answers` 支持满意度问卷。
- 引入 `renewals` 管理续约过程。
- 引入 `cases` 管理灯塔教师和优秀案例。
- 引入 `integrations` 记录与教学平台、企业微信、CRM 的接口同步状态。

