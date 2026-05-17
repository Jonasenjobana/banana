# CLAUDE.md

本文件为 Claude Code (claude.ai/code) 在此仓库中工作时提供指导。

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
      main.ts           # 启动：CORS、/api 前缀、ValidationPipe、拦截器
      app.module.ts     # 根模块：TypeORM、ConfigModule、功能模块
      common/           # 全局拦截器和过滤器
        interceptors/   # ResponseInterceptor：统一响应 {data, code, message}
        filters/        # HttpExceptionFilter：统一错误格式
      articles/         # 文章 CRUD 模块（实体、控制器、服务、DTO）
      tags/             # 标签模块（实体、控制器、服务）
  frontend/             # Vue 3 SPA (端口 5173)
    src/
      main.ts           # 应用启动：Pinia + Router + Element Plus
      App.vue           # 固定顶栏（logo + "写文章"按钮）
      router/           # 4 个路由：/, /article/:id, /editor, /editor/:id
      api/              # 基于 fetch 的 API 客户端（相对路径 /api，开发时由 Vite 代理）
      stores/           # Pinia 状态管理：articles store（fetchArticles）
      types/            # Article、Tag、ApiResponse、PaginatedResult 接口
      views/            # ArticleList、ArticleDetail、ArticleEditor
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

CRUD 请求体通过 class-validator DTO 进行校验。

## 数据模型

- **Article**：id、title、content (HTML)、isDraft、views、tags（多对多）、createdAt、updatedAt
- **Tag**：id、name（唯一）、articles（多对多反向关联）
- Article-Tag：多对多关系，级联保存在 Article 侧

## 关键约定

- **无用户管理**。通过 GitHub OAuth 鉴权（尚未实现）。
- TypeORM `synchronize: true` — 实体自动同步数据库 schema（SQLite 开发环境安全）。
- ValidationPipe 全局启用，`transform: true` — 查询参数/路径参数/请求体自动类型转换。
- 文章内容以 Tiptap 输出的 HTML 格式存储，在 ArticleDetail 通过 `v-html` 渲染。
- 前端使用相对路径 `/api` 调用接口，Vite 开发服务器代理到 `localhost:3000`。
- 暗色模式通过给 `<html>` 添加 `.dark` 类切换，由 CSS 自定义属性驱动。
- ArticleList 包含标签过滤条 + 侧边栏标签云，分页手动渲染。
- 编辑器使用 Tiptap 的 StarterKit + Image 插件，标签通过 el-select 的 allow-create 管理。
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
