// LEX-42: one study note card. A failed item shows "Try again" instead of the note.
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '@/components/PrimaryButton';
import { TextButton } from '@/components/TextButton';
import { colors } from '@/constants/colors';
import { en } from '@/i18n/en';

import type { StudyNote } from './notes-api';

type Props = {
  selectedText: string; // the word or phrase as it is in the text
  note: StudyNote | undefined; // undefined = still waiting for the AI
  saving: boolean;
  retrying: boolean;
  onAdd: () => void;
  onRetry: () => void;
};

export function NoteCard({ selectedText, note, saving, retrying, onAdd, onRetry }: Props) {
  if (!note || retrying) {
    return (
      <View style={[styles.card, styles.waiting]}>
        <Text style={styles.word}>{selectedText}</Text>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  if (note.status === 'failed') {
    return (
      <View style={[styles.card, styles.failed]}>
        <Text style={styles.word}>{selectedText}</Text>
        <Text style={styles.muted}>{en.notes.failed}</Text>
        <TextButton title={en.notes.tryAgain} onPress={onRetry} />
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.word}>{note.base_form}</Text>
        {note.part_of_speech ? <Text style={styles.pos}>{note.part_of_speech}</Text> : null}
      </View>
      <Text style={styles.translation}>{note.translation}</Text>

      <Text style={styles.label}>{en.notes.meaning}</Text>
      <Text style={styles.body}>{note.simple_explanation}</Text>

      <Text style={styles.label}>{en.notes.inThisText}</Text>
      <Text style={styles.body}>{note.context_meaning}</Text>

      <Text style={styles.label}>{en.notes.examples}</Text>
      {note.examples.map((example) => (
        <View key={example.sentence} style={styles.example}>
          <Text style={styles.body}>{example.sentence}</Text>
          <Text style={styles.muted}>{example.translation}</Text>
        </View>
      ))}

      <View style={styles.button}>
        {note.is_saved ? (
          <Text style={styles.added}>✓ {en.notes.added}</Text>
        ) : (
          <PrimaryButton title={en.notes.addToDictionary} onPress={onAdd} loading={saving} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.surface, borderRadius: 16, borderWidth: 1, borderColor: colors.border, padding: 16, gap: 6 },
  waiting: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  failed: { borderColor: colors.danger },
  header: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  word: { fontSize: 20, fontWeight: '700', color: colors.text },
  pos: { fontSize: 14, color: colors.muted, fontStyle: 'italic' },
  translation: { fontSize: 18, color: colors.primary, fontWeight: '600', marginBottom: 4 },
  label: { fontSize: 12, fontWeight: '700', color: colors.muted, textTransform: 'uppercase', marginTop: 6 },
  body: { fontSize: 15, lineHeight: 21, color: colors.text },
  muted: { fontSize: 14, lineHeight: 20, color: colors.muted },
  example: { gap: 2, marginBottom: 4 },
  button: { marginTop: 10 },
  added: { fontSize: 15, fontWeight: '600', color: colors.success, textAlign: 'center', paddingVertical: 12 },
});
