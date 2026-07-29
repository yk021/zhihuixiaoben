# MVP 接口、页面、数据库映射

版本：V0.1  
日期：2026-07-28

## 1. 第一阶段目标

第一阶段首页采用“今日优先”逻辑：驻校服务人员打开小程序后，优先看到当前必须处理的事项，而不是先进入学校列表或运营看板。

今日优先事项排序：

```text
已超时工单
→ SLA 即将超时工单
→ 今日必须完成的配送/服务
→ 普通待办
```

第一阶段只做一条最小闭环：

```text
登录
→ 学校权限
→ 学校详情
→ 服务记录
→ 资料配送统计
→ 群消息转工单草稿
→ 工单
→ 区域看板
```

对应主流程：

```text
驻校服务人员登录
→ 看到自己负责的学校
→ 点击学校
→ 新建服务记录
→ 填写纸质资料配送统计
→ 复制服务群教师反馈并识别工单草稿
→ 新建/处理工单
→ 区域经理查看学校服务情况
```

产品决策：

- 首页确定使用“今日优先”。
- 资料配送记录由驻校服务人员提交后直接生效，不需要审核。
- 第一版不要求学校教师登录；教师反馈先由驻校服务人员通过服务群消息复制粘贴生成工单草稿。

## 2. Annotation 1：接口清单

第一阶段接口如下：

```text
POST /api/auth/wechat-login
GET  /api/me
GET  /api/my-schools
GET  /api/schools/:id
GET  /api/schools/:id/service-records
POST /api/service-records
GET  /api/schools/:id/delivery-records
POST /api/delivery-records
GET  /api/schools/:id/tickets
POST /api/tickets
POST /api/ticket-drafts/from-message
POST /api/ticket-drafts/:id/confirm
GET  /api/tickets/:id
POST /api/tickets/:id/logs
PATCH /api/tickets/:id/status
GET  /api/regional/overview
```

### 2.1 认证与当前用户

#### POST /api/auth/wechat-login

用途：微信登录，用 `wx.login` 拿到的 `code` 换取当前系统用户。

请求：

```json
{
  "code": "wx_login_code",
  "mobile": "18800000002"
}
```

返回：

```json
{
  "token": "jwt_token",
  "user": {
    "id": 2,
    "name": "张明",
    "role_code": "resident_manager",
    "role_name": "驻校服务人员"
  }
}
```

涉及表：

- `users`

规则：

- 优先通过 `openid` 匹配用户。
- 如果没有 `openid`，用手机号匹配预置用户并绑定 `openid`。
- 未匹配到用户时返回待审核状态，不直接创建正式账号。

#### GET /api/me

用途：获取当前登录用户、角色和基础权限。

返回：

```json
{
  "id": 2,
  "name": "张明",
  "role_code": "resident_manager",
  "role_name": "驻校服务人员",
  "org_name": "郑州驻校组",
  "permissions": [
    "school:view",
    "service_record:create",
    "ticket:create",
    "ticket:process"
  ]
}
```

涉及表：

- `users`

### 2.2 学校权限与学校详情

#### GET /api/my-schools

用途：根据当前用户返回可访问学校。

返回：

```json
{
  "items": [
    {
      "id": 1,
      "name": "郑州市第十八中学",
      "project_stage": "growth",
      "project_stage_name": "成长期",
      "health_level": "yellow",
      "resident_manager_name": "张明",
      "service_count_this_month": 24,
      "open_ticket_count": 2
    }
  ]
}
```

涉及表：

- `schools`
- `user_school_relations`
- `service_records`
- `tickets`

权限规则：

- `resident_manager`：只返回自己负责的学校。
- `regional_manager`：返回所辖学校。
- `school_admin`：只返回本校。
- `teacher`：只返回本人所在学校的有限信息。
- `admin`：可返回全部学校。

#### GET /api/schools/:id

用途：查看单校运营详情。

返回：

```json
{
  "id": 1,
  "name": "郑州市第十八中学",
  "city": "郑州市",
  "district": "中原区",
  "project_stage": "growth",
  "health_level": "yellow",
  "student_count": 1820,
  "teacher_count": 96,
  "class_count": 36,
  "resident_manager": {
    "id": 2,
    "name": "张明"
  },
  "regional_manager": {
    "id": 1,
    "name": "王强"
  },
  "stats": {
    "service_count_this_month": 24,
    "open_ticket_count": 2,
    "overdue_ticket_count": 1
  }
}
```

涉及表：

- `schools`
- `users`
- `service_records`
- `tickets`

### 2.3 服务记录

#### GET /api/schools/:id/service-records

用途：获取学校服务时间线。

查询参数：

```text
page=1
page_size=20
record_type=data_analysis
start_date=2026-07-01
end_date=2026-07-31
```

返回：

