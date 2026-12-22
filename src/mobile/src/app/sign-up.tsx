// LEX-33: sign up screen (FR-01). The profile row is created by the database trigger (LEX-27).
import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/PrimaryButton';
import { TextField } from '@/components/TextField';
import { colors } from '@/constants/colors';
import { toAuthMessage } from '@/features/auth/auth-errors';
import { validateEmail, validateName, validatePassword } from '@/features/auth/validation';
import { en } from '@/i18n/en';
import { supabase } from '@/lib/supabase';

export default function SignUpScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nameError, setNameError] = useState<string | null>(null);
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSignUp() {
    setFormError(null);
    setNotice(null);
    const newNameError = validateName(name);
    const newEmailError = validateEmail(email);
    const newPasswordError = validatePassword(password);
    setNameError(newNameError);
    setEmailError(newEmailError);
    setPasswordError(newPasswordError);
    if (newNameError || newEmailError || newPasswordError) return;

    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { data: { display_name: name.trim() || null } }, // saved to profiles.display_name
    });
    setLoading(false);

    if (error) {
      setFormError(toAuthMessage(error));
      return;
    }
    // If email confirmation is on in Supabase, there is no session yet.
    // Otherwise the root layout sees the new session and opens the app by itself.
    if (!data.session) setNotice(en.auth.checkEmail);
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Text style={styles.logo}>Lexi</Text>
            <Text style={styles.title}>{en.auth.signUpTitle}</Text>
            <Text style={styles.subtitle}>{en.auth.signUpSubtitle}</Text>
          </View>

          <TextField
            label={en.auth.name}
            value={name}
            onChangeText={setName}
            error={nameError}
            autoComplete="name"
            textContentType="name"
          />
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
            autoComplete="new-password"
            textContentType="newPassword"
          />

          {formError ? <Text style={styles.formError}>{formError}</Text> : null}
          {notice ? <Text style={styles.notice}>{notice}</Text> : null}

          <PrimaryButton title={en.auth.signUp} onPress={handleSignUp} loading={loading} />

          <Link href="/sign-in" replace style={styles.link}>
            {en.auth.haveAccount}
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
  notice: { color: colors.success, fontSize: 14, textAlign: 'center' },
  link: { color: colors.primary, fontSize: 15, textAlign: 'center', paddingVertical: 8 },
});
