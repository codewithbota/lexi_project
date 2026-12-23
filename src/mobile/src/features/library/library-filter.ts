// LEX-34: search, filters and sort for the Library. Pure functions, tested without the database.

export type Category = 'life' | 'sport' | 'food' | 'health';
export type Level = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';
export type SortOrder = 'newest' | 'shortest';

export const CATEGORIES: Category[] = ['life', 'sport', 'food', 'health'];
export const LIBRARY_LEVELS: Level[] = ['A2', 'B1', 'B2'];

export type ArticleCard = {
  id: string;
  title: string;
  category: Category;
  level: Level;
  reading_minutes: number;
  created_at: string;
};

export type LibraryFilter = {
  search: string;
  category: Category | 'all';
  level: Level | 'all';
  sort: SortOrder;
};

export const DEFAULT_FILTER: LibraryFilter = { search: '', category: 'all', level: 'all', sort: 'newest' };

const LEVEL_ORDER: Level[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];

/** Articles that match the search and filters, in the chosen order. */
export function filterArticles(articles: ArticleCard[], filter: LibraryFilter): ArticleCard[] {
  const query = filter.search.trim().toLowerCase();
  const result = articles.filter(
    (a) =>
      (filter.category === 'all' || a.category === filter.category) &&
      (filter.level === 'all' || a.level === filter.level) &&
      (query === '' || a.title.toLowerCase().includes(query)),
  );

  return result.sort((a, b) => {
    if (filter.sort === 'shortest') {
      return a.reading_minutes - b.reading_minutes || LEVEL_ORDER.indexOf(a.level) - LEVEL_ORDER.indexOf(b.level);
    }
    return b.created_at.localeCompare(a.created_at) || a.title.localeCompare(b.title);
  });
}

/** Groups articles by category in a fixed order (Life, Sport, Food, Health); empty groups are left out. */
export function groupByCategory(articles: ArticleCard[]): { category: Category; articles: ArticleCard[] }[] {
  return CATEGORIES.map((category) => ({ category, articles: articles.filter((a) => a.category === category) })).filter(
    (group) => group.articles.length > 0,
  );
}