```json
{
  "items": [
    {
      "id": 1001,
      "record_type": "data_analysis",
      "record_type_name": "数据分析",
      "service_target": "teacher",
      "title": "九年级数学数据分析",
      "content": "协助数学组分析作业扫描数据",
      "result": "定位错题重练率偏低问题",
      "service_date": "2026-07-28",
      "creator": {
        "id": 2,
        "name": "张明"
      }
    }
  ],
  "pagination": {
    "page": 1,
    "page_size": 20,
    "total": 1
  }
}
```

涉及表：

- `service_records`
- `users`

#### POST /api/service-records

用途：驻校服务人员创建服务记录。

请求：

```json
{
  "school_id": 1,
  "record_type": "data_analysis",
  "service_target": "teacher",
  "title": "九年级数学数据分析",
  "content": "协助数学组分析作业扫描数据",
  "result": "定位错题重练率偏低问题",
  "next_action": "安排一次错题重练专项培训",
  "service_date": "2026-07-28"
}
```

返回：

```json
{
  "id": 1001,
  "status": "submitted"
}
```

涉及表：

- `service_records`
- `user_school_relations`

校验规则：

- 当前用户必须有该学校的访问关系。
- `resident_manager`、`regional_manager`、`admin` 可创建。
- `teacher` 不允许创建驻校服务记录。

### 2.4 资料配送统计

#### GET /api/schools/:id/delivery-records

用途：获取某学校的纸质资料配送记录，可用于按月、年级、学科统计配送量。

查询参数：

```text
start_date=2026-07-01
end_date=2026-07-31
grade=高一
subject=数学
material_type=学案
paper_type=16K
page=1
page_size=20
```

返回：

```json
{
  "items": [
    {
      "id": 401,
      "school_id": 1,
      "school_name": "郑州市第十八中学",
      "delivery_date": "2026-07-28",
      "grade": "高一",
      "subject": "数学",
      "material_type": "学案",
      "paper_type": "16K",
      "content": "暑期衔接练习讲义",
      "pages_per_set": 12,
      "student_count": 420,
      "total_pages": 5040,
      "creator": {
        "id": 2,
        "name": "张明"
      }
    }
  ],
  "summary": {
    "record_count": 1,
    "total_sets": 420,
    "total_pages": 5040
  }
}
```

涉及表：

- `delivery_records`
- `schools`
- `users`

#### POST /api/delivery-records

用途：驻校服务人员填写在学校配送的纸质资料统计。

请求：

```json
{
  "school_id": 1,
  "delivery_date": "2026-07-28",
  "grade": "高一",
  "subject": "数学",
  "material_type": "学案",
  "paper_type": "16K",
  "content": "暑期衔接练习讲义",
  "pages_per_set": 12,
  "student_count": 420,
  "remark": "按学生人数一人一套配送"
}
```

返回：

```json
{
  "id": 401,
  "status": "submitted",
  "total_pages": 5040
}
```

涉及表：

- `delivery_records`
- `user_school_relations`

校验规则：

- 当前用户必须有该学校的访问关系。
- `resident_manager`、`regional_manager`、`admin` 可创建。
- `material_type` 可选：`学案`、`作业`、`试卷`、`其他`。
- `paper_type` 可选：`16K`、`8K`。
- `pages_per_set`、`student_count` 必须大于 0。
- `total_pages` 由系统按“每套页数 × 学生人数”计算，不由前端直接提交。
- 提交后状态为 `submitted`，第一版不进入审核流。

### 2.5 工单

#### GET /api/schools/:id/tickets

用途：获取学校工单列表。

查询参数：

```text
status=pending
priority=P2
page=1
page_size=20
```

返回：

```json
{
  "items": [
    {
      "id": 2001,
      "ticket_no": "TK202607280001",
      "title": "扫描仪识别异常",
      "ticket_type": "hardware",
      "priority": "P2",
      "status": "processing",
      "sla_status": "warning",
      "submitter_name": "九年级数学组",
      "assignee_name": "张明",
      "created_at": "2026-07-28 09:18:00"
    }
  ]
}
```

涉及表：

- `tickets`
- `users`

#### POST /api/tickets

用途：创建工单。

请求：

```json
{
  "school_id": 1,
  "title": "扫描仪识别异常",
  "ticket_type": "hardware",
  "source_type": "manual",
  "priority": "P2",
  "description": "九年级数学作业扫描后部分答题卡识别失败",
  "impact_scope": "class",
  "submitter_name": "九年级数学组",
  "assignee_id": 2
}
```

返回：

```json
{
  "id": 2001,
  "ticket_no": "TK202607280001",
  "status": "pending",
  "response_due_at": "2026-07-28 09:48:00",
  "resolve_due_at": "2026-07-28 13:18:00"
}
```

涉及表：

- `tickets`
- `ticket_logs`

创建规则：

