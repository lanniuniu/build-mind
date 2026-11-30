# BuildMind：AI Agent 全栈开发学习路线图

**项目定位：** AI Agent 驱动的仁王3 Build 构筑与优化平台  
**学习目标：** AI Full-Stack Developer → AI Agent Engineer → 具备 AI 架构设计能力  
**技术策略：** TypeScript 为主，Go 为辅，逐步构建完整的分布式应用。

---

# 一、项目目标与产品定位

## 1.1 项目是什么？

BuildMind 是一个 AI Agent 驱动的游戏 Build 构筑平台。

用户可以通过自然语言描述自己的需求，由 AI Agent 自动查询游戏资料、分析装备技能、生成 Build、调用计算引擎、比较方案，最终保存和分享构筑。

例如：

> 帮我生成一个远程输出流派，要求伤害尽可能高，同时兼顾生存能力。

Agent 自动执行：

1. 理解用户需求和构筑目标。
2. 查询装备、技能、属性等游戏资料。
3. 组合装备和技能。
4. 调用计算引擎分析伤害与生存能力。
5. 对比多个候选 Build。
6. 验证装备、技能和属性配置是否合法。
7. 生成最终 Build。
8. 保存 Build 并解释推荐原因。

## 1.2 核心产品模块

| 模块 | 功能 |
|---|---|
| 游戏资料库 | 装备、技能、属性、词条、游戏版本 |
| Build 编辑器 | 装备选择、技能配置、属性分配 |
| Build 计算引擎 | 属性计算、伤害模拟、组合优化 |
| AI Agent | 理解需求、自主规划、调用工具 |
| Build 对比 | 对比伤害、生存、技能搭配 |
| 用户系统 | 注册、登录、个人构筑 |
| 社区系统 | Build 发布、收藏、分享、评论 |

第一版先专注仁王3，不急于支持多款游戏，但数据模型需要考虑未来扩展。

---

# 二、整体技术选型

## 2.1 技术栈

| 层级 | 技术 | 主要职责 |
|---|---|---|
| 前端 | nextjs | 页面、编辑器、交互 |
| 后端 | NestJS | API、业务逻辑 |
| AI Agent | Vercel AI SDK | 模型调用、工具调用、Agent |
| 数据库 | MySQL | 用户、装备、技能、Build |
| 缓存 | Redis | 缓存、会话、任务状态 |
| 计算引擎 | Go | Build 计算、组合优化 |
| 消息队列 | Kafka | 异步任务、事件处理 |
| 通信 | HTTP，后期 gRPC | NestJS 与 Go 通信 |
| 部署 | Docker + Docker Compose | 服务容器化 |
| 网关 | Nginx | 反向代理、静态资源 |

## 2.2 技术学习优先级

### 第一优先级：必须掌握

- TypeScript
- Node.js
- React
- NestJS
- MySQL
- AI Agent 基础
- Vercel AI SDK

### 第二优先级：项目开发中学习

- Go
- Redis
- Docker
- HTTP / REST API
- 单元测试
- Agent 工具调用和状态管理

### 第三优先级：项目进阶阶段

- Kafka
- gRPC
- Go 并发优化
- RAG
- Agent 评估与监控
- 分布式任务处理

原则：先完成一个可用的单体业务系统，再逐步拆分独立服务。

---

# 三、完整学习路线图

## 阶段 1：TypeScript 与 Node.js 基础

**目标：建立可靠的服务端开发能力。**

### TypeScript

- 基础类型、类型推导
- interface 与 type
- 泛型
- 联合类型与交叉类型
- 类型守卫
- 类型收窄
- Utility Types
- 模块系统
- Promise 与异步编程
- 装饰器基础
- 错误处理
- 严格类型检查

### Node.js

- Node.js 运行机制
- Event Loop
- Promise、async / await
- CommonJS 与 ESM
- npm / pnpm
- Buffer 与 Stream
- 文件系统
- HTTP 服务
- 进程与线程
- 环境变量
- 日志
- 错误处理
- 性能分析

### 项目实践

- 搭建 React + TypeScript 项目
- 搭建 NestJS 项目
- 配置 ESLint、Prettier
- 配置环境变量
- 建立统一 API 响应结构
- 建立异常处理机制
- 编写第一个装备查询接口

