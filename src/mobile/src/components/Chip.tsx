// LEX-34: a small round filter button (All, Life, Sport…). The selected one is green.
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors } from '@/constants/colors';

type Props = {
  title: string;
  selected: boolean;
  onPress: () => void;
};

export function Chip({ title, selected, onPress }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.chip, selected && styles.selected]}
    >
      <Text style={[styles.text, selected && styles.selectedText]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  selected: { backgroundColor: colors.primary, borderColor: colors.primary },
  text: { fontSize: 14, color: colors.text },
  selectedText: { color: '#fff', fontWeight: '600' },
});
