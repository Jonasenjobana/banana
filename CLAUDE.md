# CLAUDE.md

本文件为 Claude Code (claude.ai/code) 在此仓库中工作时提供指导。

## 编写要求
1. 后端需要遵循项目eslint的配置要求

## 常用命令

```bash
# 后端
cd backend && npm run start:dev    # 开发模式（热重载）
cd backend && npm run build        # 编译到 dist/
cd backend && npm run start:prod   # 运行编译后的 JS
cd backend && npm test             # Jest 测试

# 前端
cd frontend && npm run dev         # Vite 开发服务器 (:5173)
cd frontend && npm run build       # 生产构建到 dist/
cd frontend && npm run preview     # 预览生产构建
```

## 技术栈

- **后端**：NestJS 11 + TypeORM 0.3 + better-sqlite3 + class-validator
- **前端**：Vue 3 + Vite 8 + Pinia + Element Plus + Tiptap（富文本编辑器）+ vue-router 4
- **数据库**：SQLite（通过 better-sqlite3，文件位置：`backend/data/blog.db`）

## 项目架构

```
full-stack/
  backend/              # NestJS API (端口 3000)
    src/
      main.ts           # 启动：CORS、/api 前缀、ValidationPipe、拦截器、全局过滤器
      app.module.ts     # 根模块：TypeORM、ConfigModule、功能模块
      common/           # 全局拦截器和过滤器
        interceptors/   # ResponseInterceptor：统一响应 {data, code, message}
        filters/        # HttpExceptionFilter：HttpException 统一格式
                        # AllExceptionFilter：兜底过滤器（捕获非 HttpException 错误，开发模式透出具体错误信息）
      articles/         # 文章 CRUD 模块（实体、控制器、服务、DTO）
      tags/             # 标签模块（实体、控制器、服务）
      auth/             # GitHub OAuth 鉴权模块
        guards/         # JwtAuthGuard：JWT 鉴权 / GithubAuthGuard：OAuth 回调专用，失败时 302 到前端登录页
        strategies/     # GithubStrategy：passport-github2 / JwtStrategy：passport-jwt
  frontend/             # Vue 3 SPA (端口 5173)
    src/
      main.ts           # 应用启动：Pinia + Router + Element Plus
      App.vue           # 固定顶栏（logo + 主题切换 + 已登录时用户信息/后台按钮）
      router/           # 8 个路由：/, /article/:id, /login, /401, /auth/callback, /admin, /admin/editor, /admin/editor/:id
                        # 路由守卫 beforeEach：需鉴权页面检查 auth.ready/isAuthenticated，否则跳转 /login
      api/              # 基于 fetch 的 API 客户端（相对路径 /api，开发时由 Vite 代理）
      stores/           # Pinia 状态管理：articles + auth（用户登录态/JWT session）
      types/            # Article、Tag、ApiResponse、PaginatedResult 接口
      views/            # ArticleList、ArticleDetail、ArticleEditor、Login、Page401、AuthCallback、AdminDashboard
      style.css         # CSS 自定义属性（支持亮色/暗色模式）
```

## API

所有接口在 `/api` 前缀下。统一响应格式：

```json
{"data": {}, "code": 200, "message": "success"}
```

| 方法 | 路径 | 说明 |
|--------|------|------|
| GET | /articles?page=&limit=&draft= | 文章列表（分页） |
| GET | /articles/:id | 文章详情（含标签） |
| POST | /articles | 创建文章 |
| PUT | /articles/:id | 更新文章 |
| DELETE | /articles/:id | 删除文章 |
| POST | /articles/:id/views | 增加阅读量 |
| GET | /tags | 标签列表 |
| GET | /tags/:id | 标签详情（含文章） |
| DELETE | /tags/:id | 删除标签 |
| GET | /auth/github | GitHub OAuth 登录（重定向到 GitHub） |
| GET | /auth/github/callback | GitHub OAuth 回调（校验白名单 + 签发 JWT） |
| POST | /auth/session | 接收 JWT 并设置 blog_token cookie |
| POST | /auth/logout | 清除 blog_token 和 github_token cookie |
| GET | /auth/profile | 获取当前用户信息（需 JWT） |
| POST | /upload/image | 上传图片（需 JWT 鉴权 + multipart/form-data） |

