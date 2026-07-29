# 豫慧学智慧校本运营小程序

这是基于《豫慧学驻校服务运营体系框架 V2.1》和 PRD 初稿搭建的原生微信小程序 MVP 骨架。当前版本用于验证驻校服务、学校管理、工单处理、群消息转工单、纸质资料配送统计等核心流程。

## 当前内容

- PRD：[docs/PRD.md](/Users/apple/Desktop/智慧校本运营小程序/docs/PRD.md)
- 页面原型拆解：[docs/PAGE_PROTOTYPES.md](/Users/apple/Desktop/智慧校本运营小程序/docs/PAGE_PROTOTYPES.md)
- 数据库结构说明：[docs/DATABASE_SCHEMA.md](/Users/apple/Desktop/智慧校本运营小程序/docs/DATABASE_SCHEMA.md)
- MySQL 建表草案：[database/schema.sql](/Users/apple/Desktop/智慧校本运营小程序/database/schema.sql)
- MVP 数据库建表脚本：[database/mvp_schema.sql](/Users/apple/Desktop/智慧校本运营小程序/database/mvp_schema.sql)
- 后端 MVP 工程：[backend/README.md](/Users/apple/Desktop/智慧校本运营小程序/backend/README.md)
- 角色命名说明：[docs/ROLE_DEFINITION.md](/Users/apple/Desktop/智慧校本运营小程序/docs/ROLE_DEFINITION.md)
- MVP 接口、页面、数据库映射：[docs/MVP_API_PAGE_DB_MAP.md](/Users/apple/Desktop/智慧校本运营小程序/docs/MVP_API_PAGE_DB_MAP.md)
- 原生微信小程序工程：
  - 工作台
  - 学校列表/详情
  - 工单列表/详情
  - 群消息转工单草稿
  - 服务记录表单
  - 资料配送统计
  - 健康度评估
  - 报告列表
  - 知识库
  - 我的

## 如何打开

1. 打开微信开发者工具。
2. 选择“导入项目”。
3. 项目目录选择：`/Users/apple/Desktop/智慧校本运营小程序`
4. AppID 可先使用测试号或自己的小程序 AppID。当前 `project.config.json` 仍为 `touristappid`。
5. 编译后默认进入“运营工作台”。

## 当前 MVP 流程

首页已确定采用“今日优先”逻辑：

```text
已超时工单
→ SLA 即将超时工单
→ 今日必须完成的配送/服务
→ 普通待办
```

```text
驻校服务人员登录
→ 看到自己负责的学校
→ 进入学校详情
→ 新建服务记录
→ 填写纸质资料配送统计
→ 从群消息生成工单草稿
→ 处理工单
→ 区域经理查看学校服务情况
```

其中“驻校服务人员”指豫慧学内部派驻人员，不是学校教师。学校教师对应 `teacher` 角色。

第一版不要求学校教师登录；教师反馈先由驻校服务人员通过服务群消息复制粘贴生成工单草稿。资料配送记录由驻校服务人员提交后直接生效，不设置审核流程。

## 工程结构

```text
.
├── app.js
├── app.json
├── app.wxss
├── database/
│   ├── schema.sql
│   └── mvp_schema.sql
├── backend/
│   ├── package.json
│   └── src/
├── docs/
│   ├── DATABASE_SCHEMA.md
│   ├── MVP_API_PAGE_DB_MAP.md
│   ├── MVP_DATABASE_START.md
│   ├── PAGE_PROTOTYPES.md
│   ├── PRD.md
│   └── ROLE_DEFINITION.md
├── pages/
│   ├── dashboard/
│   ├── schools/
│   ├── school-detail/
│   ├── tickets/
│   ├── ticket-detail/
│   ├── ticket-draft/
│   ├── service-form/
│   ├── delivery-form/
│   ├── health/
│   ├── reports/
│   ├── knowledge/
│   └── profile/
└── utils/
    └── mock.js
```

## 下一步建议

1. 用微信开发者工具过一遍页面交互，确认业务流和字段。
2. 根据 `database/mvp_schema.sql` 搭建 MVP 数据库。
3. 先实现 P0 接口：登录、我的学校、学校详情、服务记录、资料配送、工单、群消息转工单草稿。
4. 将 `utils/mock.js` 替换为真实 API 请求。
5. 接入真实小程序 AppID，上传体验版。
6. 再补资产巡检、作业运营、培训会议、满意度和知识库审核流。
