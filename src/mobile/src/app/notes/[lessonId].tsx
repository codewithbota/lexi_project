// LEX-41 / LEX-42: Study notes screen.
// 1. Consent before the first AI call (NFR-08). Declining only closes this screen: reading still works.
// 2. The selected items are sent in batches of 10; progress "10 / 23", "20 / 23", "23 / 23".
// 3. Cards appear as answers arrive; a failed item has Try again; Add to dictionary / Add all.
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/PrimaryButton';
import { colors } from '@/constants/colors';
import { ConsentCard } from '@/features/notes/ConsentCard';
import { NoteCard } from '@/features/notes/NoteCard';
import {
  addToDictionary,
  generateBatch,
  giveAiConsent,
  hasAiConsent,
  listNotes,
  type StudyNote,
} from '@/features/notes/notes-api';
import { itemsToPrepare, runBatches } from '@/features/notes/notes-pipeline';
import { type Highlight, listHighlights } from '@/features/reader/highlights-api';
import { en } from '@/i18n/en';

type Consent = 'checking' | 'needed' | 'given';

export default function StudyNotesScreen() {
  const { lessonId } = useLocalSearchParams<{ lessonId: string }>();
  const router = useRouter();

  const [consent, setConsent] = useState<Consent>('checking');
  const [savingConsent, setSavingConsent] = useState(false);
  const [highlights, setHighlights] = useState<Highlight[]>([]);
  const [notes, setNotes] = useState<Map<string, StudyNote>>(new Map()); // by highlight_id
  const [failedLocal, setFailedLocal] = useState<Set<string>>(new Set()); // failed without a saved row
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [running, setRunning] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [saving, setSaving] = useState<Set<string>>(new Set()); // note ids being added
  const [retrying, setRetrying] = useState<Set<string>>(new Set()); // highlight ids being retried
  const started = useRef(false);

  const reloadNotes = useCallback(async () => {
    const list = await listNotes(lessonId);
    setNotes(new Map(list.map((note) => [note.highlight_id, note])));
    return list;
  }, [lessonId]);

  const handleStop = useCallback((reason: 'daily_limit_reached' | 'consent_required') => {
    if (reason === 'consent_required') setConsent('needed');
    else setNotice(en.notes.dailyLimit);
  }, []);

  const prepareAll = useCallback(
    async (allHighlights: Highlight[], existing: StudyNote[]) => {
      const ready = new Set(existing.filter((n) => n.status === 'ready').map((n) => n.highlight_id));
      const ids = itemsToPrepare(
        allHighlights.map((h) => h.id),
        ready,
      );
      if (ids.length === 0) return;

      setRunning(true);
      setNotice(null);
      setFailedLocal(new Set());
      setProgress({ done: 0, total: ids.length });

      const summary = await runBatches(
        ids,
        async (batch) => {
          const outcome = await generateBatch(lessonId, batch);
          await reloadNotes().catch(() => undefined); // show new cards after every batch
          return outcome;
        },
        (current) => {
          setProgress({ done: current.done, total: current.total });
          setFailedLocal(new Set(current.failedIds));
        },
      );

      if (summary.stoppedBy) {
        // Items that were not sent can be tried again later
        const answered = new Set([...summary.readyIds, ...summary.failedIds]);
        setFailedLocal(new Set([...summary.failedIds, ...ids.filter((id) => !answered.has(id))]));
        handleStop(summary.stoppedBy);
      }
      setRunning(false);
    },
    [lessonId, reloadNotes, handleStop],
  );

  // First load: consent, highlights and existing notes
  useEffect(() => {
    Promise.all([hasAiConsent(), listHighlights(lessonId), reloadNotes()])
      .then(([given, loadedHighlights, existing]) => {
        setHighlights(loadedHighlights);
        setConsent(given ? 'given' : 'needed');
        if (given && !started.current) {
          started.current = true;
          prepareAll(loadedHighlights, existing);
        }
      })
      .catch(() => setNotice(en.errors.network));
  }, [lessonId, reloadNotes, prepareAll]);

  async function handleAgree() {
    setSavingConsent(true);
    try {
      await giveAiConsent();
      setConsent('given');
      started.current = true;
      await prepareAll(highlights, [...notes.values()]);
    } catch {
      Alert.alert(en.errors.unknown);
    } finally {
      setSavingConsent(false);
    }
  }

  async function handleRetry(highlightId: string) {
    setRetrying((current) => new Set(current).add(highlightId));
    const outcome = await generateBatch(lessonId, [highlightId]);
    await reloadNotes().catch(() => undefined);
    setRetrying((current) => {
      const next = new Set(current);
      next.delete(highlightId);
      return next;
    });
    if (outcome.kind === 'stop') handleStop(outcome.reason);
    else if (outcome.kind === 'ok' && outcome.readyIds.includes(highlightId)) {
      setFailedLocal((current) => {
        const next = new Set(current);
        next.delete(highlightId);
        return next;
      });
    }
  }

  async function handleAdd(noteIds: string[]) {
    setSaving((current) => new Set([...current, ...noteIds]));
    try {
      await addToDictionary(noteIds);
      setNotes((current) => {
        const next = new Map(current);
        for (const note of next.values()) if (noteIds.includes(note.id)) next.set(note.highlight_id, { ...note, is_saved: true });
        return next;
      });
    } catch {
      Alert.alert(en.errors.unknown);
    } finally {
      setSaving((current) => new Set([...current].filter((id) => !noteIds.includes(id))));
    }
  }

  const readyUnsaved = useMemo(
    () => [...notes.values()].filter((n) => n.status === 'ready' && !n.is_saved).map((n) => n.id),
    [notes],
  );
  const readyCount = [...notes.values()].filter((n) => n.status === 'ready').length;

  if (consent === 'checking') {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ headerShown: true, title: en.notes.title }} />
        {notice ? <Text style={styles.notice}>{notice}</Text> : <ActivityIndicator size="large" color={colors.primary} />}
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: en.notes.title }} />

      {consent === 'needed' ? (
        <View style={styles.container}>
          <ConsentCard saving={savingConsent} onAgree={handleAgree} onDecline={() => router.back()} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.container}>
          {/* Progress or summary */}
          {running && progress ? (
            <View style={styles.progressBox}>
              <Text style={styles.progressText}>{en.notes.preparing(progress.done, progress.total)}</Text>
              <View style={styles.track}>
                <View style={[styles.fill, { width: `${(progress.done / Math.max(progress.total, 1)) * 100}%` }]} />
              </View>
            </View>
          ) : (
            <View style={styles.summary}>
              <Text style={styles.summaryText}>{en.notes.readyCount(readyCount, highlights.length)}</Text>
              {readyUnsaved.length > 0 ? (
                <PrimaryButton
                  title={en.notes.addAll(readyUnsaved.length)}
                  onPress={() => handleAdd(readyUnsaved)}
                  loading={readyUnsaved.some((id) => saving.has(id))}
                />
              ) : null}
            </View>
          )}

          {notice ? <Text style={styles.notice}>{notice}</Text> : null}

          {highlights.map((highlight) => {
            const saved = notes.get(highlight.id);
            const note: StudyNote | undefined =
              saved ??
              (failedLocal.has(highlight.id)
                ? ({ id: highlight.id, highlight_id: highlight.id, status: 'failed', examples: [], is_saved: false } as unknown as StudyNote)
                : undefined);
            return (
              <NoteCard
                key={highlight.id}
                selectedText={highlight.text}
                note={note}
                saving={note ? saving.has(note.id) : false}
                retrying={retrying.has(highlight.id)}
                onAdd={() => note && handleAdd([note.id])}
                onRetry={() => handleRetry(highlight.id)}
              />
            );
          })}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, backgroundColor: colors.background },
  container: { padding: 16, gap: 12 },
  progressBox: { gap: 8, paddingVertical: 4 },
  progressText: { fontSize: 15, fontWeight: '600', color: colors.text },
  track: { height: 8, borderRadius: 4, backgroundColor: colors.border, overflow: 'hidden' },
  fill: { height: 8, backgroundColor: colors.primary },
  summary: { gap: 10 },
  summaryText: { fontSize: 15, fontWeight: '600', color: colors.text },
  notice: { fontSize: 14, color: colors.danger, textAlign: 'center' },
});
