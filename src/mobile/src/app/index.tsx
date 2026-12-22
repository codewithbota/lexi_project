// LEX-33: temporary home screen for signed-in users. It will become the Library (LEX-34).
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/PrimaryButton';
import { colors } from '@/constants/colors';
import { useAuth } from '@/features/auth/AuthProvider';
import { en } from '@/i18n/en';
import { supabase } from '@/lib/supabase';

export default function HomeScreen() {
  const { session } = useAuth();
  const [loading, setLoading] = useState(false);

  async function handleSignOut() {
    setLoading(true);
    await supabase.auth.signOut();
    // The root layout sees that the session is gone and opens the log in screen.
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.logo}>Lexi</Text>
        <Text style={styles.label}>{en.home.signedInAs}</Text>
        <Text style={styles.email}>{session?.user.email}</Text>
        <View style={styles.button}>
          <PrimaryButton title={en.auth.signOut} onPress={handleSignOut} loading={loading} />
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, justifyContent: 'center', padding: 24, gap: 8 },
  logo: { fontSize: 32, fontWeight: '800', color: colors.primary, marginBottom: 16 },
  label: { fontSize: 15, color: colors.muted },
  email: { fontSize: 18, fontWeight: '600', color: colors.text },
  button: { marginTop: 24 },
});
