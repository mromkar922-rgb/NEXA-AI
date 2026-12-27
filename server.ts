import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TOOLS } from './src/data/tools.ts';
import { getAppUrl, getPort } from './server/config/env.ts';
import chatRouter from './server/routes/chat.ts';
import contactRouter from './server/routes/contact.ts';
import toolsRouter from './server/routes/tools.ts';
import voiceRouter from './server/routes/voice.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';
  const port = getPort();

  app.disable('x-powered-by');
  const defaultJsonParser = express.json({ limit: '100kb' });
  app.use((req, res, next) => {
    if (req.path === '/api/voice/transcribe') {
      next();
      return;
    }
    defaultJsonParser(req, res, next);
  });

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Dynamic SEO endpoints respecting APP_URL when available
  app.get('/robots.txt', (req, res) => {
    const protocol = req.headers['x-forwarded-proto'] === 'https' ? 'https' : req.protocol;
    const host = req.get('host') || `localhost:${port}`;
    const baseUrl = getAppUrl(`${protocol}://${host}`);
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`,
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const protocol = req.headers['x-forwarded-proto'] === 'https' ? 'https' : req.protocol;
    const host = req.get('host') || `localhost:${port}`;
    const baseUrl = getAppUrl(`${protocol}://${host}`);
    const staticRoutes = [
      { path: '/', priority: '1.0', changefreq: 'weekly' },
      { path: '/voice-ai', priority: '0.9', changefreq: 'weekly' },
      { path: '/tools', priority: '0.9', changefreq: 'weekly' },
      { path: '/about', priority: '0.6', changefreq: 'monthly' },
      { path: '/contact', priority: '0.6', changefreq: 'monthly' },
      { path: '/privacy-policy', priority: '0.4', changefreq: 'yearly' },
      { path: '/terms', priority: '0.4', changefreq: 'yearly' },
    ];
    const toolRoutes = TOOLS.map((tool) => ({
      path: `/tools/${tool.slug}`,
      priority: '0.8',
      changefreq: 'monthly',
    }));
    const entries = [...staticRoutes, ...toolRoutes]
      .map(
        (r) => `  <url>\n    <loc>${baseUrl}${r.path}</loc>\n    <changefreq>${r.changefreq}</changefreq>\n    <priority>${r.priority}</priority>\n  </url>`,
      )
      .join('\n');
    res
      .type('application/xml')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`,
      );
  });

  // API routes
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'nexa-ai' });
  });
  app.use('/api/chat', chatRouter);
  app.use('/api/tools', toolsRouter);
  app.use('/api/voice', voiceRouter);
  app.use('/api/contact', contactRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use(
    (
      err: { type?: string; status?: number; statusCode?: number } | null,
      req: express.Request,
      res: express.Response,
      next: express.NextFunction,
    ) => {
      if (!err || !req.path.startsWith('/api')) {
        next(err);
        return;
      }
      if (err.type === 'entity.too.large' || err.status === 413) {
        res.status(413).json({
          code: 'PAYLOAD_TOO_LARGE',
          error: 'Request payload exceeds the allowed size limit.',
        });
        return;
      }
      if (err.type === 'entity.parse.failed' || err.status === 400) {
        res.status(400).json({
          code: 'INVALID_JSON',
          error: 'Request body must be valid JSON.',
        });
        return;
      }
      const statusCode =
        typeof err.status === 'number'
          ? err.status
          : typeof err.statusCode === 'number'
            ? err.statusCode
            : 500;
      res.status(statusCode >= 400 && statusCode < 600 ? statusCode : 500).json({
        code: 'SERVER_ERROR',
        error: 'An unexpected server error occurred. Please try again.',
      });
    },
  );

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`NEXA AI server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
