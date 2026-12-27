import express, { Router } from 'express';
import {
  buildVoiceSystemInstruction,
  getSpeechLocale,
  normalizeVoiceLanguage,
  sanitizeHistoryForApi,
  stripMarkdownForSpeech,
  validateVoiceMessage,
} from '../../src/utils/voiceLogic.ts';
import {
  BackendNotConnectedError,
  generateVoiceReply,
  getIntegrationStatus,
  synthesizeVoiceSpeech,
  transcribeVoiceAudio,
} from '../services/geminiService.ts';

const ALLOWED_AUDIO_MIME_TYPES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/aac',
  'audio/flac',
]);

const MAX_AUDIO_BASE64_LEN = 5_500_000; // ~4MB raw audio
const MAX_TTS_TEXT_LEN = 1200;

const router = Router();

router.get('/status', (_req, res) => {
  res.json(getIntegrationStatus());
});

router.post('/chat', async (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }

    const language = normalizeVoiceLanguage(body.language);
    const validation = validateVoiceMessage(body.message);
    if (!validation.valid) {
      res.status(400).json({
        error: validation.error,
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
        error:
          'Voice AI backend is not connected yet. Please try again once the server-side AI connection is available.',
      });
      return;
    }

    const history = sanitizeHistoryForApi(body.history);
    const systemInstruction = buildVoiceSystemInstruction(language);

    const result = await generateVoiceReply({
      message: validation.text,
      history,
      systemInstruction,
    });

    res.json({
      connected: true,
      mode: 'live',
      language,
      reply: result.output,
      model: result.model,
    });
  } catch (err) {
    if (err instanceof BackendNotConnectedError) {
      res.status(503).json({
        connected: false,
        mode: 'preview',
        code: err.code,
        error: err.message,
      });
      return;
    }
    const statusCode =
      typeof (err as { status?: number })?.status === 'number'
        ? (err as { status: number }).status
        : 500;
    console.error('Voice chat error:', statusCode, (err as Error)?.name || 'Error');
    const message =
      statusCode === 429
        ? 'The AI provider rate limit was reached. Please wait a moment and try again.'
        : statusCode === 401 || statusCode === 403
          ? 'The server AI connection was rejected. Please verify the API configuration.'
          : 'Unable to generate a voice reply right now. Please try again shortly.';
    res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
      connected: true,
      code: 'VOICE_CHAT_FAILED',
      error: message,
    });
  }
});

router.post('/tts', async (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }

    const language = normalizeVoiceLanguage(body.language);
    const rawText = typeof body.text === 'string' ? body.text : '';
    const cleaned = stripMarkdownForSpeech(rawText).slice(0, MAX_TTS_TEXT_LEN);
    if (!cleaned) {
      res.status(400).json({
        error: 'No text provided for speech synthesis.',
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
        error: 'Speech synthesis backend is not connected yet.',
      });
      return;
    }

    const result = await synthesizeVoiceSpeech({
      text: cleaned,
      locale: getSpeechLocale(language),
    });

    res.json({
      connected: true,
      mode: 'live',
      audioBase64: result.audioBase64,
      mimeType: result.mimeType,
      model: result.model,
    });
  } catch (err) {
    if (err instanceof BackendNotConnectedError) {
      res.status(503).json({
        connected: false,
        mode: 'preview',
        code: err.code,
        error: err.message,
      });
      return;
    }
    const statusCode =
      typeof (err as { status?: number })?.status === 'number'
        ? (err as { status: number }).status
        : 500;
    console.error('Voice TTS error:', statusCode, (err as Error)?.name || 'Error');
    res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
      connected: true,
      code: 'TTS_FAILED',
      error:
        statusCode === 429
          ? 'Speech synthesis rate limit reached. Falling back to browser voice.'
          : 'Unable to synthesize speech on the server right now.',
    });
  }
});

router.post(
  '/transcribe',
  express.json({ limit: '6mb' }),
  async (req, res) => {
    try {
      const body = req.body;
      if (!body || typeof body !== 'object') {
        res.status(400).json({ error: 'Invalid request payload.' });
        return;
      }

      const language = normalizeVoiceLanguage(body.language);
      const audioBase64 =
        typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
      const rawMime =
        typeof body.mimeType === 'string'
          ? body.mimeType.split(';')[0].trim().toLowerCase()
          : '';

      if (!audioBase64 || audioBase64.length > MAX_AUDIO_BASE64_LEN) {
        res.status(400).json({
          error: 'Audio recording is missing or exceeds the size limit.',
          code: 'VALIDATION_ERROR',
        });
        return;
      }

      if (!ALLOWED_AUDIO_MIME_TYPES.has(rawMime)) {
        res.status(400).json({
          error: 'Unsupported audio format.',
          code: 'UNSUPPORTED_MEDIA',
        });
        return;
      }

      const status = getIntegrationStatus();
      if (!status.connected) {
        res.status(503).json({
          connected: false,
          mode: 'preview',
          code: 'BACKEND_NOT_CONNECTED',
          error: 'Audio transcription backend is not connected yet.',
        });
        return;
      }

      const languageHint =
        language === 'hi' ? 'Hindi' : language === 'mr' ? 'Marathi' : 'English';
      const result = await transcribeVoiceAudio({
        audioBase64,
        mimeType: rawMime,
        languageHint,
      });

      res.json({
        connected: true,
        mode: 'live',
        text: result.text,
        language,
        model: result.model,
      });
    } catch (err) {
      if (err instanceof BackendNotConnectedError) {
        res.status(503).json({
          connected: false,
          mode: 'preview',
          code: err.code,
          error: err.message,
        });
        return;
      }
      const statusCode =
        typeof (err as { status?: number })?.status === 'number'
          ? (err as { status: number }).status
          : 500;
      console.error('Voice transcribe error:', statusCode, (err as Error)?.name || 'Error');
      res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
        connected: true,
        code: 'TRANSCRIBE_FAILED',
        error:
          statusCode === 429
            ? 'Transcription rate limit reached. Please wait a moment or try typing instead.'
            : 'Unable to transcribe audio right now. Please try typing instead.',
      });
    }
  },
);

export default router;
