// Vocabulary types
export interface VocabularyItem {
  chinese: string;
  pinyin: string;
}

export interface VocabularyCategory {
  roles: VocabularyItem[];
  items: VocabularyItem[];
  environment: VocabularyItem[];
}

export interface VocabularyLibrary {
  [scenario: string]: VocabularyCategory;
}

// Prompt generation types
export interface GeneratePromptInput {
  scenario: string;
  title: string;
}

export interface GeneratePromptOutput {
  prompt: string;
  vocabulary: VocabularyCategory;
}

// Nano Banana Pro API types
export interface CreateTaskInput {
  prompt: string;
  aspect_ratio?: '1:1' | '2:3' | '3:2' | '3:4' | '4:3' | '4:5' | '5:4' | '9:16' | '16:9' | '21:9' | 'auto';
  resolution?: '1K' | '2K' | '4K';
  output_format?: 'png' | 'jpg';
  image_input?: string[];
}

export interface CreateTaskRequest {
  model: string;
  input: CreateTaskInput;
  callBackUrl?: string;
}

export interface CreateTaskResponse {
  code: number;
  msg: string;
  data: {
    taskId: string;
  };
}

export type TaskState = 'waiting' | 'success' | 'fail';

export interface TaskInfoData {
  taskId: string;
  model: string;
  state: TaskState;
  param: string;
  resultJson?: string;
  failCode?: string | null;
  failMsg?: string | null;
  costTime?: number | null;
  completeTime?: number | null;
  createTime: number;
}

export interface TaskInfoResponse {
  code: number;
  msg: string;
  data: TaskInfoData;
}

export interface TaskResult {
  state: TaskState;
  resultUrls?: string[];
  failCode?: string;
  failMsg?: string;
}

// API route types
export interface GenerateRequest {
  scenario: string;
  title: string;
}

export interface GenerateResponse {
  success: boolean;
  message: string;
  taskId?: string;
  imageUrl?: string;
  prompt?: string;
  vocabulary?: VocabularyCategory;
}
