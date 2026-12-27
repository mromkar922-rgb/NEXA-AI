import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { validateContactForm } from '../../src/utils/toolLogic.ts';

interface StoredInquiry {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  receivedAt: string;
}

const MAX_STORED_INQUIRIES = 50;
const recentInquiries: StoredInquiry[] = [];

const router = Router();

router.post('/', (req, res) => {
  const body = req.body;
  if (!body || typeof body !== 'object') {
    res.status(400).json({
      error: 'Invalid contact payload.',
      errors: {},
    });
    return;
  }

  const form = {
    name: typeof body.name === 'string' ? body.name : '',
    email: typeof body.email === 'string' ? body.email : '',
    subject: typeof body.subject === 'string' ? body.subject : '',
    message: typeof body.message === 'string' ? body.message : '',
  };

  const validation = validateContactForm(form);
  if (!validation.valid) {
    res.status(400).json({
      error: 'Please review the highlighted fields and try again.',
      errors: validation.errors,
    });
    return;
  }

  const entry: StoredInquiry = {
    id: randomUUID().slice(0, 8),
    name: form.name.trim(),
    email: form.email.trim(),
    subject: form.subject.trim(),
    message: form.message.trim(),
    receivedAt: new Date().toISOString(),
  };

  recentInquiries.unshift(entry);
  if (recentInquiries.length > MAX_STORED_INQUIRIES) {
    recentInquiries.pop();
  }

  res.status(201).json({
    ok: true,
    id: entry.id,
    receivedAt: entry.receivedAt,
    message:
      'Your message has been validated and logged in this preview session. Connect an email transport service on the backend to deliver messages to your inbox.',
  });
});

export default router;
