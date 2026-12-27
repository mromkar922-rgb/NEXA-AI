import test from 'node:test';
import assert from 'node:assert/strict';
import { TOOLS, getToolBySlug } from '../data/tools';
import {
  buildStructuredPrompt,
  countWordsAndChars,
  filterTools,
  getDefaultOptions,
  sanitizeToolOptions,
  validateContactForm,
  validateToolInput,
} from './toolLogic';

test('catalog contains all 7 requested tools with unique slugs', () => {
  assert.equal(TOOLS.length, 7);
  const slugs = new Set(TOOLS.map((t) => t.slug));
  assert.equal(slugs.size, 7);
  assert.ok(getToolBySlug('ai-text-generator'));
  assert.ok(getToolBySlug('ai-text-summarizer'));
  assert.ok(getToolBySlug('social-media-caption-generator'));
  assert.ok(getToolBySlug('hashtag-generator'));
  assert.ok(getToolBySlug('youtube-title-generator'));
  assert.ok(getToolBySlug('email-writer'));
  assert.ok(getToolBySlug('ai-text-rewriter'));
});

test('filterTools matches by query and category accurately', () => {
  assert.equal(filterTools(TOOLS, '', 'All').length, 7);
  assert.equal(filterTools(TOOLS, '', 'Social Media').length, 2);
  assert.equal(filterTools(TOOLS, 'youtube', 'All').length, 1);
  assert.equal(filterTools(TOOLS, 'youtube', 'Email').length, 0);
  assert.equal(filterTools(TOOLS, 'rewriter', 'Writing')[0]?.slug, 'ai-text-rewriter');
});

test('validateToolInput rejects empty, too short, too long, and invalid options', () => {
  const emailTool = getToolBySlug('email-writer')!;
  assert.equal(validateToolInput(emailTool, '   ').valid, false);
  assert.equal(validateToolInput(emailTool, 'short').valid, false);
  assert.equal(
    validateToolInput(emailTool, 'a'.repeat(emailTool.maxChars + 1)).valid,
    false,
  );
  assert.equal(
    validateToolInput(emailTool, 'Follow up with Sarah about the proposal', {
      purpose: 'nonexistent',
    }).valid,
    false,
  );
  assert.equal(
    validateToolInput(emailTool, 'Follow up with Sarah about the proposal', {
      purpose: 'follow-up',
      tone: 'warm',
    }).valid,
    true,
  );
});

test('sanitizeToolOptions falls back to defaults for unknown values', () => {
  const summarizer = getToolBySlug('ai-text-summarizer')!;
  const defaults = getDefaultOptions(summarizer);
  const sanitized = sanitizeToolOptions(summarizer, {
    length: 'invalid-value',
    format: 'action-items',
  });
  assert.equal(sanitized.length, defaults.length);
  assert.equal(sanitized.format, 'action-items');
});

test('buildStructuredPrompt includes tool name, selected labels, and trimmed input', () => {
  const tool = getToolBySlug('youtube-title-generator')!;
  const prompt = buildStructuredPrompt(tool, '  Budget spreadsheet tutorial  ', {
    style: 'listicle',
    count: '5',
  });
  assert.match(prompt, /Task: YouTube Title Generator/);
  assert.match(prompt, /Title style: List & framework/);
  assert.match(prompt, /Variations: 5 title ideas/);
  assert.match(prompt, /Budget spreadsheet tutorial$/);
});

test('countWordsAndChars computes accurate counts', () => {
  assert.deepEqual(countWordsAndChars(''), { words: 0, characters: 0 });
  assert.deepEqual(countWordsAndChars('   '), { words: 0, characters: 3 });
  assert.deepEqual(countWordsAndChars('Hello  NEXA\nAI'), {
    words: 3,
    characters: 14,
  });
});

test('validateContactForm validates all required fields and email format', () => {
  const invalid = validateContactForm({
    name: 'A',
    email: 'not-an-email',
    subject: 'Hi',
    message: 'Too short',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.subject);
  assert.ok(invalid.errors.message);

  const valid = validateContactForm({
    name: 'Alex Morgan',
    email: 'alex@example.com',
    subject: 'Backend integration question',
    message: 'I would like to know when live API support is planned for teams.',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});