**阶段验收：** 能够独立开发一个基础前后端项目。

---

## 阶段 2：NestJS 后端工程化

**目标：建立完整的业务后端。**

### 学习内容

- NestJS 模块系统
- Controller
- Provider
- Service
- Dependency Injection
- Module
- Middleware
- Guard
- Interceptor
- Pipe
- Exception Filter
- DTO
- Validation
- JWT 身份认证
- 权限控制
- 文件上传
- Swagger / OpenAPI
- 日志系统
- 配置管理
- 单元测试
- E2E 测试

### 项目实践

实现以下业务模块：

- 用户注册与登录
- 用户资料管理
- 游戏资料管理
- 装备查询
- 技能查询
- Build 创建、修改、删除
- Build 分享
- Build 收藏

建议先采用模块化单体架构，不要急着拆成微服务。

**阶段验收：** BuildMind 具备完整的基础业务 API。

---

## 阶段 3：MySQL 数据库

**目标：具备业务数据建模和 SQL 能力。**

### 学习内容

- 数据库设计原则
- 表结构设计
- 数据类型
- 主键与外键
- 索引
- 联合索引
- 覆盖索引
- SQL 查询
- JOIN
- 子查询
- 聚合查询
- 事务
- ACID
- MVCC
- InnoDB
- 锁机制
- 隔离级别
- EXPLAIN
- 慢查询优化
- 数据库备份与恢复
- 数据库迁移

### 项目实践

设计以下核心数据：

- User
- Game
- GameVersion
- Equipment
- EquipmentAffix
- Skill
- CharacterAttribute
- Build
- BuildEquipment
- BuildSkill
- BuildShare
- BuildFavorite

注意：

游戏装备、技能和词条应与游戏版本关联，避免游戏更新后旧 Build 的数据被覆盖。

**阶段验收：** 完成游戏资料库和 Build 数据库设计，能够处理常见查询与事务。

---

## 阶段 4：React 与 Build 编辑器

**目标：实现产品最重要的用户交互。**

### 学习内容

- React Hooks
- 组件设计
- 状态管理
- Context
- Zustand（可选）
- React Router
- React Query / TanStack Query
- 表单管理
- 表单校验
- 组件复用
- 性能优化
- 懒加载
- 错误边界
- TypeScript 组件类型设计

### 项目实践

实现：

1. 游戏首页
2. 装备资料库
3. 技能资料库
4. Build 编辑页面
5. 装备选择器
6. 技能选择器
7. 属性分配界面
8. Build 保存页面
9. Build 分享页面

**阶段验收：** 用户能够手动创建、编辑、保存和分享 Build。

---

## 阶段 5：AI Agent 开发

**目标：让 BuildMind 从普通配装工具变成 AI Agent 产品。**

### 5.1 LLM 基础

- LLM 工作原理
- Token
- Context Window
- System Prompt
- User Prompt
- Temperature
- Structured Output
- JSON Schema
- Function Calling
- Tool Calling
- Streaming
- 模型上下文管理
- 模型成本与延迟

### 5.2 Vercel AI SDK

重点学习：

- 模型 Provider
- generateText
- streamText
- generateObject / Structured Output 对应能力
- Tool 定义
- Tool 参数 Schema
- Tool Calling
- 多轮对话
- 多步骤工具执行
- 错误处理
- 流式响应
- 对话持久化

具体 API 以所选版本的官方文档为准。

### 5.3 Agent 核心概念

- Agent 与普通 Chatbot 的区别
- Agent Loop
- Planning
- Tool Calling
- Context Management
- Memory
- Reflection
- Human-in-the-loop
- 多步骤任务执行
- 任务状态管理
- 失败重试
- 权限控制
- Agent Observability
- Agent Evaluation

### 5.4 BuildMind Agent 工具

第一版使用一个主 Agent：Build Architect Agent。

为它提供以下工具：

| Tool | 功能 |
|---|---|
| search_equipment | 搜索装备 |
| search_skills | 搜索技能 |
| get_game_version | 查询游戏版本 |
| calculate_build | 计算 Build |
| compare_builds | 比较 Build |
| validate_build | 验证 Build |
| save_build | 保存 Build |

### 项目实践

实现完整流程：

用户输入需求 → Agent 理解 → 查询资料 → 组合方案 → 调用计算 → 验证结果 → 保存 Build → 输出解释。

