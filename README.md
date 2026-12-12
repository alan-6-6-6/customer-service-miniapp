# 客户服务小程序

微信小程序 + 微信云开发（CloudBase）构建的在线客户服务系统。用户可以通过小程序提交服务请求、查看处理进度、取消工单，管理员可在云后台统一管理。

## 技术栈

| 层 | 技术 |
|----|------|
| 前端框架 | uni-app 3.0 + Vue 3 + Vite |
| 构建目标 | 微信小程序 |
| 样式 | SCSS + iconfont 线性图标 |
| 后端 | 微信云开发 —— 4 个云函数（Node.js + wx-server-sdk） |
| 数据存储 | 云数据库 `cs_tickets` 集合 |
| 文件存储 | 云存储（工单图片） |
| CI | GitHub Actions —— push / PR 触发 `uni build -p mp-weixin` |

## 功能清单

### v1 已实现（本地 storage）
- 会员首页（静态会员信息 + 公告 Banner）
- 工单列表 + 状态筛选
- 提交工单（分类、优先级、描述）
- 工单详情 + 取消工单

### v2 已实现（云开发上线版）
| 模块 | 内容 |
|------|------|
| **云函数化** | 全部数据操作走 4 个云函数（`ticket-list` / `ticket-get` / `ticket-create` / `ticket-cancel`），前端不再直连数据库 |
| **用户隔离** | 云函数从 `cloud.getWXContext()` 拿 openid，`list` / `get` / `cancel` 都按 `userId` 过滤；数据库权限收紧为「仅管理端可读写」 |
| **防重复提交** | 前端 `submitting` 锁防双击 + 后端幂等检查（同 openid + 同标题+描述 + 10 分钟内 pending → 返回 409） |
| **图片上传** | 工单可附图片（最多 6 张），走云存储；详情页支持全屏预览 |
| **时间修复** | 云函数用 `Date.now()` 存 UTC 毫秒时间戳；前端 `formatCnTime` 统一转北京时间（UTC+8）；`ticket-list` 内存排序兼容 Number / Date / ISO 字符串 / v1 历史字符串四种类型 |
| **日志脱敏** | 云函数 console 日志 openid 脱敏、error 只打类型、不打印完整用户数据 |
| **UI 重设计** | 四个页面全部重排 —— Ant Design 工作台风、状态色竖条卡片、2×2 快捷网格、线性 SVG 图标、统一 Design Tokens |

## 目录结构

```
订单服务/
├── src/                          ← uni-app 源码
│   ├── utils/api.js              ← 唯一数据访问入口（Facade）
│   ├── static/icons/icons.css    ← Lucide 线性图标（SVG base64）
│   ├── pages/
│   │   ├── index/index.vue       ← 会员首页（tabBar）
│   │   ├── tickets/tickets.vue   ← 工单列表（tabBar）
│   │   ├── create/create.vue     ← 提交工单
│   │   └── detail/detail.vue     ← 工单详情 + 取消
│   ├── pages.json                ← 路由配置 + tabBar
│   ├── App.vue                   ← wx.cloud.init() 不传 env（用绑定环境）
│   ├── main.js
│   ├── manifest.json            ← 含 cloudfunctionRoot 配置
│   └── uni.scss
├── cloudfunctions/                ← 4 个云函数（每个含 index.js + package.json）
│   ├── ticket-list/              ← 列表查询 + 内存排序
│   ├── ticket-get/               ← 单条查询（含 userId 隔离）
│   ├── ticket-create/            ← 创建工单（自动注入 userId + 幂等检查）
│   └── ticket-cancel/            ← 取消工单（先验 owner 再 update）
├── .github/workflows/ci.yml      ← CI（push + PR → build:mp-weixin → artifact）
├── vite.config.js                ← 含 copyCloudfunctionsPlugin
├── package.json
└── requirements.md               ← v1 需求文档
```

## 快速开始

### 环境准备
- Node.js ≥ 16
- 微信开发者工具 ≥ 1.06
- 一个已开通云开发的小程序 AppID

### 构建开发版
```bash
# 安装依赖
npm install

# 开发模式（watch 热更新）
npm run dev:mp-weixin
# 产物路径：unpackage/dist/dev/mp-weixin/

# 生产构建
npm run build:mp-weixin
# 产物路径：dist/build/mp-weixin/
```

