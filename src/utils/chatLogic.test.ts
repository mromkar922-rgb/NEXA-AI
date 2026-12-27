import assert from 'node:assert/strict';
import test from 'node:test';
import { TOOLS } from '../data/tools.ts';
import {
  buildChatSystemInstruction,
  buildToolBadgeSummary,
  deriveChatTitle,
  filterConversations,
  groupConversationsByDate,
  isSafeUrl,
  parseInlineMarkdown,
  parseMarkdownBlocks,
  sliceHistoryForRegenerate,
  type ChatConversation,
} from './chatLogic.ts';

test('deriveChatTitle uses first user message and truncates cleanly', () => {
  assert.equal(deriveChatTitle([]), 'New chat');
  assert.equal(
    deriveChatTitle([
      { id: '1', role: 'user', text: '  Draft   a launch email  ', createdAt: '' },
    ]),
    'Draft a launch email',
  );
  const long = deriveChatTitle([
    {
      id: '1',
      role: 'user',
      text: 'This is a very long prompt asking for a complete product strategy outline across teams',
      createdAt: '',
    },
  ]);
  assert.ok(long.endsWith('...'));
  assert.ok(long.length <= 46);
});

test('groupConversationsByDate groups threads into Today, Yesterday, 7 days, Earlier', () => {
  const now = new Date('2026-12-27T12:00:00Z').getTime();
  const mk = (id: string, iso: string): ChatConversation => ({
    id,
    title: id,
    createdAt: iso,
    updatedAt: iso,
    toolId: null,
    language: 'en',
    messages: [],
  });
  const grouped = groupConversationsByDate(
    [
      mk('today', '2026-12-27T10:00:00Z'),
      mk('yesterday', '2026-12-26T15:00:00Z'),
      mk('week', '2026-12-23T09:00:00Z'),
      mk('old', '2026-12-01T09:00:00Z'),
    ],
    now,
  );
  assert.deepEqual(
    grouped.map((g) => g.label),
    ['Today', 'Yesterday', 'Previous 7 days', 'Earlier'],
  );
});

test('filterConversations searches titles and message bodies', () => {
  const list: ChatConversation[] = [
    {
      id: '1',
      title: 'Email draft',
      createdAt: '',
      updatedAt: '',
      toolId: null,
      language: 'en',
      messages: [{ id: 'm1', role: 'user', text: 'Write to Maya', createdAt: '' }],
    },
    {
      id: '2',
      title: 'Espresso guide',
      createdAt: '',
      updatedAt: '',
      toolId: null,
      language: 'en',
      messages: [],
    },
  ];
  assert.equal(filterConversations(list, 'maya').length, 1);
  assert.equal(filterConversations(list, 'espresso')[0].id, '2');
  assert.equal(filterConversations(list, '').length, 2);
});

test('buildChatSystemInstruction applies tool mode, auto-language matching, and voice hint', () => {
  const tool = TOOLS.find((t) => t.id === 'email-writer')!;
  const autoInstr = buildChatSystemInstruction('auto', tool, { tone: 'warm' }, true);
  assert.ok(autoInstr.includes('Automatically detect the language and script'));
  assert.ok(autoInstr.includes('Hinglish'));
  assert.ok(autoInstr.includes('Warm & direct'));
  assert.ok(autoInstr.includes('spoken playback'));
  const badge = buildToolBadgeSummary(tool, { purpose: 'follow-up', tone: 'warm' });
  assert.equal(badge, 'Email Writer · Follow-up · Warm & direct');
});

test('sliceHistoryForRegenerate returns last user prompt and clean prior turns', () => {
  const result = sliceHistoryForRegenerate([
    { id: '1', role: 'user', text: 'Hi', createdAt: '' },
    { id: '2', role: 'assistant', text: 'Hello!', createdAt: '' },
    { id: '3', role: 'user', text: 'Give 3 ideas', createdAt: '', toolId: 'youtube-title-generator' },
    { id: '4', role: 'assistant', text: 'Error happened', createdAt: '', isError: true },
  ]);
  assert.ok(result);
  assert.equal(result.prompt, 'Give 3 ideas');
  assert.equal(result.truncateIndex, 3);
  assert.equal(result.toolId, 'youtube-title-generator');
  assert.equal(result.history.length, 2);
});

test('parseMarkdownBlocks handles headings, code fences, lists, quotes, and paragraphs', () => {
  const sample = [
    '## Plan',
    '',
    'Here is a **short** list:',
    '- First item',
    '- Second item',
    '',
    '```ts',
    'const x = 1;',
    '```',
  ].join('\n');
  const blocks = parseMarkdownBlocks(sample);
  assert.equal(blocks[0].type, 'heading');
  assert.equal(blocks[1].type, 'paragraph');
  assert.equal(blocks[2].type, 'ul');
  assert.equal(blocks[3].type, 'code');
  if (blocks[3].type === 'code') {
    assert.equal(blocks[3].language, 'ts');
    assert.equal(blocks[3].content, 'const x = 1;');
  }
});

test('parseInlineMarkdown sanitizes unsafe links and keeps formatting tokens', () => {
  assert.equal(isSafeUrl('https://example.com'), true);
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
  const tokens = parseInlineMarkdown(
    'Use **bold**, `code`, [ok](https://example.com), and [bad](javascript:alert(1))',
  );
  assert.ok(tokens.some((t) => t.type === 'bold' && t.value === 'bold'));
  assert.ok(tokens.some((t) => t.type === 'code' && t.value === 'code'));
  assert.ok(tokens.some((t) => t.type === 'link' && t.href === 'https://example.com'));
  assert.ok(!tokens.some((t) => t.type === 'link' && t.href.startsWith('javascript:')));
});
