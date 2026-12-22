// LEX-33: log in screen (FR-01).
import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/PrimaryButton';
import { TextField } from '@/components/TextField';
import { colors } from '@/constants/colors';
import { toAuthMessage } from '@/features/auth/auth-errors';
import { validateEmail } from '@/features/auth/validation';
import { en } from '@/i18n/en';
import { supabase } from '@/lib/supabase';

export default function SignInScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSignIn() {
    setFormError(null);
    const newEmailError = validateEmail(email);
    // On log in only check that a password was typed; the length rule is for new accounts.
    const newPasswordError = password.length === 0 ? en.validation.passwordRequired : null;
    setEmailError(newEmailError);
    setPasswordError(newPasswordError);
    if (newEmailError || newPasswordError) return;

    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);

    // On success the root layout sees the new session and opens the app by itself.
    if (error) setFormError(toAuthMessage(error));
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.logo}>Lexi</Text>
            <Text style={styles.title}>{en.auth.signInTitle}</Text>
            <Text style={styles.subtitle}>{en.auth.signInSubtitle}</Text>
          </View>

          <TextField
            label={en.auth.email}
            value={email}
            onChangeText={setEmail}
            error={emailError}
            placeholder="name@mail.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
          />
          <TextField
            label={en.auth.password}
            value={password}
            onChangeText={setPassword}
            error={passwordError}
            secureTextEntry
            autoComplete="current-password"
            textContentType="password"
          />

          {formError ? <Text style={styles.formError}>{formError}</Text> : null}

          <PrimaryButton title={en.auth.signIn} onPress={handleSignIn} loading={loading} />

          <Link href="/sign-up" replace style={styles.link}>
            {en.auth.noAccount}
          </Link>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  container: { flexGrow: 1, justifyContent: 'center', padding: 24, gap: 16 },
  header: { gap: 6, marginBottom: 8 },
  logo: { fontSize: 32, fontWeight: '800', color: colors.primary },
  title: { fontSize: 24, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: 15, color: colors.muted },
  formError: { color: colors.danger, fontSize: 14, textAlign: 'center' },
  link: { color: colors.primary, fontSize: 15, textAlign: 'center', paddingVertical: 8 },
});
