import Constants from 'expo-constants';
import {
  AI_PROVIDERS,
  PROVIDER_IDS,
  CHAT_PROVIDER_PREFERENCE,
  ApiProviderError,
  NoProviderConfiguredError,
  ProviderCapabilityError,
  buildChatRequest,
  chatCompletion,
  generateAIText,
  generateImage,
  getConfiguredProviders,
  getProvider,
  getProviderApiKey,
  isAnyChatProviderConfigured,
  isProviderConfigured,
  listProviders,
  parseChatResponse,
  ProviderId,
} from '@/services/apiProviders';

const DEFAULT_EXTRA = { eas: { projectId: 'test-project-id' } };

function setExtra(extra: Record<string, unknown>) {
  (Constants as any).expoConfig.extra = extra;
}

function mockFetchJson(json: unknown, ok = true, status = 200) {
  (global.fetch as jest.Mock).mockImplementation(() =>
    Promise.resolve({
      ok,
      status,
      json: () => Promise.resolve(json),
      text: () => Promise.resolve(typeof json === 'string' ? json : JSON.stringify(json)),
      headers: new Headers(),
    })
  );
}

beforeEach(() => {
  setExtra({ ...DEFAULT_EXTRA });
  (global.fetch as jest.Mock).mockReset();
});

afterAll(() => {
  setExtra({ ...DEFAULT_EXTRA });
});