**阶段验收：** 用户可以通过自然语言让 Agent 自动完成一个完整的 Build 构筑任务。

---

## 阶段 6：Go 语言与计算引擎

**目标：掌握 Go，并在项目中实现真正有价值的独立服务。**

Go 不负责 AI 对话，也不重复实现 NestJS 的业务 API。

它专注于计算密集型工作。

### 6.1 Go 基础

- Go 语法
- 变量与常量
- 基础类型
- 数组与切片
- Map
- Struct
- Pointer
- Interface
- Method
- Package
- Module
- Error Handling
- Defer
- Panic / Recover
- JSON 编解码
- 文件操作

### 6.2 Go 工程化

- Go Module
- 项目目录结构
- 依赖管理
- 配置管理
- 日志
- HTTP Server
- REST API
- Middleware
- Context
- 单元测试
- Benchmark
- Mock
- Docker 部署

建议第一版使用 Go 标准库 net/http，或者选择 Chi 作为轻量路由框架，不需要同时学习多个 Web 框架。

### 6.3 Go 并发

- Goroutine
- Channel
- Buffered Channel
- Select
- WaitGroup
- Mutex
- RWMutex
- Context Cancellation
- Worker Pool
- 并发安全
- 死锁与竞态检测
- 限流
- 超时控制

### 6.4 Build 计算引擎

Go 服务逐步实现：

1. 装备属性计算
2. 技能效果计算
3. 属性加成计算
4. 伤害模拟
5. 生存能力评分
6. 装备组合搜索
7. 技能组合优化
8. 多方案并行计算
9. Build 排名与筛选

### 项目实践

NestJS 将计算请求发送给 Go：

POST /internal/build/calculate

请求包含：

- 游戏版本
- 装备配置
- 技能配置
- 属性分配
- 计算目标

Go 返回：

- 计算结果
- 伤害指标
- 生存能力指标
- 组合评分
- 计算耗时
- 规则版本

### 设计原则

Go 计算引擎必须有独立测试数据和计算规则。

不能让 LLM 直接推测伤害数值，也不能让 Agent 绕过计算引擎生成看似精确的结果。

**阶段验收：** NestJS 可以调用 Go 服务，完成 Build 计算和装备组合优化。

---

## 阶段 7：Redis 缓存与任务处理

**目标：掌握缓存、会话和任务状态管理。**

### Redis 学习内容

- Redis 数据结构
- String
- Hash
- List
- Set
- Sorted Set
- TTL
- Pipeline
- Lua
- Pub/Sub
- 分布式锁
- 缓存穿透
- 缓存击穿
- 缓存雪崩
- 持久化
- Redis 性能分析

### 项目实践

Redis 用于：

- 热门装备缓存
- 技能数据缓存
- Agent 会话状态
- Build 计算结果缓存
- 后台任务状态
- 接口限流

**阶段验收：** 对热门数据和重复计算进行有效缓存。

---

## 阶段 8：Kafka 与异步任务

**目标：理解消息队列和分布式系统。**

### Kafka 学习内容

- Broker
- Topic
- Partition
- Producer
- Consumer
- Consumer Group
- Offset
- Replication
- ISR
- 消息顺序
- 消费确认
- 重试
- 死信处理
- 幂等性
- 消息积压
- 消费者扩缩容
- 事务与一致性

### 项目实践

当用户要求生成大量候选 Build 时：

1. NestJS 创建任务。
2. 任务写入 Kafka。
3. Go Worker 消费任务。
4. Go 执行并行计算。
5. 计算结果保存到数据库。
6. 更新 Redis 任务状态。
7. NestJS 通知前端任务完成。

第一版不要为了使用 Kafka 而强行加入消息队列。只有当任务变成耗时、批量或需要异步执行时再引入。

**阶段验收：** 实现可重试、可追踪、具备幂等处理的异步计算任务。

---

## 阶段 9：RAG、Memory 与 Agent 进阶

**目标：让 Agent 能够使用可靠的游戏知识，并记住用户偏好。**

### 学习内容

- Embedding
- Vector Search
- Chunking
- Retrieval
- Reranking
- RAG Pipeline
- Hybrid Search
- Metadata Filtering
- Short-term Memory
- Long-term Memory
- Context Compression
- Agent Evaluation

