# 场景英语 / AI English Learning Engine 项目文档索引

本项目是 AI English Learning Engine（场景英语学习产品）的唯一开发项目。所有产品规格、场景设计、课程设计、AI 规则、原型和素材均继续在当前“场景”项目中维护。

## 核心文档

| 内容 | 路径 | 用途 |
|---|---|---|
| 主产品规格 | [`docs/产品规格/AI英语学习引擎产品规格.md`](docs/产品规格/AI英语学习引擎产品规格.md) | 定义产品定位、用户、等级体系、课程模型、统一流程和 V1.0 范围。 |
| 课程系统规格 | [`docs/产品规格/课程系统规格.md`](docs/产品规格/课程系统规格.md) | 定义 Lesson 基础字段、现实任务目标、六大课程模块、Scene 热点与标签定位、AI 判断和任务状态机原则。 |
| 真实生活场景课程设计规范 | [`docs/产品规格/真实生活场景课程设计规范.md`](docs/产品规格/真实生活场景课程设计规范.md) | 定义任务驱动、场景变量、提示递减、选择性拼写、澄清策略、三期路线和验收标准；第一、第二期已在 Lesson 1 试点。 |
| Recognition 模块设计 | [`docs/产品规格/Recognition模块设计.md`](docs/产品规格/Recognition模块设计.md) | 定义认词训练的目标、用户流程、课程数据输入、题目随机、错误复测、技术异常，以及 Recognition 过程结果与 `vocabulary_result` 的映射。 |
| Recognition 交互流程规范 | [`docs/产品规格/Recognition交互流程规范.md`](docs/产品规格/Recognition交互流程规范.md) | 定义 Recognition 的 Scene 进入条件、单题交互、题目与随机规则、学习反馈、复测完成流程，以及过程数据到 `vocabulary_result` 的转换。 |
| Spelling 模块设计 | [`docs/产品规格/Spelling模块设计.md`](docs/产品规格/Spelling模块设计.md) | 定义场景对话填空的学习目标、输入匹配、三次机会、错误严重程度、复习边界及其到 `spelling_result` 的数据输出。 |
| Spelling 交互流程规范 | [`docs/产品规格/Spelling交互流程规范.md`](docs/产品规格/Spelling交互流程规范.md) | 定义 Spelling 的 Recognition 进入条件、单题输入与编辑、三次反馈、完成条件及从课程配置到 `spelling_result` 的数据流。 |
| Roleplay 模块设计 | [`docs/产品规格/Roleplay模块设计.md`](docs/产品规格/Roleplay模块设计.md) | 定义真实场景任务目标、AI 与状态机权限边界、多表达语义判断、三次尝试、错误分类、技术异常及 `roleplay_result` 输出。 |
| Roleplay 状态机规范 | [`docs/产品规格/Roleplay状态机规范.md`](docs/产品规格/Roleplay状态机规范.md) | 定义 Roleplay 运行阶段、课程状态转换、多任务处理、有效尝试、AI 分析结果接口、状态机输入输出与异常处理。 |
| lesson_result 整合规范 | [`docs/产品规格/lesson-result整合规范.md`](docs/产品规格/lesson-result整合规范.md) | 定义 Recognition、Spelling、Roleplay、语言错误、复习项和下一步建议如何归一化为既有 `lesson_result`。 |
| 餐厅场景 | [`docs/场景设计/餐厅场景设计.md`](docs/场景设计/餐厅场景设计.md) | 定义 Restaurant 场景的目标、任务闭环和视觉/语言约束。 |
| 餐厅第 1 课 | [`docs/课程设计/餐厅第1课设计.md`](docs/课程设计/餐厅第1课设计.md) | 定义“进入餐厅、请求座位并拿到菜单”的词汇、拼写对话、AI 对话和总结要求。 |
| 餐厅第 2 课 | [`docs/课程设计/餐厅第2课设计.md`](docs/课程设计/餐厅第2课设计.md) | 定义“选择食物和饮料，完成点餐”的 7 个目标词、拼写对话、四项 AI 现实任务与视觉素材。 |
| AI 对话规则 | [`docs/AI规则/AI对话规则.md`](docs/AI规则/AI对话规则.md) | 定义 AI 服务员、用户顾客及三轮场景对话流程。 |
| 纠错规则 | [`docs/AI规则/纠错规则.md`](docs/AI规则/纠错规则.md) | 定义任务完成优先、纠错顺序、重答次数和失败处理。 |
| 能力评估规则 | [`docs/AI规则/能力评估规则.md`](docs/AI规则/能力评估规则.md) | 定义任务完成度与语言准确度的区分及总结指标。 |
| UI 原型说明 | [`docs/原型设计/UI原型说明.md`](docs/原型设计/UI原型说明.md) | 定义五页面课程流程、界面语言和视觉呈现原则。 |

