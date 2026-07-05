# 豫慧学智慧校本运营小程序

这是基于《豫慧学驻校服务运营体系框架 V2.1》和 PRD 初稿搭建的原生微信小程序 MVP 骨架。

## 当前内容

- PRD：[docs/PRD.md](/Users/apple/Desktop/智慧校本运营小程序/docs/PRD.md)
- 页面原型拆解：[docs/PAGE_PROTOTYPES.md](/Users/apple/Desktop/智慧校本运营小程序/docs/PAGE_PROTOTYPES.md)
- 数据库结构说明：[docs/DATABASE_SCHEMA.md](/Users/apple/Desktop/智慧校本运营小程序/docs/DATABASE_SCHEMA.md)
- MySQL 建表草案：[database/schema.sql](/Users/apple/Desktop/智慧校本运营小程序/database/schema.sql)
- 原生微信小程序工程：
  - 工作台
  - 学校列表/详情
  - 工单列表/详情
  - 服务记录表单
  - 健康度评估
  - 报告列表
  - 知识库
  - 我的

## 如何打开

1. 打开微信开发者工具。
2. 选择“导入项目”。
3. 项目目录选择：`/Users/apple/Desktop/智慧校本运营小程序`
4. AppID 可先使用测试号或自己的小程序 AppID。
5. 编译后默认进入“运营工作台”。

## 工程结构

```text
.
├── app.js
├── app.json
├── app.wxss
├── database/
│   └── schema.sql
├── docs/
│   ├── DATABASE_SCHEMA.md
│   ├── PAGE_PROTOTYPES.md
│   └── PRD.md
├── pages/
│   ├── dashboard/
│   ├── schools/
│   ├── school-detail/
│   ├── tickets/
│   ├── ticket-detail/
│   ├── service-form/
│   ├── health/
│   ├── reports/
│   ├── knowledge/
│   └── profile/
└── utils/
    └── mock.js
```

## 下一步建议

1. 用微信开发者工具过一遍页面交互，确认业务流和字段。
2. 根据 `database/schema.sql` 搭后端数据库。
3. 将 `utils/mock.js` 替换为真实 API 请求。
4. 优先实现 P0 接口：学校、服务记录、工单、健康度、报告。
5. 再补资产巡检、作业运营、培训会议、满意度和知识库审核流。

