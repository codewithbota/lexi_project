// LEX-36: "Add material" menu. Library comes in LEX-34; PDF upload is planned later (shown as Coming soon).
import { Stack, useRouter } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MenuItem } from '@/components/MenuItem';
import { colors } from '@/constants/colors';
import { en } from '@/i18n/en';

export default function AddMaterialScreen() {
  const router = useRouter();

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: en.addMaterial.title }} />
      <View style={styles.container}>
        <Text style={styles.subtitle}>{en.addMaterial.subtitle}</Text>

        <MenuItem
          title={en.addMaterial.pasteText}
          hint={en.addMaterial.pasteTextHint}
          onPress={() => router.push('/paste-text')}
        />
        <MenuItem
          title={en.addMaterial.library}
          hint={en.addMaterial.libraryHint}
          disabled
          badge={en.addMaterial.comingSoon}
        />
        <MenuItem title={en.addMaterial.uploadPdf} disabled badge={en.addMaterial.comingSoon} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { padding: 24, gap: 12 },
  subtitle: { fontSize: 15, color: colors.muted, marginBottom: 4 },
});
