// LEX-94: a friendly message for a screen that has nothing to show yet.
import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/constants/colors';

type Props = {
  icon: string; // an emoji
  title: string;
  hint: string;
};

export function EmptyState({ icon, title, hint }: Props) {
  return (
    <View style={styles.box}>
      <View style={styles.iconBox}>
        <Text style={styles.icon}>{icon}</Text>
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.hint}>{hint}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: 'center',
    gap: 8,
    padding: 24,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  icon: { fontSize: 28 },
  title: { fontSize: 17, fontWeight: '700', color: colors.text, textAlign: 'center' },
  hint: { fontSize: 14, lineHeight: 20, color: colors.muted, textAlign: 'center' },
});