- 创建 `tickets` 后，同时写一条 `ticket_logs`，`action=create`。
- 根据 `priority` 自动计算 SLA：
  - `P1`：15 分钟响应，2 小时解决
  - `P2`：30 分钟响应，4 小时解决
  - `P3`：1 小时响应，8 小时解决
  - `P4`：4 小时响应，24 小时解决

#### GET /api/tickets/:id

用途：查看工单详情和处理过程。

返回：

```json
{
  "id": 2001,
  "ticket_no": "TK202607280001",
  "school_id": 1,
  "school_name": "郑州市第十八中学",
  "title": "扫描仪识别异常",
  "ticket_type": "hardware",
  "priority": "P2",
  "status": "processing",
  "description": "九年级数学作业扫描后部分答题卡识别失败",
  "assignee": {
    "id": 2,
    "name": "张明"
  },
  "logs": [
    {
      "id": 3001,
      "action": "accept",
      "operator_name": "张明",
      "content": "已受理并开始排查",
      "created_at": "2026-07-28 09:20:00"
    }
  ]
}
```

涉及表：

- `tickets`
- `ticket_logs`
- `schools`
- `users`

### 2.4.1 群消息生成工单草稿

#### POST /api/ticket-drafts/from-message

用途：把从微信群/服务群复制出来的教师发言，识别成工单草稿。

第一版定位：

```text
复制群消息
→ 粘贴到小程序
→ 系统识别工单字段
→ 生成工单草稿
→ 驻校服务人员确认
→ 正式创建工单
```

注意：普通微信群不做后台直接抓取。  
这个接口只处理用户主动复制/粘贴的消息文本。后续如果迁移到企业微信服务群，可以把 `source_type` 扩展为 `wecom_group`。

请求：

```json
{
  "school_id": 1,
  "source_type": "copy_text",
  "raw_message": "九年级数学组：今天作业扫描后很多答题卡识别失败，上午讲评用不了，麻烦尽快看一下。",
  "sender_name": "九年级数学组",
  "sender_role": "学校教师",
  "message_time": "2026-07-28 09:18:00"
}
```

返回：

```json
{
  "id": 5001,
  "status": "pending_confirm",
  "parsed": {
    "school_id": 1,
    "title": "作业扫描答题卡识别失败",
    "ticket_type": "hardware",
    "priority": "P2",
    "description": "九年级数学组反馈作业扫描后很多答题卡识别失败，影响上午讲评。",
    "impact_scope": "class",
    "confidence": 86.5
  }
}
```

涉及表：

- `ticket_drafts`
- `schools`
- `user_school_relations`

识别规则建议：

| 消息关键词 | 建议优先级 | 说明 |
| --- | --- | --- |
| 全校、全部打不开、系统崩了、无法登录 | `P1` | 影响全校教学 |
| 某年级、某班、扫描失败、讲评用不了 | `P2` | 影响部分教学流程 |
| 加载慢、偶发异常、部分功能异常 | `P3` | 影响体验但不完全阻断 |
| 建议、优化、账号调整、资料补充 | `P4` | 非紧急 |

#### POST /api/ticket-drafts/:id/confirm

用途：驻校服务人员确认工单草稿，生成正式工单。

请求：

```json
{
  "school_id": 1,
  "title": "作业扫描答题卡识别失败",
  "ticket_type": "hardware",
  "priority": "P2",
  "description": "九年级数学组反馈作业扫描后很多答题卡识别失败，影响上午讲评。",
  "impact_scope": "class",
  "assignee_id": 2
}
```

返回：

```json
{
  "draft_id": 5001,
  "ticket_id": 2001,
  "ticket_no": "TK202607280001",
  "status": "pending"
}
```

涉及表：

- `ticket_drafts`
- `tickets`
- `ticket_logs`

确认规则：

- 草稿状态从 `pending_confirm` 改为 `confirmed`。
- 创建正式 `tickets`。
- 同时写入一条 `ticket_logs`，`action=create`。
- `tickets.source_type` 建议继承草稿来源，例如 `copy_text`。
- `tickets.source_ref` 可记录 `ticket_drafts.id`。

#### POST /api/tickets/:id/logs

用途：新增工单处理记录。

请求：

```json
{
  "action": "update",
  "content": "已重新校准扫描仪，等待教师验证"
}
```

返回：

```json
{
  "id": 3002
}
```

涉及表：

- `ticket_logs`

#### PATCH /api/tickets/:id/status

用途：变更工单状态。

请求：

```json
{
  "status": "resolved",
  "content": "问题已解决，扫描识别恢复正常"
}
```

返回：

```json
{
  "id": 2001,
  "status": "resolved",
  "resolved_at": "2026-07-28 10:36:00"
}
```

涉及表：

- `tickets`
- `ticket_logs`

状态流：

```text
pending
→ processing
→ verifying
→ resolved
→ closed
```