CRUD 请求体通过 class-validator DTO 进行校验。

## 数据模型

- **Article**：id、title、content (HTML)、isDraft、views、tags（多对多）、createdAt、updatedAt
- **Tag**：id、name（唯一）、articles（多对多反向关联）
- Article-Tag：多对多关系，级联保存在 Article 侧

## 鉴权流程

### 技术概览

- **方案**：GitHub OAuth 2.0 授权码模式 + JWT 会话管理
- **Passport 策略**：`passport-github2`（OAuth 登录，scope: `user:email` + `public_repo`）、`passport-jwt`（API 鉴权）
- **凭证存储**：两个 httpOnly cookie（`blog_token` + `github_token`），前端不直接操作 token
- **访问控制**：`GITHUB_ALLOWED_USERS` 环境变量白名单，未授权用户重定向到 `/401`

### 完整登录流程

```
用户点击"GitHub登录"
       ↓
  GET /api/auth/github
       ↓  (302)
  GitHub OAuth 授权页 → 用户授权
       ↓  (回调 with code)
  GET /api/auth/github/callback?code=xxx
       ↓
  GithubStrategy: 用 code 换 accessToken + 获取用户 profile
       ↓
  GithubAuthGuard: 若 Passport 抛异常 → 302 到 /login?error=xxx
       ↓
  AuthService.validateGithubUser(): 检查 GITHUB_ALLOWED_USERS 白名单
       ↓  (不在白名单)
  302 → /401 (Page401.vue)
       ↓  (在白名单)
  AuthService.login(): 签发 JWT (payload: {id, username, avatar})
       ↓
  设置 github_token cookie (原始 GitHub OAuth token，用于后续图片上传)
  302 → FRONTEND_URL/auth/callback?token=<jwt>
       ↓
  AuthCallback.vue: POST /api/auth/session {token} → 设置 blog_token cookie
       ↓
  AuthCallback.vue: GET /api/auth/profile → 填充 Pinia user state
       ↓
  跳转 /admin 后台管理页
```

### API 鉴权流程

```
前端请求受保护接口 (/admin/*, /api/upload/*)
       ↓
  路由守卫 beforeEach: 检查 auth store 的 ready 和 isAuthenticated
       ↓  (未登录 → 302 /login)
  JwtStrategy: 从 blog_token cookie 提取 JWT → 验证签名 + 过期
       ↓  (token 无效 → 401)
  控制器正常处理请求
```

### 图片上传鉴权

```
POST /api/upload/image
       ↓
  JwtAuthGuard: 验证 blog_token (JWT 登录态)
       ↓
  UploadController: 从 github_token cookie 读取 GitHub accessToken
       ↓
  UploadService: PUT GitHub API → images 分支 → 返回 jsDelivr CDN URL
```

### Cookie 说明

| Cookie | 类型 | 设置来源 | 用途 | 有效期 |
|--------|------|---------|------|--------|
| `blog_token` | httpOnly | `POST /auth/session` | JWT API 鉴权 | 7d (`JWT_EXPIRES_IN`) |
| `github_token` | httpOnly | `GET /auth/github/callback` | 图片上传 GitHub API 调用 | 7d |

### 后端文件映射

