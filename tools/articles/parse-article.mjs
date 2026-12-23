// LEX-35: reads one article file (content/articles/*.md) and checks it.
// File format:
// ---
// title: How Sleep Shapes Memory
// category: health            (life | sport | food | health)
// level: B1                   (A1 A2 B1 B2 C1 C2)
// source_url: https://learningenglish.voanews.com/a/....html
// licence: voa                (voa | wikipedia)
// changes: Shortened.         (optional; required for Wikipedia texts)
// ---
// The article text. Empty line between paragraphs.

export const CATEGORIES = ['life', 'sport', 'food', 'health'];
export const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
export const TEXT_MAX_LENGTH = 100000; // same as the articles table
export const TITLE_MAX_LENGTH = 200;
export const WORDS_PER_MINUTE = 130; // a learner reads slower than a native speaker

const LICENCES = {
  voa: 'Public domain (VOA Learning English)',
  wikipedia: 'CC BY-SA 4.0 (Simple English Wikipedia)',
};
const ALLOWED_HOSTS = {
  voa: ['learningenglish.voanews.com'],
  wikipedia: ['simple.wikipedia.org'],
};

export function readingMinutes(text) {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

/** Returns the article or throws an Error that says what is wrong in which file. */
export function parseArticle(fileName, raw) {
  const fail = (message) => {
    throw new Error(`${fileName}: ${message}`);
  };

  const source = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n'); // Windows files
  const match = source.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) fail('the file must start with a --- block and the text must come after the second ---');

  const fields = {};
  for (const line of match[1].split('\n')) {
    if (!line.trim()) continue;
    const at = line.indexOf(':');
    if (at === -1) fail(`line "${line}" has no ":"`);
    fields[line.slice(0, at).trim()] = line.slice(at + 1).trim();
  }

  const title = fields.title ?? '';
  if (!title) fail('title is empty');
  if (title.length > TITLE_MAX_LENGTH) fail(`title is longer than ${TITLE_MAX_LENGTH} characters`);

  const category = (fields.category ?? '').toLowerCase();
  if (!CATEGORIES.includes(category)) fail(`category must be one of ${CATEGORIES.join(', ')}`);

  const level = (fields.level ?? '').toUpperCase();
  if (!LEVELS.includes(level)) fail(`level must be one of ${LEVELS.join(', ')}`);

  const licenceKey = (fields.licence ?? '').toLowerCase();
  if (!LICENCES[licenceKey]) fail('licence must be voa or wikipedia');

  let url;
  try {
    url = new URL(fields.source_url ?? '');
  } catch {
    fail('source_url is not a link');
  }
  if (url.protocol !== 'https:') fail('source_url must start with https://');
  if (!ALLOWED_HOSTS[licenceKey].includes(url.hostname)) {
    fail(`a ${licenceKey} article must link to ${ALLOWED_HOSTS[licenceKey].join(' or ')}`);
  }

  const changes = fields.changes ?? '';
  if (licenceKey === 'wikipedia' && !changes) fail('CC BY-SA needs a note about changes, e.g. "changes: Shortened."');

  const text = match[2]
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.replace(/\s*\n\s*/g, ' ').trim())
    .filter(Boolean)
    .join('\n\n');
  if (!text) fail('the text is empty');
  if (text.length > TEXT_MAX_LENGTH) fail(`the text is longer than ${TEXT_MAX_LENGTH} characters`);
  if (/\b(AP|Reuters|AFP)\b|Associated Press/.test(text) && licenceKey === 'voa') {
    fail('the text mentions AP, Reuters or AFP: such VOA texts are not public domain, choose another one');
  }

  const licence = changes ? `${LICENCES[licenceKey]}. Changes: ${changes}` : LICENCES[licenceKey];

  return {
    title,
    category,
    level,
    reading_minutes: readingMinutes(text),
    text,
    source_url: url.toString(),
    licence,
  };
}
