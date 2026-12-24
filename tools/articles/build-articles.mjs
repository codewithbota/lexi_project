// LEX-35: node tools/articles/build-articles.mjs
// Reads content/articles/*.md, checks every file, prints a table and writes src/supabase/seed/articles.sql.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { CATEGORIES, LEVELS, parseArticle } from './parse-article.mjs';
import { articlesToSql } from './to-sql.mjs';

const CONTENT_DIR = join('content', 'articles');
const OUTPUT = join('src', 'supabase', 'seed', 'articles.sql');

const files = readdirSync(CONTENT_DIR)
  .filter((name) => name.endsWith('.md') && !name.startsWith('_'))
  .sort();

const articles = [];
const errors = [];
for (const name of files) {
  try {
    articles.push(parseArticle(name, readFileSync(join(CONTENT_DIR, name), 'utf8')));
  } catch (error) {
    errors.push(error.message);
  }
}

if (errors.length > 0) {
  console.error('Fix these files first:');
  for (const message of errors) console.error(`  ✗ ${message}`);
  process.exit(1);
}

console.table(articles.map((a) => ({ title: a.title, category: a.category, level: a.level, minutes: a.reading_minutes })));

// Which category × level cells are still empty (the plan is 4 × 3 = 12)
const missing = [];
for (const category of CATEGORIES) {
  for (const level of LEVELS.filter((l) => ['A2', 'B1', 'B2'].includes(l))) {
    if (!articles.some((a) => a.category === category && a.level === level)) missing.push(`${category} ${level}`);
  }
}
if (missing.length > 0) console.log(`Still missing: ${missing.join(', ')}`);

mkdirSync(dirname(OUTPUT), { recursive: true });
mkdirSync(dirname(OUTPUT), { recursive: true });
writeFileSync(OUTPUT, articlesToSql(articles), 'utf8');
console.log(`✓ ${articles.length} articles written to ${OUTPUT}`);
