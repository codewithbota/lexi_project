// LEX-36: lesson screen placeholder. Shows that the lesson was saved and how many reader parts it has.
// Akbota replaces the body with the reader in LEX-30.
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/constants/colors';
import { getLesson, type Lesson } from '@/features/lessons/lessons-api';
import { splitIntoParts } from '@/features/text/split-text';
import { en } from '@/i18n/en';

export default function LessonScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getLesson(id)
      .then(setLesson)
      .catch(() => setLesson(null))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!lesson) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>{en.lessons.notFound}</Text>
      </View>
    );
  }

  const parts = splitIntoParts(lesson.text);

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: lesson.title }} />
      <View style={styles.container}>
        <Text style={styles.title}>{lesson.title}</Text>
        <Text style={styles.muted}>
          {en.lessons.characters(lesson.text.length)} · {en.lessons.parts(parts.length)}
        </Text>
        <Text style={styles.preview} numberOfLines={8}>
          {lesson.text}
        </Text>
        <Text style={styles.muted}>{en.lessons.readerComingSoon}</Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  container: { padding: 24, gap: 12 },
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  muted: { fontSize: 14, color: colors.muted },
  preview: { fontSize: 16, lineHeight: 24, color: colors.text },
});
