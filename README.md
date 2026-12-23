# Ai-novel Front

Ai-novel 小说创作、编写与续写工作台的前端工程，使用 Vue 3、TypeScript、Vite 和 Vue Router。

## 当前功能

- 创作台：支持智能续写、章节起草、大纲生成、改写润色、一致性检查和自由任务六种入口；
- 任务工作区：通过 `/tasks` API 提交任务，并展示规划、子任务、评审和完成状态；
- 实时事件流：使用 `fetch` 读取 SSE，支持 Bearer 鉴权和 `Last-Event-ID` 断线续接；
- 任务操作：继续执行、强制重规划、协作式取消和手动刷新；
- Token 监控：按阶段、Agent、模型和轮次聚合查看 Token 用量；
- 任务手稿：读取服务端分页任务列表，并在浏览器 `localStorage` 中补充创作类型和最近索引；
- 访问模式：支持 Bearer Token 会话与后端显式关闭鉴权时的本地模式。

## 本地启动

先启动后端：

```powershell
cd E:\个人工作\Ai-novel
.venv\Scripts\python.exe -m uvicorn api:app --host 0.0.0.0 --port 8000
```

再启动前端：

```powershell
cd E:\个人工作\AI-novel-front
npm install
npm run dev
```

浏览器访问 `http://localhost:5173`。

开发环境默认将 `/api/*` 代理到 `http://127.0.0.1:8000/*`，配置见
`vite.config.ts`。生产部署可通过 `VITE_API_BASE_URL` 指定后端反向代理地址。

## 环境变量

复制 `.env.example` 为 `.env`：

```text
VITE_API_BASE_URL=/api
```

环境变量只用于前端构建或启动时的 API 地址配置，不会被当作用户可在业务界面修改的后端配置。

## 访问令牌

首次打开会进入连接页：

- 后端启用鉴权时，输入 `API_AUTH_TOKENS` 中配置的令牌；
- 仅当后端设置 `API_AUTH_REQUIRED=false` 时，可选择“本地免鉴权进入”；
- Token 默认保存在当前标签页的 `sessionStorage` 中，关闭标签页后失效。

## 当前与后端的边界

后端现已提供 `/tasks` 完整任务链路，以及 `/novels` 项目、卷章、修订、设定、导入和创作任务接口。当前前端已接入任务列表与完整任务详情；“小说项目 / 卷章正文 / 作品知识库”页面仍标记为规划中，等待下一轮前端开发接入 `/novels` API。

任务详情接口现在返回原始需求、Plan、子任务结果和 Verdict。历史任务即使没有本地缓存，也能直接展示完整业务上下文。

## 构建

```powershell
npm run typecheck
npm run build
```