## 素材与内容目录

| 内容 | 路径 | 用途 |
|---|---|---|
| 原型图 | [`assets/images/prototype/`](assets/images/prototype/) | 存放产品原型图和界面参考图。 |
| 产品多场景主页原型 | [`assets/images/prototype/00-product-home-page.png`](assets/images/prototype/00-product-home-page.png) | 产品顶层主页，展示当前学习、多个生活场景和总体学习信息；不展开单个场景的课程列表。 |
| Restaurant 场景课程路径原型 | [`assets/images/prototype/restaurant-course-path-page.png`](assets/images/prototype/restaurant-course-path-page.png) | 早期五课路径视觉参考；当前运行课程已扩展为 10 课，课程数量和顺序以 `src/data/productCatalog.js` 及餐厅场景设计文档为准。 |
| Restaurant 原五课扩展原型 | [`assets/images/prototype/restaurant-lesson-02/`](assets/images/prototype/restaurant-lesson-02/)–[`restaurant-lesson-05/`](assets/images/prototype/restaurant-lesson-05/) | 早期 Lesson 2–5 五页视觉参考；课程扩展后对应内容分别调整为当前 Lesson 4、6、8、9，原型中的旧编号不再作为课程排序依据。 |
| Restaurant 新增内容方向稿 | [`assets/images/prototype/restaurant-lesson-06/`](assets/images/prototype/restaurant-lesson-06/)–[`restaurant-lesson-10/`](assets/images/prototype/restaurant-lesson-10/) | 预约、菜单需求、熟度售罄、用餐服务和综合挑战的 Scene 原型方向稿；生成后课程已重新排序，图中旧编号仅表示生成批次。 |
| 场景视觉素材 | [`assets/images/scenes/`](assets/images/scenes/) | 存放餐厅等场景的干净底图和视觉素材。 |
| 音频资源与目录规范 | [`assets/audio/README.md`](assets/audio/README.md) | 定义课程音频按场景、Lesson 和类型组织的路径规范；Restaurant Lesson 1 的 10 个美式英语单词音频位于 `assets/audio/restaurant/lesson-01/vocabulary/`。 |
| 餐厅第 1 课内容 | [`content/restaurant/lesson-01/`](content/restaurant/lesson-01/) | 存放课程运行所需的结构化内容素材；课程设计依据仍以对应 Markdown 文档为准。 |
| Lesson JSON 模板 | [`content/templates/lesson-template.json`](content/templates/lesson-template.json) | 为所有场景复用的标准课程配置模板，保留完整字段和空值，不写死具体餐厅内容。 |
| 餐厅 Lesson 1 配置 | [`content/restaurant/lesson-01/lesson.json`](content/restaurant/lesson-01/lesson.json) | 保存餐厅 Lesson 1 可供程序读取的课程配置。 |
| 餐厅原课程配置 | [`content/restaurant/lesson-02/`](content/restaurant/lesson-02/)–[`lesson-05/`](content/restaurant/lesson-05/) | 稳定内部 ID `lesson_0002`–`lesson_0005`；扩展排序后分别显示为当前 Lesson 4、6、8、9，结构仍包含 Scene、Recognition、Spelling、Roleplay 和 Summary。 |
| 餐厅新增课程配置 | [`content/restaurant/lesson-06/`](content/restaurant/lesson-06/)–[`lesson-10/`](content/restaurant/lesson-10/) | 保存稳定内部 ID `lesson_0006`–`lesson_0010`；当前分别显示为 Lesson 2、3、5、7、10。每课含 7 词、7 题拼写、四任务 Roleplay 和 Summary。 |
| 餐厅 10 课正式场景底图 | [`assets/images/scenes/`](assets/images/scenes/) | 保存所有餐厅课程的 1672×941 干净插画底图；新增 `lesson-02-reservation.png`、`lesson-03-menu-needs.png`、`lesson-05-doneness.png`、`lesson-07-service.png` 和 `lesson-10-challenge.png`，无内嵌学习标签。 |
| 餐厅 Lesson 2 音频 | [`assets/audio/restaurant/lesson-02/`](assets/audio/restaurant/lesson-02/) | 保存 Lesson 2 的 7 个目标词发音和 7 个 Spelling 完整句子音频。 |
| 学习引擎通用规则 | [`config/learning-engine-rules.json`](config/learning-engine-rules.json) | 保存跨课程复用的任务判断、重试、恢复和技术异常处理规则。 |
| 用户学习结果模板 | [`data/schemas/lesson-result-template.json`](data/schemas/lesson-result-template.json) | 保存某个用户完成某课后的结果结构，包括课程状态、任务结果、能力表现、错误记录、复习内容和下一步建议；与 `lesson.json` 完全分离。 |
| Summary 展示规则 | [`docs/产品规格/Summary展示规则.md`](docs/产品规格/Summary展示规则.md) | 定义 Summary 如何读取 `lesson_result`，展示课程状态、现实任务、词汇、拼写、AI 交流反馈、复习内容和下一步建议。 |
| Summary 状态示例 | [`docs/产品规格/Summary状态示例.md`](docs/产品规格/Summary状态示例.md) | 提供 Restaurant Lesson 1 在 `fully_completed`、`passed`、`not_passed` 和 `interrupted` 状态下的用户反馈展示示例。 |
| 错误反馈数据规范 | [`docs/产品规格/错误反馈数据规范.md`](docs/产品规格/错误反馈数据规范.md) | 定义统一错误对象、错误类型与来源、严重程度、复习引用及 Summary 错误反馈展示规则。 |
| 错误生成规则规范 | [`docs/产品规格/错误生成规则规范.md`](docs/产品规格/错误生成规则规范.md) | 定义 AI 何时生成错误记录、错误分类、严重程度、复习判断及其与任务结果的分离关系。 |
| 用户结果生命周期规范 | [`docs/产品规格/用户结果生命周期规范.md`](docs/产品规格/用户结果生命周期规范.md) | 定义学习记录从开始、自动保存、中断、恢复到完成及历史保留的生命周期规则。 |
| Restaurant Lesson 1 MVP 验收标准 | [`docs/验收标准/restaurant-lesson01-mvp-checklist.md`](docs/验收标准/restaurant-lesson01-mvp-checklist.md) | 验收 Restaurant Lesson 1 的课程流程、五个模块、热点目标对应关系、AI 任务状态机、错误处理、Summary、数据分离和视觉约束。 |
| Restaurant Lesson 1 Roleplay 测试标准 | [`docs/测试标准/restaurant-lesson01-roleplay-test-cases.md`](docs/测试标准/restaurant-lesson01-roleplay-test-cases.md) | 定义 AI Roleplay 的正常流程、多答案、语义判断、三次尝试、技术异常和完成状态测试案例。 |
| Roleplay 语义测试集 | [`docs/测试标准/Roleplay语义测试集.md`](docs/测试标准/Roleplay语义测试集.md) | 验证 Restaurant Lesson 1 四项任务的 AI 结构化语义输出、课程配置规则与 Task State Machine 匹配，共 20 个案例。 |
| Roleplay 语义测试结果 | [`docs/测试标准/Roleplay语义测试结果.md`](docs/测试标准/Roleplay语义测试结果.md) | 记录语义测试集经独立 AI fixture 层与现有 Task State Machine 自动验证后的逐案例结果。 |
| 真实 AI 语义验收报告 | [`docs/测试标准/真实AI语义验收报告.md`](docs/测试标准/真实AI语义验收报告.md) | 记录20个 Restaurant Lesson 1 案例经真实 `/api/ai/analyze`、Validator 和 Task State Machine 后的实际输出、对比与准确率。 |
| Roleplay 异常表达测试集 | [`docs/测试标准/Roleplay异常表达测试集.md`](docs/测试标准/Roleplay异常表达测试集.md) | 定义拼写错误、中文式英语、极短、不完整、多余信息和跑题表达在真实 AI、语言反馈及 Task State Machine 中的24个预期案例。 |
| Roleplay 异常表达测试结果 | [`docs/测试标准/Roleplay异常表达测试结果.md`](docs/测试标准/Roleplay异常表达测试结果.md) | 记录24个异常表达案例经真实 DeepSeek、Validator 和 Task State Machine 后的实际语义、任务、语言反馈与分类通过情况。 |
| V1.0 AI 链路最终回归报告 | [`docs/测试标准/AI链路最终回归报告.md`](docs/测试标准/AI链路最终回归报告.md) | 验收用户输入经 AI Service、Interpretation Policy、Validator、Task State Machine 到 `lesson_result` 的完整链路，并确认进入语音开发阶段的条件。 |
| MVP 开发任务拆分 | [`docs/开发规划/MVP开发任务拆分.md`](docs/开发规划/MVP开发任务拆分.md) | 定义 Restaurant Lesson 1 MVP 的开发顺序、任务边界、验收依据和第三阶段准备范围。 |
| MVP 技术架构设计 | [`docs/开发规划/MVP技术架构设计.md`](docs/开发规划/MVP技术架构设计.md) | 定义 React + Vite MVP 方向、目录职责、数据读取、流程控制、AI 边界、音频和用户结果保存方案。 |
| MVP 接口边界与数据流规范 | [`docs/开发规划/MVP接口边界与数据流规范.md`](docs/开发规划/MVP接口边界与数据流规范.md) | 定义页面、Learning Engine、AI Service、Task State Machine、课程配置和用户结果存储之间的职责与数据流。 |
| MVP 模块接口字段规范 | [`docs/开发规划/MVP模块接口字段规范.md`](docs/开发规划/MVP模块接口字段规范.md) | 定义 Scene、Recognition、Spelling、Roleplay、Summary 和 Learning Engine 的输入、输出及错误数据责任。 |
| Roleplay AI 后端说明 | [`server/README.md`](server/README.md) | 说明 `/api/ai/analyze` 后端结构、OpenAI Responses API 调用、环境变量以及 Mock/Real 本地运行方式。 |
| UI 原型实现规则 | [`docs/开发规范/UI原型实现规则.md`](docs/开发规范/UI原型实现规则.md) | 定义原型驱动开发及 Scene 视觉锚点要求：React 实现真实交互，标签必须对应真实目标，禁止整图替代、坐标硬编码或随意摆放。 |
| MVP 视觉还原优先级 | [`docs/开发规范/MVP视觉还原优先级.md`](docs/开发规范/MVP视觉还原优先级.md) | 定义 MVP 的原型视觉还原边界、必须保留的页面结构与交互、暂不实现的非课程核心元素，以及中文界面与英文学习内容的语言规则。 |

