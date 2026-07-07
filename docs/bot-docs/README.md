# AI Studio Chat — 机器人客服文档库

本目录包含为客服机器人准备的所有结构化文档，分为三类：

```
bot-docs/
├── page-capabilities/         # 页面能力定义（JSON）
│   ├── project-list.json     # 项目列表页
│   ├── workbench.json        # 工作台（核心页面）
│   ├── strategy-config.json  # 策略配置页（RD 专用）
│   └── strategy-record.json  # 执行记录页（RD 专用）
│
├── business-flows/            # 业务流程定义（JSON）
│   └── main-flows.json       # 主要业务流程（创建项目、使用助手、导出报告等）
│
└── knowledge-base/            # 知识库文档（Markdown，RAG 向量化用）
    ├── 01-getting-started.md # 快速入门
    ├── 02-project-management.md # 项目管理
    ├── 03-workbench.md       # 工作台使用
    ├── 04-assistant.md       # 小豹助手
    └── 05-faq.md             # 常见问题
```

## 文档用途说明

### `page-capabilities/` — 页面能力定义

导入到机器人的「页面能力注册中心」，用于：
- 机器人回答「这个页面怎么操作」类问题时查询字段和步骤
- 代操作时校验动作合法性、组织确认摘要
- 状态诊断时关联字段校验规则

每个 JSON 文件对应一个页面，字段说明：
- `pageId`：页面唯一标识，与 SDK 上报的 `pageId` 一致
- `actions`：可执行的动作，含风险等级和确认模板
- `commonErrors`：常见错误和解决方法
- `faq`：该页面的高频问题，用于问答命中

### `business-flows/` — 业务流程定义

描述跨页面的完整操作路径，用于：
- 回答「下一步应该做什么」
- 回答「完整流程是什么」
- 帮助用户定位当前在流程的哪个环节

### `knowledge-base/` — 知识库（RAG）

人类可读的 Markdown 文档，导入向量数据库后供机器人检索，用于：
- 回答操作指导类问题（怎么使用某功能）
- 回答概念解释类问题（某功能是什么意思）
- FAQ 快速命中

## 维护说明

- 页面能力定义：每次页面功能变更后同步更新对应 JSON
- 业务流程定义：业务流程调整后更新
- 知识库文档：功能迭代时更新，可直接修改 Markdown 并重新向量化
