/**
 * BYO-key model configuration. The key lives in this browser's localStorage only and is
 * sent as request headers for model-dependent calls; it is never returned by the backend.
 */

export type ModelProviderId =
  | "deepseek"
  | "zhipu"
  | "qwen"
  | "kimi"
  | "qianfan"
  | "minimax"
  | "volc"
  | "spark"
  | "stepfun"
  | "custom";

export type ModelOption = {
  id: string;
  label: string;
  vision: boolean | null;
};

export type ProviderPreset = {
  id: ModelProviderId;
  name: string;
  baseUrl: string;
  models: ModelOption[];
  vision: boolean | null;
};

export type ModelConfig = {
  provider: ModelProviderId | string;
  baseUrl: string;
  model: string;
  apiKey: string;
  vision: boolean | null;
};

const STORAGE_KEY = "super-doctor.model";

export const MODEL_PROVIDERS: ProviderPreset[] = [
  {
    id: "deepseek",
    name: "DeepSeek",
    baseUrl: "https://api.deepseek.com",
    vision: false,
    models: [
      { id: "deepseek-v4-pro", label: "deepseek-v4-pro", vision: false },
      { id: "deepseek-flash", label: "deepseek-flash", vision: false },
    ],
  },
  {
    id: "zhipu",
    name: "智谱 GLM",
    baseUrl: "https://open.bigmodel.cn/api/paas/v4",
    vision: null,
    models: [
      { id: "glm-4.6", label: "glm-4.6", vision: null },
      { id: "glm-4.5-air", label: "glm-4.5-air", vision: null },
    ],
  },
  {
    id: "qwen",
    name: "通义千问",
    baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1",
    vision: null,
    models: [
      { id: "qwen3-max", label: "qwen3-max", vision: null },
      { id: "qwen-plus", label: "qwen-plus", vision: null },
    ],
  },
  {
    id: "kimi",
    name: "月之暗面 Kimi",
    baseUrl: "https://api.moonshot.cn/v1",
    vision: null,
    models: [
      { id: "kimi-k2-0905-preview", label: "kimi-k2-0905-preview", vision: null },
      { id: "moonshot-v1-128k", label: "moonshot-v1-128k", vision: null },
    ],
  },
  {
    id: "qianfan",
    name: "百度千帆",
    baseUrl: "https://qianfan.baidubce.com/v2",
    vision: null,
    models: [
      { id: "ernie-4.5-turbo-128k", label: "ernie-4.5-turbo-128k", vision: null },
      { id: "ernie-x1-turbo-32k", label: "ernie-x1-turbo-32k", vision: null },
    ],
  },
  {
    id: "minimax",
    name: "MiniMax",
    baseUrl: "https://api.minimaxi.com/v1",
    vision: null,
    models: [
      { id: "MiniMax-M2", label: "MiniMax-M2", vision: null },
      { id: "abab6.5s-chat", label: "abab6.5s-chat", vision: null },
    ],
  },
  {
    id: "volc",
    name: "火山方舟（豆包）",
    baseUrl: "https://ark.cn-beijing.volces.com/api/v3",
    vision: null,
    models: [
      { id: "doubao-seed-1.6", label: "doubao-seed-1.6", vision: null },
      { id: "doubao-1.5-pro-32k", label: "doubao-1.5-pro-32k", vision: null },
    ],
  },
  {
    id: "spark",
    name: "讯飞星火",
    baseUrl: "https://spark-api-open.xf-yun.com/v1",
    vision: null,
    models: [
      { id: "4.0Ultra", label: "4.0Ultra", vision: null },
      { id: "generalv3.5", label: "generalv3.5", vision: null },
    ],
  },
  {
    id: "stepfun",
    name: "阶跃星辰",
    baseUrl: "https://api.stepfun.com/v1",
    vision: null,
    models: [
      { id: "step-2-16k", label: "step-2-16k", vision: null },
      { id: "step-1v-8k", label: "step-1v-8k", vision: true },
    ],
  },
  {
    id: "custom",
    name: "自定义 OpenAI 兼容",
    baseUrl: "",
    vision: null,
    models: [],
  },
];

export function providerPreset(id: string): ProviderPreset | undefined {
  return MODEL_PROVIDERS.find((provider) => provider.id === id);
}

export function defaultModelConfig(): ModelConfig {
  const preset = MODEL_PROVIDERS[0];
  return {
    provider: preset.id,
    baseUrl: preset.baseUrl,
    model: preset.models[0]?.id ?? "",
    apiKey: "",
    vision: preset.models[0]?.vision ?? preset.vision,
  };
}

export function loadModelConfig(): ModelConfig | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ModelConfig>;
    if (typeof parsed.apiKey !== "string" || !parsed.apiKey.trim()) return null;
    return {
      provider: typeof parsed.provider === "string" ? parsed.provider : "custom",
      baseUrl: typeof parsed.baseUrl === "string" ? parsed.baseUrl : "",
      model: typeof parsed.model === "string" ? parsed.model : "",
      apiKey: parsed.apiKey,
      vision: parsed.vision === true ? true : parsed.vision === false ? false : null,
    };
  } catch {
    return null;
  }
}

export function saveModelConfig(config: ModelConfig): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
  } catch {
    /* storage can be unavailable in private mode; the key is then not persisted */
  }
}

export function clearModelConfig(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function hasCompleteModelConfig(config: ModelConfig | null = loadModelConfig()): boolean {
  return Boolean(config?.apiKey.trim() && config.baseUrl.trim() && config.model.trim());
}

/** Headers for the handful of endpoints that need a model. Empty without a user key. */
export function modelRequestHeaders(
  config: ModelConfig | null = loadModelConfig(),
): Record<string, string> {
  if (!hasCompleteModelConfig(config) || !config) return {};
  const headers: Record<string, string> = {
    "X-Model-Provider": config.provider,
    "X-Model-Base-URL": config.baseUrl,
    "X-Model-Name": config.model,
    "X-Model-Key": config.apiKey,
  };
  if (config.vision === true) headers["X-Model-Vision"] = "true";
  if (config.vision === false) headers["X-Model-Vision"] = "false";
  return headers;
}

export function maskKey(key: string): string {
  if (!key) return "";
  if (key.length <= 8) return "••••••••";
  return `${key.slice(0, 3)}••••${key.slice(-4)}`;
}

export function validateModelConfig(config: ModelConfig): string | null {
  if (!config.apiKey.trim()) return "请填写 API Key";
  if (!/^https?:\/\/\S+$/i.test(config.baseUrl.trim())) {
    return "Base URL 需要以 http:// 或 https:// 开头";
  }
  if (!config.model.trim()) return "请填写模型名";
  return null;
}
