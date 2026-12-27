import { GoogleGenAI } from '@google/genai';
import type { ToolDefinition } from '../../src/data/tools.ts';
import { isGeminiLiveEnabled } from '../config/env.ts';

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export class BackendNotConnectedError extends Error {
  public readonly code = 'BACKEND_NOT_CONNECTED';
  constructor(
    message = 'AI backend is currently unavailable. Please try again shortly.',
  ) {
    super(message);
    this.name = 'BackendNotConnectedError';
  }
}

export interface IntegrationStatus {
  connected: boolean;
  provider: 'gemini';
  mode: 'live' | 'preview';
  message: string;
}

let cachedClient: GoogleGenAI | null = null;
let cachedApiKey: string | null = null;

function getClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!isGeminiLiveEnabled() || !apiKey) {
    throw new BackendNotConnectedError();
  }
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}

export function getIntegrationStatus(): IntegrationStatus {
  if (isGeminiLiveEnabled()) {
    return {
      connected: true,
      provider: 'gemini',
      mode: 'live',
      message: 'Secure server-side Gemini backend is connected.',
    };
  }
  return {
    connected: false,
    provider: 'gemini',
    mode: 'preview',
    message:
      'Preview mode: AI generation backend is not yet connected. No simulated results are shown.',
  };
}

export async function generateToolContent(
  tool: ToolDefinition,
  structuredPrompt: string,
): Promise<{ output: string; model: string }> {
  const ai = getClient();

  const interaction = await ai.interactions.create({
    model: DEFAULT_GEMINI_MODEL,
    input: structuredPrompt,
    system_instruction: tool.systemInstruction,
    generation_config: { thinking_level: 'minimal' },
    store: false,
  });

  const output = interaction.output_text?.trim();
  if (!output) {
    throw new Error('The AI provider returned an empty response. Please try again.');
  }

  return {
    output,
    model: DEFAULT_GEMINI_MODEL,
  };
}

export const DEFAULT_TTS_MODEL = 'gemini-3.8-flash-lite-tts';
export const DEFAULT_TRANSCRIBE_MODEL = 'gemini-3.5-transcribe';

let cachedAudioClient: GoogleGenAI | null = null;
let cachedAudioApiKey: string | null = null;

function getAudioClient(): GoogleGenAI {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!isGeminiLiveEnabled() || !apiKey) {
    throw new BackendNotConnectedError();
  }
  if (!cachedAudioClient || cachedAudioApiKey !== apiKey) {
    // Audio transcription and TTS require v1beta (SDK 3.0+ defaults to v1).
    cachedAudioClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedAudioApiKey = apiKey;
  }
  return cachedAudioClient;
}

export interface VoiceHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export async function generateVoiceReply(params: {
  message: string;
  history: VoiceHistoryTurn[];
  systemInstruction: string;
}): Promise<{ output: string; model: string }> {
  const ai = getClient();

  const input = [
    ...params.history.map((turn) => ({
      type: turn.role === 'user' ? ('user_input' as const) : ('model_output' as const),
      content: [{ type: 'text' as const, text: turn.text }],
    })),
    {
      type: 'user_input' as const,
      content: [{ type: 'text' as const, text: params.message }],
    },
  ];

  const interaction = await ai.interactions.create({
    model: DEFAULT_GEMINI_MODEL,
    input,
    system_instruction: params.systemInstruction,
    generation_config: { thinking_level: 'minimal' },
    store: false,
  });

  const output = interaction.output_text?.trim();
  if (!output) {
    throw new Error('The AI provider returned an empty response. Please try again.');
  }

  return {
    output,
    model: DEFAULT_GEMINI_MODEL,
  };
}

export async function* streamChatReply(params: {
  message: string;
  history: VoiceHistoryTurn[];
  systemInstruction: string;
}): AsyncGenerator<string, void, unknown> {
  const ai = getClient();

  const input = [
    ...params.history.map((turn) => ({
      type: turn.role === 'user' ? ('user_input' as const) : ('model_output' as const),
      content: [{ type: 'text' as const, text: turn.text }],
    })),
    {
      type: 'user_input' as const,
      content: [{ type: 'text' as const, text: params.message }],
    },
  ];

  const stream = await ai.interactions.create({
    model: DEFAULT_GEMINI_MODEL,
    input,
    system_instruction: params.systemInstruction,
    generation_config: { thinking_level: 'minimal' },
    stream: true,
    store: false,
  });

  for await (const event of stream) {
    if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
      yield event.delta.text;
    }
  }
}

export async function synthesizeVoiceSpeech(params: {
  text: string;
  locale: string;
  voice?: string;
}): Promise<{ audioBase64: string; mimeType: string; model: string }> {
  const audioAi = getAudioClient();

  const interaction = await audioAi.interactions.create({
    model: DEFAULT_TTS_MODEL,
    input: [
      {
        type: 'text',
        text: params.text,
        annotations: [
          {
            type: 'speech_metadata',
            style: 'Warm, clear, natural conversational voice assistant',
          },
        ],
      },
    ],
    response_format: { type: 'audio' },
    generation_config: {
      speech_config: [
        {
          language: params.locale,
          voice: params.voice || 'Kore',
        },
      ],
    },
    store: false,
  });

  const audio = interaction.output_audio;
  if (!audio?.data) {
    throw new Error('Speech synthesis returned no audio data.');
  }

  return {
    audioBase64: audio.data,
    mimeType: audio.mime_type || 'audio/wav',
    model: DEFAULT_TTS_MODEL,
  };
}

export async function transcribeVoiceAudio(params: {
  audioBase64: string;
  mimeType: string;
  languageHint: string;
}): Promise<{ text: string; model: string }> {
  const audioAi = getAudioClient();

  const interaction = await audioAi.interactions.create({
    model: DEFAULT_TRANSCRIBE_MODEL,
    input: [
      {
        type: 'audio',
        data: params.audioBase64,
        mime_type: params.mimeType,
      },
      {
        type: 'text',
        text: `Transcribe this spoken audio accurately in ${params.languageHint}. Return only the spoken words.`,
      },
    ],
    store: false,
  });

  const text = interaction.output_text?.trim() || '';
  return {
    text,
    model: DEFAULT_TRANSCRIBE_MODEL,
  };
}
