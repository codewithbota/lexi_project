// LEX-28: unit tests for the AI pipeline. No real AI and no database: the model is a fake function.
// Run from the repository root: deno test tests/ai
import assert from 'node:assert/strict';

import { generateNotes, type CallModel } from '../../src/supabase/functions/generate-lesson/pipeline.ts';
import { buildSystemInstruction, buildUserMessage } from '../../src/supabase/functions/generate-lesson/prompt.ts';
import { parseAnswer, validateNote } from '../../src/supabase/functions/generate-lesson/validate.ts';

const goodNote = (word: string) => ({
  base_form: word,
  part_of_speech: 'phrasal verb',
  item_type: 'phrasal verb',
  translation: 'сдаваться',
  simple_explanation: 'To stop trying to do something.',
  context_meaning: 'Students stop reading because the articles are long.',
  examples: [
    { sentence: `Never ${word} on your dreams.`, translation: 'Никогда не отказывайся от мечты.' },
    { sentence: `She did not ${word} after the first mistake.`, translation: 'Она не сдалась после первой ошибки.' },
  ],
  answer_in_example_1: word,
  distractors: ['give in', 'take off', 'look after'],
});

const includes = (text: string, part: string) => assert.ok(text.includes(part), `"${part}" not found in "${text}"`);

const noWait = { wait: () => Promise.resolve() };
const items = [
  { id: 'a', text: 'give up', sentence: 'Many students give up when the article is long.' },
  { id: 'b', text: 'come across', sentence: 'I came across a useful website.' },
];

// ---------- prompt ----------

Deno.test('system instruction names the target language', () => {
  includes(buildSystemInstruction('ru'), 'Russian-speaking learners');
  includes(buildSystemInstruction('kk'), 'Kazakh in Cyrillic');
});

Deno.test('user message is numbered and cannot be broken by | or new lines', () => {
  const message = buildUserMessage([{ text: 'give | up', sentence: 'Line one\nline two' }]);
  assert.deepEqual(message, 'Items:\n1. give up | Line one line two');
});

// ---------- validation ----------

Deno.test('a complete note is accepted', () => {
  assert(validateNote(goodNote('give up')).ok);
});

Deno.test('a note without translation is rejected', () => {
  const note = { ...goodNote('give up'), translation: '' };
  const result = validateNote(note);
  assert(!result.ok);
  includes(result.problems.join(), 'translation');
});

Deno.test('the answer must appear in example 1 (needed for Insert a word)', () => {
  const note = { ...goodNote('give up'), answer_in_example_1: 'gave up' };
  assert(!validateNote(note).ok);
});

Deno.test('a distractor equal to the answer is rejected', () => {
  const note = { ...goodNote('give up'), distractors: ['give up', 'take off', 'look after'] };
  assert(!validateNote(note).ok);
});

Deno.test('repeated distractors are rejected', () => {
  const note = { ...goodNote('give up'), distractors: ['take off', 'Take off', 'look after'] };
  assert(!validateNote(note).ok);
});

Deno.test('JSON wrapped in ``` is still read', () => {
  assert.deepEqual(parseAnswer('```json\n[1, 2]\n```'), [1, 2]);
  assert.deepEqual(parseAnswer('not json'), null);
});

// ---------- pipeline with a fake model ----------

Deno.test('all items ready after one good answer', async () => {
  let calls = 0;
  const model: CallModel = () => {
    calls++;
    return Promise.resolve(JSON.stringify([goodNote('give up'), goodNote('come across')]));
  };
  const results = await generateNotes(items, 'ru', model, noWait);
  assert.deepEqual(results.map((r) => r.status), ['ready', 'ready']);
  assert.deepEqual(calls, 1);
});

Deno.test('only the invalid item is sent again', async () => {
  const sent: string[] = [];
  const model: CallModel = (_system, user) => {
    sent.push(user);
    if (sent.length === 1) return Promise.resolve(JSON.stringify([goodNote('give up'), { base_form: 'broken' }]));
    return Promise.resolve(JSON.stringify([goodNote('come across')]));
  };
  const results = await generateNotes(items, 'ru', model, noWait);
  assert.deepEqual(results.map((r) => r.status), ['ready', 'ready']);
  assert.deepEqual(sent.length, 2);
  includes(sent[1], '1. come across');
  assert(!sent[1].includes('give up'));
});

Deno.test('after 1 try + 2 retries the item is marked failed', async () => {
  let calls = 0;
  const model: CallModel = () => {
    calls++;
    return Promise.reject(new Error('Gemini returned HTTP 503'));
  };
  const results = await generateNotes(items, 'ru', model, noWait);
  assert.deepEqual(calls, 3);
  assert.deepEqual(results.map((r) => r.status), ['failed', 'failed']);
  includes(results[0].status === 'failed' ? results[0].reason : '', '503');
});

Deno.test('a wrong number of notes is not matched to items', async () => {
  let calls = 0;
  const model: CallModel = () => {
    calls++;
    return Promise.resolve(JSON.stringify(calls === 1 ? [goodNote('give up')] : [goodNote('give up'), goodNote('come across')]));
  };
  const results = await generateNotes(items, 'ru', model, noWait);
  assert.deepEqual(calls, 2);
  assert.deepEqual(results.map((r) => r.status), ['ready', 'ready']);
});

Deno.test('results keep the order of the request', async () => {
  const model: CallModel = () => Promise.resolve(JSON.stringify([goodNote('give up'), goodNote('come across')]));
  const results = await generateNotes(items, 'ru', model, noWait);
  assert.deepEqual(results.map((r) => r.item.id), ['a', 'b']);
});