| 文件 | 职责 |
|------|------|
| [strategies/github.strategy.ts](backend/src/auth/strategies/github.strategy.ts) | Passport GitHub OAuth 策略，scope 含 `public_repo`，透传 `prompt` 参数 |
| [strategies/jwt.strategy.ts](backend/src/auth/strategies/jwt.strategy.ts) | Passport JWT 策略，从 cookie/blog_token 或 Authorization header 提取 |
| [guards/github-login.guard.ts](backend/src/auth/guards/github-login.guard.ts) | GitHub OAuth 登录守卫，支持 `?prompt=` 动态切换账号 |
| [guards/jwt-auth.guard.ts](backend/src/auth/guards/jwt-auth.guard.ts) | JWT 鉴权守卫，用于受保护接口 |
| [guards/github-auth.guard.ts](backend/src/auth/guards/github-auth.guard.ts) | OAuth 回调守卫，失败时 302 到前端而非返回 JSON |
| [auth.service.ts](backend/src/auth/auth.service.ts) | 用户白名单校验 + JWT 签发 |
| [auth.controller.ts](backend/src/auth/auth.controller.ts) | 5 个端点：登录(支持?prompt=)、回调、建会话、登出、用户信息 |
| [auth.module.ts](backend/src/auth/auth.module.ts) | 模块注册，导出 JwtAuthGuard 供 UploadModule 等使用 |

### 关键环境变量

| 变量 | 说明 |
|------|------|
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | GitHub OAuth App 凭证 |
| `GITHUB_CALLBACK_URL` | GitHub OAuth 回调地址（如 `http://localhost:3000/api/auth/github/callback`） |
| `GITHUB_ALLOWED_USERS` | 允许登录的 GitHub 用户名，逗号分隔（白名单） |
| `JWT_SECRET` / `JWT_EXPIRES_IN` | JWT 签名密钥和过期时间（默认 7d） |
| `GITHUB_REPO_OWNER` / `GITHUB_REPO_NAME` / `GITHUB_ASSETS_BRANCH` | 图片上传目标仓库和分支 |

## Version — 账号切换修复 v1.0

**目标**：修复被白名单拒绝后无法切换 GitHub 账号的问题。

**根因**：GitHub OAuth 会缓存上次授权的用户，再次登录时自动使用同一账号，被 `GITHUB_ALLOWED_USERS` 拒绝后无法切换到其他账号。

### 已完成
- [x] 新增 `GithubLoginGuard`，从 `?prompt=` 查询参数动态传递给 Passport
- [x] `GithubStrategy.authorizationParams()` 透传 `prompt` 参数到 GitHub 授权 URL
- [x] `Page401.vue` 增加"切换 GitHub 账号"按钮 → `/api/auth/github?prompt=select_account`
- [x] `Login.vue` 在登录失败时显示"使用其他 GitHub 账号登录"链接
- [x] `authApi.loginUrl(prompt?)` 支持可选 prompt 参数

## 关键约定

- TypeORM `synchronize: true` — 实体自动同步数据库 schema（SQLite 开发环境安全）。
- ValidationPipe 全局启用，`transform: true` — 查询参数/路径参数/请求体自动类型转换。
- 文章内容以 Tiptap 输出的 HTML 格式存储，在 ArticleDetail 通过 `v-html` 渲染。
- 前端使用相对路径 `/api` 调用接口，Vite 开发服务器代理到 `localhost:3000`。
- 暗色模式通过给 `<html>` 添加 `.dark` 类切换，由 CSS 自定义属性驱动。
- ArticleList 包含标签过滤条 + 侧边栏标签云，分页手动渲染。
- 编辑器使用 Tiptap 的 StarterKit + Image 插件，标签通过 el-select 的 allow-create 管理。
- 编辑器图片按钮通过文件选择器上传 → 后端提交到 GitHub images 分支 → 返回 jsDelivr CDN URL。
- 阅读量在页面加载时通过 POST /articles/:id/views 递增（fire-and-forget）。
- 阅读量接口尚无防刷机制。

## Version — UI 重构 v1.0

**目标**：基于 UI/UX Pro Max Skill 对 Magazine/Blog 产品类型的设计推荐，重构博客前端视觉风格。

