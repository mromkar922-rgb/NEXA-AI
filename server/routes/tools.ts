import { Router } from 'express';
import { getToolBySlug, TOOLS } from '../../src/data/tools.ts';
import {
  buildStructuredPrompt,
  sanitizeToolOptions,
  validateToolInput,
} from '../../src/utils/toolLogic.ts';
import {
  BackendNotConnectedError,
  generateToolContent,
  getIntegrationStatus,
} from '../services/geminiService.ts';

const router = Router();

router.get('/status', (_req, res) => {
  res.json(getIntegrationStatus());
});

router.get('/', (_req, res) => {
  res.json({
    tools: TOOLS.map((t) => ({
      id: t.id,
      slug: t.slug,
      name: t.name,
      category: t.category,
      popular: t.popular,
    })),
    status: getIntegrationStatus(),
  });
});

router.post('/generate', async (req, res) => {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }

    const toolId = typeof body.toolId === 'string' ? body.toolId.trim() : '';
    const input = typeof body.input === 'string' ? body.input : '';
    const rawOptions =
      body.options && typeof body.options === 'object' && !Array.isArray(body.options)
        ? (body.options as Record<string, unknown>)
        : undefined;

    const tool = getToolBySlug(toolId);
    if (!tool) {
      res.status(404).json({
        error: 'Selected tool was not found.',
        code: 'TOOL_NOT_FOUND',
      });
      return;
    }

    const validation = validateToolInput(tool, input, rawOptions);
    if (!validation.valid) {
      res.status(400).json({
        error: validation.error,
        code: 'VALIDATION_ERROR',
      });
      return;
    }

    const sanitizedOptions = sanitizeToolOptions(tool, rawOptions);
    const promptPreview = buildStructuredPrompt(tool, input, sanitizedOptions);

    const status = getIntegrationStatus();
    if (!status.connected) {
      res.status(503).json({
        connected: false,
        mode: 'preview',
        code: 'BACKEND_NOT_CONNECTED',
        error: status.message,
        promptPreview,
      });
      return;
    }

    const result = await generateToolContent(tool, promptPreview);
    res.json({
      connected: true,
      mode: 'live',
      toolId: tool.id,
      output: result.output,
      promptPreview,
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
    console.error('Tool generation error:', statusCode, (err as Error)?.name || 'Error');
    const message =
      statusCode === 429
        ? 'The AI provider rate limit was reached. Please wait a moment and try again.'
        : statusCode === 401 || statusCode === 403
          ? 'The server AI connection was rejected. Please verify the API configuration.'
          : 'Unable to complete generation right now. Please try again shortly.';
    res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
      connected: true,
      code: 'GENERATION_FAILED',
      error: message,
    });
  }
});

export default router;
