// LEX-94: Profile tab (Figma screen 16): name letter, email, Show tips again, Log out.
// Settings (languages, theme, daily goal, reminders) come later in their own tasks.
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/PrimaryButton';
import { TextButton } from '@/components/TextButton';
import { colors } from '@/constants/colors';
import { useAuth } from '@/features/auth/AuthProvider';
import { resetAllTips } from '@/features/tips/useTip';
import { en } from '@/i18n/en';
import { supabase } from '@/lib/supabase';

export default function ProfileScreen() {
  const { session } = useAuth();
  const email = session?.user.email ?? '';
  const [name, setName] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!session) return;
    supabase
      .from('profiles')
      .select('display_name')
      .eq('id', session.user.id)
      .single()
      .then(({ data }) => setName(data?.display_name ?? null));
  }, [session]);

  const shownName = name || email.split('@')[0];
  const letter = shownName.charAt(0).toUpperCase() || '?';

  async function handleSignOut() {
    setSigningOut(true);
    await supabase.auth.signOut();
    // The root layout sees that the session is gone and opens the log in screen.
  }

  async function handleResetTips() {
    await resetAllTips();
    Alert.alert(en.profile.showTipsAgain, en.profile.tipsReset);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.title}>{en.tabs.profile}</Text>

        <View style={styles.card}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{letter}</Text>
          </View>
          <View style={styles.flex}>
            <Text style={styles.name}>{shownName}</Text>
            <Text style={styles.email}>{email}</Text>
          </View>
        </View>

        <Text style={styles.note}>{en.profile.settingsLater}</Text>

        <View style={styles.actions}>
          <TextButton title={en.profile.showTipsAgain} onPress={handleResetTips} />
          <PrimaryButton title={en.auth.signOut} onPress={handleSignOut} loading={signingOut} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { padding: 20, gap: 16 },
  title: { fontSize: 30, fontWeight: '700', color: colors.text },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 22, fontWeight: '700', color: colors.primary },
  flex: { flex: 1 },
  name: { fontSize: 18, fontWeight: '700', color: colors.text },
  email: { fontSize: 14, color: colors.muted },
  note: { fontSize: 14, color: colors.muted },
  actions: { gap: 12, marginTop: 8 },
});
