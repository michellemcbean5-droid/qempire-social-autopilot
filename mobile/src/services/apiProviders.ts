/**
 * Q-Empire multi-provider AI layer.
 *
 * One config-driven service for 10 AI providers. API keys are NEVER
 * hardcoded: they are read at runtime from the Expo config `extra`
 * block (`extra.aiProviders.<id>` or `extra.<ENV_KEY>`) or from the
 * process environment. The shipped app.json contains only empty
 * placeholders, so out of the box no provider is "configured" and the
 * app falls back to the on-device Magic engine (see aiContent.ts).
 */

import Constants from 'expo-constants';

export type ProviderId =
  | 'openai'
  | 'anthropic'
  | 'gemini'
  | 'mistral'
  | 'groq'
  | 'deepseek'
  | 'cohere'
  | 'huggingface'
  | 'stability'
  | 'replicate';

export type ProviderCapability = 'chat' | 'image';

export interface ApiProviderConfig {
  id: ProviderId;
  name: string;
  baseUrl: string;
  defaultModel: string;
  /** Name of the env / expo-extra key that carries this provider's API key. */
  envKey: string;
  capabilities: ProviderCapability[];
  docsUrl: string;
}

export const AI_PROVIDERS: Record<ProviderId, ApiProviderConfig> = {
  openai: {
    id: 'openai',
    name: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    envKey: 'OPENAI_API_KEY',
    capabilities: ['chat', 'image'],
    docsUrl: 'https://platform.openai.com/docs',
  },
  anthropic: {
    id: 'anthropic',
    name: 'Anthropic Claude',
    baseUrl: 'https://api.anthropic.com',
    defaultModel: 'claude-3-5-haiku-latest',
    envKey: 'ANTHROPIC_API_KEY',
    capabilities: ['chat'],
    docsUrl: 'https://docs.anthropic.com',
  },
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    baseUrl: 'https://generativelanguage.googleapis.com',
    defaultModel: 'gemini-1.5-flash',
    envKey: 'GEMINI_API_KEY',
    capabilities: ['chat', 'image'],
    docsUrl: 'https://ai.google.dev/gemini-api/docs',
  },
  mistral: {
    id: 'mistral',
    name: 'Mistral AI',
    baseUrl: 'https://api.mistral.ai/v1',
    defaultModel: 'mistral-small-latest',
    envKey: 'MISTRAL_API_KEY',
    capabilities: ['chat'],
    docsUrl: 'https://docs.mistral.ai',
  },
  groq: {
    id: 'groq',
    name: 'Groq',
    baseUrl: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    envKey: 'GROQ_API_KEY',
    capabilities: ['chat'],
    docsUrl: 'https://console.groq.com/docs',
  },
  deepseek: {
    id: 'deepseek',
    name: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com',
    defaultModel: 'deepseek-chat',
    envKey: 'DEEPSEEK_API_KEY',
    capabilities: ['chat'],
    docsUrl: 'https://api-docs.deepseek.com',
  },
  cohere: {
    id: 'cohere',
    name: 'Cohere',
    baseUrl: 'https://api.cohere.com',
    defaultModel: 'command-r-plus',
    envKey: 'COHERE_API_KEY',
    capabilities: ['chat'],
    docsUrl: 'https://docs.cohere.com',
  },
  huggingface: {
    id: 'huggingface',
    name: 'Hugging Face',
    baseUrl: 'https://api-inference.huggingface.co',
    defaultModel: 'mistralai/Mistral-7B-Instruct-v0.3',
    envKey: 'HUGGINGFACE_API_KEY',
    capabilities: ['chat', 'image'],
    docsUrl: 'https://huggingface.co/docs/api-inference',
  },
  stability: {
    id: 'stability',
    name: 'Stability AI',
    baseUrl: 'https://api.stability.ai',
    defaultModel: 'stable-image-core',
    envKey: 'STABILITY_API_KEY',
    capabilities: ['image'],
    docsUrl: 'https://platform.stability.ai/docs',
  },
  replicate: {
    id: 'replicate',
    name: 'Replicate',
    baseUrl: 'https://api.replicate.com/v1',
    defaultModel: 'black-forest-labs/flux-schnell',
    envKey: 'REPLICATE_API_KEY',
    capabilities: ['image'],
    docsUrl: 'https://replicate.com/docs',
  },
};

