/**
 * Runtime shape documentation for the Lesson configuration loaded from lesson.json.
 * These typedefs document the existing product data contract; they do not change it.
 */

/** @typedef {{scene_name: string, lesson_number: number, title: string}} LessonDisplay */

/** @typedef {{visible: boolean, x: number, y: number}} LabelPosition */

/** @typedef {{word: string, x: number, y: number, width: number, height: number, label_position: LabelPosition}} SceneHotspot */

/** @typedef {{scene_id: string, scene_name: string, description: string, image_path: string|null, image_style: string, image_ratio: string|null, hotspots: SceneHotspot[], visible_words: string[], related_tasks: string[]}} Scene */

/** @typedef {{vocab_id: string, word: string, translation: string, part_of_speech: string, presentation_stage: string, learning_role: string, pronunciation: {accent: string, ipa: string|null, audio_path: string|null}, related_phrases: string[], recognition_required: boolean, spelling_required: boolean}} Vocabulary */

/** @typedef {{mode: string, target_vocab_ids: string[], distractor_words: string[], options_per_question: number, retry_wrong_words_once: boolean, second_wrong_action: string}} Recognition */

/** @typedef {{sentence_id: string, speaker: string, full_sentence: string, blank_sentence: string, answer: string, required?: boolean, audio?: string|null}} SpellingItem */

/** @typedef {{dialogue_id: string, title: string, items: SpellingItem[]}} SpellingDialogue */

/** @typedef {{mode: string, attempt_limit: number, option_provided: boolean, case_sensitive: boolean, dialogues: SpellingDialogue[]}} Spelling */

/** @typedef {{task_id: string, description: string, response_hint_zh?: string, short_hint_zh?: string, required_intents: string[], required_entities: string[], follow_up_prompt?: string, simplified_prompt?: string, completion_conditions: {match_mode: 'any', minimum_matches: number}} RoleplayTaskRule */

/** @typedef {{roleplay_id: string, mode: string, context: string, hint_policy?: object, communication_strategies?: Array<object>, scenario_variables?: object, roles: object, tasks: string[], task_rules: RoleplayTaskRule[], states: Array<object>, evaluation: object, retry_policy: object, completion_prompt?: string}} Roleplay */

/** @typedef {{display_fields: string[]}} Summary */

/** @typedef {{task_objective: string, task_list: Array<object>, success_condition: string}} TaskObjective */

/** @typedef {{level: string, vocabulary_count: number, sentence_complexity: string, dialogue_rounds: number, user_expression_level: string, tolerance_level: string}} Difficulty */

/** @typedef {{schema_version: string, lesson_id: string, display: LessonDisplay, task_objective: TaskObjective, difficulty: Difficulty, content: {scene: Scene, vocabulary: Vocabulary[], recognition: Recognition, spelling: Spelling, roleplay: Roleplay, summary: Summary}, completion_rules: object}} Lesson */

export {}
