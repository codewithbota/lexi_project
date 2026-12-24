// LEX-34: Library search, filters and sort.
import { describe, expect, it } from '@jest/globals';

import { type ArticleCard, DEFAULT_FILTER, filterArticles, groupByCategory } from '../library-filter';

const a = (id: string, title: string, category: ArticleCard['category'], level: ArticleCard['level'], minutes: number, day: number): ArticleCard => ({
  id,
  title,
  category,
  level,
  reading_minutes: minutes,
  created_at: `2026-12-${String(day).padStart(2, '0')}T10:00:00Z`,
});

const articles = [
  a('1', 'Bread', 'food', 'A2', 3, 20),
  a('2', 'How Sleep Shapes Memory', 'health', 'B1', 5, 22),
  a('3', 'Football', 'sport', 'A2', 4, 21),
  a('4', 'Coffee and Health', 'food', 'B2', 7, 23),
];

describe('filterArticles', () => {
  it('shows everything, newest first, by default', () => {
    expect(filterArticles(articles, DEFAULT_FILTER).map((x) => x.id)).toEqual(['4', '2', '3', '1']);
  });
  it('filters by category', () => {
    expect(filterArticles(articles, { ...DEFAULT_FILTER, category: 'food' }).map((x) => x.id)).toEqual(['4', '1']);
  });
  it('filters by level', () => {
    expect(filterArticles(articles, { ...DEFAULT_FILTER, level: 'A2' }).map((x) => x.id)).toEqual(['3', '1']);
  });
  it('searches the title, ignoring case and spaces', () => {
    expect(filterArticles(articles, { ...DEFAULT_FILTER, search: '  HEALTH ' }).map((x) => x.id)).toEqual(['4']);
  });
  it('combines search, category and level', () => {
    expect(filterArticles(articles, { search: 'o', category: 'food', level: 'B2', sort: 'newest' }).map((x) => x.id)).toEqual(['4']);
  });
  it('sorts by reading time', () => {
    expect(filterArticles(articles, { ...DEFAULT_FILTER, sort: 'shortest' }).map((x) => x.id)).toEqual(['1', '3', '2', '4']);
  });
  it('does not change the original list', () => {
    const copy = [...articles];
    filterArticles(articles, { ...DEFAULT_FILTER, sort: 'shortest' });
    expect(articles).toEqual(copy);
  });
});

describe('groupByCategory', () => {
  it('keeps the order Life, Sport, Food, Health and skips empty ones', () => {
    expect(groupByCategory(articles).map((g) => g.category)).toEqual(['sport', 'food', 'health']);
  });
});