采用的设计系统：
- **风格**：Swiss Modernism 2.0（排版优先、网格驱动、呼吸感留白）
- **字体**：Space Grotesk（标题）+ IBM Plex Sans（正文）+ JetBrains Mono（代码）
- **色板**：#18181B（近黑）+ #6366F1（Indigo 强调色）+ #FAFAFA（底色）
- **参考数据源**：`.claude/skills/ui-ux-pro-max/data/` 下的 products.csv、styles.csv、colors.csv、typography.csv、ui-reasoning.csv

### 已完成
- [x] 设计系统搭建：style.css 全局变量 + Google Fonts 导入
- [x] 文章列表页重构：卡片设计、标签系统、分页、侧边栏、骨架屏
- [x] 文章详情页重构：阅读排版优化、元信息展示、加载/错误状态
- [x] 顶栏导航优化：毛玻璃效果、主题切换按钮、微交互动效

### 待办 / 可继续优化的方向
- [ ] 添加文章归档页面（按年月归档视图）
- [ ] 编辑器 UI 一致性优化（ArticleEditor 适配新风格）
- [ ] 页面过渡动画全面梳理（路由切换动画）
- [ ] 添加移动端底部导航栏
- [ ] 添加文章封面图支持
- [ ] 阅读进度指示器（滚动进度条）
- [ ] 文章目录（TOC）侧边栏

## Version — 图片上传 v1.0

**目标**：实现基于 GitHub OAuth + GitHub API + jsDelivr CDN 的图片上传方案。

### 已完成
- [x] 创建 images 孤儿分支，按 `images/YYYY/MM/DD/uuid.ext` 组织存储
- [x] OAuth scope 增加 `public_repo`，回调时保存 github_token 至 httpOnly cookie
- [x] 后端 `POST /api/upload/image` 接口：接收图片 → 提交 GitHub images 分支 → 返回 jsDelivr CDN URL
- [x] 编辑器图片按钮改为文件选择器上传，上传中显示加载状态

### 待办 / 可继续优化的方向
- [ ] 拖拽上传支持（拖图片到编辑器直接上传）
- [ ] 批量上传支持
- [ ] 图片压缩/缩略图（上传前前端压缩）
- [ ] 上传进度条显示
- [ ] 图片管理页面（已上传图片列表）
- [ ] 粘贴图片自动上传（clipboard paste）

## Version — OAuth 回调异常处理修复 v1.0

**目标**：修复 GitHub OAuth 回调 `/api/auth/github/callback?code=xxx` 返回 500 的问题。

**根因**：passport-github2 在换 token 失败时抛出普通 `Error`（如 "Failed to obtain access token"），而全局 `HttpExceptionFilter` 只 `@Catch(HttpException)`，导致非 HttpException 错误直接暴露为 500。

### 已完成
- [x] 新增 `AllExceptionFilter`（`@Catch()` 兜底过滤器），捕获非 HttpException 错误，开发模式透出具体 message，生产模式返回通用错误
- [x] 新增 `GithubAuthGuard` 继承 `AuthGuard('github')`，OAuth 回调认证失败时 302 重定向到前端 `/login?error=xxx` 而非返回 JSON
- [x] `main.ts` 注册 `AllExceptionFilter` 作为第二个全局过滤器
- [x] `auth.controller.ts` 回调端点改用 `GithubAuthGuard`
- [x] `auth.module.ts` 注册 `GithubAuthGuard` provider
- [x] 验证：`/api/auth/github` 正确 302 到 GitHub；回调失败正确 302 到前端登录页并携带错误信息
- [x] 同步更新 CLAUDE.md 项目架构描述
- [x] 新增 401 页面 [Page401.vue](frontend/src/views/Page401.vue)，`GITHUB_ALLOWED_USERS` 校验不通过时跳转到 `/401` 而非 `/login`
