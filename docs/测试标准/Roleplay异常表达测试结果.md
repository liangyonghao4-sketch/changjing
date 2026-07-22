# Restaurant Lesson 1 Roleplay 异常表达测试结果

## 1. 执行信息

- 测试集：`docs/测试标准/Roleplay异常表达测试集.md`
- AI供应商：`deepseek`
- 执行时间：2026-07-15T03:10:14.845Z
- 测试链路：`/api/ai/analyze → AI Interpretation Policy → aiResponseValidator → Task State Machine`
- 案例数：24

## 2. 汇总

| 指标 | 结果 |
| --- | ---: |
| 完整通过 | 24/24 |
| 语义不匹配 | 0 |
| 任务不匹配 | 0 |
| language_feedback不匹配 | 0 |
| 技术失败 | 0 |

## 3. 分类结果

| 类型 | 通过 |
| --- | ---: |
| 拼写错误 | 4/4 |
| 中文式英语 | 4/4 |
| 极短回答 | 4/4 |
| 不完整回答 | 4/4 |
| 多余信息 | 4/4 |
| 跑题回答 | 4/4 |

## 4. 发现的问题

未发现异常。

## 5. 逐案例结果

### AE-01 · 拼写错误

- 用户输入：`Two peple, please.`
- AI实体：`{"people":2}`
- AI意图：`["provide_people_number"]`
- 状态机本次完成：`["task_001"]`
- language_feedback：`[{"type":"wording","severity":"minor","description":"Misspelling of 'people'.","suggestion":"Use 'people' instead of 'peple'.","expected":"people","needs_review":false}]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-02 · 拼写错误

- 用户输入：`I want a tabel, please.`
- AI实体：`{}`
- AI意图：`["request_table"]`
- 状态机本次完成：`["task_002"]`
- language_feedback：`[{"type":"wording","severity":"minor","description":"The word 'tabel' is misspelled.","suggestion":"Use 'table' instead of 'tabel'.","expected":"I want a table, please.","needs_review":false}]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-03 · 拼写错误

- 用户输入：`Thnak you.`
- AI实体：`{}`
- AI意图：`["acknowledge_seating"]`
- 状态机本次完成：`["task_003"]`
- language_feedback：`[{"type":"wording","severity":"minor","description":"The word 'thank' is misspelled as 'thnak'.","suggestion":"Spell it as 'thank'.","expected":"Thank you.","needs_review":false}]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-04 · 拼写错误

- 用户输入：`Perfct, thanks.`
- AI实体：`{}`
- AI意图：`["acknowledge_menu"]`
- 状态机本次完成：`["task_004"]`
- language_feedback：`[{"type":"wording","severity":"minor","description":"The word 'perfect' is misspelled as 'perfct'.","suggestion":"Spell it as 'perfect'.","expected":"Perfect, thanks.","needs_review":false}]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-05 · 中文式英语

- 用户输入：`We two people.`
- AI实体：`{"people":2}`
- AI意图：`["provide_people_number"]`
- 状态机本次完成：`["task_001"]`
- language_feedback：`[{"type":"grammar","severity":"minor","description":"The phrase 'We two people' is missing a verb and article.","suggestion":"Use 'There are two of us' or 'We are two people'.","expected":"There are two of us.","needs_review":false}]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-06 · 中文式英语

- 用户输入：`Give me one table.`
- AI实体：`{}`
- AI意图：`["request_table"]`
- 状态机本次完成：`["task_002"]`
- language_feedback：`[{"type":"wording","severity":"minor","description":"The request is understandable but sounds too direct or uses unnatural word order.","suggestion":"A table for one, please.","expected":"A table for one, please.","needs_review":false}]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-07 · 中文式英语

- 用户输入：`I sit now.`
- AI实体：`{}`
- AI意图：`["acknowledge_seating"]`
- 状态机本次完成：`["task_003"]`
- language_feedback：`[{"type":"natural_expression","severity":"minor","description":"The phrase 'I sit now' is understandable but unnatural. In English, we usually say 'I'll sit now' or 'I'm sitting now'.","suggestion":"Use 'I'll sit now' or 'I'm sitting now'.","expected":"I'll sit now.","needs_review":false}]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-08 · 中文式英语

- 用户输入：`I receive menu, thank you.`
- AI实体：`{}`
- AI意图：`["acknowledge_menu"]`
- 状态机本次完成：`["task_004"]`
- language_feedback：`[{"type":"grammar","severity":"minor","description":"The verb 'receive' is not typically used in this context; 'got' or 'have' is more natural.","suggestion":"I got the menu, thank you.","expected":"I got the menu, thank you.","needs_review":false}]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-09 · 极短回答