describe('Provider registry', () => {
  it('registers exactly 10 providers with unique ids', () => {
    expect(PROVIDER_IDS).toHaveLength(10);
    expect(new Set(PROVIDER_IDS).size).toBe(10);
    expect(listProviders()).toHaveLength(10);
  });

  it('includes all 10 required providers', () => {
    const expected: ProviderId[] = [
      'openai', 'anthropic', 'gemini', 'mistral', 'groq',
      'deepseek', 'cohere', 'huggingface', 'stability', 'replicate',
    ];
    for (const id of expected) {
      expect(AI_PROVIDERS[id]).toBeDefined();
      expect(AI_PROVIDERS[id].id).toBe(id);
    }
  });

  it('every provider has an https base URL, a default model and an env key name', () => {
    for (const provider of listProviders()) {
      expect(provider.baseUrl).toMatch(/^https:\/\//);
      expect(provider.defaultModel.length).toBeGreaterThan(0);
      expect(provider.envKey).toMatch(/^[A-Z][A-Z0-9_]*$/);
      expect(provider.capabilities.length).toBeGreaterThan(0);
    }
  });

  it('chat preference order only contains chat-capable providers', () => {
    for (const id of CHAT_PROVIDER_PREFERENCE) {
      expect(AI_PROVIDERS[id].capabilities).toContain('chat');
    }
  });

  it('getProvider throws for an unknown provider id', () => {
    expect(() => getProvider('bogus' as ProviderId)).toThrow(ApiProviderError);
  });
});

describe('API key resolution', () => {
  it('no provider is configured by default (keys are never hardcoded)', () => {
    for (const id of PROVIDER_IDS) {
      expect(getProviderApiKey(id)).toBe('');
      expect(isProviderConfigured(id)).toBe(false);
    }
    expect(getConfiguredProviders()).toHaveLength(0);
    expect(isAnyChatProviderConfigured()).toBe(false);
  });

  it('reads keys from expo extra.aiProviders', () => {
    setExtra({ ...DEFAULT_EXTRA, aiProviders: { openai: 'sk-test-123' } });
    expect(getProviderApiKey('openai')).toBe('sk-test-123');
    expect(isProviderConfigured('openai')).toBe(true);
    expect(getConfiguredProviders('chat').map(p => p.id)).toContain('openai');
  });

  it('reads keys from expo extra by env key name', () => {
    setExtra({ ...DEFAULT_EXTRA, ANTHROPIC_API_KEY: 'ant-test' });
    expect(getProviderApiKey('anthropic')).toBe('ant-test');
  });

  it('treats blank placeholder strings as unconfigured', () => {
    setExtra({ ...DEFAULT_EXTRA, aiProviders: { openai: '   ' } });
    expect(isProviderConfigured('openai')).toBe(false);
  });
});

describe('buildChatRequest', () => {
  const messages = [
    { role: 'system' as const, content: 'Be brief.' },
    { role: 'user' as const, content: 'Write a post.' },
  ];

  it('builds an OpenAI-compatible request for openai/mistral/groq/deepseek', () => {
    for (const id of ['openai', 'mistral', 'groq', 'deepseek'] as ProviderId[]) {
      const req = buildChatRequest(AI_PROVIDERS[id], 'key-1', messages);
      expect(req.url).toBe(`${AI_PROVIDERS[id].baseUrl}/chat/completions`);
      expect(req.headers.Authorization).toBe('Bearer key-1');
      expect((req.body as any).model).toBe(AI_PROVIDERS[id].defaultModel);
      expect((req.body as any).messages).toHaveLength(2);
    }
  });

  it('builds an Anthropic request with the system prompt separated', () => {
    const req = buildChatRequest(AI_PROVIDERS.anthropic, 'ant-key', messages);
    expect(req.url).toBe('https://api.anthropic.com/v1/messages');
    expect(req.headers['x-api-key']).toBe('ant-key');
    expect(req.headers['anthropic-version']).toBe('2023-06-01');
    expect((req.body as any).system).toBe('Be brief.');
    expect((req.body as any).messages).toEqual([{ role: 'user', content: 'Write a post.' }]);
    expect((req.body as any).max_tokens).toBeGreaterThan(0);
  });

  it('builds a Gemini request with the model in the URL and mapped roles', () => {
    const req = buildChatRequest(AI_PROVIDERS.gemini, 'gem-key', [
      { role: 'assistant', content: 'Earlier reply' },
      { role: 'user', content: 'Write a post.' },
    ]);
    expect(req.url).toContain('gemini-1.5-flash');
    expect(req.url).toContain(':generateContent');
    expect(req.headers['x-goog-api-key']).toBe('gem-key');
    const contents = (req.body as any).contents;
    expect(contents[0].role).toBe('model');
    expect(contents[1]).toEqual({ role: 'user', parts: [{ text: 'Write a post.' }] });
  });

  it('builds a Cohere v2 chat request', () => {
    const req = buildChatRequest(AI_PROVIDERS.cohere, 'co-key', messages);
    expect(req.url).toBe('https://api.cohere.com/v2/chat');
    expect(req.headers.Authorization).toBe('Bearer co-key');
  });

  it('builds a Hugging Face inference request with a flattened prompt', () => {
    const req = buildChatRequest(AI_PROVIDERS.huggingface, 'hf-key', messages);
    expect(req.url).toContain('https://api-inference.huggingface.co/models/');
    expect(typeof (req.body as any).inputs).toBe('string');
    expect((req.body as any).inputs).toContain('Write a post.');
  });
});

describe('parseChatResponse', () => {
  it('parses OpenAI-compatible responses', () => {
    const text = parseChatResponse(AI_PROVIDERS.openai, {
      choices: [{ message: { content: '  Hello empire  ' } }],
    });
    expect(text).toBe('Hello empire');
  });

  it('parses Anthropic responses', () => {
    const text = parseChatResponse(AI_PROVIDERS.anthropic, {
      content: [
        { type: 'text', text: 'Claude ' },
        { type: 'text', text: 'says hi' },
      ],
    });
    expect(text).toBe('Claude says hi');
  });

  it('parses Gemini responses', () => {
    const text = parseChatResponse(AI_PROVIDERS.gemini, {
      candidates: [{ content: { parts: [{ text: 'Gemini ' }, { text: 'post' }] } }],
    });
    expect(text).toBe('Gemini post');
  });

  it('parses Cohere responses', () => {
    const text = parseChatResponse(AI_PROVIDERS.cohere, {
      message: { content: [{ type: 'text', text: 'Cohere post' }] },
    });
    expect(text).toBe('Cohere post');
  });

  it('parses Hugging Face responses', () => {
    const text = parseChatResponse(AI_PROVIDERS.huggingface, [
      { generated_text: 'HF post' },
    ]);
    expect(text).toBe('HF post');
  });

  it('throws on empty or unexpected responses', () => {
    expect(() => parseChatResponse(AI_PROVIDERS.openai, {})).toThrow(ApiProviderError);
    expect(() => parseChatResponse(AI_PROVIDERS.gemini, { candidates: [] })).toThrow(
      ApiProviderError
    );
  });
});

describe('Fallback behaviour', () => {
  it('generateAIText throws NoProviderConfiguredError when no key is set', async () => {
    await expect(generateAIText('Write a post')).rejects.toBeInstanceOf(
      NoProviderConfiguredError
    );
  });

  it('chatCompletion rejects image-only providers for chat', async () => {
    await expect(
      chatCompletion('stability', [{ role: 'user', content: 'hi' }])
    ).rejects.toBeInstanceOf(ProviderCapabilityError);
    await expect(
      chatCompletion('replicate', [{ role: 'user', content: 'hi' }])
    ).rejects.toBeInstanceOf(ProviderCapabilityError);
  });

  it('chatCompletion rejects unconfigured providers', async () => {
    await expect(
      chatCompletion('openai', [{ role: 'user', content: 'hi' }])
    ).rejects.toBeInstanceOf(ApiProviderError);
  });

  it('generateAIText uses the configured provider and sends its key', async () => {
    setExtra({ ...DEFAULT_EXTRA, aiProviders: { openai: 'sk-test-123' } });
    mockFetchJson({ choices: [{ message: { content: 'Generated by OpenAI' } }] });

    const result = await generateAIText('Write a post');
    expect(result).toEqual({ text: 'Generated by OpenAI', providerId: 'openai' });

    const [url, init] = (global.fetch as jest.Mock).mock.calls[0];
    expect(url).toBe('https://api.openai.com/v1/chat/completions');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer sk-test-123');
  });

  it('generateAIText falls through to the next provider when the first fails', async () => {
    setExtra({
      ...DEFAULT_EXTRA,
      aiProviders: { openai: 'sk-bad', anthropic: 'ant-good' },
    });
    (global.fetch as jest.Mock).mockImplementation((url: string) => {
      if (String(url).includes('openai.com')) {
        return Promise.resolve({
          ok: false,
          status: 500,
          json: () => Promise.resolve({}),
          text: () => Promise.resolve('server error'),
          headers: new Headers(),
        });
      }
      return Promise.resolve({
        ok: true,
        status: 200,
        json: () =>
          Promise.resolve({ content: [{ type: 'text', text: 'Generated by Claude' }] }),
        text: () => Promise.resolve(''),
        headers: new Headers(),
      });
    });

    const result = await generateAIText('Write a post');
    expect(result.providerId).toBe('anthropic');
    expect(result.text).toBe('Generated by Claude');
  });

  it('generateImage rejects chat-only providers', async () => {
    setExtra({ ...DEFAULT_EXTRA, aiProviders: { mistral: 'm-key' } });
    await expect(generateImage('mistral', 'a crown')).rejects.toBeInstanceOf(
      ProviderCapabilityError
    );
  });
});