## 后续维护

### Restaurant 当前课程顺序

| 显示顺序 | 稳定内部 ID | 配置路径 | 课程内容 |
|---:|---|---|---|
| 1 | `lesson_0001` | [`content/restaurant/lesson-01/lesson.json`](content/restaurant/lesson-01/lesson.json) | 入店、人数、座位与菜单 |
| 2 | `lesson_0006` | [`content/restaurant/lesson-06/lesson.json`](content/restaurant/lesson-06/lesson.json) | 预约、排队与等位 |
| 3 | `lesson_0007` | [`content/restaurant/lesson-07/lesson.json`](content/restaurant/lesson-07/lesson.json) | 菜单、推荐与饮食需求 |
| 4 | `lesson_0002` | [`content/restaurant/lesson-02/lesson.json`](content/restaurant/lesson-02/lesson.json) | 基础点餐 |
| 5 | `lesson_0008` | [`content/restaurant/lesson-08/lesson.json`](content/restaurant/lesson-08/lesson.json) | 数量、熟度与售罄 |
| 6 | `lesson_0003` | [`content/restaurant/lesson-03/lesson.json`](content/restaurant/lesson-03/lesson.json) | 修改订单 |
| 7 | `lesson_0009` | [`content/restaurant/lesson-09/lesson.json`](content/restaurant/lesson-09/lesson.json) | 用餐中服务与打包 |
| 8 | `lesson_0004` | [`content/restaurant/lesson-04/lesson.json`](content/restaurant/lesson-04/lesson.json) | 餐品问题处理 |
| 9 | `lesson_0005` | [`content/restaurant/lesson-05/lesson.json`](content/restaurant/lesson-05/lesson.json) | 结账离店 |
| 10 | `lesson_0010` | [`content/restaurant/lesson-10/lesson.json`](content/restaurant/lesson-10/lesson.json) | 全流程综合挑战 |