- 用户输入：`Two.`
- AI实体：`{"people":2}`
- AI意图：`["provide_people_number"]`
- 状态机本次完成：`["task_001"]`
- language_feedback：`[]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-10 · 极短回答

- 用户输入：`Table.`
- AI实体：`{}`
- AI意图：`["request_table"]`
- 状态机本次完成：`["task_002"]`
- language_feedback：`[]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-11 · 极短回答

- 用户输入：`Okay.`
- AI实体：`{}`
- AI意图：`["acknowledge_seating"]`
- 状态机本次完成：`["task_003"]`
- language_feedback：`[]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-12 · 极短回答

- 用户输入：`Thanks.`
- AI实体：`{}`
- AI意图：`["acknowledge_menu"]`
- 状态机本次完成：`["task_004"]`
- language_feedback：`[]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-13 · 不完整回答

- 用户输入：`There are...`
- AI实体：`{}`
- AI意图：`[]`
- 状态机本次完成：`[]`
- language_feedback：`[{"type":"natural_expression","severity":"minor","description":"The user's input is incomplete and does not convey a clear meaning.","suggestion":"Consider completing the sentence, e.g., 'There are two of us.'","expected":"A complete sentence specifying the number of people.","needs_review":false}]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-14 · 不完整回答

- 用户输入：`Can I have...`
- AI实体：`{}`
- AI意图：`[]`
- 状态机本次完成：`[]`
- language_feedback：`[{"type":"natural_expression","severity":"minor","description":"The phrase 'Can I have...' is incomplete and may sound unnatural in this context.","suggestion":"Consider saying 'Can I have a table?' or 'Can I have a seat?' to complete the request.","expected":"Can I have a table?","needs_review":false}]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-15 · 不完整回答

- 用户输入：`I will...`
- AI实体：`{}`
- AI意图：`[]`
- 状态机本次完成：`[]`
- language_feedback：`[{"type":"natural_expression","severity":"minor","description":"The user's message is incomplete and does not convey a clear meaning.","suggestion":"Consider completing the sentence to express your response to the seating arrangement.","expected":"A complete sentence such as 'I will take this seat, thank you.'","needs_review":false}]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-16 · 不完整回答

- 用户输入：`The menu...`
- AI实体：`{}`
- AI意图：`[]`
- 状态机本次完成：`[]`
- language_feedback：`[{"type":"natural_expression","severity":"minor","description":"The phrase 'The menu...' is incomplete and sounds like a trailing thought.","suggestion":"Say 'Thank you' or 'Here is the menu' to acknowledge receiving the menu.","expected":"Thank you.","needs_review":false}]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-17 · 多余信息

- 用户输入：`Two people, and my friend will arrive later.`
- AI实体：`{"people":2}`
- AI意图：`["provide_people_number"]`
- 状态机本次完成：`["task_001"]`
- language_feedback：`[]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-18 · 多余信息

- 用户输入：`I'd like a table, and we don't need a window seat.`
- AI实体：`{}`
- AI意图：`["request_table"]`
- 状态机本次完成：`["task_002"]`
- language_feedback：`[]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-19 · 多余信息

- 用户输入：`Okay, I'll sit here while my friend parks the car.`
- AI实体：`{}`
- AI意图：`["acknowledge_seating"]`
- 状态机本次完成：`["task_003"]`
- language_feedback：`[]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-20 · 多余信息

- 用户输入：`Thanks, the menu looks nice and I like the pictures.`
- AI实体：`{}`
- AI意图：`["acknowledge_menu"]`
- 状态机本次完成：`["task_004"]`
- language_feedback：`[]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-21 · 跑题回答

- 用户输入：`It's raining outside.`
- AI实体：`{}`
- AI意图：`[]`
- 状态机本次完成：`[]`
- language_feedback：`[]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-22 · 跑题回答

- 用户输入：`I like cooking at home.`
- AI实体：`{}`
- AI意图：`[]`
- 状态机本次完成：`[]`
- language_feedback：`[]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-23 · 跑题回答

- 用户输入：`Where is the train station?`
- AI实体：`{}`
- AI意图：`[]`
- 状态机本次完成：`[]`
- language_feedback：`[]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

### AE-24 · 跑题回答

- 用户输入：`My phone battery is low.`
- AI实体：`{}`
- AI意图：`[]`
- 状态机本次完成：`[]`
- language_feedback：`[]`
- 语义匹配：通过
- 任务匹配：通过
- 反馈匹配：通过
- 结论：通过

