// LEX-35: node --test tools/articles/test/articles.test.mjs
import assert from 'node:assert/strict';
import { test } from 'node:test';

import { parseArticle, readingMinutes } from '../parse-article.mjs';
import { articlesToSql, sqlString } from '../to-sql.mjs';

const voa = (head, text = 'First paragraph\nstill first.\n\nSecond paragraph.') =>
  `---\n${head}\n---\n${text}\n`;
const goodHead = [
  'title: A Weekend in Lisbon',
  'category: Life',
  'level: a2',
  'source_url: https://learningenglish.voanews.com/a/example.html',
  'licence: voa',
].join('\n');

test('reads a correct VOA file', () => {
  const a = parseArticle('a.md', voa(goodHead));
  assert.equal(a.category, 'life');
  assert.equal(a.level, 'A2');
  assert.equal(a.licence, 'Public domain (VOA Learning English)');
  assert.equal(a.text, 'First paragraph still first.\n\nSecond paragraph.');
  assert.equal(a.reading_minutes, 1);
});

test('accepts Windows line endings', () => {
  const a = parseArticle('a.md', voa(goodHead).replace(/\n/g, '\r\n'));
  assert.equal(a.title, 'A Weekend in Lisbon');
});

test('rejects a wrong category, level or licence', () => {
  assert.throws(() => parseArticle('a.md', voa(goodHead.replace('Life', 'travel'))), /category/);
  assert.throws(() => parseArticle('a.md', voa(goodHead.replace('a2', 'D1'))), /level/);
  assert.throws(() => parseArticle('a.md', voa(goodHead.replace('licence: voa', 'licence: bbc'))), /licence/);
});

test('a VOA article must link to VOA Learning English', () => {
  const head = goodHead.replace('learningenglish.voanews.com', 'www.britishcouncil.org');
  assert.throws(() => parseArticle('a.md', voa(head)), /learningenglish/);
});

test('rejects VOA texts from AP, Reuters or AFP', () => {
  assert.throws(() => parseArticle('a.md', voa(goodHead, 'Reporting by Reuters.')), /Reuters/);
});

test('Wikipedia texts need a note about changes', () => {
  const head = [
    'title: Bread',
    'category: food',
    'level: A2',
    'source_url: https://simple.wikipedia.org/wiki/Bread',
    'licence: wikipedia',
  ].join('\n');
  assert.throws(() => parseArticle('b.md', voa(head)), /changes/);
  const a = parseArticle('b.md', voa(`${head}\nchanges: Shortened.`));
  assert.equal(a.licence, 'CC BY-SA 4.0 (Simple English Wikipedia). Changes: Shortened.');
});

test('reading time: 130 words per minute, at least 1', () => {
  assert.equal(readingMinutes('word '.repeat(130)), 1);
  assert.equal(readingMinutes('word '.repeat(131)), 2);
  assert.equal(readingMinutes('hi'), 1);
});

test('SQL quotes apostrophes and updates on a second run', () => {
  assert.equal(sqlString("it's"), "'it''s'");
  const a = parseArticle('a.md', voa(goodHead, "Lisbon's streets."));
  const sql = articlesToSql([a]);
  assert.match(sql, /'Lisbon''s streets\.'/);
  assert.match(sql, /on conflict \(source_url\) do update/);
});

test('the same link twice is an error', () => {
  const a = parseArticle('a.md', voa(goodHead));
  assert.throws(() => articlesToSql([a, a]), /twice/);
});