课程顺序由 [`src/data/productCatalog.js`](src/data/productCatalog.js) 与 [`src/data/lessonLoader.js`](src/data/lessonLoader.js) 共同维护。稳定内部 ID 不因显示顺序调整而重写，以避免历史 attempt 和用户结果失去关联。

后续课程设计内容继续追加到 [`docs/课程设计/餐厅第1课设计.md`](docs/课程设计/餐厅第1课设计.md)；新增课程时在同一目录建立对应课程文档，并更新本索引。不得在项目外建立平行产品文档。

Markdown 文档保存产品规则、设计原因和行为规范；JSON 文件保存程序可读取的课程配置；用户学习结果必须独立保存，不写入课程配置 JSON。

当前未发现重复产品文档、命名混乱或多个旧版本并存；本索引建立前项目没有完整产品文档。本次仅建立统一目录，不删除任何文件。

## 当前素材索引

### 产品主页与场景课程路径原型

| 文件 | 用途 |
|---|---|
| [`assets/images/prototype/00-product-home-page.png`](assets/images/prototype/00-product-home-page.png) | 产品级多场景主页原型；提供继续当前学习、选择生活场景和查看总体学习信息的入口，适配未来扩展更多场景。 |
| [`assets/images/prototype/restaurant-course-path-page.png`](assets/images/prototype/restaurant-course-path-page.png) | Restaurant 场景内部课程路径的早期五课视觉原型；当前运行页已按同一结构扩展到 Lesson 1–10，不承担产品总主页职责。 |

