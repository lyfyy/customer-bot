# customer-bot — 通用客服机器人

独立 pnpm monorepo，面向多站点的通用客服机器人基础设施。  
与 `AI-Studio-Chat`、`AI-Studio` 等应用**平级部署**，不嵌入任何单一应用内。

## 文档导航

| 文档 | 面向 | 内容 |
|------|------|------|
| 本 README | 部署/开发者 | 项目结构、启动流程、API |
| [`docs/子应用接入指南.md`](docs/子应用接入指南.md) | 接入方前端 | 如何把机器人接入你的应用（SDK、代理、上下文上报、代操作） |
| [`docs/文档编写指南.md`](docs/文档编写指南.md) | 接入方文档维护者 | 如何编写页面能力 / 业务流程 / 知识库三类文档（含可直接生成的模板） |

## 项目结构

```
customer-bot/
├── packages/
│   ├── shared/          # 共享类型（SSE 事件、页面能力、Bot 类型）
│   ├── bot-service/     # NestJS AI 服务（端口 3001）
│   ├── bot-sdk/         # 嵌入各站点的 JS 包（发布为 UMD / ESM）
│   └── bot-admin/       # 管理后台（React，阶段四）
├── docs/
│   ├── 子应用接入指南.md   # 接入方前端接入说明
│   ├── 文档编写指南.md     # 三类文档的编写规范与模板
│   └── bot-docs/          # AI-Studio-Chat 站点的文档示例
└── pnpm-workspace.yaml
```

---

## 项目启动流程

### 前置依赖

| 依赖 | 用途 | 默认地址 |
|------|------|----------|
| Node.js ≥ 18 | 运行环境 | — |
| pnpm | 包管理 | — |
| MongoDB | 页面能力、知识库向量、会话数据 | `mongodb://localhost:27017/customer-bot` |
| Redis | SSE 一次性 code 凭证 | `localhost:6379` |
| 阿里云百炼 API Key | 对话 + 向量化 | `dashscope.aliyuncs.com` |

> 所有命令均在 **`customer-bot/` 根目录**执行，除非特别说明。

### 首次启动（完整流程）

```bash
# 1. 进入项目根目录
cd customer-bot

# 2. 配置环境变量
cp .env.example .env
# 编辑 .env，至少填写：
#   ALIYUN_BAILIAN_APIKEY=sk-xxxx
#   MONGO_URI=mongodb://localhost:27017/customer-bot
#   REDIS_HOST=localhost
#   JWT_SECRET=your-secret

# 3. 安装依赖
pnpm install

# 4. 构建 shared 包（bot-service / bot-sdk 依赖）
pnpm build:shared

# 5. 构建 bot-sdk（生成 UMD 产物，bot-service 会静态托管）
pnpm sdk:build
# 产物：packages/bot-sdk/dist/bot-sdk.umd.js
# 访问地址：http://localhost:3001/sdk/bot-sdk.umd.js

# 6. 启动 bot-service（端口 3001，支持热重载）
pnpm service:dev

# 7. 新开终端，注册站点（首次，替换 token 和 allowedOrigins）
curl -X POST http://localhost:3001/bot/auth/site \
  -H "Content-Type: application/json" \
  -d '{
    "siteId": "ai-studio-chat",
    "name": "AI Studio Chat",
    "token": "dev-bot-token-2024",
    "allowedOrigins": ["http://localhost:8080", "http://127.0.0.1:8080"]
  }'

# 8. 导入页面能力 + 业务流程（在 customer-bot 根目录执行）
pnpm --filter bot-service seed:capabilities ai-studio-chat ./docs/bot-docs/page-capabilities

# 9. 导入知识库并向量化（需要百炼 API Key，需联网）
pnpm --filter bot-service seed:knowledge ai-studio-chat ./docs/bot-docs/knowledge-base
```

### 日常开发

```bash
# 终端 1：bot-service（监听 src/ 变化自动重载）
pnpm service:dev

# 终端 2：修改 bot-sdk 后需重新构建
pnpm sdk:build
# 浏览器硬刷新（Cmd+Shift+R）加载最新 SDK

# 终端 3：启动子应用（以 AI-Studio-Chat 为例）
cd ../AI-Studio-Chat/packages/frontend && pnpm dev
# 前端 http://localhost:8080，通过 Vite 代理 /bot、/sdk → localhost:3001
```

### 启动验证清单

| 检查项 | 预期结果 |
|--------|----------|
| `curl http://localhost:3001/sdk/bot-sdk.umd.js` | 返回 JS 文件 |
| 子应用页面右下角 | 出现客服悬浮按钮 |
| 点击发送消息 | 无 CORS 报错，正常流式回复 |
| 切换路由 | 机器人能感知当前 `pageId` |

### 常见问题

- **seed 命令报 `ENOENT`**：确认在 `customer-bot/` 根目录执行，路径参数使用 `./docs/bot-docs/...`。
- **seed:knowledge 报 `ENOTFOUND dashscope.aliyuncs.com`**：检查网络，确认 `.env` 中 `ALIYUN_BAILIAN_APIKEY` 有效。
- **子应用看不到悬浮按钮**：检查 `VITE_BOT_SITE_TOKEN` 是否配置；`bot-service` 和 `sdk:build` 是否已启动/构建。
- **CORS 报错**：子应用 `apiBase` 应设为空字符串 `''`，走 Vite 同源代理，不要直连 `localhost:3001`。

---

## 子应用接入与文档

子应用如何接入、以及如何编写机器人所需文档，已独立成两份文档：

- **接入**：见 [`docs/子应用接入指南.md`](docs/子应用接入指南.md)
- **文档编写**：见 [`docs/文档编写指南.md`](docs/文档编写指南.md)

`docs/bot-docs/` 是 AI-Studio-Chat 的完整文档示例，可作为新站点的参照模板。

---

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

---

## 技术栈

| 模块 | 技术 |
|------|------|
| bot-service | NestJS 10 + Mongoose + ioredis + @nestjs/jwt |
| LLM | 通义千问（dashscope OpenAI 兼容协议）|
| RAG | MongoDB 存向量 + 内存 cosine 相似度 |
| bot-sdk | 纯 TypeScript + 原生 DOM（无框架依赖）|
| 构建 | Rollup（ESM / CJS / UMD 三份产物）|
