# Roleplay AI 后端

## 文件职责

- `index.js`：加载后端环境变量并启动服务。
- `app.js`：创建 Express 应用并挂载 `/api/ai`。
- `routes/aiAnalyzeRoute.js`：校验请求并提供 `POST /api/ai/analyze`。
- `app.js` 同时提供 `GET /api/health`，供一键启动程序分别检查 AI 后端状态。
- 健康检查的 `backend.configured` 会明确提示当前供应商是否已配置 API Key，但不会返回或记录 Key。
- `services/aiAnalysisService.js`：根据后端配置选择模型供应商。
- `services/deepseekAnalysisService.js`：通过 DeepSeek Chat Completions JSON Output 获取语义分析。
- `services/openaiAnalysisService.js`：通过 OpenAI Responses API 获取结构化语义分析。
- `prompts/roleplayAnalysisPrompt.js`：定义模型权限提示、课程上下文解析和 JSON Schema。

## 环境变量

复制项目根目录的 `.env.example` 为 `.env`，只在本地或部署平台的后端环境中填写：

```dotenv
AI_PROVIDER=deepseek
DEEPSEEK_API_KEY=
DEEPSEEK_MODEL=deepseek-v4-flash
DEEPSEEK_BASE_URL=https://api.deepseek.com
AI_HTTP_PROXY=
AI_API_PORT=3001
VITE_AI_SERVICE_MODE=mock
```

如需切换回 OpenAI，设置 `AI_PROVIDER=openai`，并配置 `OPENAI_API_KEY` 与 `OPENAI_MODEL`。

API Key 没有 `VITE_` 前缀，不会进入前端构建。禁止将真实 Key 写入源码或提交到版本库。

DeepSeek 使用与 OpenAI SDK 兼容的接口，但调用的是 `https://api.deepseek.com/chat/completions`。后端把供应商输出转换为原有统一语义结构，前端、Validator 和 Task State Machine 无需感知供应商。

如果 Node 所在环境需要 HTTP 代理，在后端设置 `AI_HTTP_PROXY`。该配置只影响模型供应商请求，不进入前端。

## 本地运行

Mock 模式只需启动前端：

```bash
npm run dev
```

Real 模式需要两个终端：

```bash
npm run dev:api
npm run dev
```

并将 `.env` 中的 `VITE_AI_SERVICE_MODE` 设置为 `real`。Vite 会把 `/api` 请求代理到 `AI_API_ORIGIN`，默认是 `http://localhost:3001`。

日常本地使用可直接运行根目录的 `打开场景英语.cmd`。启动程序会分别检查网页和 AI 后端，缺少哪个就启动哪个；网页已经运行时不会再跳过 AI 后端。