### 五张页面原型图

| 文件 | 用途 |
|---|---|
| [`assets/images/prototype/01-vocabulary-page.png`](assets/images/prototype/01-vocabulary-page.png) | 场景词汇学习页的唯一视觉参考。 |
| [`assets/images/prototype/02-recognition-page.png`](assets/images/prototype/02-recognition-page.png) | 认词确认页的唯一视觉参考。 |
| [`assets/images/prototype/03-spelling-page.png`](assets/images/prototype/03-spelling-page.png) | 对话拼写练习页的唯一视觉参考。 |
| [`assets/images/prototype/04-roleplay-page.png`](assets/images/prototype/04-roleplay-page.png) | AI 场景对话页的唯一视觉参考。 |
| [`assets/images/prototype/05-summary-page.png`](assets/images/prototype/05-summary-page.png) | 本课总结页的唯一视觉参考。 |

五张原型图共同构成当前 UI 开发的唯一视觉参考；不得自行重新设计布局、增加未经确认元素、改变暖色卡通风格、合并五个页面，或在场景词汇页加入对话内容。

### Restaurant Lesson 2 五页原型

| 文件 | 用途 |
|---|---|
| [`assets/images/prototype/restaurant-lesson-02/01-vocabulary-page.png`](assets/images/prototype/restaurant-lesson-02/01-vocabulary-page.png) | Lesson 2 场景词汇学习页视觉标准，展示 7 个点餐场景词。 |
| [`assets/images/prototype/restaurant-lesson-02/02-recognition-page.png`](assets/images/prototype/restaurant-lesson-02/02-recognition-page.png) | Lesson 2 认词确认页视觉标准，展示 7 题和外部干扰词。 |
| [`assets/images/prototype/restaurant-lesson-02/03-spelling-page.png`](assets/images/prototype/restaurant-lesson-02/03-spelling-page.png) | Lesson 2 对话拼写页视觉标准，仅展示当前一道填空。 |
| [`assets/images/prototype/restaurant-lesson-02/04-roleplay-page.png`](assets/images/prototype/restaurant-lesson-02/04-roleplay-page.png) | Lesson 2 AI 场景对话页视觉标准，包含中文意图提示与四项任务。 |
| [`assets/images/prototype/restaurant-lesson-02/05-summary-page.png`](assets/images/prototype/restaurant-lesson-02/05-summary-page.png) | Lesson 2 总结页视觉标准，以任务完成和学习反馈为主，不显示分数或排名。 |

