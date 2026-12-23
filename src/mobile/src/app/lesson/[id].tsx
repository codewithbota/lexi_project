// LEX-30 / LEX-39 / LEX-41: reader screen. Replaces the lesson placeholder from LEX-36.
// The text is shown part by part (LEX-32); words are selected by tapping (rules in features/reader/selection.ts).
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, type ScrollViewInstance, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/PrimaryButton';
import { TextButton } from '@/components/TextButton';
import { colors } from '@/constants/colors';
import { getLesson, type Lesson } from '@/features/lessons/lessons-api';
import { createHighlight, deleteHighlight, type Highlight, listHighlights } from '@/features/reader/highlights-api';
import { MAX_ITEMS_PER_LESSON, MAX_PHRASE_WORDS } from '@/features/reader/reader-config';
import { ReaderText } from '@/features/reader/ReaderText';
import { decideTap, type Range, selectPending } from '@/features/reader/selection';
import type { Token } from '@/features/reader/tokenize';
import { findSentence, splitIntoParts } from '@/features/text/split-text';
import { TipModal } from '@/features/tips/TipModal';
import { useTip } from '@/features/tips/useTip';
import { en } from '@/i18n/en';

export default function ReaderScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const tip = useTip('reader');
  const scrollRef = useRef<ScrollViewInstance>(null);

  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [loading, setLoading] = useState(true);
  const [partIndex, setPartIndex] = useState(0);
  const [pending, setPending] = useState<{ index: number; words: Token[] } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([getLesson(id), listHighlights(id)])
      .then(([loadedLesson, loadedHighlights]) => {
        setLesson(loadedLesson);
        setHighlights(loadedHighlights);
      })
      .catch(() => setLesson(null))
      .finally(() => setLoading(false));
  }, [id]);

  const parts = useMemo(() => (lesson ? splitIntoParts(lesson.text) : []), [lesson]);
  const part = parts[partIndex];

  const selectedRanges = useMemo(
    () => highlights.map((h) => ({ start: h.start_offset, end: h.end_offset, isPhrase: h.colour === 'green' })),
    [highlights],
  );
  const pendingRange: Range | null = pending ? selectPending(pending.words, pending.index) : null;

  const saveRange = useCallback(
    async (range: Range, isPhrase: boolean) => {
      if (!lesson) return;
      setPending(null);
      setBusy(true);
      try {
        const created = await createHighlight({
          lessonId: lesson.id,
          start: range.start,
          end: range.end,
          text: lesson.text.slice(range.start, range.end),
          sentence: findSentence(lesson.text, range.start, range.end),
          colour: isPhrase ? 'green' : 'yellow',
        });
        setHighlights((current) => [...current, created].sort((a, b) => a.start_offset - b.start_offset));
      } catch {
        Alert.alert(en.errors.unknown);
      } finally {
        setBusy(false);
      }
    },
    [lesson],
  );

  const handleTapWord = useCallback(
    async (wordIndex: number, words: Token[]) => {
      if (busy) return;
      const result = decideTap({
        words,
        tappedIndex: wordIndex,
        pendingIndex: pending ? pending.index : null,
        selected: selectedRanges,
        maxItems: MAX_ITEMS_PER_LESSON,
        maxPhraseWords: MAX_PHRASE_WORDS,
      });

      switch (result.type) {
        case 'pending':
          setPending({ index: result.wordIndex, words });
          return;
        case 'create':
          await saveRange(result.range, result.isPhrase);
          return;
        case 'remove': {
          const removed = highlights[result.index];
          setPending(null);
          setHighlights((current) => current.filter((h) => h.id !== removed.id));
          deleteHighlight(removed.id).catch(() => {
            setHighlights((current) => [...current, removed].sort((a, b) => a.start_offset - b.start_offset));
            Alert.alert(en.errors.unknown);
          });
          return;
        }
        case 'blocked':
          setPending(null);
          Alert.alert(result.reason === 'limit' ? en.reader.limitReached(MAX_ITEMS_PER_LESSON) : en.reader.overlap);
      }
    },
    [busy, pending, selectedRanges, highlights, saveRange],
  );

  function goToPart(index: number) {
    setPending(null);
    setPartIndex(index);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!lesson || !part) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>{en.lessons.notFound}</Text>
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: lesson.title }} />

      {/* Part navigation */}
      <View style={styles.partBar}>
        <Pressable disabled={partIndex === 0} onPress={() => goToPart(partIndex - 1)} hitSlop={12}>
          <Text style={[styles.arrow, partIndex === 0 && styles.arrowDisabled]}>‹</Text>
        </Pressable>
        <Text style={styles.muted}>{en.reader.partOf(partIndex + 1, parts.length)}</Text>
        <Pressable disabled={partIndex === parts.length - 1} onPress={() => goToPart(partIndex + 1)} hitSlop={12}>
          <Text style={[styles.arrow, partIndex === parts.length - 1 && styles.arrowDisabled]}>›</Text>
        </Pressable>
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={styles.textContainer}>
        <ReaderText
          text={lesson.text}
          from={part.start}
          to={part.end}
          selected={selectedRanges}
          pending={pendingRange}
          onTapWord={handleTapWord}
        />
      </ScrollView>

      {/* Bottom bar: pending word actions, or the counter and Prepare study notes */}
      <View style={styles.bottomBar}>
        {pending && pendingRange ? (
          <>
            <Text style={styles.pendingText} numberOfLines={1}>
              “{lesson.text.slice(pendingRange.start, pendingRange.end)}” · {en.reader.tapLastWord}
            </Text>
            <View style={styles.row}>
              <View style={styles.flex}>
                <TextButton title={en.reader.cancel} onPress={() => setPending(null)} />
              </View>
              <View style={styles.flex}>
                <PrimaryButton title={en.reader.addWord} onPress={() => saveRange(pendingRange, false)} loading={busy} />
              </View>
            </View>
          </>
        ) : (
          <>
            <Text style={[styles.counter, highlights.length >= MAX_ITEMS_PER_LESSON && styles.counterFull]}>
              {en.reader.selectedCount(highlights.length, MAX_ITEMS_PER_LESSON)}
            </Text>
            <PrimaryButton
              title={en.reader.prepareNotes}
              disabled={highlights.length === 0}
              onPress={() => router.push({ pathname: '/notes/[lessonId]', params: { lessonId: lesson.id } })}
            />
          </>
        )}
      </View>

      <TipModal tipId="reader" visible={tip.visible} onClose={tip.dismiss} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.surface },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  flex: { flex: 1 },
  partBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 24,
    paddingVertical: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  arrow: { fontSize: 30, color: colors.primary, paddingHorizontal: 8 },
  arrowDisabled: { color: colors.border },
  textContainer: { padding: 24, paddingBottom: 48 },
  muted: { fontSize: 14, color: colors.muted },
  bottomBar: {
    padding: 16,
    gap: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  pendingText: { fontSize: 14, color: colors.text },
  row: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  counter: { fontSize: 14, color: colors.muted, textAlign: 'center' },
  counterFull: { color: colors.danger, fontWeight: '700' },
});
