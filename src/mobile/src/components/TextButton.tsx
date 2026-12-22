// A quiet button that looks like a link (for secondary actions).
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '@/constants/colors';

type Props = {
  title: string;
  onPress: () => void;
  disabled?: boolean;
};

export function TextButton({ title, onPress, disabled = false }: Props) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={disabled} style={styles.button}>
      {({ pressed }) => <Text style={[styles.title, (pressed || disabled) && styles.dimmed]}>{title}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { paddingVertical: 10, alignItems: 'center' },
  title: { color: colors.primary, fontSize: 15, fontWeight: '600' },
  dimmed: { opacity: 0.5 },
});