特殊状态：

```text
escalated
canceled
```

### 2.6 区域看板

#### GET /api/regional/overview

用途：区域项目经理查看所辖学校概览。

返回：

```json
{
  "summary": {
    "school_count": 3,
    "yellow_school_count": 1,
    "red_school_count": 1,
    "open_ticket_count": 2,
    "overdue_ticket_count": 1
  },
  "schools": [
    {
      "id": 1,
      "name": "郑州市第十八中学",
      "health_level": "yellow",
      "project_stage": "growth",
      "resident_manager_name": "张明",
      "service_count_this_month": 24,
      "open_ticket_count": 2
    }
  ]
}
```

涉及表：

- `schools`
- `user_school_relations`
- `users`
- `service_records`
- `tickets`

权限规则：

- 仅 `regional_manager`、`admin` 可访问。

## 3. Annotation 2：页面清单

第一阶段页面：

```text
登录页
工作台
学校列表
学校详情
服务记录表单
资料配送统计
工单列表
工单详情
区域看板
```

### 3.1 页面与接口映射

| 页面 | 主要接口 | 说明 |
| --- | --- | --- |
| 登录页 | `POST /api/auth/wechat-login` | 微信登录、手机号绑定 |
| 工作台 | `GET /api/me`、`GET /api/my-schools`、`GET /api/regional/overview` | 根据角色展示不同工作台 |
| 学校列表 | `GET /api/my-schools` | 展示可访问学校 |
| 学校详情 | `GET /api/schools/:id`、`GET /api/schools/:id/service-records`、`GET /api/schools/:id/delivery-records`、`GET /api/schools/:id/tickets` | 单校运营总览 |
| 服务记录表单 | `POST /api/service-records` | 创建驻校服务记录 |
| 资料配送统计 | `GET /api/schools/:id/delivery-records`、`POST /api/delivery-records` | 填写纸质资料配送记录并统计总页数 |
| 工单列表 | `GET /api/schools/:id/tickets` | 学校维度工单列表 |
| 工单详情 | `GET /api/tickets/:id`、`POST /api/tickets/:id/logs`、`PATCH /api/tickets/:id/status` | 工单处理闭环 |
| 区域看板 | `GET /api/regional/overview` | 区域经理看风险和服务情况 |

### 3.2 页面开发顺序

建议顺序：

```text
1. 登录页
2. 工作台
3. 学校列表
4. 学校详情
5. 服务记录表单
6. 资料配送统计
7. 工单列表
8. 工单详情
9. 区域看板
```

## 4. Annotation 3：数据库表

第一阶段只依赖 7 张业务表：

```text
users
schools
user_school_relations
service_records
delivery_records
tickets
ticket_logs
```

如果要支持“复制群消息生成工单草稿”，第一阶段需要同时启用：

```text
ticket_drafts
```

### 4.1 表与模块映射

| 表 | 模块 | 说明 |
| --- | --- | --- |
| `users` | 登录、角色 | 存储用户、微信身份、角色 |
| `schools` | 学校权限、学校详情、区域看板 | 学校档案和当前状态 |
| `user_school_relations` | 学校权限 | 控制用户能看哪些学校 |
| `service_records` | 服务记录 | 记录驻校服务人员日常服务 |
| `delivery_records` | 资料配送统计 | 记录纸质资料配送日期、年级、学科、资料类型、纸张类型、内容、页数和学生人数 |
| `tickets` | 工单 | 工单主数据和 SLA 字段 |
| `ticket_drafts` | 工单草稿 | 保存从群消息识别出的待确认工单 |
| `ticket_logs` | 工单 | 工单处理过程 |

### 4.2 第二阶段再启用

以下表已经在 [mvp_schema.sql](/Users/apple/Desktop/智慧校本运营小程序/database/mvp_schema.sql) 中建好，但第一阶段可以先不接页面：

```text
health_assessments
reports
```

用途：

- `health_assessments`：第二阶段做学校月度健康度。
- `reports`：第二阶段做月报/季报自动生成。

## 5. 第一阶段验收标准

### 驻校服务人员

- 能登录并识别为 `resident_manager`。
- 只能看到自己负责的学校。
- 能进入学校详情。
- 能创建服务记录。
- 能创建工单。
- 能处理自己负责学校的工单。

### 区域项目经理

- 能登录并识别为 `regional_manager`。
- 能看到所辖学校。
- 能看到每所学校的服务记录数量和工单数量。
- 能看到黄色/红色学校和超时工单。

### 数据验证

- 创建服务记录后，`service_records` 有记录。
- 创建工单后，`tickets` 有记录，`ticket_logs` 同时生成 `create` 记录。
- 工单状态变化后，`tickets.status` 更新，`ticket_logs` 新增处理记录。
- 驻校服务人员无法访问未绑定学校的数据。
