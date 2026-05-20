# 更新日志

## [1.2.0] - 2026-07-18

### 🚀 新功能

#### 腾讯云 COS 对象存储
- **储存设置页面** — 系统管理下新增，仅超级管理员可访问
  - COS 配置 Tab：SecretId / SecretKey / Bucket / Region / CDN 域名
  - 文件管理 Tab：列出存储桶文件、前缀筛选、图片/PDF 预览、单选/批量删除
- **CosUpload 组件** — 可复用图片上传组件，v-model 双向绑定 URL 数组
  - 自动从后端获取 HMAC-SHA1 临时签名
  - 上传进度条、文件大小校验、多图支持
- **后端 COS 代理** — `GET /api/cos/proxy/(*)` 端点，绕过浏览器 CORS/ORB 限制
- **后端 COS 服务** — 服务端签名生成 + 文件列表 + 删除 + 代理下载

#### 财务管理模块
- **收支明细** — 支出/收入记录，批量报销，发票凭证上传
- **报销管理** — 报销单 CRUD、确认打款
- **费用报销单打印** — A5 尺寸表格（210×135mm），A4 纸纵向上下一式两份
- **原始凭证粘贴单** — 可拖拽/缩放/删除图片编辑器
  - 编辑模式：自由排列发票图片位置和大小
  - 静态模式：用于打印输出
  - 自动填入关联支出的凭证图片

#### CI/CD
- **`.cnb.yml`** — cnb.cool 自动构建部署至 EdgeOne Pages
- **`edgeone.json`** — SPA rewrite 规则 + 静态资源长缓存

### ✨ 优化

#### 路由
- Vue Router **hash → history 模式**，去除 URL 中的 `/#/`
- `edgeone.json` `/api/*` 优先直通，SPA `/* → /index.html` 兜底

#### 移动端适配
- 收支明细搜索栏可展开/收起，筛选项 50% 宽度并排
- 报销单对话框 96% 宽度，iframe 高度自适应
- 统计卡片竖排

### 🐛 修复

- 凭证粘贴单打印图片不显示 — `window.open` 替代 `blob://` iframe（沙箱跨域限制）
- 生产环境 iframe 样式丢失 — 收集 `link[rel=stylesheet]` 外部样式表
- 图片 URL 双 `/api/` 路径 — `VITE_API_BASE_URL` 已含 `/api` 前缀
- 前后端分属不同域名时图片加载 — `getImgUrl` 统一工具函数
- 打印 HTML 中协议相对 URL（`//`开头）不识别
- 数据库外键 `fk_ie_reimbursement` 创建顺序错误

### 🏗️ 后端

| 模块 | 文件 |
|------|------|
| COS 服务 | `services/cosService.js` |
| COS 控制器 | `controllers/cosController.js` |
| COS 路由 | `routes/cos.js` |
| 财务管理 | `controllers/financeController.js`, `services/financeService.js`, `routes/finance.js` |
| 数据库 | `db/init.sql` — 新增 COS 配置、储存设置菜单、财务管理权限 |

### 📦 新依赖

| 仓库 | 包 | 用途 |
|------|-----|------|
| mmt-web | `cos-js-sdk-v5` | 腾讯云 COS 浏览器端 SDK |
| mmt-server | `cos-nodejs-sdk-v5` | 腾讯云 COS Node.js SDK |

---

## [1.1.0] - 2026-06-15

### 🚀 新功能
- 邮箱设置模块（SMTP 配置 + 邮件模板 + 测试发送）
- 注册/找回密码/重置密码/新增用户 邮件模板
- AI 设置页面（提示词管理）
- 地图设置页面（天地图 Token 配置）
- 验证码模块竞态条件修复
- 酒店下拉选择分页优化

---

### 说明

版本号格式遵循 `主版本.次版本.修订号`。

**v1.2.0 变更统计**：mmt-web 17 提交，mmt-server 4 提交，涉及约 2600+ 行代码变更。
