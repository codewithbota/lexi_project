// LEX-34 / LEX-94: Library tab — the first screen after login (Figma screen 2).
// Search, category and level filters, sort; tapping an article opens it in the reader as a lesson.
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Chip } from '@/components/Chip';
import { EmptyState } from '@/components/EmptyState';
import { TextButton } from '@/components/TextButton';
import { colors } from '@/constants/colors';
import { AddMaterialMenu } from '@/features/home/AddMaterialMenu';
import { ArticleCardView } from '@/features/library/ArticleCardView';
import { listArticles, openArticleAsLesson } from '@/features/library/articles-api';
import {
  type ArticleCard,
  CATEGORIES,
  DEFAULT_FILTER,
  filterArticles,
  groupByCategory,
  LIBRARY_LEVELS,
  type LibraryFilter,
} from '@/features/library/library-filter';
import { en } from '@/i18n/en';

export default function LibraryScreen() {
  const router = useRouter();
  const [articles, setArticles] = useState<ArticleCard[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<LibraryFilter>(DEFAULT_FILTER);
  const [openingId, setOpeningId] = useState<string | null>(null);

  const load = useCallback(() => {
    setFailed(false);
    listArticles()
      .then(setArticles)
      .catch(() => setFailed(true));
  }, []);

  useEffect(load, [load]);

  const groups = useMemo(() => groupByCategory(filterArticles(articles ?? [], filter)), [articles, filter]);

  async function handleOpen(articleId: string) {
    setOpeningId(articleId);
    try {
      const lessonId = await openArticleAsLesson(articleId);
      router.push({ pathname: '/lesson/[id]', params: { id: lessonId } });
    } catch {
      Alert.alert(en.errors.network);
    } finally {
      setOpeningId(null);
    }
  }

  const update = (change: Partial<LibraryFilter>) => setFilter((current) => ({ ...current, ...change }));

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.flex}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>{en.tabs.library}</Text>

          <TextInput
            value={filter.search}
            onChangeText={(search) => update({ search })}
            placeholder={en.library.search}
            placeholderTextColor={colors.muted}
            style={styles.search}
            autoCorrect={false}
            returnKeyType="search"
          />

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
            <Chip title={en.library.all} selected={filter.category === 'all'} onPress={() => update({ category: 'all' })} />
            {CATEGORIES.map((category) => (
              <Chip
                key={category}
                title={en.library.categories[category]}
                selected={filter.category === category}
                onPress={() => update({ category })}
              />
            ))}
          </ScrollView>

          <View style={styles.row}>
            <View style={styles.chips}>
              <Chip title={en.library.allLevels} selected={filter.level === 'all'} onPress={() => update({ level: 'all' })} />
              {LIBRARY_LEVELS.map((level) => (
                <Chip key={level} title={level} selected={filter.level === level} onPress={() => update({ level })} />
              ))}
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => update({ sort: filter.sort === 'newest' ? 'shortest' : 'newest' })}
              style={styles.sort}
            >
              <Text style={styles.sortText}>{filter.sort === 'newest' ? en.library.newest : en.library.shortest} ⇅</Text>
            </Pressable>
          </View>

          {failed ? (
            <View style={styles.center}>
              <Text style={styles.muted}>{en.errors.network}</Text>
              <TextButton title={en.notes.tryAgain} onPress={load} />
            </View>
          ) : articles === null ? (
            <ActivityIndicator style={styles.loader} color={colors.primary} />
          ) : articles.length === 0 ? (
            <EmptyState icon="📚" title={en.library.emptyTitle} hint={en.library.emptyHint} />
          ) : groups.length === 0 ? (
            <EmptyState icon="🔍" title={en.library.nothingFound} hint={en.library.nothingFoundHint} />
          ) : (
            groups.map((group) => (
              <View key={group.category} style={styles.group}>
                <Text style={styles.groupTitle}>{en.library.categories[group.category]}</Text>
                {group.articles.map((article) => (
                  <ArticleCardView
                    key={article.id}
                    article={article}
                    opening={openingId === article.id}
                    onPress={() => handleOpen(article.id)}
                  />
                ))}
              </View>
            ))
          )}
        </ScrollView>
        <AddMaterialMenu />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  container: { padding: 20, gap: 12, paddingBottom: 100 },
  title: { fontSize: 30, fontWeight: '700', color: colors.text },
  search: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surface,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 16,
    color: colors.text,
  },
  chips: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  sort: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: colors.primarySoft },
  sortText: { fontSize: 13, fontWeight: '600', color: colors.primary },
  group: { gap: 10, marginTop: 8 },
  groupTitle: { fontSize: 18, fontWeight: '700', color: colors.text },
  center: { alignItems: 'center', gap: 8, paddingVertical: 24 },
  muted: { fontSize: 15, color: colors.muted },
  loader: { marginTop: 32 },
});