### 项目实践

知识来源：

- 游戏装备资料
- 技能说明
- 版本更新说明
- 合法获取的攻略资料
- 用户自己的 Build 数据

RAG 主要用于攻略、技能说明和版本说明等非结构化资料。

装备、技能、属性等结构化数据优先放在 MySQL，不要为了使用向量数据库而把所有数据都向量化。

Agent Memory 可以记住：

- 用户偏好的玩法
- 常用武器
- 偏好的输出方式
- 用户以前创建的 Build

**阶段验收：** Agent 可以结合游戏知识和用户偏好提供更准确的构筑建议。

---

## 阶段 10：测试、监控与部署

**目标：把项目做成可以展示的完整工程作品。**

### 工程质量

- 单元测试
- 集成测试
- E2E 测试
- API 测试
- Go Benchmark
- Go Race Detector
- Agent Evaluation
- Tool Calling 成功率
- Agent 任务成功率
- 错误日志
- 性能监控
- 请求链路追踪
- 模型成本统计

### 部署

- Dockerfile
- Docker Compose
- Nginx
- 环境变量
- 容器网络
- 健康检查
- 日志收集
- 数据库备份
- CI/CD
- HTTPS
- 线上故障排查

### 最终交付

- 在线演示地址
- 完整源代码
- README
- 架构图
- 数据库 ER 图
- API 文档
- Agent 工作流程说明
- Go 计算引擎说明
- 部署文档
- 测试报告
- 演示视频

---

# 四、项目整体架构图

## 4.1 系统架构

```mermaid
flowchart TB
    User["用户"]
    FE["React + TypeScript"]
    Nginx["Nginx Gateway"]
    API["NestJS Backend"]
    Agent["AI Agent<br/>Vercel AI SDK"]
    Tools["Agent Tools<br/>装备 / 技能 / Build / 版本"]
    LLM["LLM API"]
    MySQL[("MySQL<br/>业务数据")]
    Redis[("Redis<br/>缓存 / 会话 / 任务状态")]
    Go["Go Build Engine<br/>计算 / 模拟 / 优化"]
    Kafka[("Kafka<br/>异步消息")]
    Worker["Go Workers<br/>批量计算"]

    User --> FE
    FE --> Nginx
    Nginx --> API
    API --> Agent
    Agent <--> LLM
    Agent --> Tools
    Tools --> API
    API --> MySQL
    API --> Redis
    API --> Go
    API --> Kafka
    Kafka --> Worker
    Worker --> MySQL
    Worker --> Redis
```

## 4.2 Agent 执行流程

```mermaid
flowchart TD
    A["用户描述构筑需求"]
    B["Agent 理解需求"]
    C["提取结构化约束"]
    D["查询装备与技能"]
    E["生成候选组合"]
    F["调用 Go 计算引擎"]
    G["验证 Build 合法性"]
    H{"是否满足目标？"}
    I["调整方案并重新计算"]
    J["保存 Build"]
    K["向用户解释结果"]

    A --> B --> C --> D --> E --> F --> G --> H
    H -->|否| I --> E
    H -->|是| J --> K
```

## 4.3 Node.js 与 Go 的职责边界

| 能力 | Node.js / NestJS | Go |
|---|---|---|
| 用户认证 | 负责 | 不负责 |
| 游戏资料 API | 负责 | 不负责 |
| Build CRUD | 负责 | 不负责 |
| Agent 对话 | 负责 | 不负责 |
| Tool Calling | 负责 | 不负责 |
| 任务创建 | 负责 | 可消费任务 |
| 装备属性计算 | 调用服务 | 负责 |
| 伤害模拟 | 调用服务 | 负责 |
| 组合优化 | 调用服务 | 负责 |
| 并行批量计算 | 编排任务 | 负责执行 |

原则：业务编排放在 NestJS，计算能力放在 Go。避免两边重复实现同一套业务规则。

---

# 五、建议的代码仓库结构

第一版采用 Monorepo，方便 TypeScript 项目共享类型；Go 保持独立模块。

