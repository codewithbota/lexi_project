// LEX-94: Library tab — the first screen after login (Figma screen 2).
// Articles by category and level come in LEX-34 / LEX-35; until then an empty state points to "+".
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { EmptyState } from '@/components/EmptyState';
import { colors } from '@/constants/colors';
import { AddMaterialMenu } from '@/features/home/AddMaterialMenu';
import { en } from '@/i18n/en';

export default function LibraryScreen() {
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.flex}>
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.title}>{en.tabs.library}</Text>
          <Text style={styles.subtitle}>{en.library.subtitle}</Text>
          <EmptyState icon="📚" title={en.library.emptyTitle} hint={en.library.emptyHint} />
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
  subtitle: { fontSize: 15, color: colors.muted, marginBottom: 8 },
});
