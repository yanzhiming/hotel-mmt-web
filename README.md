# MMT-Web 酒店经理管理工具（前端）

基于 **Vue 3 + Element Plus + Pinia + Vite** 构建的酒店经理管理工具前端应用，采用 RBAC（基于角色的访问控制）权限模型，菜单和路由完全由后端动态下发。

## 技术栈

| 技术 | 版本 | 用途 |
|------|------|------|
| Vue | ^3.5 | 核心框架 |
| Element Plus | ^2.9 | UI 组件库 |
| Pinia | ^2.3 | 状态管理 |
| Vue Router | ^4.5 | 路由管理（Hash 模式） |
| Axios | ^1.7 | HTTP 请求 |
| Vite | ^6.0 | 构建工具 |
| vue-tianditu | ^2.7 | 天地图集成 |
| ECharts | ^5.5 | 图表可视化 |
| OpenAI | ^6.34 | AI 功能客户端 |
| cos-js-sdk-v5 | ^1.11 | 腾讯云COS |

## 快速开始

### 环境要求

- Node.js >= 18
- npm >= 9

### 安装与运行

```bash
# 安装依赖
npm install

# 启动开发服务器（默认端口 5173）
npm run dev

# 生产构建
npm run build

# 预览构建产物
npm run preview
```

### 代理配置

开发环境下，`/api` 请求会自动代理到 `http://localhost:3000`（后端服务地址）。可在 `vite.config.js` 中修改代理配置。

## 项目结构

```
mmt-web/
├── public/                    # 静态资源
│   ├── bg.jpg                 # 登录页背景
│   └── sale/                  # 销售地图图标
├── src/
│   ├── api/                   # API 请求模块（16个）
│   │   ├── request.js         # Axios 封装（拦截器、Token）
│   │   ├── auth.js            # 认证接口
│   │   ├── user.js            # 用户管理
│   │   ├── role.js            # 角色管理
│   │   ├── permission.js      # 权限管理
│   │   ├── hotel.js           # 酒店管理
│   │   ├── company.js         # 企业管理
│   │   ├── review.js          # 点评数据
│   │   ├── email.js           # 邮件设置
│   │   ├── setting.js         # 系统设置
│   │   ├── message.js         # 留言管理
│   │   ├── log.js             # 日志查询
│   │   ├── announcement.js    # 公告管理
│   │   ├── ai.js              # AI 设置
│   │   ├── finance.js         # 财务管理
│   │   └── cos.js             # COS存储
│   ├── components/            # 公共组件
│   │   ├── Layout/            # 主布局组件
│   │   ├── CosUpload.vue      # COS上传组件
│   │   └── ...                # 其他公共组件
│   ├── directives/            # 自定义指令
│   │   └── permission.js      # v-permission 权限指令
│   ├── router/                # 路由配置
│   │   └── index.js           # 静态路由 + 动态路由
│   ├── store/                 # Pinia 状态管理
│   │   ├── index.js           # Pinia 实例
│   │   ├── user.js            # 用户状态（Token、权限、角色）
│   │   └── permission.js      # 路由/菜单状态
│   ├── styles/                # 全局样式
│   ├── utils/                 # 工具函数
│   ├── views/                 # 页面组件
│   │   ├── login/             # 登录页
│   │   ├── dashboard/         # 首页仪表盘
│   │   ├── profile/           # 个人中心
│   │   ├── operation/         # 运营管理
│   │   │   ├── ai-reply/      # AI 回复
│   │   │   └── review/        # 点评管理
│   │   ├── sales/             # 销售管理
│   │   │   ├── company/       # 企业管理
│   │   │   └── map/           # 销售地图
│   │   ├── finance/            # 财务管理
│   │   │   ├── income-expense/ # 收支明细
│   │   │   └── reimbursement/  # 报销管理
│   │   └── system/            # 系统管理
│   │       ├── user/          # 用户管理
│   │       ├── role/          # 角色管理
│   │       ├── permission/    # 权限管理
│   │       ├── hotel/         # 酒店管理
│   │       ├── email/         # 邮件设置
│   │       ├── ai-setting/    # AI 设置
│   │       ├── map-setting/   # 地图设置
│   │       ├── storage/        # 储存设置(COS)
│   │       └── log/           # 日志管理
│   ├── App.vue                # 根组件
│   └── main.js                # 应用入口
├── index.html                 # HTML 入口
├── vite.config.js             # Vite 配置
├── package.json
└── README.md
```

## 功能模块

| 模块 | 页面 | 说明 |
|------|------|------|
| 首页 | 仪表盘 | 系统概览、公告、快速入口 |
| 运营管理 | 点评管理 | 酒店评分计算、点评数据编辑 |
| 运营管理 | AI 回复 | AI 生成回复内容 |
| 销售管理 | 销售地图 | 天地图展示酒店位置与签约状态 |
| 销售管理 | 企业管理 | 公司管理与酒店绑定 |
| 系统管理 | 用户管理 | 用户 CRUD、状态管理、密码重置 |
| 系统管理 | 角色管理 | 角色 CRUD、权限分配 |
| 系统管理 | 权限管理 | 菜单/按钮权限树管理 |
| 系统管理 | 酒店管理 | 酒店 CRUD、用户绑定 |
| 系统管理 | 邮件设置 | SMTP 配置、邮件模板管理 |
| 系统管理 | AI 设置 | AI 提示词管理、API 配置 |
| 系统管理 | 地图设置 | 天地图 Token 配置 |
| 系统管理 | 储存设置 | 腾讯云 COS 配置、文件管理 |
| 系统管理 | 日志管理 | 登录日志、操作日志 |
| 财务管理 | 收支明细 | 支出/收入记录、批量报销、凭证上传 |
| 财务管理 | 报销管理 | 报销单 CRUD、确认打款、报销单打印 |
| 个人中心 | 个人资料 | 修改个人信息和密码 |

## 权限控制

项目采用前端双重权限控制：

1. **路由级**：菜单和路由由后端动态下发，`permissionStore` 根据用户权限动态注册路由
2. **按钮级**：通过 `v-permission` 指令和 `hasPermission()` 方法控制按钮/操作的可见性

角色权限参考：
- **超级管理员 (admin)**：拥有所有权限
- **普通管理员 (normal_admin)**：系统管理仅限用户管理和酒店管理；运营工具和销售工具完整
- **普通用户 (user)**：仅运营工具 + 销售地图查看 + 企业管理查看/编辑

## 部署说明

```bash
# 构建生产包
npm run build

# 将 dist/ 目录部署到 Web 服务器（如 Nginx）
# Nginx 配置示例：
# location / {
#   root /var/www/mmt-web/dist;
#   try_files $uri $uri/ /index.html;
# }
# location /api {
#   proxy_pass http://localhost:3000;
# }
```

## 相关项目

- [mmt-server](../mmt-server/) - 后端 API 服务