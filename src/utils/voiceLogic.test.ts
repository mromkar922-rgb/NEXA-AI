import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildVoiceSystemInstruction,
  computeWaveformBars,
  createVoiceConversation,
  deriveConversationTitle,
  getSpeechLocale,
  normalizeVoiceLanguage,
  sanitizeHistoryForApi,
  stripMarkdownForSpeech,
  validateVoiceMessage,
} from './voiceLogic';

test('normalizeVoiceLanguage defaults unsupported codes to English', () => {
  assert.equal(normalizeVoiceLanguage('en'), 'en');
  assert.equal(normalizeVoiceLanguage('hi'), 'hi');
  assert.equal(normalizeVoiceLanguage('mr'), 'mr');
  assert.equal(normalizeVoiceLanguage('fr'), 'en');
  assert.equal(normalizeVoiceLanguage(undefined), 'en');
});

test('getSpeechLocale returns BCP-47 locales for English, Hindi, and Marathi', () => {
  assert.equal(getSpeechLocale('en'), 'en-US');
  assert.equal(getSpeechLocale('hi'), 'hi-IN');
  assert.equal(getSpeechLocale('mr'), 'mr-IN');
});

test('validateVoiceMessage rejects blank or oversized text', () => {
  assert.equal(validateVoiceMessage('').valid, false);
  assert.equal(validateVoiceMessage('   ').valid, false);
  assert.equal(validateVoiceMessage('a'.repeat(2001)).valid, false);
  const ok = validateVoiceMessage('  Hello NEXA  ');
  assert.equal(ok.valid, true);
  assert.equal(ok.text, 'Hello NEXA');
});

test('sanitizeHistoryForApi keeps only user/assistant turns and caps length', () => {
  const input = [
    { role: 'notice', text: 'skip me' },
    { role: 'user', text: '  Hi  ' },
    { role: 'assistant', text: 'Hello!' },
    { role: 'system', text: 'ignore' },
  ];
  assert.deepEqual(sanitizeHistoryForApi(input), [
    { role: 'user', text: 'Hi' },
    { role: 'assistant', text: 'Hello!' },
  ]);

  const long = Array.from({ length: 40 }, (_, i) => ({
    role: i % 2 === 0 ? 'user' : 'assistant',
    text: `msg-${i}`,
  }));
  assert.equal(sanitizeHistoryForApi(long).length, 24);
});

test('stripMarkdownForSpeech cleans markdown syntax for natural TTS reading', () => {
  const cleaned = stripMarkdownForSpeech(
    '## Summary\n- **Focus**: use `timers` and read [this guide](https://example.com).',
  );
  assert.equal(cleaned, 'Summary Focus: use timers and read this guide.');
});

test('buildVoiceSystemInstruction targets requested language', () => {
  assert.match(buildVoiceSystemInstruction('hi'), /Hindi/);
  assert.match(buildVoiceSystemInstruction('mr'), /Marathi/);
  assert.match(buildVoiceSystemInstruction('en'), /English/);
});

test('deriveConversationTitle and createVoiceConversation produce clean defaults', () => {
  const conv = createVoiceConversation('mr', 'c1', '2026-12-27T00:00:00.000Z');
  assert.equal(conv.title, 'नवीन संवाद');
  const title = deriveConversationTitle(
    [
      {
        id: 'm1',
        role: 'user',
        text: 'Explain how to structure a productive morning routine for focused work',
        language: 'en',
        createdAt: '2026-12-27T00:00:00.000Z',
      },
    ],
    'en',
  );
  assert.ok(title.endsWith('...'));
  assert.ok(title.length <= 44);
});

test('computeWaveformBars maps frequency data into bounded bar heights', () => {
  const empty = computeWaveformBars([], 12);
  assert.equal(empty.length, 12);
  assert.ok(empty.every((v) => v >= 0.14 && v <= 1));

  const loud = computeWaveformBars(new Uint8Array(64).fill(255), 8);
  assert.equal(loud.length, 8);
  assert.ok(loud.every((v) => v === 1));
});