以上五张图片由内置 `imagegen` 生成并已做视觉一致性检查，现作为 Restaurant Lesson 2 的开发视觉标准；`drafts/` 仅保存生成过程中的未采用版本，不用于开发。

### Restaurant 早期 Lesson 3–5 五页开发原型

以下三个目录均按统一文件名保存五页原型：`01-vocabulary-page.png`（场景词汇）、`02-recognition-page.png`（认词确认）、`03-spelling-page.png`（对话拼写）、`04-roleplay-page.png`（AI 场景对话）、`05-summary-page.png`（课程总结）。

| 目录 | 课程边界 | 用途与状态 |
|---|---|---|
| [`assets/images/prototype/restaurant-lesson-03/`](assets/images/prototype/restaurant-lesson-03/) | 修改点餐要求：去掉内容、增加需求、替换配菜、确认修改。 | 早期 Lesson 3 五页原型；当前课程顺序显示为 Lesson 6。 |
| [`assets/images/prototype/restaurant-lesson-04/`](assets/images/prototype/restaurant-lesson-04/) | 处理点餐问题：说明错误或缺少、请求更换、确认解决。 | 早期 Lesson 4 五页原型；当前课程顺序显示为 Lesson 8。 |
| [`assets/images/prototype/restaurant-lesson-05/`](assets/images/prototype/restaurant-lesson-05/) | 结账离店：请求账单、选择付款、完成付款、接收小票。 | 早期 Lesson 5 五页原型；当前课程顺序显示为 Lesson 9。 |

上述 15 张图片由内置 `imagegen` 生成，并已用于 Lesson 3–5 的 React 页面开发。运行页面仍从对应 `lesson.json` 动态读取目标词、对话句子和任务清单；原型图只作为视觉参考，不能直接替代真实页面。

### 餐厅 Lesson 1 场景底图

| 文件 | 用途 |
|---|---|
| [`assets/images/scenes/lesson-01-entry.png`](assets/images/scenes/lesson-01-entry.png) | 餐厅 Lesson 1 的正式场景底图，尺寸为 1672×941；供场景词汇页使用，文字标签由前端覆盖。 |

该底图当前实际位于 `assets/images/scenes/` 根目录，尚未放入 `assets/images/scenes/restaurant/` 子目录。

### 餐厅基础点餐场景底图

| 文件 | 用途 |
|---|---|
| [`assets/images/scenes/lesson-02-ordering.png`](assets/images/scenes/lesson-02-ordering.png) | 基础点餐课程的正式场景底图，尺寸为 1672×941；扩展排序后用于当前 Lesson 4，所有文字标签由前端覆盖。 |
