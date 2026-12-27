import { Router } from 'express';
import { getToolBySlug } from '../../src/data/tools.ts';
import { buildChatSystemInstruction } from '../../src/utils/chatLogic.ts';
import { sanitizeToolOptions } from '../../src/utils/toolLogic.ts';
import {
  sanitizeHistoryForApi,
} from '../../src/utils/voiceLogic.ts';
import {
  BackendNotConnectedError,
  DEFAULT_GEMINI_MODEL,
  getIntegrationStatus,
  streamChatReply,
} from '../services/geminiService.ts';

const MAX_CHAT_MESSAGE_CHARS = 12_000;

const router = Router();

router.post('/stream', async (req, res) => {
  const body = req.body;
  if (!body || typeof body !== 'object') {
    res.status(400).json({ error: 'Invalid request payload.' });
    return;
  }

  const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
  if (!rawMessage) {
    res.status(400).json({ error: 'Please enter a message before sending.', code: 'VALIDATION_ERROR' });
    return;
  }
  if (rawMessage.length > MAX_CHAT_MESSAGE_CHARS) {
    res.status(400).json({
      error: `Message exceeds the ${MAX_CHAT_MESSAGE_CHARS.toLocaleString()} character limit.`,
      code: 'VALIDATION_ERROR',
    });
    return;
  }

  const status = getIntegrationStatus();
  if (!status.connected) {
    res.status(503).json({
      connected: false,
      mode: 'preview',
      code: 'BACKEND_NOT_CONNECTED',
      error: status.message,
    });
    return;
  }

  const rawLang = typeof body.language === 'string' ? body.language : 'auto';
  const language: 'auto' | 'en' | 'hi' | 'mr' =
    rawLang === 'hi' || rawLang === 'mr' || rawLang === 'en' ? rawLang : 'auto';
  const voiceOptimized = body.voiceOptimized === true;
  const toolId = typeof body.toolId === 'string' && body.toolId.trim() ? body.toolId.trim() : null;
  const tool = toolId ? getToolBySlug(toolId) ?? null : null;
  const rawOptions =
    body.options && typeof body.options === 'object' && !Array.isArray(body.options)
      ? (body.options as Record<string, unknown>)
      : undefined;
  const options = tool ? sanitizeToolOptions(tool, rawOptions) : undefined;
  const history = sanitizeHistoryForApi(body.history);
  const systemInstruction = buildChatSystemInstruction(
    language,
    tool,
    options,
    voiceOptimized,
  );

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no');
  res.flushHeaders();

  let clientClosed = false;
  res.on('close', () => {
    if (!res.writableEnded) {
      clientClosed = true;
    }
  });

  const sendEvent = (payload: Record<string, unknown>) => {
    if (!clientClosed && !res.writableEnded) {
      res.write(`data: ${JSON.stringify(payload)}\n\n`);
    }
  };

  try {
    sendEvent({ type: 'meta', model: DEFAULT_GEMINI_MODEL });
    let emittedAny = false;

    for await (const chunk of streamChatReply({
      message: rawMessage,
      history,
      systemInstruction,
    })) {
      if (clientClosed) break;
      emittedAny = true;
      sendEvent({ type: 'delta', text: chunk });
    }

    if (!clientClosed) {
      if (!emittedAny) {
        sendEvent({
          type: 'error',
          error: 'The AI provider returned an empty response. Please try again.',
        });
      } else {
        sendEvent({ type: 'done' });
      }
      res.end();
    }
  } catch (err) {
    if (err instanceof BackendNotConnectedError) {
      sendEvent({ type: 'error', code: err.code, error: err.message });
    } else {
      const statusCode =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      console.error('Chat stream error:', statusCode, (err as Error)?.name || 'Error');
      const errorMsg =
        statusCode === 429
          ? 'The AI provider rate limit was reached. Please wait a moment and try again.'
          : statusCode === 401 || statusCode === 403
            ? 'The server AI connection was rejected. Please verify the API configuration.'
            : 'Unable to complete the response right now. Please try again.';
      sendEvent({ type: 'error', code: 'CHAT_STREAM_FAILED', error: errorMsg });
    }
    if (!res.writableEnded) {
      res.end();
    }
  }
});

export default router;
