// LEX-36: Paste text screen (FR-05, FR-06). Rules are in features/lessons/lesson-input.ts.
import { Stack, usePreventRemove, useRouter } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PrimaryButton } from '@/components/PrimaryButton';
import { TextButton } from '@/components/TextButton';
import { TextField } from '@/components/TextField';
import { colors } from '@/constants/colors';
import { toAuthMessage } from '@/features/auth/auth-errors';
import { checkLessonInput, formatCounter, keepFirst } from '@/features/lessons/lesson-input';
import { createLesson } from '@/features/lessons/lessons-api';
import { TipModal } from '@/features/tips/TipModal';
import { useTip } from '@/features/tips/useTip';
import { en } from '@/i18n/en';

export default function PasteTextScreen() {
  const router = useRouter();
  const tip = useTip('pasteText');

  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [triedToSave, setTriedToSave] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [allowLeave, setAllowLeave] = useState(false);

  const check = checkLessonInput(title, text, triedToSave);
  const hasInput = title.trim().length > 0 || text.trim().length > 0;

  // Ask before leaving with unsaved text (back button, swipe back)
  const disablePrevention = usePreventRemove(hasInput && !allowLeave, ({ repeat }) => {
    Alert.alert(en.lessons.discardTitle, en.lessons.discardMessage, [
      { text: en.lessons.keepEditing, style: 'cancel' },
      {
        text: en.lessons.discard,
        style: 'destructive',
        onPress: () => {
          setAllowLeave(true);
          repeat();
        },
      },
    ]);
  });

  async function handleSave() {
    setTriedToSave(true);
    setSaveError(null);
    if (!checkLessonInput(title, text, true).canSave) return;

    setSaving(true);
    try {
      const lessonId = await createLesson({ title, text, sourceType: 'paste' });
      setAllowLeave(true);
      disablePrevention();
      router.replace({ pathname: '/lesson/[id]', params: { id: lessonId } });
    } catch (error) {
      // The typed text stays in the fields, so nothing is lost
      setSaveError(toAuthMessage(error as { code?: string; message?: string }));
      setSaving(false);
    }
  }

  const isOver = check.overBy > 0;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Stack.Screen options={{ headerShown: true, title: en.lessons.pasteTitle }} />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <TextField
            label={en.lessons.titleLabel}
            value={title}
            onChangeText={setTitle}
            error={check.titleError}
            placeholder={en.lessons.titlePlaceholder}
            returnKeyType="next"
          />

          <TextField
            label={en.lessons.textLabel}
            value={text}
            onChangeText={setText}
            error={check.textError}
            placeholder={en.lessons.textPlaceholder}
            multiline
            textAlignVertical="top"
            style={styles.textInput}
          />

          {/* Counter: grey while the text fits, red when it is too long */}
          <Text style={[styles.counter, isOver && styles.counterOver]}>{formatCounter(check.length)}</Text>

          {isOver ? <TextButton title={en.lessons.keepFirst} onPress={() => setText(keepFirst(text))} /> : null}

          {saveError ? <Text style={styles.saveError}>{saveError}</Text> : null}

          <PrimaryButton
            title={en.lessons.save}
            onPress={handleSave}
            loading={saving}
            disabled={isOver || (triedToSave && !check.canSave)}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <TipModal tipId="pasteText" visible={tip.visible} onClose={tip.dismiss} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  container: { padding: 24, gap: 14 },
  textInput: { minHeight: 220, maxHeight: 420 },
  counter: { alignSelf: 'flex-end', fontSize: 13, color: colors.muted },
  counterOver: { color: colors.danger, fontWeight: '700' },
  saveError: { color: colors.danger, fontSize: 14, textAlign: 'center' },
});
