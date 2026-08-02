# 校本运营服务后端 MVP

这是小程序第一阶段的 Node.js + TypeScript + MySQL 后端骨架。

## 当前包含

- 微信登录占位接口
- 当前用户与权限
- 我的学校
- 学校详情
- 高德地图逆解析接口
- 每日标准化服务记录
- 设备巡检照片记录
- 资料配送统计
- 消息转工单草稿
- 工单列表、详情、日志和状态流转
- 区域看板
- 每周服务报告草稿、审核状态
- 知识库查询

## 本地 MySQL

推荐用 Docker MySQL 验证：

```bash
docker run --name zhihuixiaoben-mysql \
  -e MYSQL_ROOT_PASSWORD=zhx_root_123 \
  -e MYSQL_DATABASE=zhihuixiaoben \
  -p 3307:3306 \
  -d mysql:8.4
```

导入表结构：

```bash
docker cp ../database/mvp_schema.sql zhihuixiaoben-mysql:/tmp/mvp_schema.sql
docker exec zhihuixiaoben-mysql mysql \
  -uroot \
  -pzhx_root_123 \
  --default-character-set=utf8mb4 \
  --execute="DROP DATABASE IF EXISTS zhihuixiaoben; source /tmp/mvp_schema.sql;"
```

## 本地启动

1. 安装依赖：

```bash
pnpm install
```

2. 配置环境变量：

```bash
cp .env.example .env
```

如果使用上面的 Docker MySQL，`.env` 可配置为：

```text
PORT=3010
DB_HOST=127.0.0.1
DB_PORT=3307
DB_USER=root
DB_PASSWORD=zhx_root_123
DB_NAME=zhihuixiaoben
AMAP_WEB_SERVICE_KEY=
```

`AMAP_WEB_SERVICE_KEY` 为空时，`POST /api/location/amap-regeo` 返回模拟逆解析结果；配置高德 Web 服务 Key 后会调用真实高德逆地理编码。

3. 启动：

```bash
pnpm run dev
```

默认地址：

```text
http://localhost:3010
```

## 登录测试

```http
POST /api/auth/wechat-login
Content-Type: application/json

{
  "mobile": "18800000002"
}
```

返回的 `token` 后续放到请求头：

```http
Authorization: Bearer <token>
```

## P0 接口

```text
POST /api/auth/wechat-login
GET  /api/me
GET  /api/my-schools
GET  /api/schools/:id
GET  /api/schools/:id/daily-service-records
POST /api/location/amap-regeo
POST /api/daily-service-records
POST /api/daily-service-records/:id/photos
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
GET  /api/reports
POST /api/reports
PATCH /api/reports/:id/status
GET  /api/knowledge
```

## 说明

当前登录接口是 MVP 占位实现：先用手机号匹配数据库预置用户。正式接入微信时，再用 `wx.login` 的 `code` 换取 `openid`，并绑定到 `users.openid`。