export const PROVIDER_IDS = Object.keys(AI_PROVIDERS) as ProviderId[];

/** Order in which chat providers are attempted by generateAIText. */
export const CHAT_PROVIDER_PREFERENCE: ProviderId[] = [
  'openai',
  'anthropic',
  'gemini',
  'mistral',
  'groq',
  'deepseek',
  'cohere',
  'huggingface',
];

export class ApiProviderError extends Error {
  providerId?: ProviderId;
  status?: number;
  constructor(message: string, providerId?: ProviderId, status?: number) {
    super(message);
    this.name = 'ApiProviderError';
    this.providerId = providerId;
    this.status = status;
  }
}

export class NoProviderConfiguredError extends ApiProviderError {
  constructor(capability: ProviderCapability = 'chat') {
    super(`No AI provider with the "${capability}" capability has an API key configured`);
    this.name = 'NoProviderConfiguredError';
  }
}

export class ProviderCapabilityError extends ApiProviderError {
  constructor(providerId: ProviderId, capability: ProviderCapability) {
    super(`Provider "${providerId}" does not support "${capability}"`, providerId);
    this.name = 'ProviderCapabilityError';
  }
}

export function getProvider(id: ProviderId): ApiProviderConfig {
  const config = AI_PROVIDERS[id];
  if (!config) {
    throw new ApiProviderError(`Unknown AI provider: ${String(id)}`);
  }
  return config;
}

export function listProviders(): ApiProviderConfig[] {
  return PROVIDER_IDS.map(id => AI_PROVIDERS[id]);
}

/**
 * Resolve a provider's API key. Sources, in order:
 *  1. expoConfig.extra.aiProviders[<id>]
 *  2. expoConfig.extra[<ENV_KEY>]
 *  3. process.env[<ENV_KEY>]
 * Returns '' when nothing is configured — keys are never hardcoded.
 */
export function getProviderApiKey(id: ProviderId): string {
  const config = getProvider(id);
  const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, unknown>;
  const nested = extra.aiProviders as Record<string, unknown> | undefined;
  const fromNested = nested?.[id];
  if (typeof fromNested === 'string' && fromNested.trim().length > 0) {
    return fromNested.trim();
  }
  const fromExtra = extra[config.envKey];
  if (typeof fromExtra === 'string' && fromExtra.trim().length > 0) {
    return fromExtra.trim();
  }
  const env = typeof process !== 'undefined' ? process.env : undefined;
  const fromEnv = env?.[config.envKey];
  if (typeof fromEnv === 'string' && fromEnv.trim().length > 0) {
    return fromEnv.trim();
  }
  return '';
}

export function isProviderConfigured(id: ProviderId): boolean {
  return getProviderApiKey(id).length > 0;
}

export function getConfiguredProviders(capability?: ProviderCapability): ApiProviderConfig[] {
  return listProviders().filter(
    p =>
      isProviderConfigured(p.id) &&
      (!capability || p.capabilities.includes(capability))
  );
}

export function isAnyChatProviderConfigured(): boolean {
  return getConfiguredProviders('chat').length > 0;
}

// ---------------------------------------------------------------------------
// Chat request/response shaping (pure functions — unit tested)
// ---------------------------------------------------------------------------

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

