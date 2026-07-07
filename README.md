# customer-bot — 通用客服机器人

独立 pnpm monorepo，面向多站点的通用客服机器人基础设施。  
与 `AI-Studio-Chat`、`AI-Studio` 等应用**平级部署**，不嵌入任何单一应用内。

## 项目结构

```
customer-bot/
├── packages/
│   ├── shared/          # 共享类型（SSE 事件、页面能力、Bot 类型）
│   ├── bot-service/     # NestJS AI 服务（端口 3001）
│   ├── bot-sdk/         # 嵌入各站点的 JS 包（发布为 UMD / ESM）
│   └── bot-admin/       # 管理后台（React，阶段四）
├── docs/
│   └── bot-docs/        # AI-Studio-Chat 站点的页面能力和知识库文档
├── .env.example         # 环境变量模板
└── pnpm-workspace.yaml
```

## 快速开始

### 1. 配置环境变量

```bash
cp .env.example .env
# 编辑 .env 填写：
# ALIYUN_BAILIAN_APIKEY=sk-xxxx   （或复用 CHAT_API_KEY）
# MONGO_URI=mongodb://localhost:27017/customer-bot
# REDIS_HOST=localhost
# JWT_SECRET=your-secret
```

### 2. 安装依赖

```bash
pnpm install
```

### 3. 构建 shared 包

```bash
pnpm build:shared
```

### 4. 构建 bot-sdk（生成 UMD 产物）

```bash
pnpm sdk:build
# 产物输出到 packages/bot-sdk/dist/bot-sdk.umd.js
# bot-service 启动后会自动从 http://localhost:3001/sdk/bot-sdk.umd.js 提供
```

### 5. 启动 bot-service

```bash
pnpm service:dev
# 服务运行在 http://localhost:3001
# SDK 访问地址：http://localhost:3001/sdk/bot-sdk.umd.js
```

### 6. 初始化站点（首次）

```bash
# 创建 ai-studio-chat 站点（替换 my-secret-token 为实际 token）
curl -X POST http://localhost:3001/bot/auth/site \
  -H "Content-Type: application/json" \
  -d '{"siteId":"ai-studio-chat","name":"AI Studio Chat","token":"my-secret-token","allowedOrigins":["http://localhost:8080"]}'
```

### 7. 导入页面能力数据

```bash
pnpm --filter bot-service seed:capabilities ai-studio-chat ./docs/bot-docs/page-capabilities
```

### 8. 导入知识库（向量化，需要百炼 API Key）

```bash
pnpm --filter bot-service seed:knowledge ai-studio-chat ./docs/bot-docs/knowledge-base
```

## AI-Studio-Chat 接入

已在以下文件添加接入代码：

| 文件 | 改动 |
|------|------|
| `packages/frontend/vite.config.ts` | 新增 `/bot` 代理 → `http://localhost:3001` |
| `packages/frontend/src/main.tsx` | 调用 `initBotSDK()` |
| `packages/frontend/src/plugins/bot-sdk.ts` | SDK 初始化逻辑（加载 UMD + passport 用户信息） |
| `packages/frontend/src/layouts/PrivateLayout/index.tsx` | 路由变化时调用 `BotSDK.updateContext({ pageId })` |
| `packages/frontend/.env.development` | 新增 `VITE_BOT_SITE_TOKEN` 和 `VITE_BOT_API_BASE` |

在 `AI-Studio-Chat/packages/frontend/.env.development` 中配置（已创建）：

```env
VITE_BOT_SITE_TOKEN=my-secret-token   # 与创建站点时的 token 一致
VITE_BOT_API_BASE=http://localhost:8080
```

> `VITE_BOT_API_BASE` 指向 AI-Studio-Chat 前端自身端口，通过 Vite 代理 `/bot` 转发到 `http://localhost:3001`

## API 接口

### 鉴权
- `POST /bot/auth/token` — 换发会话 JWT
- `POST /bot/auth/site` — 创建/更新站点

### 对话（SSE 链路）
- `POST /bot/chat/message` — 发送消息，返回 `{code}` 一次性凭证
- `GET /bot/chat/reply?code=xxx` — SSE 流式响应

### 页面能力注册
- `GET /bot/registry/capabilities?siteId=xxx`
- `POST /bot/registry/capabilities` — 单条 upsert
- `POST /bot/registry/capabilities/bulk` — 批量导入

### 知识库
- `GET /bot/knowledge?siteId=xxx`
- `POST /bot/knowledge/ingest` — 摄入 Markdown 文本（自动向量化）

## 技术栈

| 模块 | 技术 |
|------|------|
| bot-service | NestJS 10 + Mongoose + ioredis + @nestjs/jwt |
| LLM | 通义千问（dashscope OpenAI 兼容协议）|
| RAG | MongoDB 存向量 + 内存 cosine 相似度 |
| bot-sdk | 纯 TypeScript + 原生 DOM（无框架依赖）|
| 构建 | Rollup（ESM / CJS / UMD 三份产物）|
