// A large tappable row with a title and a hint. A disabled row is grey and shows a badge such as "Coming soon".
// LEX-94: optional icon on the left, as in the Figma prototype.
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';

type Props = {
  title: string;
  hint?: string;
  icon?: string; // an emoji, e.g. '📋'
  onPress?: () => void;
  disabled?: boolean;
  badge?: string;
};

export function MenuItem({ title, hint, icon, onPress, disabled = false, badge }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.item, disabled && styles.disabled, pressed && !disabled && styles.pressed]}
    >
      {icon ? (
        <View style={[styles.iconBox, disabled && styles.iconBoxDisabled]}>
          <Text style={[styles.icon, disabled && styles.iconDisabled]}>{icon}</Text>
        </View>
      ) : null}
      <View style={styles.texts}>
        <Text style={[styles.title, disabled && styles.disabledText]}>{title}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      {badge ? <Text style={styles.badge}>{badge}</Text> : <Text style={styles.arrow}>›</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { opacity: 0.7 },
  disabled: { backgroundColor: colors.background },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBoxDisabled: { backgroundColor: colors.border },
  icon: { fontSize: 20 },
  iconDisabled: { opacity: 0.5 },
  texts: { flex: 1, gap: 4 },
  title: { fontSize: 17, fontWeight: '600', color: colors.text },
  disabledText: { color: colors.muted },
  hint: { fontSize: 14, color: colors.muted },
  arrow: { fontSize: 26, color: colors.muted },
  badge: {
    fontSize: 12,
    color: colors.muted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
});
