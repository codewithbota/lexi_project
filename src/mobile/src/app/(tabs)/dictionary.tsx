// LEX-94: Dictionary tab (Figma screen 10). The lesson history list comes in LEX-43.
import { ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { colors } from '@/constants/colors';
import { en } from '@/i18n/en';

export default function DictionaryScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{en.tabs.dictionary}</Text>
        <EmptyState icon="🔖" title={en.dictionary.emptyTitle} hint={en.dictionary.emptyHint} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { padding: 20, gap: 16 },
  title: { fontSize: 30, fontWeight: '700', color: colors.text },
});
