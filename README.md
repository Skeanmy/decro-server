# 装修宝小程序后端

技术栈：NestJS + Prisma + TypeScript + PostgreSQL

## 环境

- Node.js 18+
- PostgreSQL
- 微信小程序 AppID / AppSecret（用于 code2session）

## 安装与运行

```bash
cd server
pnpm install
cp .env.example .env
# 编辑 .env：DATABASE_URL、JWT_SECRET、WECHAT_APP_ID、WECHAT_APP_SECRET
pnpm prisma:generate
pnpm prisma:migrate   # 首次创建表
pnpm start:dev        # 开发
```

## 接口一览

- **POST /auth/wx-login** — 微信 code 登录，Body: `{ code, nickname?, avatar? }`
- **PUT /auth/profile** — 更新昵称/头像（需 Authorization: Bearer &lt;token&gt;）
- **GET /users/me** — 当前用户信息（需登录）
- **POST /families** — 创建家庭
- **GET /families** — 我所在的家庭列表
- **GET /families/:id** — 家庭详情
- **PUT /families/:id** — 更新家庭
- **POST /families/:id/join** — 加入家庭
- **POST /families/:id/leave** — 退出家庭
- **DELETE /families/:id/members/:userId** — 移除成员（管理员）
- **GET /families/:id/progress** — 家庭关卡进度
- **PUT /families/:id/progress/:taskId** — 更新进度 Body: `{ completed, taskOutput? }`
- **GET /families/:id/trophies** — 家庭战利品列表
- **POST /families/:id/trophies/:trophyId/unlock** — 解锁战利品 Body: `{ unlockType: "AD"|"PAY" }`
- **GET /stages** — 大关卡列表（可选 query: familyId）
- **GET /tasks/:taskId** — 小关卡详情
- **GET /trophies/:id/download** — 战利品下载 URL（需登录且已解锁）

## 数据库

- 首次：`pnpm prisma:migrate` 创建表
- 可选：在 `prisma/seed.ts` 中写入初始 Stage/Task 数据后执行 `npx prisma db seed`
