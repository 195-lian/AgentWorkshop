export interface ModelConfig {
  provider: LLMProvider;
  model: string;
  apiKey: string;
  baseUrl: string;
  maxTokens: number;
  temperature: number;
}

export type LLMProvider =
  | "anthropic"
  | "openai"
  | "google"
  | "deepseek"
  | "zhipu"
  | "moonshot"
  | "qwen"
  | "baichuan"
  | "siliconflow"
  | "ollama";

export interface Agent {
  id: string;
  name: string;
  roleDescription: string;
  iconName: string;
  provider: LLMProvider;
  model: string;
  apiKey: string;
  baseUrl: string;
  maxTokens: number;
  temperature: number;
}

export type TaskStatus = "pending" | "running" | "completed" | "failed";

export interface SubTask {
  id: string;
  agentName: string;
  description: string;
  status: TaskStatus;
  input: string;
  output: string;
}

export interface CollaborationResult {
  status: TaskStatus;
  plan: string;
  subtasks: SubTask[];
  finalResult: string;
}

export type ProviderCategory = "international" | "domestic" | "local";

interface ProviderMeta {
  name: string;
  models: string[];
  defaultBase: string;
  needsApiKey: boolean;
  category: ProviderCategory;
  openaiCompatible: boolean;
}

export const PROVIDER_INFO: Record<LLMProvider, ProviderMeta> = {
  // 国际
  anthropic: {
    name: "Anthropic (Claude)",
    models: ["claude-opus-4-7", "claude-sonnet-4-6", "claude-haiku-4-5-20251001"],
    defaultBase: "https://api.anthropic.com",
    needsApiKey: true,
    category: "international",
    openaiCompatible: false,
  },
  openai: {
    name: "OpenAI (GPT)",
    models: ["gpt-5.4", "gpt-5.4-mini", "gpt-5.4-nano", "o3", "o4-mini"],
    defaultBase: "https://api.openai.com",
    needsApiKey: true,
    category: "international",
    openaiCompatible: true,
  },
  google: {
    name: "Google (Gemini)",
    models: ["gemini-2.5-pro", "gemini-2.5-flash"],
    defaultBase: "https://generativelanguage.googleapis.com",
    needsApiKey: true,
    category: "international",
    openaiCompatible: false,
  },

  // 国内
  deepseek: {
    name: "DeepSeek",
    models: ["deepseek-chat", "deepseek-reasoner"],
    defaultBase: "https://api.deepseek.com",
    needsApiKey: true,
    category: "domestic",
    openaiCompatible: true,
  },
  zhipu: {
    name: "智谱AI (GLM)",
    models: ["glm-5", "glm-4-plus", "glm-4-flash", "glm-4-long"],
    defaultBase: "https://open.bigmodel.cn/api/paas/v4",
    needsApiKey: true,
    category: "domestic",
    openaiCompatible: true,
  },
  moonshot: {
    name: "月之暗面 (Kimi)",
    models: ["kimi-k2.6", "kimi-k2.5", "moonshot-v1-128k", "moonshot-v1-32k"],
    defaultBase: "https://api.moonshot.cn/v1",
    needsApiKey: true,
    category: "domestic",
    openaiCompatible: true,
  },
  qwen: {
    name: "阿里通义 (Qwen)",
    models: ["qwen3-max", "qwen3.5-plus", "qwen-plus", "qwen-turbo", "qwen-coder-plus"],
    defaultBase: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    needsApiKey: true,
    category: "domestic",
    openaiCompatible: true,
  },
  baichuan: {
    name: "百川智能",
    models: ["Baichuan4", "Baichuan3-Turbo", "Baichuan3-Turbo-128k"],
    defaultBase: "https://api.baichuan-ai.com/v1",
    needsApiKey: true,
    category: "domestic",
    openaiCompatible: true,
  },
  siliconflow: {
    name: "硅基流动 (SiliconFlow)",
    models: [
      "deepseek-ai/DeepSeek-V3",
      "deepseek-ai/DeepSeek-R1",
      "Qwen/Qwen3-235B-A22B",
      "THUDM/glm-5-9b-chat",
    ],
    defaultBase: "https://api.siliconflow.cn/v1",
    needsApiKey: true,
    category: "domestic",
    openaiCompatible: true,
  },

  // 本地
  ollama: {
    name: "Ollama (本地)",
    models: ["llama3", "qwen3", "deepseek-r1", "mistral", "gemma3"],
    defaultBase: "http://localhost:11434",
    needsApiKey: false,
    category: "local",
    openaiCompatible: false,
  },
};

export const PROVIDER_CATEGORIES: { key: ProviderCategory; label: string }[] = [
  { key: "international", label: "国际模型" },
  { key: "domestic", label: "国内模型" },
  { key: "local", label: "本地模型" },
];
