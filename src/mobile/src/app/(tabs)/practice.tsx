// LEX-94: Practice tab (Figma screen 11). The three exercises are grey until LEX-45 and later tasks.
// The number of words due today is real: it counts rows in srs_state created by "Add to dictionary".
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MenuItem } from '@/components/MenuItem';
import { colors } from '@/constants/colors';
import { countDueToday } from '@/features/home/practice-api';
import { en } from '@/i18n/en';

export default function PracticeScreen() {
  const [due, setDue] = useState<number | null>(null);

  // Recount every time the tab is opened, so new dictionary words show up at once
  useFocusEffect(
    useCallback(() => {
      countDueToday()
        .then(setDue)
        .catch(() => setDue(null));
    }, []),
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{en.tabs.practice}</Text>

        <MenuItem icon="🗂" title={en.practice.flashcards} hint={en.practice.flashcardsHint} disabled badge={en.addMaterial.comingSoon} />
        <MenuItem icon="✏️" title={en.practice.insertWord} hint={en.practice.insertWordHint} disabled badge={en.addMaterial.comingSoon} />
        <MenuItem icon="🔗" title={en.practice.matchWords} hint={en.practice.matchWordsHint} disabled badge={en.addMaterial.comingSoon} />

        {due !== null ? (
          <View style={styles.dueBox}>
            <Text style={styles.dueText}>{en.practice.due(due)}</Text>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { padding: 20, gap: 12 },
  title: { fontSize: 30, fontWeight: '700', color: colors.text, marginBottom: 4 },
  dueBox: { marginTop: 8, padding: 14, borderRadius: 14, backgroundColor: colors.primarySoft },
  dueText: { fontSize: 15, color: colors.primary, fontWeight: '600', textAlign: 'center' },
});
