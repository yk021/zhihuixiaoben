# 豫慧学智慧校本运营后端 MVP

这是小程序第一阶段的 Node.js + TypeScript + MySQL 后端骨架。

## 当前包含

- 微信登录占位接口
- 当前用户与权限
- 我的学校
- 学校详情
- 服务记录
- 资料配送统计
- 工单列表/详情/状态流转
- 群消息转工单草稿
- 区域看板

## 本地启动

1. 准备 MySQL，并导入：

```bash
mysql -u root -p < ../database/mvp_schema.sql
```

2. 安装依赖：

```bash
npm install
```

3. 配置环境变量：

```bash
cp .env.example .env
```

4. 启动：

```bash
npm run dev
```

默认地址：

```text
http://localhost:3000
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

## 说明

当前登录接口是 MVP 占位实现：先用手机号匹配数据库预置用户。正式接入微信时，再把 `wx.login` 的 `code` 换取 `openid`，并绑定到 `users.openid`。