### 上传小程序
1. 微信开发者工具 → 导入 `dist/build/mp-weixin` 或源码根目录
2. 绑定 AppID 和云开发环境（**不要在代码里硬编码环境 ID**，让 CloudBase 自动识别当前绑定环境）
3. 右上角「上传」→ 填版本号和备注 → 提交

### 云函数部署
1. 开发者工具左侧文件树找到 `cloudfunctions/`
2. 对每个云函数目录右键 → **上传并部署：云端安装依赖**
   - ticket-list（列表 + 排序）
   - ticket-get（单条查询）
   - ticket-create（创建工单）
   - ticket-cancel（取消工单）

### 数据库初始化
1. CloudBase 控制台 → 数据库 → 创建集合 `cs_tickets`
2. 权限设置 → **仅管理端可读写**（隔离安全防线）

### 云存储初始化
CloudBase 控制台 → 存储 → 立即开通（图片上传依赖）

## 数据模型

### 工单 `cs_tickets`

| 字段 | 类型 | 说明 |
|------|------|------|
| `id` | String | `T` + YYYYMMDD + 3 位随机 |
| `userId` | String | 用户 openid（v2 新增，用于隔离） |
| `title` | String | 工单标题 |
| `category` | String | 账户问题 / 订单服务 / 支付问题 / 功能建议 / 其他 |
| `priority` | String | `low`(一般) / `medium`(较急) / `high`(紧急) |
| `status` | String | `pending`(待处理) / `resolved`(已解决) / `closed`(已关闭) |
| `description` | String | 详细描述 |
| `contact` | String | 联系方式 |
| `images` | Array\<String\> | 云存储 fileID，最多 6 张（v2 新增） |
| `createdAt` | Number | 创建时间，UTC 毫秒时间戳 |
| `updatedAt` | Number | 更新时间，UTC 毫秒时间戳 |

## 云函数统一返回格式

```js
// 成功
{ code: 0, data: ... }

// 幂等拦截（ticket-create 专用）
{ code: 409, error: 'duplicate', duplicateId: 'T2026...' }

// 业务错误
{ code: 403, error: 'forbidden' }

// 系统错误
{ code: 500, error: '...' }
```

## 已知问题 & 注意事项

| # | 问题 | 处理 |
|---|------|------|
| 1 | **首次启动需手动创建 `cs_tickets` 集合** | 云函数 `.add()` 会触发 MongoDB 自动建集合，但首次 `.where().get()` 可能返回空或报错。保险做法：CloudBase 控制台手动创建一次。 |
| 2 | **更换云环境时，`cs_tickets` 集合 + 云存储 + 4 个云函数都要重新部署/创建** | 无迁移脚本，手动按顺序操作 |
| 3 | **v1 历史工单无 `userId` 字段** | `ticket-list` 用 `_.or([{ userId: openid }, { userId: _.exists(false) }])` 兼容展示，但老工单详情会显示"工单不存在"（`ticket-get` 严格 owner 匹配）—— 清理老数据即可 |
| 4 | **v1 历史工单时间字段是 UTC 字符串而非时间戳** | `ticket-list` 的 `toTs()` 已兼容，排序正确；前端 `formatCnTime` 也已兼容显示 |
| 5 | **CloudBase 云函数 Node.js 运行在 UTC 时区** | 所有时间生成统一用 `Date.now()`（UTC 毫秒），前端显示统一 `formatCnTime` 转北京时间，**禁止在云函数里手动 `getHours() + 拼字符串`** |
| 6 | **GitHub Actions CI 需要先在仓库 Settings → Secrets 配置 `WECHAT_APPID`** | 不配置 CI 不会失败（当前只跑 build），但扩展自动化时需要 |

## 后续计划

- [ ] **管理员后台**：Web 端查看/处理/回复工单
- [ ] **消息通知**：工单状态变更通过订阅消息推送给用户
- [ ] **工单状态流转**：pending → processing → resolved → closed，中间态 + 管理员响应
- [ ] **工单统计**：分类分布、响应时长、解决率 Dashboard
- [ ] **TypeScript 迁移**：当前纯 JS，可逐步迁移提高可维护性
