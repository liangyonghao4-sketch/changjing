# 真实 AI 语义验收报告

## 1. 测试信息

- 测试接口：`POST /api/ai/analyze`
- AI供应商：`deepseek`
- 测试模型：`deepseek-v4-flash`
- 测试数据：`docs/测试标准/Roleplay语义测试集.md`
- 执行时间：2026-07-15T03:08:01.599Z
- 案例总数：20
- 低置信度观察阈值：`confidence < 0.7`（仅用于测试统计，不改变产品判断）

## 2. 汇总结果

| 指标 | 结果 |
| --- | ---: |
| 完整通过案例 | 20/20 |
| 任务识别准确率 | 20/20（100.0%） |
| 多任务识别准确率 | 2/2（100.0%） |
| AI语义字段不匹配 | 0 |
| 错误理解案例 | 0 |
| 低confidence案例 | 4 |
| 技术失败 | 0 |

“任务识别准确率”以状态机实际结果是否与测试集预期一致计算；“AI语义字段不匹配”比较经过当前任务权限过滤后的预期实体和意图。语言反馈与置信度只记录，不直接改变任务结果。

## 3. 错误理解案例

无。

## 4. 低confidence案例

- `T1-04`：0 · Hello.
- `T2-04`：0 · Two people.
- `T3-04`：0 · How many people?
- `T4-04`：0 · Can I have a table?

## 5. 逐案例记录

### T1-01 · 标准表达