```text
buildmind/
├── apps/
│   ├── web/                 # React 前端
│   └── api/                 # NestJS 后端
│
├── services/
│   ├── build-engine/        # Go 计算引擎
│   └── build-worker/        # Go 后台任务 Worker（后期）
│
├── packages/
│   ├── shared-types/        # TS 公共类型
│   ├── api-client/          # API 客户端
│   └── schemas/             # 请求与响应 Schema
│
├── infra/
│   ├── docker/
│   ├── nginx/
│   ├── mysql/
│   ├── redis/
│   └── kafka/
│
├── docs/
│   ├── architecture.md
│   ├── database.md
│   ├── api.md
│   └── agent-workflow.md
│
├── docker-compose.yml
└── README.md
```

注意：Go 和 TypeScript 不能直接共享语言级类型。跨服务接口应通过 OpenAPI、JSON Schema 或 Protobuf 定义，并建立契约测试。

---

# 六、建议的实施计划

以下按每周约 10–15 小时的业余学习投入估算，实际进度可按难度调整。

| 周期 | 学习主题 | 项目交付 |
|---|---|---|
| 第 1–2 周 | TypeScript、Node.js | 基础项目结构 |
| 第 3–4 周 | NestJS、MySQL | 用户、游戏资料 API |
| 第 5–6 周 | React、Build 编辑器 | 手动创建和保存 Build |
| 第 7–8 周 | LLM、Vercel AI SDK | Agent 基础对话与工具调用 |
| 第 9 周 | Agent 工作流 | 自动生成 Build |
| 第 10–11 周 | Go 基础、HTTP | 独立 Go 服务 |
| 第 12 周 | Go 并发、算法 | Build 计算和组合优化 |
| 第 13 周 | Redis | 缓存和任务状态 |
| 第 14 周 | Kafka | 异步计算任务 |
| 第 15–16 周 | RAG、Memory、Agent 评估 | Agent 知识增强 |
| 第 17–18 周 | Docker、Nginx、监控 | 完整部署和演示 |

这不是要求每个阶段结束后才开始下一个阶段。可以边学习边实现，遇到具体需求再深入对应知识点。

---

# 七、开发过程中需要遵守的架构原则

## 7.1 不要过早微服务化

第一版：
- 一个 Nextjs 前端
- 一个 NestJS 后端
- 一个 MySQL
- 一个 Redis
- 一个 Go 计算服务

Kafka、独立 Worker、RAG 等后续逐步引入。

## 7.2 Agent 不负责精确计算

LLM 负责理解、规划、决策和解释。

确定性程序负责：

- 属性计算
- 伤害计算
- 装备合法性验证
- Build 评分
- 组合优化

## 7.3 游戏资料需要版本化

每份游戏资料应记录：

- 游戏版本
- 数据来源
- 更新时间
- 数据验证状态

不要让旧版本 Build 因游戏更新而失去可追溯性。

## 7.4 先保证正确性，再追求性能

先用简单算法实现计算器，并编写测试。

确认结果正确之后，再通过 Benchmark 判断是否值得使用 Go 并发、算法优化或缓存。

## 7.5 Agent 必须可评估

不能只看对话是否流畅，还要测试：

- 是否正确理解用户需求
- 是否调用正确的工具
- 是否生成合法 Build
- 计算结果是否准确
- 任务是否成功完成
- 成本和响应时间是否合理

---

# 八、最终学习成果

完成这条路线后，你应该具备以下能力：

| 能力方向 | 最终成果 |
|---|---|
| 前端开发 | 独立设计复杂 React 应用 |
| 后端开发 | 使用 NestJS 设计完整业务系统 |
| 数据库 | 设计和优化 MySQL 数据模型 |
| AI 应用 | 使用 LLM 和 Tool Calling 开发 AI 应用 |
| Agent 工程 | 设计有状态、多步骤、可评估的 Agent |
| Go 开发 | 独立开发 Go 服务和并发计算引擎 |
| 缓存系统 | 熟练应用 Redis |
| 消息队列 | 使用 Kafka 构建异步任务体系 |
| 系统架构 | 设计模块化、可扩展的服务架构 |
| 工程部署 | 使用 Docker、Nginx 完成线上部署 |

最终目标不是单纯学会一堆技术，而是完成一个可以真实运行、能够展示技术深度的 AI Agent 产品。

**建议始终以 BuildMind 为主线：每掌握一项技术，就在项目中完成一个可运行、可测试、可展示的模块。**