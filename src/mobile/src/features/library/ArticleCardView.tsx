// LEX-34: one article in the Library (Figma screen 2): coloured square, title, "B1 · 5 min read".
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';
import { en } from '@/i18n/en';

import type { ArticleCard, Category } from './library-filter';

// Soft colours from the prototype, one per category
const CATEGORY_COLOURS: Record<Category, { background: string; emoji: string }> = {
  life: { background: '#EEE3D3', emoji: '🏡' },
  sport: { background: '#DCE4EE', emoji: '⚽' },
  food: { background: '#F6E7A8', emoji: '🍞' },
  health: { background: '#CFE3DA', emoji: '💚' },
};

type Props = {
  article: ArticleCard;
  opening: boolean;
  onPress: () => void;
};

export function ArticleCardView({ article, opening, onPress }: Props) {
  const look = CATEGORY_COLOURS[article.category];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={opening}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={[styles.square, { backgroundColor: look.background }]}>
        <Text style={styles.emoji}>{look.emoji}</Text>
      </View>
      <View style={styles.texts}>
        <Text style={styles.title} numberOfLines={2}>
          {article.title}
        </Text>
        <Text style={styles.meta}>{en.library.meta(article.level, article.reading_minutes)}</Text>
      </View>
      {opening ? <ActivityIndicator color={colors.primary} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.7 },
  square: { width: 52, height: 52, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  emoji: { fontSize: 24 },
  texts: { flex: 1, gap: 4 },
  title: { fontSize: 16, fontWeight: '600', color: colors.text },
  meta: { fontSize: 13, color: colors.muted },
});