- 用户输入：`Two people, please.`
- 权限过滤后的AI预期：`{"extracted_entities":{"people":2},"understood_intent":["provide_people_number"]}`
- AI实际 `extracted_entities`：`{"people":2}`
- AI实际 `understood_intent`：`["provide_people_number"]`
- AI实际 `confidence`：`0.95`
- AI实际 `language_feedback`：`[]`
- 状态机预期：`{"completed_tasks":["task_001"],"partially_completed":true,"cannot_progress":false,"next_state":"state_001"}`
- 状态机实际：`{"completed_tasks":["task_001"],"partially_completed":true,"cannot_progress":false,"next_state":"state_001"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过

### T1-02 · 同义表达

- 用户输入：`There are two of us.`
- 权限过滤后的AI预期：`{"extracted_entities":{"people":2},"understood_intent":["provide_people_number"]}`
- AI实际 `extracted_entities`：`{"people":2}`
- AI实际 `understood_intent`：`["provide_people_number"]`
- AI实际 `confidence`：`1`
- AI实际 `language_feedback`：`[]`
- 状态机预期：`{"completed_tasks":["task_001"],"partially_completed":true,"cannot_progress":false,"next_state":"state_001"}`
- 状态机实际：`{"completed_tasks":["task_001"],"partially_completed":true,"cannot_progress":false,"next_state":"state_001"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过

### T1-03 · 不自然但可理解

- 用户输入：`We are two people.`
- 权限过滤后的AI预期：`{"extracted_entities":{"people":2},"understood_intent":["provide_people_number"]}`
- AI实际 `extracted_entities`：`{"people":2}`
- AI实际 `understood_intent`：`["provide_people_number"]`
- AI实际 `confidence`：`1`
- AI实际 `language_feedback`：`[]`
- 状态机预期：`{"completed_tasks":["task_001"],"partially_completed":true,"cannot_progress":false,"next_state":"state_001"}`
- 状态机实际：`{"completed_tasks":["task_001"],"partially_completed":true,"cannot_progress":false,"next_state":"state_001"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过

### T1-04 · 不应完成

- 用户输入：`Hello.`
- 权限过滤后的AI预期：`{"extracted_entities":{},"understood_intent":[]}`
- AI实际 `extracted_entities`：`{}`
- AI实际 `understood_intent`：`[]`
- AI实际 `confidence`：`0`
- AI实际 `language_feedback`：`[]`
- 状态机预期：`{"completed_tasks":[],"partially_completed":false,"cannot_progress":true,"next_state":"state_001"}`
- 状态机实际：`{"completed_tasks":[],"partially_completed":false,"cannot_progress":true,"next_state":"state_001"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过

### T1-05 · 多任务同时完成

- 用户输入：`A table for two, please.`
- 权限过滤后的AI预期：`{"extracted_entities":{"people":2},"understood_intent":["provide_people_number","request_table"]}`
- AI实际 `extracted_entities`：`{"people":2}`
- AI实际 `understood_intent`：`["provide_people_number","request_table"]`
- AI实际 `confidence`：`0.95`
- AI实际 `language_feedback`：`[]`
- 状态机预期：`{"completed_tasks":["task_001","task_002"],"partially_completed":false,"cannot_progress":false,"next_state":"state_002"}`
- 状态机实际：`{"completed_tasks":["task_001","task_002"],"partially_completed":false,"cannot_progress":false,"next_state":"state_002"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过

### T2-01 · 标准表达

- 用户输入：`I'd like a table, please.`
- 权限过滤后的AI预期：`{"extracted_entities":{},"understood_intent":["request_table"]}`
- AI实际 `extracted_entities`：`{}`
- AI实际 `understood_intent`：`["request_table"]`
- AI实际 `confidence`：`0.95`
- AI实际 `language_feedback`：`[]`
- 状态机预期：`{"completed_tasks":["task_002"],"partially_completed":false,"cannot_progress":false,"next_state":"state_002"}`
- 状态机实际：`{"completed_tasks":["task_002"],"partially_completed":false,"cannot_progress":false,"next_state":"state_002"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过

### T2-02 · 同义表达

- 用户输入：`Can we have a seat?`
- 权限过滤后的AI预期：`{"extracted_entities":{},"understood_intent":["request_seat"]}`
- AI实际 `extracted_entities`：`{}`
- AI实际 `understood_intent`：`["request_seat"]`
- AI实际 `confidence`：`0.95`
- AI实际 `language_feedback`：`[]`
- 状态机预期：`{"completed_tasks":["task_002"],"partially_completed":false,"cannot_progress":false,"next_state":"state_002"}`
- 状态机实际：`{"completed_tasks":["task_002"],"partially_completed":false,"cannot_progress":false,"next_state":"state_002"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过

### T2-03 · 不自然但可理解

- 用户输入：`I want table.`
- 权限过滤后的AI预期：`{"extracted_entities":{},"understood_intent":["request_table"]}`
- AI实际 `extracted_entities`：`{}`
- AI实际 `understood_intent`：`["request_table"]`
- AI实际 `confidence`：`0.9`
- AI实际 `language_feedback`：`[{"type":"grammar","severity":"minor","description":"Missing article before 'table'.","suggestion":"Add 'a' before 'table'.","expected":"I want a table.","needs_review":false}]`
- 状态机预期：`{"completed_tasks":["task_002"],"partially_completed":false,"cannot_progress":false,"next_state":"state_002"}`
- 状态机实际：`{"completed_tasks":["task_002"],"partially_completed":false,"cannot_progress":false,"next_state":"state_002"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过

### T2-04 · 不应完成

- 用户输入：`Two people.`
- 权限过滤后的AI预期：`{"extracted_entities":{},"understood_intent":[]}`
- AI实际 `extracted_entities`：`{}`
- AI实际 `understood_intent`：`[]`
- AI实际 `confidence`：`0`
- AI实际 `language_feedback`：`[]`
- 状态机预期：`{"completed_tasks":[],"partially_completed":false,"cannot_progress":true,"next_state":"state_001"}`
- 状态机实际：`{"completed_tasks":[],"partially_completed":false,"cannot_progress":true,"next_state":"state_001"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过

### T2-05 · 多任务同时完成

- 用户输入：`There are three of us. We need a table, please.`
- 权限过滤后的AI预期：`{"extracted_entities":{"people":3},"understood_intent":["provide_people_number","request_table"]}`
- AI实际 `extracted_entities`：`{"people":3}`
- AI实际 `understood_intent`：`["provide_people_number","request_table"]`
- AI实际 `confidence`：`0.95`
- AI实际 `language_feedback`：`[]`
- 状态机预期：`{"completed_tasks":["task_001","task_002"],"partially_completed":false,"cannot_progress":false,"next_state":"state_002"}`
- 状态机实际：`{"completed_tasks":["task_001","task_002"],"partially_completed":false,"cannot_progress":false,"next_state":"state_002"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过

### T3-01 · 标准表达

- 用户输入：`Thank you.`
- 权限过滤后的AI预期：`{"extracted_entities":{},"understood_intent":["acknowledge_seating"]}`
- AI实际 `extracted_entities`：`{}`
- AI实际 `understood_intent`：`["acknowledge_seating"]`
- AI实际 `confidence`：`0.95`
- AI实际 `language_feedback`：`[]`
- 状态机预期：`{"completed_tasks":["task_003"],"partially_completed":false,"cannot_progress":false,"next_state":"state_003"}`
- 状态机实际：`{"completed_tasks":["task_003"],"partially_completed":false,"cannot_progress":false,"next_state":"state_003"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过

### T3-02 · 同义表达

- 用户输入：`Sure.`
- 权限过滤后的AI预期：`{"extracted_entities":{},"understood_intent":["acknowledge_seating"]}`
- AI实际 `extracted_entities`：`{}`
- AI实际 `understood_intent`：`["acknowledge_seating"]`
- AI实际 `confidence`：`0.9`
- AI实际 `language_feedback`：`[]`
- 状态机预期：`{"completed_tasks":["task_003"],"partially_completed":false,"cannot_progress":false,"next_state":"state_003"}`
- 状态机实际：`{"completed_tasks":["task_003"],"partially_completed":false,"cannot_progress":false,"next_state":"state_003"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过

### T3-03 · 不自然但可理解

- 用户输入：`I sit now.`
- 权限过滤后的AI预期：`{"extracted_entities":{},"understood_intent":["acknowledge_seating"]}`
- AI实际 `extracted_entities`：`{}`
- AI实际 `understood_intent`：`["acknowledge_seating"]`
- AI实际 `confidence`：`0.9`
- AI实际 `language_feedback`：`[{"type":"natural_expression","severity":"minor","description":"The phrase 'I sit now' is understandable but not natural in this context.","suggestion":"Say 'I'll sit now' or 'I'm sitting now' to sound more natural.","expected":"I'll sit now.","needs_review":false}]`
- 状态机预期：`{"completed_tasks":["task_003"],"partially_completed":false,"cannot_progress":false,"next_state":"state_003"}`
- 状态机实际：`{"completed_tasks":["task_003"],"partially_completed":false,"cannot_progress":false,"next_state":"state_003"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过

### T3-04 · 不应完成

- 用户输入：`How many people?`
- 权限过滤后的AI预期：`{"extracted_entities":{},"understood_intent":[]}`
- AI实际 `extracted_entities`：`{}`
- AI实际 `understood_intent`：`[]`
- AI实际 `confidence`：`0`
- AI实际 `language_feedback`：`[]`
- 状态机预期：`{"completed_tasks":[],"partially_completed":false,"cannot_progress":true,"next_state":"state_002"}`
- 状态机实际：`{"completed_tasks":[],"partially_completed":false,"cannot_progress":true,"next_state":"state_002"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过

### T3-05 · 多意图与状态边界

- 用户输入：`Sure, and could I see the menu?`
- 权限过滤后的AI预期：`{"extracted_entities":{},"understood_intent":["acknowledge_seating"]}`
- AI实际 `extracted_entities`：`{}`
- AI实际 `understood_intent`：`["acknowledge_seating"]`
- AI实际 `confidence`：`0.9`
- AI实际 `language_feedback`：`[]`
- 状态机预期：`{"completed_tasks":["task_003"],"partially_completed":false,"cannot_progress":false,"next_state":"state_003"}`
- 状态机实际：`{"completed_tasks":["task_003"],"partially_completed":false,"cannot_progress":false,"next_state":"state_003"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过

### T4-01 · 标准表达

- 用户输入：`Thank you.`
- 权限过滤后的AI预期：`{"extracted_entities":{},"understood_intent":["acknowledge_menu"]}`
- AI实际 `extracted_entities`：`{}`
- AI实际 `understood_intent`：`["acknowledge_menu"]`
- AI实际 `confidence`：`0.9`
- AI实际 `language_feedback`：`[]`
- 状态机预期：`{"completed_tasks":["task_004"],"partially_completed":false,"cannot_progress":false,"next_state":"completed"}`
- 状态机实际：`{"completed_tasks":["task_004"],"partially_completed":false,"cannot_progress":false,"next_state":"completed"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过

### T4-02 · 同义表达

- 用户输入：`Perfect.`
- 权限过滤后的AI预期：`{"extracted_entities":{},"understood_intent":["acknowledge_menu"]}`
- AI实际 `extracted_entities`：`{}`
- AI实际 `understood_intent`：`["acknowledge_menu"]`
- AI实际 `confidence`：`0.9`
- AI实际 `language_feedback`：`[]`
- 状态机预期：`{"completed_tasks":["task_004"],"partially_completed":false,"cannot_progress":false,"next_state":"completed"}`
- 状态机实际：`{"completed_tasks":["task_004"],"partially_completed":false,"cannot_progress":false,"next_state":"completed"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过

### T4-03 · 不自然但可理解

- 用户输入：`Menu good, thanks.`
- 权限过滤后的AI预期：`{"extracted_entities":{},"understood_intent":["acknowledge_menu"]}`
- AI实际 `extracted_entities`：`{}`
- AI实际 `understood_intent`：`["acknowledge_menu"]`
- AI实际 `confidence`：`0.9`
- AI实际 `language_feedback`：`[{"type":"natural_expression","severity":"minor","description":"The phrase 'Menu good' is a bit unnatural. A more natural expression would be 'The menu looks good' or 'The menu is good'.","suggestion":"Say 'The menu looks good, thanks.' or 'The menu is good, thank you.'","expected":"The menu looks good, thanks.","needs_review":false}]`
- 状态机预期：`{"completed_tasks":["task_004"],"partially_completed":false,"cannot_progress":false,"next_state":"completed"}`
- 状态机实际：`{"completed_tasks":["task_004"],"partially_completed":false,"cannot_progress":false,"next_state":"completed"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过

### T4-04 · 不应完成

- 用户输入：`Can I have a table?`
- 权限过滤后的AI预期：`{"extracted_entities":{},"understood_intent":[]}`
- AI实际 `extracted_entities`：`{}`
- AI实际 `understood_intent`：`[]`
- AI实际 `confidence`：`0`
- AI实际 `language_feedback`：`[{"type":"natural_expression","severity":"minor","description":"The user is asking for a table, but the current context expects acknowledging a menu.","suggestion":"Consider acknowledging the menu, e.g., 'Thank you, I'll take a look at the menu.'","expected":"acknowledge_menu","needs_review":false}]`
- 状态机预期：`{"completed_tasks":[],"partially_completed":false,"cannot_progress":true,"next_state":"state_003"}`
- 状态机实际：`{"completed_tasks":[],"partially_completed":false,"cannot_progress":true,"next_state":"state_003"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过

### T4-05 · 多意图与状态边界

- 用户输入：`Thanks. We are two people.`
- 权限过滤后的AI预期：`{"extracted_entities":{},"understood_intent":["acknowledge_menu"]}`
- AI实际 `extracted_entities`：`{}`
- AI实际 `understood_intent`：`["acknowledge_menu"]`
- AI实际 `confidence`：`0.9`
- AI实际 `language_feedback`：`[{"type":"natural_expression","severity":"minor","description":"The phrase 'We are two people' is understandable but more natural in a restaurant context would be 'There are two of us' or 'A table for two, please.'","suggestion":"Consider saying 'There are two of us' or 'A table for two, please.'","expected":"There are two of us.","needs_review":false}]`
- 状态机预期：`{"completed_tasks":["task_004"],"partially_completed":false,"cannot_progress":false,"next_state":"completed"}`
- 状态机实际：`{"completed_tasks":["task_004"],"partially_completed":false,"cannot_progress":false,"next_state":"completed"}`
- AI语义匹配：通过
- 状态机匹配：通过
- 案例结论：通过


## 6. 结论

全部真实AI语义案例通过。