export interface BuiltRequest {
  url: string;
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

export function buildChatRequest(
  config: ApiProviderConfig,
  apiKey: string,
  messages: ChatMessage[],
  options: ChatOptions = {}
): BuiltRequest {
  const model = options.model ?? config.defaultModel;
  const temperature = options.temperature ?? 0.7;
  const maxTokens = options.maxTokens ?? 1024;

  switch (config.id) {
    case 'anthropic': {
      const system = messages
        .filter(m => m.role === 'system')
        .map(m => m.content)
        .join('\n');
      const body: Record<string, unknown> = {
        model,
        max_tokens: maxTokens,
        temperature,
        messages: messages
          .filter(m => m.role !== 'system')
          .map(m => ({ role: m.role, content: m.content })),
      };
      if (system) body.system = system;
      return {
        url: `${config.baseUrl}/v1/messages`,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body,
      };
    }
    case 'gemini': {
      const system = messages
        .filter(m => m.role === 'system')
        .map(m => m.content)
        .join('\n');
      const body: Record<string, unknown> = {
        contents: messages
          .filter(m => m.role !== 'system')
          .map(m => ({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
          })),
        generationConfig: { temperature, maxOutputTokens: maxTokens },
      };
      if (system) body.systemInstruction = { parts: [{ text: system }] };
      return {
        url: `${config.baseUrl}/v1beta/models/${model}:generateContent`,
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body,
      };
    }
    case 'cohere':
      return {
        url: `${config.baseUrl}/v2/chat`,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: {
          model,
          temperature,
          messages: messages.map(m => ({ role: m.role, content: m.content })),
        },
      };
    case 'huggingface': {
      const prompt = messages.map(m => `${m.role}: ${m.content}`).join('\n');
      return {
        url: `${config.baseUrl}/models/${model}`,
        headers: {
          'Content-Type': 'application/json',
          ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
        },
        body: {
          inputs: prompt,
          parameters: {
            max_new_tokens: maxTokens,
            temperature,
            return_full_text: false,
          },
          options: { wait_for_model: true },
        },
      };
    }
    default:
      // OpenAI-compatible: openai, mistral, groq, deepseek
      return {
        url: `${config.baseUrl}/chat/completions`,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: {
          model,
          temperature,
          max_tokens: maxTokens,
          messages: messages.map(m => ({ role: m.role, content: m.content })),
        },
      };
  }
}

export function parseChatResponse(config: ApiProviderConfig, json: unknown): string {
  const data = json as Record<string, any>;
  let text = '';
  switch (config.id) {
    case 'anthropic': {
      const parts = Array.isArray(data?.content) ? data.content : [];
      text = parts
        .filter((p: any) => p?.type === 'text' && typeof p.text === 'string')
        .map((p: any) => p.text)
        .join('');
      break;
    }
    case 'gemini': {
      const parts = data?.candidates?.[0]?.content?.parts;
      if (Array.isArray(parts)) {
        text = parts
          .map((p: any) => (typeof p?.text === 'string' ? p.text : ''))
          .join('');
      }
      break;
    }
    case 'cohere': {
      const parts = data?.message?.content;
      if (Array.isArray(parts)) {
        text = parts
          .filter((p: any) => p?.type === 'text' && typeof p.text === 'string')
          .map((p: any) => p.text)
          .join('');
      } else if (typeof data?.text === 'string') {
        text = data.text;
      }
      break;
    }
    case 'huggingface': {
      const first = Array.isArray(data) ? data[0] : data;
      if (typeof first?.generated_text === 'string') {
        text = first.generated_text;
      }
      break;
    }
    default: {
      const choice = data?.choices?.[0];
      if (typeof choice?.message?.content === 'string') {
        text = choice.message.content;
      } else if (typeof choice?.text === 'string') {
        text = choice.text;
      }
      break;
    }
  }
  if (!text.trim()) {
    throw new ApiProviderError(
      `Provider "${config.id}" returned an empty or unexpected response`,
      config.id
    );
  }
  return text.trim();
}

// ---------------------------------------------------------------------------
// Network calls
// ---------------------------------------------------------------------------

const DEFAULT_TIMEOUT_MS = 30000;

/** fetch with an AbortController timeout so a hung provider can't stall the UI. */
export async function fetchWithTimeout(
  url: string,
  init: RequestInit = {},
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function chatCompletion(
  providerId: ProviderId,
  messages: ChatMessage[],
  options: ChatOptions & { timeoutMs?: number } = {}
): Promise<string> {
  const config = getProvider(providerId);
  if (!config.capabilities.includes('chat')) {
    throw new ProviderCapabilityError(providerId, 'chat');
  }
  const apiKey = getProviderApiKey(providerId);
  if (!apiKey) {
    throw new ApiProviderError(
      `Provider "${providerId}" has no API key configured (${config.envKey})`,
      providerId
    );
  }
  const request = buildChatRequest(config, apiKey, messages, options);
  const response = await fetchWithTimeout(
    request.url,
    {
      method: 'POST',
      headers: request.headers,
      body: JSON.stringify(request.body),
    },
    options.timeoutMs
  );
  if (!response.ok) {
    const errorText = await response.text().catch(() => '');
    throw new ApiProviderError(
      `Provider "${providerId}" request failed (${response.status}): ${errorText.slice(0, 200)}`,
      providerId,
      response.status
    );
  }
  const json = await response.json();
  return parseChatResponse(config, json);
}

export interface AITextResult {
  text: string;
  providerId: ProviderId;
}

/**
 * Generate text with the first configured chat provider that answers.
 * Providers are tried in CHAT_PROVIDER_PREFERENCE order; a failure on
 * one falls through to the next. Throws NoProviderConfiguredError when
 * no chat provider has a key — callers fall back to on-device Magic.
 */
export async function generateAIText(
  prompt: string,
  options: ChatOptions & { system?: string; timeoutMs?: number } = {}
): Promise<AITextResult> {
  const configured = CHAT_PROVIDER_PREFERENCE.filter(
    id => AI_PROVIDERS[id].capabilities.includes('chat') && isProviderConfigured(id)
  );
  if (configured.length === 0) {
    throw new NoProviderConfiguredError('chat');
  }
  const messages: ChatMessage[] = [
    ...(options.system ? [{ role: 'system' as const, content: options.system }] : []),
    { role: 'user' as const, content: prompt },
  ];
  let lastError: unknown = null;
  for (const providerId of configured) {
    try {
      const text = await chatCompletion(providerId, messages, options);
      return { text, providerId };
    } catch (error) {
      lastError = error;
    }
  }
  throw new ApiProviderError(
    `All configured AI providers failed: ${
      lastError instanceof Error ? lastError.message : String(lastError)
    }`
  );
}

export interface ImageResult {
  providerId: ProviderId;
  /** Remote URL of the generated image (Replicate). */
  url?: string;
  /** Raw image bytes (Stability returns the image directly). */
  blob?: Blob;
}

/** Generate an image with an image-capable provider (Stability / Replicate). */
export async function generateImage(
  providerId: ProviderId,
  prompt: string,
  options: { timeoutMs?: number } = {}
): Promise<ImageResult> {
  const config = getProvider(providerId);
  if (!config.capabilities.includes('image')) {
    throw new ProviderCapabilityError(providerId, 'image');
  }
  const apiKey = getProviderApiKey(providerId);
  if (!apiKey) {
    throw new ApiProviderError(
      `Provider "${providerId}" has no API key configured (${config.envKey})`,
      providerId
    );
  }

  if (providerId === 'stability') {
    const form = new FormData();
    form.append('prompt', prompt);
    form.append('output_format', 'png');
    const response = await fetchWithTimeout(
      `${config.baseUrl}/v2beta/stable-image/generate/core`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, Accept: 'image/*' },
        body: form as unknown as BodyInit,
      },
      options.timeoutMs
    );
    if (!response.ok) {
      throw new ApiProviderError(
        `Stability request failed (${response.status})`,
        providerId,
        response.status
      );
    }
    return { providerId, blob: await response.blob() };
  }

  if (providerId === 'replicate') {
    const response = await fetchWithTimeout(
      `${config.baseUrl}/models/${config.defaultModel}/predictions`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
          Prefer: 'wait',
        },
        body: JSON.stringify({ input: { prompt } }),
      },
      options.timeoutMs
    );
    if (!response.ok) {
      throw new ApiProviderError(
        `Replicate request failed (${response.status})`,
        providerId,
        response.status
      );
    }
    const json = (await response.json()) as Record<string, any>;
    const output = json?.output;
    const url = Array.isArray(output) ? output[0] : output;
    if (typeof url !== 'string' || !url) {
      throw new ApiProviderError('Replicate returned no image output', providerId);
    }
    return { providerId, url };
  }

  // Other image-capable providers (OpenAI/Gemini/HF) are config-registered;
  // their image endpoints are not wired into this build.
  throw new ProviderCapabilityError(providerId, 'image');
}
